// Type definitions for exchange data

export interface Ticker {
  symbol: string;
  lastPrice: number;
  priceChange: number;
  priceChangePercent: number;
  highPrice: number;
  lowPrice: number;
  volume: number;
  quoteVolume: number;
  openPrice: number;
  closePrice: number;
  timestamp: number;
}

export interface Kline {
  openTime: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  closeTime: number;
  quoteVolume: number;
  trades: number;
}

export interface OrderbookEntry {
  price: number;
  quantity: number;
}

export interface Orderbook {
  symbol: string;
  bids: OrderbookEntry[];
  asks: OrderbookEntry[];
  lastUpdateId: number;
  timestamp: number;
}

export interface Trade {
  id: string;
  symbol: string;
  price: number;
  quantity: number;
  side: 'buy' | 'sell';
  timestamp: number;
}

export interface Order {
  id: string;
  clientOrderId: string;
  symbol: string;
  side: 'buy' | 'sell';
  type: 'market' | 'limit' | 'stop_loss' | 'take_profit';
  status: 'pending' | 'open' | 'filled' | 'cancelled' | 'rejected';
  price: number;
  quantity: number;
  filledQuantity: number;
  avgFillPrice: number;
  createdAt: number;
  updatedAt: number;
}

export interface Position {
  symbol: string;
  side: 'long' | 'short';
  entryPrice: number;
  markPrice: number;
  quantity: number;
  unrealizedPnl: number;
  unrealizedPnlPercent: number;
  leverage: number;
  liquidationPrice: number;
  marginType: 'isolated' | 'cross';
}

export interface AccountBalance {
  asset: string;
  free: number;
  locked: number;
  total: number;
}

export interface ExchangeConfig {
  apiKey: string;
  apiSecret: string;
  testnet?: boolean;
  passphrase?: string;
}

export type TimeFrame = '1m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d' | '1w';

export interface ExchangeConnector {
  name: string;
  
  // Market Data
  getTicker(symbol: string): Promise<Ticker>;
  getAllTickers(): Promise<Ticker[]>;
  getKlines(symbol: string, timeframe: TimeFrame, limit?: number): Promise<Kline[]>;
  getOrderbook(symbol: string, limit?: number): Promise<Orderbook>;
  
  // WebSocket Subscriptions
  subscribeTicker(symbol: string, callback: (ticker: Ticker) => void): () => void;
  subscribeAllTickers(callback: (tickers: Ticker[]) => void): () => void;
  subscribeKlines(symbol: string, timeframe: TimeFrame, callback: (kline: Kline) => void): () => void;
  subscribeOrderbook(symbol: string, callback: (orderbook: Orderbook) => void): () => void;
  subscribeTrades(symbol: string, callback: (trade: Trade) => void): () => void;
  
  // Trading (requires authentication)
  getBalances(): Promise<AccountBalance[]>;
  getOpenOrders(symbol?: string): Promise<Order[]>;
  getPositions(): Promise<Position[]>;
  createOrder(order: Partial<Order>): Promise<Order>;
  cancelOrder(orderId: string, symbol: string): Promise<void>;
  cancelAllOrders(symbol?: string): Promise<void>;
}
