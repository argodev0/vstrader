import crypto from 'crypto';

const BINANCE_REST_URL = 'https://api.binance.com';
const BINANCE_FUTURES_REST_URL = 'https://fapi.binance.com';

// Fault tolerance configuration
const REQUEST_TIMEOUT = 10000; // 10 seconds
const MAX_RETRIES = 3;
const RETRY_DELAY_BASE = 1000; // 1 second base delay

// Circuit breaker state
interface CircuitBreakerState {
  failures: number;
  lastFailure: number;
  isOpen: boolean;
}

const circuitBreaker: CircuitBreakerState = {
  failures: 0,
  lastFailure: 0,
  isOpen: false,
};

const CIRCUIT_BREAKER_THRESHOLD = 5; // Open after 5 consecutive failures
const CIRCUIT_BREAKER_RESET_TIME = 60000; // Reset after 1 minute

/**
 * Fetch with timeout wrapper
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeout: number = REQUEST_TIMEOUT
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Sleep utility for retry delays
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Check if circuit breaker should allow requests
 */
function checkCircuitBreaker(): void {
  if (circuitBreaker.isOpen) {
    const timeSinceLastFailure = Date.now() - circuitBreaker.lastFailure;
    if (timeSinceLastFailure >= CIRCUIT_BREAKER_RESET_TIME) {
      // Reset circuit breaker
      circuitBreaker.failures = 0;
      circuitBreaker.isOpen = false;
      console.log('[Circuit Breaker] Reset - allowing requests');
    } else {
      throw new Error('Circuit breaker is open - too many recent failures. Retry in ' + 
        Math.ceil((CIRCUIT_BREAKER_RESET_TIME - timeSinceLastFailure) / 1000) + ' seconds');
    }
  }
}

/**
 * Record circuit breaker result
 */
function recordCircuitBreakerResult(success: boolean): void {
  if (success) {
    circuitBreaker.failures = 0;
  } else {
    circuitBreaker.failures++;
    circuitBreaker.lastFailure = Date.now();
    if (circuitBreaker.failures >= CIRCUIT_BREAKER_THRESHOLD) {
      circuitBreaker.isOpen = true;
      console.warn('[Circuit Breaker] OPEN - Too many failures');
    }
  }
}

interface SignedRequestConfig {
  apiKey: string;
  apiSecret: string;
  params?: Record<string, any>;
}

/**
 * Generate signature for Binance API signed requests
 */
function generateSignature(queryString: string, apiSecret: string): string {
  return crypto
    .createHmac('sha256', apiSecret)
    .update(queryString)
    .digest('hex');
}

/**
 * Build query string from params
 */
function buildQueryString(params: Record<string, any>): string {
  return Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&');
}

/**
 * Make a signed request to Binance API with retry logic and fault tolerance
 */
