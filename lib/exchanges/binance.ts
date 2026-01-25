import type { 
  ExchangeConnector, 
  Ticker, 
  Kline, 
  Orderbook, 
  Order, 
  Position, 
  AccountBalance,
  Trade,
  TimeFrame,
  ExchangeConfig 
} from './types';
import {
  getBinanceBalance,
  getBinanceOpenOrders,
  getBinanceTrades,
  createBinanceOrder,
  cancelBinanceOrder,
} from './binance-signed';

const BINANCE_REST_URL = 'https://api.binance.com';
const BINANCE_WS_URL = 'wss://stream.binance.com:9443/ws';
const BINANCE_FUTURES_REST_URL = 'https://fapi.binance.com';
const BINANCE_FUTURES_WS_URL = 'wss://fstream.binance.com/ws';

export class BinanceConnector implements ExchangeConnector {
  name = 'binance';
  private config: ExchangeConfig | null = null;
  private sockets: Map<string, WebSocket> = new Map();
  private reconnectTimers: Map<string, NodeJS.Timeout> = new Map();
  private rateLimiter = {
    requests: 0,
    resetTime: Date.now() + 60000,
    maxRequests: 1200,
  };

  constructor(config?: ExchangeConfig) {
    if (config) {
      this.config = config;
    }
  }

  private async rateLimitedFetch(url: string, options?: RequestInit): Promise<Response> {
    // Reset counter if time window passed
    if (Date.now() > this.rateLimiter.resetTime) {
      this.rateLimiter.requests = 0;
      this.rateLimiter.resetTime = Date.now() + 60000;
    }

    // Check rate limit
    if (this.rateLimiter.requests >= this.rateLimiter.maxRequests) {
      const waitTime = this.rateLimiter.resetTime - Date.now();
      await new Promise(resolve => setTimeout(resolve, waitTime));
      this.rateLimiter.requests = 0;
      this.rateLimiter.resetTime = Date.now() + 60000;
    }

    this.rateLimiter.requests++;
    
    const response = await fetch(url, options);
    
    // Handle 429 rate limit error with exponential backoff
    if (response.status === 429) {
      const retryAfter = parseInt(response.headers.get('Retry-After') || '60', 10);
      console.warn(`[Binance] Rate limited, waiting ${retryAfter}s`);
      await new Promise(resolve => setTimeout(resolve, retryAfter * 1000));
      return this.rateLimitedFetch(url, options);
    }

    return response;
  }

  private parseTicker(data: any): Ticker {
    return {
      symbol: data.symbol || data.s,
      lastPrice: parseFloat(data.lastPrice || data.c),
      priceChange: parseFloat(data.priceChange || data.p),
      priceChangePercent: parseFloat(data.priceChangePercent || data.P),
      highPrice: parseFloat(data.highPrice || data.h),
      lowPrice: parseFloat(data.lowPrice || data.l),
      volume: parseFloat(data.volume || data.v),
      quoteVolume: parseFloat(data.quoteVolume || data.q),
      openPrice: parseFloat(data.openPrice || data.o),
      closePrice: parseFloat(data.lastPrice || data.c),
      timestamp: data.closeTime || data.E || Date.now(),
    };
  }

  private parseKline(data: any[]): Kline {
    return {
      openTime: data[0],
      open: parseFloat(data[1]),
      high: parseFloat(data[2]),
      low: parseFloat(data[3]),
      close: parseFloat(data[4]),
      volume: parseFloat(data[5]),
      closeTime: data[6],
      quoteVolume: parseFloat(data[7]),
      trades: data[8],
    };
  }

  async getTicker(symbol: string): Promise<Ticker> {
    const response = await this.rateLimitedFetch(
      `${BINANCE_REST_URL}/api/v3/ticker/24hr?symbol=${symbol}`
    );
    const data = await response.json();
    return this.parseTicker(data);
  }

  async getAllTickers(): Promise<Ticker[]> {
    const response = await this.rateLimitedFetch(
      `${BINANCE_REST_URL}/api/v3/ticker/24hr`
    );
    const data = await response.json();
    return data
      .filter((t: any) => t.symbol.endsWith('USDT'))
      .map((t: any) => this.parseTicker(t));
  }

