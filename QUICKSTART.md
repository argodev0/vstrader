# Quick Start Guide - Binance API Integration

## Setup Instructions

### 1. Get Your Binance API Keys

1. Log in to [Binance Account](https://www.binance.com/en/account)
2. Go to **API Management** (https://www.binance.com/en/account/api-management)
3. Click **Create API** and name it "vstrader"
4. Select the following permissions:
   - ✅ Read (for balance/orders)
   - ✅ Trade (for creating/canceling orders)
   - ❌ Withdraw (only if needed)

5. Copy your **API Key** and **Secret Key**

### 2. Configure Environment Variables

Create or edit `.env.local` in the project root:

```bash
# Binance API Credentials
BINANCE_API_KEY=your_api_key_here
BINANCE_API_SECRET=your_api_secret_here

# Feature Flags
ENABLE_LIVE_TRADING=false  # Set to true for live trading
ENABLE_TESTNET=true        # Use testnet for testing first
```

⚠️ **Important**: Never commit `.env.local` to version control!

### 3. Start Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## Testing the APIs

### Get Your Balance

```bash
curl http://localhost:3000/api/account/balance
```

### Get Market Data

```bash
# Specific symbol
curl "http://localhost:3000/api/market/data?symbol=BTCUSDT"

# Top 20 symbols by volume
curl "http://localhost:3000/api/market/data"
```

### Check Open Orders

```bash
curl http://localhost:3000/api/account/orders
```

## Usage Examples

### In React Components

```typescript
import { getAccountBalance, getSymbolPrice, buyLimit } from '@/lib/exchanges/binance-utils';

export function Dashboard() {
  useEffect(() => {
    // Fetch balance
    const fetchBalance = async () => {
      const account = await getAccountBalance();
      console.log('Balances:', account.balances);
    };
    
    fetchBalance();
  }, []);

  const handleBuyBTC = async () => {
    try {
      // Buy 0.01 BTC at 45000 USDT
      const order = await buyLimit('BTCUSDT', 0.01, 45000);
      console.log('Order created:', order.orderId);
    } catch (error) {
      console.error('Order failed:', error);
    }
  };

  return <button onClick={handleBuyBTC}>Buy 0.01 BTC</button>;
}
```

### Fetch Market Data

```typescript
import { getTopMarketData, getSymbolMarketData } from '@/lib/exchanges/binance-utils';

// Get top 50 cryptocurrencies by volume
const topSymbols = await getTopMarketData(50);

topSymbols.forEach(market => {
  console.log(`${market.symbol}: $${market.lastPrice} (${market.priceChangePercent}%)`);
});
```

### Monitor Price

```typescript
import { waitForPrice, getSymbolPrice } from '@/lib/exchanges/binance-utils';

// Wait for BTC to reach $50,000
const finalPrice = await waitForPrice('BTCUSDT', 50000, 'up');
console.log(`BTC reached $${finalPrice}!`);
```

## API Endpoints Available

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/account/balance` | GET | Get account balance across all assets |
| `/api/market/data` | GET | Get 24h market ticker data |
| `/api/account/orders` | GET | Get all open orders |
| `/api/account/trade` | POST | Create or cancel orders |

## Common Issues

### "Binance API credentials not configured"
- Check `.env.local` has `BINANCE_API_KEY` and `BINANCE_API_SECRET`
- Restart dev server after changing env variables

### "Authentication failed"
- Verify API key and secret are correct
- Check Binance API Management for IP whitelist restrictions
- Ensure API has proper permissions enabled

### "Live trading is disabled"
- Set `ENABLE_LIVE_TRADING=true` in `.env.local` to enable trading
- Default is false for safety

## Using Testnet (Recommended First)

Test without real money using Binance testnet:

1. Create testnet account at https://testnet.binance.vision
2. Get testnet API keys
3. Add to `.env.local`:
   ```bash
   BINANCE_API_KEY=testnet_key
   BINANCE_API_SECRET=testnet_secret
   ENABLE_TESTNET=true
   ```

## Important Security Notes

1. **Never share** your API secret
2. **IP Whitelist** your server IP in Binance API settings
3. **Limit Permissions** - only enable what you need
4. **Use Environment Variables** - never hardcode credentials
5. **Test First** - use testnet before live trading
6. **Monitor Usage** - check Binance for suspicious activity
7. **Rotate Keys** - regularly update your API keys

## Next Steps

1. ✅ Configure API credentials
2. ✅ Test with `npm run dev`
3. ✅ Fetch your balance via API
4. ✅ Check market data
5. ✅ Test order creation on testnet
6. ✅ Enable live trading when ready

## More Information

- [Full API Documentation](./BINANCE_API.md)
- [Binance API Docs](https://binance-docs.github.io/apidocs/)
- [React Hook Examples](./lib/exchanges/binance-utils.ts)
