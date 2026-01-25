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

const HYPERLIQUID_REST_URL = 'https://api.hyperliquid.xyz';
const HYPERLIQUID_WS_URL = 'wss://api.hyperliquid.xyz/ws';

export class HyperliquidConnector implements ExchangeConnector {
  name = 'hyperliquid';
  private config: ExchangeConfig | null = null;
  private ws: WebSocket | null = null;
  private subscriptions: Map<string, (data: any) => void> = new Map();
  private reconnectTimer: NodeJS.Timeout | null = null;
  private messageQueue: any[] = [];

  constructor(config?: ExchangeConfig) {
    if (config) {
      this.config = config;
    }
  }

  private async post(endpoint: string, body: any): Promise<any> {
    const response = await fetch(`${HYPERLIQUID_REST_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    
    if (!response.ok) {
      throw new Error(`Hyperliquid API error: ${response.status}`);
    }
    
    return response.json();
  }

  private initWebSocket(): void {
    if (this.ws?.readyState === WebSocket.OPEN) return;

    this.ws = new WebSocket(HYPERLIQUID_WS_URL);

    this.ws.onopen = () => {
      console.log('[Hyperliquid WS] Connected');
      // Send queued messages
      while (this.messageQueue.length > 0) {
        const msg = this.messageQueue.shift();
        this.ws?.send(JSON.stringify(msg));
      }
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        const channel = data.channel;
        if (channel && this.subscriptions.has(channel)) {
          this.subscriptions.get(channel)?.(data.data);
        }
      } catch (e) {
        console.error('[Hyperliquid WS] Parse error:', e);
      }
    };

    this.ws.onerror = (error) => {
      console.error('[Hyperliquid WS] Error:', error);
    };

    this.ws.onclose = () => {
      console.log('[Hyperliquid WS] Disconnected, reconnecting...');
      this.reconnectTimer = setTimeout(() => this.initWebSocket(), 5000);
    };
  }

  private sendWsMessage(message: any): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      this.messageQueue.push(message);
      this.initWebSocket();
    }
  }

  async getTicker(symbol: string): Promise<Ticker> {
    const response = await this.post('/info', {
      type: 'allMids',
    });
    
    const assetCtx = await this.post('/info', {
      type: 'metaAndAssetCtxs',
    });
    
    const idx = assetCtx[0].universe.findIndex((u: any) => u.name === symbol);
    if (idx === -1) throw new Error(`Symbol ${symbol} not found`);
    
    const ctx = assetCtx[1][idx];
    const midPrice = parseFloat(response[symbol] || '0');
    
    return {
      symbol,
      lastPrice: midPrice,
      priceChange: 0,
      priceChangePercent: parseFloat(ctx.dayNtlVlm || '0'),
      highPrice: midPrice,
      lowPrice: midPrice,
      volume: parseFloat(ctx.dayNtlVlm || '0'),
      quoteVolume: parseFloat(ctx.dayNtlVlm || '0'),
      openPrice: midPrice,
      closePrice: midPrice,
      timestamp: Date.now(),
    };
  }

  async getAllTickers(): Promise<Ticker[]> {
    const [mids, metaAndCtx] = await Promise.all([
      this.post('/info', { type: 'allMids' }),
      this.post('/info', { type: 'metaAndAssetCtxs' }),
    ]);

    const universe = metaAndCtx[0].universe;
    const contexts = metaAndCtx[1];

    return universe.map((asset: any, idx: number) => {
      const ctx = contexts[idx];
      const midPrice = parseFloat(mids[asset.name] || '0');
      
      return {
        symbol: asset.name,
        lastPrice: midPrice,
        priceChange: 0,
        priceChangePercent: 0,
        highPrice: midPrice,
        lowPrice: midPrice,
        volume: parseFloat(ctx.dayNtlVlm || '0'),
        quoteVolume: parseFloat(ctx.dayNtlVlm || '0'),
        openPrice: parseFloat(ctx.prevDayPx || midPrice.toString()),
        closePrice: midPrice,
        timestamp: Date.now(),
      };
    });
  }

  async getKlines(symbol: string, timeframe: TimeFrame, limit = 500): Promise<Kline[]> {
    const intervalMap: Record<TimeFrame, string> = {
      '1m': '1m',
      '5m': '5m',
      '15m': '15m',
      '30m': '30m',
      '1h': '1h',
      '4h': '4h',
      '1d': '1d',
      '1w': '1w',
    };

    const response = await this.post('/info', {
      type: 'candleSnapshot',
      req: {
        coin: symbol,
        interval: intervalMap[timeframe],
        startTime: Date.now() - limit * 60 * 1000 * this.getIntervalMs(timeframe),
        endTime: Date.now(),
      },
    });

    return response.map((k: any) => ({
      openTime: k.t,
      open: parseFloat(k.o),
      high: parseFloat(k.h),
      low: parseFloat(k.l),
      close: parseFloat(k.c),
      volume: parseFloat(k.v),
      closeTime: k.t + this.getIntervalMs(timeframe),
      quoteVolume: parseFloat(k.v),
      trades: 0,
    }));
  }

  private getIntervalMs(timeframe: TimeFrame): number {
    const intervals: Record<TimeFrame, number> = {
      '1m': 60000,
      '5m': 300000,
      '15m': 900000,
      '30m': 1800000,
      '1h': 3600000,
      '4h': 14400000,
      '1d': 86400000,
      '1w': 604800000,
    };
    return intervals[timeframe];
  }

  async getOrderbook(symbol: string, limit = 100): Promise<Orderbook> {
    const response = await this.post('/info', {
      type: 'l2Book',
      coin: symbol,
    });

    return {
      symbol,
      bids: response.levels[0].slice(0, limit).map((l: any) => ({
        price: parseFloat(l.px),
        quantity: parseFloat(l.sz),
      })),
      asks: response.levels[1].slice(0, limit).map((l: any) => ({
        price: parseFloat(l.px),
        quantity: parseFloat(l.sz),
      })),
      lastUpdateId: Date.now(),
      timestamp: Date.now(),
    };
  }

  subscribeTicker(symbol: string, callback: (ticker: Ticker) => void): () => void {
    const channel = `trades:${symbol}`;
    this.subscriptions.set(channel, (data) => {
      if (data.length > 0) {
        const lastTrade = data[data.length - 1];
        callback({
          symbol,
          lastPrice: parseFloat(lastTrade.px),
          priceChange: 0,
          priceChangePercent: 0,
          highPrice: parseFloat(lastTrade.px),
          lowPrice: parseFloat(lastTrade.px),
          volume: parseFloat(lastTrade.sz),
          quoteVolume: 0,
          openPrice: parseFloat(lastTrade.px),
          closePrice: parseFloat(lastTrade.px),
          timestamp: Date.now(),
        });
      }
    });

    this.sendWsMessage({
      method: 'subscribe',
      subscription: { type: 'trades', coin: symbol },
    });

    return () => {
      this.subscriptions.delete(channel);
      this.sendWsMessage({
        method: 'unsubscribe',
        subscription: { type: 'trades', coin: symbol },
      });
    };
  }

  subscribeAllTickers(callback: (tickers: Ticker[]) => void): () => void {
    const channel = 'allMids';
    this.subscriptions.set(channel, (data) => {
      const tickers = Object.entries(data.mids).map(([symbol, price]) => ({
        symbol,
        lastPrice: parseFloat(price as string),
        priceChange: 0,
        priceChangePercent: 0,
        highPrice: parseFloat(price as string),
        lowPrice: parseFloat(price as string),
        volume: 0,
        quoteVolume: 0,
        openPrice: parseFloat(price as string),
        closePrice: parseFloat(price as string),
        timestamp: Date.now(),
      }));
      callback(tickers);
    });

    this.sendWsMessage({
      method: 'subscribe',
      subscription: { type: 'allMids' },
    });

    return () => {
      this.subscriptions.delete(channel);
      this.sendWsMessage({
        method: 'unsubscribe',
        subscription: { type: 'allMids' },
      });
    };
  }

  subscribeKlines(symbol: string, timeframe: TimeFrame, callback: (kline: Kline) => void): () => void {
    // Hyperliquid doesn't have native kline WS, poll every interval
    const intervalMs = this.getIntervalMs(timeframe);
    const timer = setInterval(async () => {
      try {
        const klines = await this.getKlines(symbol, timeframe, 1);
        if (klines.length > 0) {
          callback(klines[0]);
        }
      } catch (e) {
        console.error('[Hyperliquid] Kline poll error:', e);
      }
    }, Math.min(intervalMs, 5000));

    return () => clearInterval(timer);
  }

  subscribeOrderbook(symbol: string, callback: (orderbook: Orderbook) => void): () => void {
    const channel = `l2Book:${symbol}`;
    this.subscriptions.set(channel, (data) => {
      callback({
        symbol,
        bids: data.levels[0].map((l: any) => ({
          price: parseFloat(l.px),
          quantity: parseFloat(l.sz),
        })),
        asks: data.levels[1].map((l: any) => ({
          price: parseFloat(l.px),
          quantity: parseFloat(l.sz),
        })),
        lastUpdateId: Date.now(),
        timestamp: Date.now(),
      });
    });

    this.sendWsMessage({
      method: 'subscribe',
      subscription: { type: 'l2Book', coin: symbol },
    });

    return () => {
      this.subscriptions.delete(channel);
      this.sendWsMessage({
        method: 'unsubscribe',
        subscription: { type: 'l2Book', coin: symbol },
      });
    };
  }

  subscribeTrades(symbol: string, callback: (trade: Trade) => void): () => void {
    const channel = `trades:${symbol}`;
    this.subscriptions.set(channel, (data) => {
      for (const t of data) {
        callback({
          id: t.tid?.toString() || Date.now().toString(),
          symbol,
          price: parseFloat(t.px),
          quantity: parseFloat(t.sz),
          side: t.side === 'A' ? 'sell' : 'buy',
          timestamp: t.time,
        });
      }
    });

    this.sendWsMessage({
      method: 'subscribe',
      subscription: { type: 'trades', coin: symbol },
    });

    return () => {
      this.subscriptions.delete(channel);
      this.sendWsMessage({
        method: 'unsubscribe',
        subscription: { type: 'trades', coin: symbol },
      });
    };
  }

  // Trading methods
  async getBalances(): Promise<AccountBalance[]> {
    if (!this.config) throw new Error('API credentials required');
    throw new Error('Not implemented - requires secure credential handling');
  }

  async getOpenOrders(symbol?: string): Promise<Order[]> {
    if (!this.config) throw new Error('API credentials required');
    throw new Error('Not implemented - requires secure credential handling');
  }

  async getPositions(): Promise<Position[]> {
    if (!this.config) throw new Error('API credentials required');
    throw new Error('Not implemented - requires secure credential handling');
  }

  async createOrder(order: Partial<Order>): Promise<Order> {
    if (!this.config) throw new Error('API credentials required');
    throw new Error('Not implemented - requires secure credential handling');
  }

  async cancelOrder(orderId: string, symbol: string): Promise<void> {
    if (!this.config) throw new Error('API credentials required');
    throw new Error('Not implemented - requires secure credential handling');
  }

  async cancelAllOrders(symbol?: string): Promise<void> {
    if (!this.config) throw new Error('API credentials required');
    throw new Error('Not implemented - requires secure credential handling');
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.subscriptions.clear();
    this.messageQueue = [];
  }
}

export const hyperliquid = new HyperliquidConnector();
