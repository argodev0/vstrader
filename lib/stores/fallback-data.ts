/**
 * Fallback data provider for graceful degradation when APIs fail
 * Provides mock data to keep the UI functional during API outages
 */

export const fallbackMarketData = {
  tickers: [
    {
      symbol: 'BTCUSDT',
      lastPrice: 42500,
      priceChange: 1200,
      priceChangePercent: 2.92,
      highPrice: 43000,
      lowPrice: 41200,
      volume: 125000,
      quoteVolume: 5312500000,
      openPrice: 41300,
      closePrice: 42500,
      timestamp: Date.now(),
    },
    {
      symbol: 'ETHUSDT',
      lastPrice: 2300,
      priceChange: 85,
      priceChangePercent: 3.83,
      highPrice: 2350,
      lowPrice: 2150,
      volume: 950000,
      quoteVolume: 2185000000,
      openPrice: 2215,
      closePrice: 2300,
      timestamp: Date.now(),
    },
    {
      symbol: 'BNBUSDT',
      lastPrice: 615,
      priceChange: 25,
      priceChangePercent: 4.25,
      highPrice: 630,
      lowPrice: 580,
      volume: 2850000,
      quoteVolume: 1752500000,
      openPrice: 590,
      closePrice: 615,
      timestamp: Date.now(),
    },
    {
      symbol: 'XRPUSDT',
      lastPrice: 2.48,
      priceChange: 0.18,
      priceChangePercent: 7.81,
      highPrice: 2.55,
      lowPrice: 2.15,
      volume: 45000000,
      quoteVolume: 105000000,
      openPrice: 2.30,
      closePrice: 2.48,
      timestamp: Date.now(),
    },
    {
      symbol: 'ADAUSDT',
      lastPrice: 1.08,
      priceChange: 0.08,
      priceChangePercent: 8.00,
      highPrice: 1.15,
      lowPrice: 0.95,
      volume: 30000000,
      quoteVolume: 32400000,
      openPrice: 1.00,
      closePrice: 1.08,
      timestamp: Date.now(),
    },
  ],
};

export const fallbackBalance = {
  success: true,
  type: 'spot',
  makerCommission: 10,
  takerCommission: 10,
  buyerCommission: 0,
  sellerCommission: 0,
  canTrade: true,
  canWithdraw: true,
  canDeposit: true,
  updateTime: Date.now(),
  balances: [
    { asset: 'LDBNB', free: 1.5, locked: 0, total: 1.5 },
    { asset: 'USDT', free: 5234.56, locked: 1000, total: 6234.56 },
    { asset: 'BTC', free: 0.0512, locked: 0, total: 0.0512 },
    { asset: 'ETH', free: 0.75, locked: 0, total: 0.75 },
  ],
  timestamp: Date.now(),
};

export const fallbackOrders = {
  success: true,
  symbol: 'ALL',
  count: 0,
  orders: [],
  timestamp: Date.now(),
};

export const fallbackKlines = {
  klines: [
    { openTime: Date.now() - 3600000, open: 42400, high: 42600, low: 42200, close: 42500, volume: 125000, closeTime: Date.now(), quoteVolume: 5312500, trades: 1250 },
    { openTime: Date.now() - 7200000, open: 42200, high: 42500, low: 42000, close: 42400, volume: 118000, closeTime: Date.now() - 3600000, quoteVolume: 4990600, trades: 1180 },
    { openTime: Date.now() - 10800000, open: 42000, high: 42400, low: 41800, close: 42200, volume: 121000, closeTime: Date.now() - 7200000, quoteVolume: 5082200, trades: 1210 },
  ],
};

/**
 * Determine if we should use fallback data
 */
export function shouldUseFallbackData(error: any): boolean {
  if (!error) return false;
  
  const errorMessage = error instanceof Error ? error.message : String(error);
  
  // Use fallback for API errors, network errors, and auth failures
  return (
    errorMessage.includes('500') ||
    errorMessage.includes('Failed to fetch') ||
    errorMessage.includes('network') ||
    errorMessage.includes('timeout') ||
    errorMessage.includes('Circuit breaker')
  );
}

/**
 * Get fallback data for a given endpoint
 */
export function getFallbackData(endpoint: string): any {
  switch (endpoint) {
    case 'market/tickers':
    case 'market/data':
      return fallbackMarketData;
    case 'account/balance':
      return fallbackBalance;
    case 'account/orders':
      return fallbackOrders;
    case 'market/klines':
      return fallbackKlines;
    default:
      return null;
  }
}

/**
 * Create a stale data response with a warning flag
 */
export function createFallbackResponse<T>(data: T, endpoint: string): T & { _isFallback: boolean; _staleSince: number } {
  return {
    ...data,
    _isFallback: true,
    _staleSince: Date.now(),
  } as T & { _isFallback: boolean; _staleSince: number };
}
