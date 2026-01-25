import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type { Ticker, Orderbook, Kline, Trade, Position, Order, AccountBalance } from '@/lib/exchanges/types';

// Market Store - Real-time ticker data with optimized updates
interface MarketState {
  tickers: Map<string, Ticker>;
  lastUpdate: number;
  isConnected: boolean;
  exchange: 'binance' | 'hyperliquid';
  
  // Actions
  updateTicker: (ticker: Ticker) => void;
  updateTickers: (tickers: Ticker[]) => void;
  setConnected: (connected: boolean) => void;
  setExchange: (exchange: 'binance' | 'hyperliquid') => void;
  
  // Selectors (memoized via subscribeWithSelector)
  getTopGainers: (limit?: number) => Ticker[];
  getTopLosers: (limit?: number) => Ticker[];
  getTicker: (symbol: string) => Ticker | undefined;
}

export const useMarketStore = create<MarketState>()(
  subscribeWithSelector((set, get) => ({
    tickers: new Map(),
    lastUpdate: 0,
    isConnected: false,
    exchange: 'binance',

    updateTicker: (ticker: Ticker) => {
      set((state) => {
        const newTickers = new Map(state.tickers);
        newTickers.set(ticker.symbol, ticker);
        return { tickers: newTickers, lastUpdate: Date.now() };
      });
    },

    updateTickers: (tickers: Ticker[]) => {
      set((state) => {
        const newTickers = new Map(state.tickers);
        for (const ticker of tickers) {
          newTickers.set(ticker.symbol, ticker);
        }
        return { tickers: newTickers, lastUpdate: Date.now() };
      });
    },

    setConnected: (connected: boolean) => set({ isConnected: connected }),
    setExchange: (exchange: 'binance' | 'hyperliquid') => set({ exchange }),

    getTopGainers: (limit = 50) => {
      const { tickers } = get();
      return Array.from(tickers.values())
        .sort((a, b) => b.priceChangePercent - a.priceChangePercent)
        .slice(0, limit);
    },

    getTopLosers: (limit = 50) => {
      const { tickers } = get();
      return Array.from(tickers.values())
        .sort((a, b) => a.priceChangePercent - b.priceChangePercent)
        .slice(0, limit);
    },

    getTicker: (symbol: string) => {
      return get().tickers.get(symbol);
    },
  }))
);

// Orderbook Store
interface OrderbookState {
  orderbook: Orderbook | null;
  symbol: string | null;
  
  setOrderbook: (orderbook: Orderbook) => void;
  setSymbol: (symbol: string) => void;
  clear: () => void;
}

export const useOrderbookStore = create<OrderbookState>()((set) => ({
  orderbook: null,
  symbol: null,

  setOrderbook: (orderbook: Orderbook) => set({ orderbook }),
  setSymbol: (symbol: string) => set({ symbol, orderbook: null }),
  clear: () => set({ orderbook: null, symbol: null }),
}));

// Chart Store - Kline data management
interface ChartState {
  klines: Kline[];
  symbol: string;
  timeframe: '1m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d' | '1w';
  isLoading: boolean;
  
  setKlines: (klines: Kline[]) => void;
  addKline: (kline: Kline) => void;
  updateLastKline: (kline: Kline) => void;
  setSymbol: (symbol: string) => void;
  setTimeframe: (timeframe: ChartState['timeframe']) => void;
  setLoading: (loading: boolean) => void;
}

export const useChartStore = create<ChartState>()((set, get) => ({
  klines: [],
  symbol: 'BTCUSDT',
  timeframe: '1h',
  isLoading: false,

  setKlines: (klines: Kline[]) => set({ klines }),
  
  addKline: (kline: Kline) => set((state) => ({ 
    klines: [...state.klines, kline] 
  })),
  
  updateLastKline: (kline: Kline) => set((state) => {
    const newKlines = [...state.klines];
    if (newKlines.length > 0) {
      const lastKline = newKlines[newKlines.length - 1];
      if (lastKline.openTime === kline.openTime) {
        newKlines[newKlines.length - 1] = kline;
      } else {
        newKlines.push(kline);
      }
    }
    return { klines: newKlines };
  }),
  
  setSymbol: (symbol: string) => set({ symbol, klines: [] }),
  setTimeframe: (timeframe: ChartState['timeframe']) => set({ timeframe, klines: [] }),
  setLoading: (loading: boolean) => set({ isLoading: loading }),
}));

// Trading Store - Orders, positions, balances
interface TradingState {
  positions: Position[];
  openOrders: Order[];
  balances: AccountBalance[];
  isLiveMode: boolean;
  
  // Shadow wallet for dry run
  shadowWallet: Map<string, number>;
  shadowPositions: Position[];
  shadowOrders: Order[];
  
  setPositions: (positions: Position[]) => void;
  setOpenOrders: (orders: Order[]) => void;
  setBalances: (balances: AccountBalance[]) => void;
  setLiveMode: (live: boolean) => void;
  
  // Shadow wallet operations
  initShadowWallet: (balances: Record<string, number>) => void;
  updateShadowBalance: (asset: string, amount: number) => void;
  addShadowPosition: (position: Position) => void;
  removeShadowPosition: (symbol: string) => void;
  addShadowOrder: (order: Order) => void;
  removeShadowOrder: (orderId: string) => void;
}

export const useTradingStore = create<TradingState>()((set, get) => ({
  positions: [],
  openOrders: [],
  balances: [],
  isLiveMode: false,
  
  shadowWallet: new Map([['USDT', 10000]]),
  shadowPositions: [],
  shadowOrders: [],

  setPositions: (positions: Position[]) => set({ positions }),
  setOpenOrders: (orders: Order[]) => set({ openOrders: orders }),
  setBalances: (balances: AccountBalance[]) => set({ balances }),
  setLiveMode: (live: boolean) => set({ isLiveMode: live }),

  initShadowWallet: (balances: Record<string, number>) => {
    const wallet = new Map(Object.entries(balances));
    set({ shadowWallet: wallet, shadowPositions: [], shadowOrders: [] });
  },

  updateShadowBalance: (asset: string, amount: number) => {
    set((state) => {
      const newWallet = new Map(state.shadowWallet);
      newWallet.set(asset, (newWallet.get(asset) || 0) + amount);
      return { shadowWallet: newWallet };
    });
  },

  addShadowPosition: (position: Position) => {
    set((state) => ({
      shadowPositions: [...state.shadowPositions.filter(p => p.symbol !== position.symbol), position],
    }));
  },

  removeShadowPosition: (symbol: string) => {
    set((state) => ({
      shadowPositions: state.shadowPositions.filter(p => p.symbol !== symbol),
    }));
  },

  addShadowOrder: (order: Order) => {
    set((state) => ({
      shadowOrders: [...state.shadowOrders, order],
    }));
  },

  removeShadowOrder: (orderId: string) => {
    set((state) => ({
      shadowOrders: state.shadowOrders.filter(o => o.id !== orderId),
    }));
  },
}));
