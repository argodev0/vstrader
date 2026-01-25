/**
 * Utility functions for interacting with Binance API endpoints
 * Use these to easily fetch balance, market data, and execute trades
 */

interface FetchOptions {
  method?: 'GET' | 'POST';
  body?: any;
}

/**
 * Make API request to vstrader endpoints
 */
async function apiRequest<T>(
  endpoint: string,
  options: FetchOptions = {}
): Promise<T> {
  const url = `/api${endpoint}`;
  
  const fetchOptions: RequestInit = {
    method: options.method || 'GET',
  };

  if (options.body) {
    fetchOptions.headers = {
      'Content-Type': 'application/json',
    };
    fetchOptions.body = JSON.stringify(options.body);
  }

  const response = await fetch(url, fetchOptions);

  if (!response.ok) {
    throw new Error(`API request failed: ${response.statusText}`);
  }

  return response.json();
}

// ===== BALANCE & ACCOUNT =====

export interface AccountBalance {
  asset: string;
  free: number;
  locked: number;
  total: number;
}

export interface AccountData {
  success: boolean;
  makerCommission: number;
  takerCommission: number;
  buyerCommission: number;
  sellerCommission: number;
  canTrade: boolean;
  canWithdraw: boolean;
  canDeposit: boolean;
  updateTime: number;
  balances: AccountBalance[];
  timestamp: number;
}

/**
 * Fetch account balance
 * @returns Account data with all balances
 */
export async function getAccountBalance(): Promise<AccountData> {
  return apiRequest<AccountData>('/account/balance');
}

/**
 * Get balance for a specific asset
 * @param asset - Asset symbol (e.g., 'BTC', 'USDT')
 */
export async function getAssetBalance(asset: string): Promise<AccountBalance | null> {
  const account = await getAccountBalance();
  return account.balances.find(b => b.asset === asset) || null;
}

/**
 * Get total balance in USDT equivalent (if you have USDT balance)
 */
export async function getTotalBalance(): Promise<number> {
  const account = await getAccountBalance();
  const usdtBalance = account.balances.find(b => b.asset === 'USDT');
  return usdtBalance?.total || 0;
}

// ===== MARKET DATA =====

export interface MarketData {
  symbol: string;
  priceChange: number;
  priceChangePercent: number;
  weightedAvgPrice: number;
  prevClosePrice: number;
  lastPrice: number;
  lastQty: number;
  bidPrice: number;
  bidQty: number;
  askPrice: number;
  askQty: number;
  openPrice: number;
  highPrice: number;
  lowPrice: number;
  volume: number;
  quoteVolume: number;
  openTime: number;
  closeTime: number;
  firstId: number;
  lastId: number;
  count: number;
}

export interface MarketDataResponse {
  success: boolean;
  data: MarketData | MarketData[];
  count?: number;
  timestamp: number;
}

/**
 * Get market data for a specific symbol
 * @param symbol - Trading pair (e.g., 'BTCUSDT')
 */
export async function getSymbolMarketData(symbol: string): Promise<MarketData> {
  const response = await apiRequest<MarketDataResponse>(
    `/market/data?symbol=${symbol}`
  );
  return Array.isArray(response.data) ? response.data[0] : response.data;
}

/**
 * Get top market data by volume
 * @param limit - Number of symbols to return (default: 20)
 */
export async function getTopMarketData(limit: number = 20): Promise<MarketData[]> {
  const response = await apiRequest<MarketDataResponse>(
    `/market/data?limit=${limit}`
  );
  return Array.isArray(response.data) ? response.data : [response.data];
}

/**
 * Get current price for a symbol
 */
export async function getSymbolPrice(symbol: string): Promise<number> {
  const data = await getSymbolMarketData(symbol);
  return data.lastPrice;
}

// ===== ORDERS =====

export interface OrderData {
  orderId: number;
  clientOrderId: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  type: string;
  timeInForce: string;
  price: number;
  origQty: number;
  executedQty: number;
  cumulativeQuoteQty: number;
  status: string;
  time: number;
  updateTime: number;
  fills: any[];
}

export interface OrdersResponse {
  success: boolean;
  symbol: string;
  count: number;
  orders: OrderData[];
  timestamp: number;
}

/**
 * Get all open orders
 */
export async function getOpenOrders(): Promise<OrderData[]> {
  const response = await apiRequest<OrdersResponse>('/account/orders');
  return response.orders;
}

/**
 * Get open orders for a specific symbol
 * @param symbol - Trading pair (e.g., 'BTCUSDT')
 */