export async function makeBinanceSignedRequest(
  endpoint: string,
  config: SignedRequestConfig,
  isFutures = false
): Promise<any> {
  // Check circuit breaker first
  checkCircuitBreaker();

  const { apiKey, apiSecret, params = {} } = config;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      // Add timestamp for each attempt (must be fresh)
      const timestamp = Date.now();
      const fullParams = {
        ...params,
        timestamp,
      };

      // Build query string and generate signature
      const queryString = buildQueryString(fullParams);
      const signature = generateSignature(queryString, apiSecret);
      
      // Build final URL
      const baseUrl = isFutures ? BINANCE_FUTURES_REST_URL : BINANCE_REST_URL;
      const url = `${baseUrl}${endpoint}?${queryString}&signature=${signature}`;

      // Make request with auth header and timeout
      const response = await fetchWithTimeout(url, {
        method: 'GET',
        headers: {
          'X-MBX-APIKEY': apiKey,
        },
      });

      if (!response.ok) {
        const errorData = await response.text();
        const error = new Error(`Binance API error (${response.status}): ${errorData}`);
        
        // Don't retry on authentication errors
        if (response.status === 401 || response.status === 403) {
          recordCircuitBreakerResult(false);
          throw error;
        }
        
        // Retry on server errors or rate limits
        if (response.status >= 500 || response.status === 429) {
          lastError = error;
          console.warn(`[Binance API] Attempt ${attempt}/${MAX_RETRIES} failed:`, errorData);
          
          if (attempt < MAX_RETRIES) {
            const delay = RETRY_DELAY_BASE * Math.pow(2, attempt - 1);
            await sleep(delay);
            continue;
          }
        }
        
        throw error;
      }

      // Success - record and return
      recordCircuitBreakerResult(true);
      return response.json();

    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      // Handle abort (timeout)
      if (lastError.name === 'AbortError') {
        lastError = new Error(`Request timeout after ${REQUEST_TIMEOUT}ms`);
        console.warn(`[Binance API] Attempt ${attempt}/${MAX_RETRIES} timed out`);
      }
      
      // Handle network errors
      if (lastError.message.includes('fetch') || lastError.message.includes('network')) {
        console.warn(`[Binance API] Attempt ${attempt}/${MAX_RETRIES} network error:`, lastError.message);
      }

      // If circuit breaker error, don't retry
      if (lastError.message.includes('Circuit breaker')) {
        throw lastError;
      }

      // If last attempt, record failure and throw
      if (attempt === MAX_RETRIES) {
        recordCircuitBreakerResult(false);
        throw lastError;
      }

      // Wait before retry with exponential backoff
      const delay = RETRY_DELAY_BASE * Math.pow(2, attempt - 1);
      await sleep(delay);
    }
  }

  // Should not reach here, but just in case
  recordCircuitBreakerResult(false);
  throw lastError || new Error('Unknown error after retries');
}

/**
 * Get account balance from Binance
 */
export async function getBinanceBalance(
  apiKey: string,
  apiSecret: string
): Promise<any> {
  return makeBinanceSignedRequest(
    '/api/v3/account',
    { apiKey, apiSecret }
  );
}

/**
 * Get account balance from Binance Futures
 */
export async function getBinanceFuturesBalance(
  apiKey: string,
  apiSecret: string
): Promise<any> {
  return makeBinanceSignedRequest(
    '/fapi/v2/account',
    { apiKey, apiSecret },
    true
  );
}

/**
 * Get open orders
 */
export async function getBinanceOpenOrders(
  apiKey: string,
  apiSecret: string,
  symbol?: string
): Promise<any> {
  return makeBinanceSignedRequest(
    '/api/v3/openOrders',
    { apiKey, apiSecret, params: symbol ? { symbol } : {} }
  );
}

/**
 * Get order history
 */
export async function getBinanceOrderHistory(
  apiKey: string,
  apiSecret: string,
  symbol: string,
  limit = 500
): Promise<any> {
  return makeBinanceSignedRequest(
    '/api/v3/allOrders',
    { apiKey, apiSecret, params: { symbol, limit } }
  );
}

/**
 * Get trades
 */
export async function getBinanceTrades(
  apiKey: string,
  apiSecret: string,
  symbol: string,
  limit = 500
): Promise<any> {
  return makeBinanceSignedRequest(
    '/api/v3/myTrades',
    { apiKey, apiSecret, params: { symbol, limit } }
  );
}

/**
 * Create a new order
 */
export async function createBinanceOrder(
  apiKey: string,
  apiSecret: string,
  order: {
    symbol: string;
    side: 'BUY' | 'SELL';
    type: string;
    quantity: number;
    price?: number;
  }
): Promise<any> {
  return makeBinanceSignedRequest(
    '/api/v3/order',
    { 
      apiKey, 
      apiSecret, 
      params: {
        symbol: order.symbol,
        side: order.side,
        type: order.type,
        quantity: order.quantity,
        price: order.price,
      }
    }
  );
}

/**
 * Cancel an order
 */
export async function cancelBinanceOrder(
  apiKey: string,
  apiSecret: string,
  symbol: string,
  orderId?: string,
  origClientOrderId?: string
): Promise<any> {
  const params: Record<string, any> = { symbol };
  if (orderId) params.orderId = orderId;
  if (origClientOrderId) params.origClientOrderId = origClientOrderId;

  return makeBinanceSignedRequest(
    '/api/v3/order',
    { apiKey, apiSecret, params },
    false
  );
}