  async getKlines(symbol: string, timeframe: TimeFrame, limit = 500): Promise<Kline[]> {
    const response = await this.rateLimitedFetch(
      `${BINANCE_REST_URL}/api/v3/klines?symbol=${symbol}&interval=${timeframe}&limit=${limit}`
    );
    const data = await response.json();
    return data.map((k: any[]) => this.parseKline(k));
  }

  async getOrderbook(symbol: string, limit = 100): Promise<Orderbook> {
    const response = await this.rateLimitedFetch(
      `${BINANCE_REST_URL}/api/v3/depth?symbol=${symbol}&limit=${limit}`
    );
    const data = await response.json();
    return {
      symbol,
      bids: data.bids.map((b: string[]) => ({ price: parseFloat(b[0]), quantity: parseFloat(b[1]) })),
      asks: data.asks.map((a: string[]) => ({ price: parseFloat(a[0]), quantity: parseFloat(a[1]) })),
      lastUpdateId: data.lastUpdateId,
      timestamp: Date.now(),
    };
  }

  subscribeTicker(symbol: string, callback: (ticker: Ticker) => void): () => void {
    const streamName = `${symbol.toLowerCase()}@ticker`;
    const ws = this.createWebSocket(streamName, (data) => {
      callback(this.parseTicker(data));
    });
    
    return () => {
      ws.close();
      this.sockets.delete(streamName);
    };
  }

  subscribeAllTickers(callback: (tickers: Ticker[]) => void): () => void {
    const streamName = '!ticker@arr';
    const ws = this.createWebSocket(streamName, (data) => {
      const tickers = data
        .filter((t: any) => t.s.endsWith('USDT'))
        .map((t: any) => this.parseTicker(t));
      callback(tickers);
    });
    
    return () => {
      ws.close();
      this.sockets.delete(streamName);
    };
  }

  subscribeKlines(symbol: string, timeframe: TimeFrame, callback: (kline: Kline) => void): () => void {
    const streamName = `${symbol.toLowerCase()}@kline_${timeframe}`;
    const ws = this.createWebSocket(streamName, (data) => {
      const k = data.k;
      callback({
        openTime: k.t,
        open: parseFloat(k.o),
        high: parseFloat(k.h),
        low: parseFloat(k.l),
        close: parseFloat(k.c),
        volume: parseFloat(k.v),
        closeTime: k.T,
        quoteVolume: parseFloat(k.q),
        trades: k.n,
      });
    });
    
    return () => {
      ws.close();
      this.sockets.delete(streamName);
    };
  }

  subscribeOrderbook(symbol: string, callback: (orderbook: Orderbook) => void): () => void {
    const streamName = `${symbol.toLowerCase()}@depth@100ms`;
    const ws = this.createWebSocket(streamName, (data) => {
      callback({
        symbol,
        bids: data.b.map((b: string[]) => ({ price: parseFloat(b[0]), quantity: parseFloat(b[1]) })),
        asks: data.a.map((a: string[]) => ({ price: parseFloat(a[0]), quantity: parseFloat(a[1]) })),
        lastUpdateId: data.u,
        timestamp: data.E,
      });
    });
    
    return () => {
      ws.close();
      this.sockets.delete(streamName);
    };
  }

  subscribeTrades(symbol: string, callback: (trade: Trade) => void): () => void {
    const streamName = `${symbol.toLowerCase()}@trade`;
    const ws = this.createWebSocket(streamName, (data) => {
      callback({
        id: data.t.toString(),
        symbol: data.s,
        price: parseFloat(data.p),
        quantity: parseFloat(data.q),
        side: data.m ? 'sell' : 'buy',
        timestamp: data.T,
      });
    });
    
    return () => {
      ws.close();
      this.sockets.delete(streamName);
    };
  }