export async function getSymbolOrders(symbol: string): Promise<OrderData[]> {
  const response = await apiRequest<OrdersResponse>(`/account/orders?symbol=${symbol}`);
  return response.orders;
}

/**
 * Check if there are any open orders
 */
export async function hasOpenOrders(): Promise<boolean> {
  const orders = await getOpenOrders();
  return orders.length > 0;
}

// ===== TRADING =====

export interface TradeOrderRequest {
  symbol: string;
  side: 'BUY' | 'SELL';
  type: 'MARKET' | 'LIMIT' | 'STOP_LOSS' | 'TAKE_PROFIT';
  quantity: number;
  price?: number;
}

export interface TradeResponse {
  success: boolean;
  message: string;
  order: OrderData;
  timestamp: number;
}

/**
 * Create a new order
 * @param symbol - Trading pair (e.g., 'BTCUSDT')
 * @param side - 'BUY' or 'SELL'
 * @param type - Order type (MARKET, LIMIT, etc.)
 * @param quantity - Order quantity
 * @param price - Price (required for LIMIT orders)
 */
export async function createOrder(
  symbol: string,
  side: 'BUY' | 'SELL',
  type: 'MARKET' | 'LIMIT',
  quantity: number,
  price?: number
): Promise<OrderData> {
  const response = await apiRequest<TradeResponse>('/account/trade', {
    method: 'POST',
    body: {
      action: 'create',
      symbol,
      side,
      type,
      quantity,
      price,
    },
  });
  return response.order;
}

/**
 * Create a market buy order
 */
export async function buyMarket(symbol: string, quantity: number): Promise<OrderData> {
  return createOrder(symbol, 'BUY', 'MARKET', quantity);
}

/**
 * Create a market sell order
 */
export async function sellMarket(symbol: string, quantity: number): Promise<OrderData> {
  return createOrder(symbol, 'SELL', 'MARKET', quantity);
}

/**
 * Create a limit buy order
 */
export async function buyLimit(
  symbol: string,
  quantity: number,
  price: number
): Promise<OrderData> {
  return createOrder(symbol, 'BUY', 'LIMIT', quantity, price);
}

/**
 * Create a limit sell order
 */
export async function sellLimit(
  symbol: string,
  quantity: number,
  price: number
): Promise<OrderData> {
  return createOrder(symbol, 'SELL', 'LIMIT', quantity, price);
}

/**
 * Cancel an order
 * @param symbol - Trading pair
 * @param orderId - Order ID to cancel
 */
export async function cancelOrder(symbol: string, orderId: string): Promise<void> {
  await apiRequest('/account/trade', {
    method: 'POST',
    body: {
      action: 'cancel',
      symbol,
      orderId,
    },
  });
}

/**
 * Cancel all open orders for a symbol
 */
export async function cancelAllOrders(symbol: string): Promise<void> {
  const orders = await getSymbolOrders(symbol);
  
  for (const order of orders) {
    await cancelOrder(symbol, order.orderId.toString());
  }
}

// ===== ANALYSIS HELPERS =====

/**
 * Calculate price change percentage
 */
export function calculatePriceChange(currentPrice: number, previousPrice: number): number {
  return ((currentPrice - previousPrice) / previousPrice) * 100;
}

/**
 * Check if price is above a threshold
 */
export async function isPriceAbove(symbol: string, threshold: number): Promise<boolean> {
  const price = await getSymbolPrice(symbol);
  return price > threshold;
}

/**
 * Check if price is below a threshold
 */
export async function isPriceBelow(symbol: string, threshold: number): Promise<boolean> {
  const price = await getSymbolPrice(symbol);
  return price < threshold;
}

/**
 * Wait for price to reach a target
 */
export async function waitForPrice(
  symbol: string,
  targetPrice: number,
  direction: 'up' | 'down' = 'up',
  pollInterval: number = 5000
): Promise<number> {
  return new Promise((resolve) => {
    const checkPrice = async () => {
      const currentPrice = await getSymbolPrice(symbol);
      
      if (direction === 'up' && currentPrice >= targetPrice) {
        resolve(currentPrice);
      } else if (direction === 'down' && currentPrice <= targetPrice) {
        resolve(currentPrice);
      } else {
        setTimeout(checkPrice, pollInterval);
      }
    };
    
    checkPrice();
  });
}

/**
 * Get percentage difference between two prices
 */
export function getPriceDifference(priceA: number, priceB: number): number {
  return ((priceA - priceB) / priceB) * 100;
}

/**
 * Format price with appropriate decimals
 */
export function formatPrice(price: number, decimals: number = 2): string {
  return price.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
