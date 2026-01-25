## Binance API Integration - Fetch Balance and Market Data

This document describes the API endpoints for fetching actual balance and market data from Binance.

### Prerequisites

1. **Binance API Credentials**: Obtain your API key and secret from [Binance API Management](https://www.binance.com/en/account/api-management)
2. **Environment Configuration**: Set the following in `.env.local`:

```bash
BINANCE_API_KEY=your_api_key_here
BINANCE_API_SECRET=your_api_secret_here
ENABLE_LIVE_TRADING=false  # Set to true only for live trading
ENABLE_TESTNET=true  # Use testnet for testing
```

### API Endpoints

#### 1. Get Account Balance
**Endpoint**: `GET /api/account/balance`

**Description**: Fetches your Binance account balance across all assets.

**Example Request**:
```bash
curl -X GET http://localhost:3000/api/account/balance
```

**Example Response**:
```json
{
  "success": true,
  "makerCommission": 10,
  "takerCommission": 10,
  "buyerCommission": 0,
  "sellerCommission": 0,
  "canTrade": true,
  "canWithdraw": true,
  "canDeposit": true,
  "updateTime": 1704067200000,
  "balances": [
    {
      "asset": "USDT",
      "free": 5000.50,
      "locked": 100.00,
      "total": 5100.50
    },
    {
      "asset": "BTC",
      "free": 0.05,
      "locked": 0,
      "total": 0.05
    },
    {
      "asset": "ETH",
      "free": 1.25,
      "locked": 0.5,
      "total": 1.75
    }
  ],
  "timestamp": 1704067200000
}
```

#### 2. Get Market Data
**Endpoint**: `GET /api/market/data`

**Query Parameters**:
- `symbol` (optional): Specific symbol (e.g., "BTCUSDT") - if not provided, returns top 20 by volume
- `limit` (optional): Number of results to return (default: 20)

**Description**: Fetches 24-hour market ticker data.

**Example Requests**:
```bash
# Get specific symbol
curl -X GET http://localhost:3000/api/market/data?symbol=BTCUSDT

# Get top 50 symbols by volume
curl -X GET http://localhost:3000/api/market/data?limit=50
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "symbol": "BTCUSDT",
    "priceChange": 2500.50,
    "priceChangePercent": 5.25,
    "weightedAvgPrice": 47823.45,
    "prevClosePrice": 47123.00,
    "lastPrice": 47623.50,
    "lastQty": 0.001,
    "bidPrice": 47623.45,
    "bidQty": 0.5,
    "askPrice": 47623.55,
    "askQty": 0.5,
    "openPrice": 47123.00,
    "highPrice": 48500.00,
    "lowPrice": 46800.00,
    "volume": 125.5,
    "quoteVolume": 6012345.50,
    "openTime": 1704067200000,
    "closeTime": 1704153600000,
    "firstId": 1000000,
    "lastId": 2000000,
    "count": 1000000
  },
  "timestamp": 1704067200000
}
```

#### 3. Get Open Orders
**Endpoint**: `GET /api/account/orders`

**Query Parameters**:
- `symbol` (optional): Filter by specific symbol

**Description**: Fetches all open orders on your account.

**Example Requests**:
```bash
# Get all open orders
curl -X GET http://localhost:3000/api/account/orders

# Get open orders for BTCUSDT
curl -X GET http://localhost:3000/api/account/orders?symbol=BTCUSDT
```

**Example Response**:
```json
{
  "success": true,
  "symbol": "ALL",
  "count": 2,
  "orders": [
    {
      "orderId": 123456789,
      "clientOrderId": "web_7d7fda1e8e1a4e9b8c6f5e4d",
      "symbol": "BTCUSDT",
      "side": "BUY",
      "type": "LIMIT",
      "timeInForce": "GTC",
      "price": 45000.00,
      "origQty": 0.01,
      "executedQty": 0,
      "cumulativeQuoteQty": 0,
      "status": "NEW",
      "time": 1704067200000,
      "updateTime": 1704067200000,
      "fills": []
    }
  ],
  "timestamp": 1704067200000
}
```

#### 4. Create Order
**Endpoint**: `POST /api/account/trade`

**Request Body**:
```json
{
  "action": "create",
  "symbol": "BTCUSDT",
  "side": "BUY",
  "type": "LIMIT",
  "quantity": 0.01,
  "price": 45000.00
}
```

**Description**: Creates a new order on Binance. Requires `ENABLE_LIVE_TRADING=true`.

**Example Request**:
```bash
curl -X POST http://localhost:3000/api/account/trade \
  -H "Content-Type: application/json" \
  -d '{
    "action": "create",
    "symbol": "BTCUSDT",
    "side": "BUY",
    "type": "LIMIT",
    "quantity": 0.01,
    "price": 45000.00
  }'
```

**Example Response**:
```json
{
  "success": true,
  "message": "Order created successfully",
  "order": {
    "orderId": 123456789,
    "clientOrderId": "web_7d7fda1e8e1a4e9b8c6f5e4d",
    "transactTime": 1704067200000,
    "symbol": "BTCUSDT",
    "side": "BUY",
    "type": "LIMIT",
    "timeInForce": "GTC",
    "origQty": 0.01,
    "price": 45000.00,
    "executedQty": 0,
    "cumulativeQuoteQty": 0,
    "status": "NEW",
    "fills": []
  },
  "timestamp": 1704067200000
}
```

#### 5. Cancel Order
**Endpoint**: `POST /api/account/trade`

**Request Body**:
```json
{
  "action": "cancel",
  "symbol": "BTCUSDT",
  "orderId": "123456789"
}
```

**Alternative using clientOrderId**:
```json
{
  "action": "cancel",
  "symbol": "BTCUSDT",
  "clientOrderId": "web_7d7fda1e8e1a4e9b8c6f5e4d"
}
```

**Description**: Cancels an existing order. Requires `ENABLE_LIVE_TRADING=true`.

**Example Request**:
```bash
curl -X POST http://localhost:3000/api/account/trade \
  -H "Content-Type: application/json" \
  -d '{
    "action": "cancel",
    "symbol": "BTCUSDT",
    "orderId": "123456789"
  }'
```

### JavaScript/TypeScript Usage Examples

#### Fetch Balance with React Hook
```typescript
import { useEffect, useState } from 'react';

interface Balance {
  asset: string;
  free: number;
  locked: number;
  total: number;
}

export function BalanceDisplay() {
  const [balances, setBalances] = useState<Balance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBalances = async () => {
      try {
        const response = await fetch('/api/account/balance');
        const data = await response.json();
        
        if (data.success) {
          setBalances(data.balances);
        } else {
          setError(data.error || 'Failed to fetch balance');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    fetchBalances();
  }, []);

  if (loading) return <div>Loading balances...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      <h2>Account Balance</h2>
      <table>
        <thead>
          <tr>
            <th>Asset</th>
            <th>Free</th>
            <th>Locked</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {balances.map((balance) => (
            <tr key={balance.asset}>
              <td>{balance.asset}</td>
              <td>{balance.free.toFixed(8)}</td>
              <td>{balance.locked.toFixed(8)}</td>
              <td>{balance.total.toFixed(8)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

#### Fetch Market Data
```typescript
interface MarketData {
  symbol: string;
  lastPrice: number;
  priceChangePercent: number;
  highPrice: number;
  lowPrice: number;
  volume: number;
}

export async function fetchMarketData(symbol?: string): Promise<MarketData[]> {
  const url = symbol 
    ? `/api/market/data?symbol=${symbol}`
    : '/api/market/data?limit=20';
  
  const response = await fetch(url);
  const data = await response.json();
  
  if (data.success) {
    return Array.isArray(data.data) ? data.data : [data.data];
  }
  
  throw new Error(data.error || 'Failed to fetch market data');
}
```

#### Create Order
```typescript
export async function createTradeOrder(
  symbol: string,
  side: 'BUY' | 'SELL',
  quantity: number,
  price?: number
) {
  const response = await fetch('/api/account/trade', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'create',
      symbol,
      side,
      type: price ? 'LIMIT' : 'MARKET',
      quantity,
      price,
    }),
  });

  const data = await response.json();
  
  if (data.success) {
    return data.order;
  }
  
  throw new Error(data.message || 'Failed to create order');
}
```

### Error Handling

All endpoints return error responses in the following format:

```json
{
  "error": "Error type",
  "message": "Detailed error message"
}
```

**Common Error Codes**:
- `400`: Missing required fields or invalid parameters
- `401`: Authentication failed (invalid API key/secret)
- `403`: Live trading is disabled
- `500`: Server error or Binance API error

### Security Best Practices

1. **Never commit API keys** to version control
2. **Use environment variables** to store credentials
3. **Enable IP whitelisting** in Binance API settings
4. **Disable unnecessary permissions** (e.g., only enable withdraw if needed)
5. **Use testnet first** (`ENABLE_TESTNET=true`)
6. **Keep API keys rotated** regularly
7. **Monitor API usage** in Binance API Management

### Testing with Testnet

To test without using real funds:

```bash
# In .env.local
ENABLE_TESTNET=true
BINANCE_API_KEY=testnet_key
BINANCE_API_SECRET=testnet_secret
```

Use testnet endpoints:
- Spot Trading: https://testnet.binance.vision
- Futures Trading: https://testnet.binancefutures.com

### Troubleshooting

**Issue**: `"Binance API credentials not configured"`
- **Solution**: Ensure `BINANCE_API_KEY` and `BINANCE_API_SECRET` are set in `.env.local`

**Issue**: `"Authentication failed"`
- **Solution**: Verify your API key and secret are correct, and check Binance API Management for restrictions

**Issue**: `"Live trading is disabled"`
- **Solution**: Set `ENABLE_LIVE_TRADING=true` in `.env.local` to enable order creation

**Issue**: `"Insufficient balance"`
- **Solution**: Check your account balance using `/api/account/balance`

### Additional Resources

- [Binance REST API Documentation](https://binance-docs.github.io/apidocs/)
- [Binance API Rate Limits](https://binance-docs.github.io/apidocs/#limits)
- [Binance Order Types](https://binance-docs.github.io/apidocs/#new-order-trade)