  private createWebSocket(streamName: string, onMessage: (data: any) => void): WebSocket {
    const url = `${BINANCE_WS_URL}/${streamName}`;
    const ws = new WebSocket(url);
    
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        onMessage(data);
      } catch (e) {
        console.error('[Binance WS] Parse error:', e);
      }
    };

    ws.onerror = (error) => {
      console.error('[Binance WS] Error:', error);
    };

    ws.onclose = () => {
      console.log(`[Binance WS] ${streamName} closed, reconnecting...`);
      // Auto-reconnect after 5 seconds
      const timer = setTimeout(() => {
        if (!this.sockets.has(streamName)) return;
        this.createWebSocket(streamName, onMessage);
      }, 5000);
      this.reconnectTimers.set(streamName, timer);
    };

    this.sockets.set(streamName, ws);
    return ws;
  }

  // Trading methods (require authentication)
  async getBalances(): Promise<AccountBalance[]> {
    if (!this.config) throw new Error('API credentials required');
    
    const accountData = await getBinanceBalance(this.config.apiKey, this.config.apiSecret);
    
    return accountData.balances
      .filter((b: any) => parseFloat(b.free) > 0 || parseFloat(b.locked) > 0)
      .map((b: any) => ({
        asset: b.asset,
        free: parseFloat(b.free),
        locked: parseFloat(b.locked),
        total: parseFloat(b.free) + parseFloat(b.locked),
      }));
  }

  async getOpenOrders(symbol?: string): Promise<Order[]> {
    if (!this.config) throw new Error('API credentials required');
    
    const orders = await getBinanceOpenOrders(
      this.config.apiKey, 
      this.config.apiSecret,
      symbol
    );
    
    return orders.map((order: any) => ({
      id: order.orderId.toString(),
      clientOrderId: order.clientOrderId,
      symbol: order.symbol,
      side: order.side.toLowerCase() as 'buy' | 'sell',
      type: order.type.toLowerCase() as any,
      status: order.status.toLowerCase() as any,
      price: parseFloat(order.price),
      quantity: parseFloat(order.origQty),
      filledQuantity: parseFloat(order.executedQty),
      avgFillPrice: order.cumulativeQuoteQty && order.executedQty 
        ? parseFloat(order.cumulativeQuoteQty) / parseFloat(order.executedQty)
        : 0,
      createdAt: order.time,
      updatedAt: order.updateTime,
    }));
  }

  async getPositions(): Promise<Position[]> {
    if (!this.config) throw new Error('API credentials required');
    // Note: This requires futures API
    throw new Error('Not implemented - requires Binance Futures API');
  }

  async createOrder(order: Partial<Order>): Promise<Order> {
    if (!this.config) throw new Error('API credentials required');
    if (!order.symbol || !order.side || !order.type || !order.quantity) {
      throw new Error('Missing required order fields');
    }
    
    const result = await createBinanceOrder(
      this.config.apiKey,
      this.config.apiSecret,
      {
        symbol: order.symbol,
        side: order.side.toUpperCase() as 'BUY' | 'SELL',
        type: order.type.toUpperCase(),
        quantity: order.quantity,
        price: order.price,
      }
    );
    
    return {
      id: result.orderId.toString(),
      clientOrderId: result.clientOrderId,
      symbol: result.symbol,
      side: result.side.toLowerCase() as 'buy' | 'sell',
      type: result.type.toLowerCase() as any,
      status: result.status.toLowerCase() as any,
      price: parseFloat(result.price),
      quantity: parseFloat(result.origQty),
      filledQuantity: parseFloat(result.executedQty),
      avgFillPrice: result.cumulativeQuoteQty && result.executedQty
        ? parseFloat(result.cumulativeQuoteQty) / parseFloat(result.executedQty)
        : 0,
      createdAt: result.transactTime,
      updatedAt: result.transactTime,
    };
  }

  async cancelOrder(orderId: string, symbol: string): Promise<void> {
    if (!this.config) throw new Error('API credentials required');
    
    await cancelBinanceOrder(
      this.config.apiKey,
      this.config.apiSecret,
      symbol,
      orderId
    );
  }

  async cancelAllOrders(symbol?: string): Promise<void> {
    if (!this.config) throw new Error('API credentials required');
    
    if (!symbol) throw new Error('Symbol is required');
    
    const openOrders = await this.getOpenOrders(symbol);
    
    for (const order of openOrders) {
      await this.cancelOrder(order.id, symbol);
    }
  }

  disconnect(): void {
    for (const [name, ws] of this.sockets) {
      ws.close();
    }
    this.sockets.clear();
    
    for (const timer of this.reconnectTimers.values()) {
      clearTimeout(timer);
    }
    this.reconnectTimers.clear();
  }
}

export const binance = new BinanceConnector();
