# API Error Handling & Resolution Guide

## Error Monitoring System

The application now has a **comprehensive error monitoring system** that catches and logs all API errors in development and critical errors in production.

### Key Features

1. **Network Error Interception**: All fetch requests are monitored
2. **Smart Logging**: Only logs errors in production, full logs in development
3. **Fallback Data**: UI remains functional when APIs fail
4. **Automatic Retry Logic**: Failed requests retry with exponential backoff
5. **Circuit Breaker Pattern**: Prevents cascading failures from Binance API

## Common API Errors & Solutions

### 500 Internal Server Error (API Route Failure)

**Message**: `API Error: 500 Internal Server Error`

**Causes**:
- Binance API credentials not configured (missing `BINANCE_API_KEY` or `BINANCE_API_SECRET`)
- Binance API is temporarily down
- Network timeout while calling Binance
- Request rate limit exceeded

**Solutions**:
1. **Check Environment Variables**:
   ```bash
   # Verify .env.local has these set
   BINANCE_API_KEY=your_key_here
   BINANCE_API_SECRET=your_secret_here
   ```

2. **Check Binance API Status**: Visit https://status.binance.com

3. **Monitor Error Logs**:
   - Check browser console (F12 → Console tab)
   - Look for `[ErrorMonitor]` prefixed messages
   - Check `[API]` prefixed messages in server logs

4. **Manual Test API Endpoints**:
   ```bash
   # Test market data
   curl http://localhost:3000/api/market/tickers
   
   # Test account balance (requires auth)
   curl http://localhost:3000/api/account/balance
   ```

### 401 Authentication Error

**Message**: `Authentication failed - Invalid API key or secret`

**Causes**:
- API key/secret mismatch
- API credentials are invalid or revoked
- Binance account permissions are insufficient

**Solutions**:
1. Regenerate API key in Binance account settings
2. Verify the key has "Spot Trading" permissions
3. Update `.env.local` with new credentials
4. Restart the dev server

### 503 Service Unavailable (Circuit Breaker)

**Message**: `Service temporarily unavailable`

**Causes**:
- Too many consecutive API failures (>5)
- Circuit breaker is protecting the system from cascading failures

**Solutions**:
1. Wait 1 minute for automatic circuit breaker reset
2. Check Binance API status
3. Restart the application if circuit breaker doesn't reset

### 504 Request Timeout

**Message**: `Request timeout - Binance API request exceeded timeout limit`

**Causes**:
- Network is slow
- Binance API is responding slowly
- Request took longer than 10 seconds

**Solutions**:
1. Check your internet connection
2. Wait and retry automatically (hook handles this)
3. Check Binance API status for degradation

## Fallback Data System

When APIs fail, the application automatically uses **fallback/mock data** to keep the UI functional:

- **Market Data**: Sample BTC, ETH, BNB, XRP, ADA prices
- **Account Balance**: Mock LDBNB and USDT balances
- **Orders**: Empty orders list
- **Klines**: Sample candlestick data

**Visual Indicator**: Look for `_isFallback: true` flag in API responses when viewing devtools.

### Using Fallback Data Hook

```typescript
import { useSafeApi } from '@/lib/hooks/useSafeApi';

function MyComponent() {
  const { data, error, isLoading, isFallback, retry } = useSafeApi(
    '/api/market/tickers',
    'market/tickers',
    { useFallback: true, retries: 3 }
  );

  if (isLoading) return <div>Loading...</div>;
  
  if (isFallback) {
    return <div style={{opacity: 0.7}}>Using fallback data...</div>;
  }

  if (error) return <div>Error: {error.message}</div>;

  return <div>{/* Use data */}</div>;
}
```

## Enhanced Error Logging

### Server-Side Errors (API Routes)

Format: `[API] {endpoint} {result}: { message, stack, context, timestamp }`

**Example**:
```
[API] Balance fetch failed: { 
  message: "401 Unauthorized",
  stack: "...",
  timestamp: "2025-01-25T10:30:45.123Z"
}
```

### Client-Side Network Errors

Format: `[ErrorMonitor] networkError: API Error: {status} {statusText}`

## Production vs Development

### Development Mode
- All errors logged to console
- Full error stack traces available
- Fallback data disabled for testing
- Network interception shows all requests

### Production Mode
- Only critical errors logged
- Errors stored in localStorage (if space available)
- Fallback data enabled automatically
- Error log accessible via: `errorMonitor.getErrorLog()`

## Debugging Steps

### Step 1: Check Browser Console
```javascript
// Check error log (paste in console)
JSON.stringify(errorMonitor.getErrorLog(), null, 2)
```

### Step 2: Check Network Tab
1. Open DevTools (F12)
2. Go to Network tab
3. Filter by XHR/Fetch
4. Look for failed requests to `/api/*`
5. Click request → Response tab for error details

### Step 3: Check Server Logs
```bash
# If running with npm run dev
# Look for [API] or [ErrorMonitor] messages

# Or check PM2 logs if running with PM2
pm2 logs vstrader
```

### Step 4: Test API Directly
```bash
# Test with curl
curl -v http://localhost:3000/api/market/tickers

# Test with authentication
curl -v \
  -H "Content-Type: application/json" \
  http://localhost:3000/api/account/balance
```

## Error Monitor API

```typescript
// Import the error monitor
import { errorMonitor } from '@/lib/monitoring/error-monitor';

// Get all logged errors
const errors = errorMonitor.getErrorLog();

// Clear error log
errorMonitor.clearErrorLog();

// Format: ErrorLogEntry[]
// Each entry has: { type, message, timestamp, context, stack }
```

## Preventing 500 Errors

1. **Verify Environment Variables**:
   ```bash
   echo $BINANCE_API_KEY
   echo $BINANCE_API_SECRET
   ```

2. **Test Binance API Connectivity**:
   ```bash
   curl https://api.binance.com/api/v3/ping
   ```

3. **Monitor Request/Response**:
   - Enable verbose logging in binance-signed.ts
   - Add request/response logging to API routes

4. **Implement Rate Limiting**:
   - Binance has request limits
   - Spread requests across multiple seconds
   - Use caching where possible

5. **Use Circuit Breaker**:
   - Already implemented in binance-signed.ts
   - Opens after 5 consecutive failures
   - Resets after 1 minute of no failures

## Related Files

- **Error Monitor**: `lib/monitoring/error-monitor.ts`
- **Binance Integration**: `lib/exchanges/binance-signed.ts`
- **API Routes**: `app/api/**/*.ts`
- **Fallback Data**: `lib/stores/fallback-data.ts`
- **Safe API Hook**: `lib/hooks/useSafeApi.ts`
- **Error Boundary**: `components/ErrorBoundary.tsx`

## Quick Reference

| Error | Status | Cause | Action |
|-------|--------|-------|--------|
| 400 Bad Request | 400 | Missing credentials | Check env vars |
| 401 Unauthorized | 401 | Invalid credentials | Regenerate API key |
| 429 Too Many Requests | 429 | Rate limited | Wait and retry |
| 500 Internal Error | 500 | Server error | Check API status |
| 503 Service Down | 503 | Circuit breaker open | Wait 1 minute |
| 504 Timeout | 504 | Request too slow | Check network |
| Network Error | N/A | Connection failed | Check internet |

## Monitoring in Production

```typescript
// Access error log in production
const errors = errorMonitor.getErrorLog();
const recentErrors = errors.slice(-10); // Last 10 errors

// Send to logging service
fetch('/api/logs', { 
  method: 'POST', 
  body: JSON.stringify(recentErrors) 
});
```
