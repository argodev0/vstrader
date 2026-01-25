# VSTrader - AI-Powered Algorithmic Trading Platform

A comprehensive trading platform with natural language strategy building, real-time market data, backtesting, and automated bot execution.

## Features

### 🎯 Dashboard (Market Pulse)
- Real-time WebSocket streams from Binance/Hyperliquid
- Top 50 gainers/losers with virtualized list rendering
- Market overview statistics
- Zustand-based state management for optimal performance

### 🤖 Natural Language Strategy Builder
- Create strategies using plain English (powered by Gemini AI)
- Automatic conversion to executable JSON strategy schemas
- Support for indicators: RSI, MACD, EMA, SMA, Bollinger Bands, ATR
- Built-in backtesting engine with vectorized calculations

### 📊 Trading Terminal
- TradingView Lightweight Charts (60fps Canvas rendering)
- Real-time orderbook visualization
- Multiple timeframes (1m to 1w)
- Trade entry interface with dry-run support

### 🚀 Bot Management
- Live and dry-run bot execution
- Shadow wallet simulation for risk-free testing
- Global kill switch for emergency stops
- Rate limit protection with exponential backoff

## Tech Stack

- **Frontend**: Next.js 16.1.x (App Router, Server Actions, React 20)
- **Styling**: Tailwind CSS 4.0 (Native CSS variables)
- **Charts**: TradingView Lightweight Charts 5.0
- **State**: Zustand 5.0
- **AI**: Google Gemini 3.0 Flash
- **Exchanges**: Binance API v3, Hyperliquid SDK v2

## Getting Started

### Prerequisites

- Node.js 24.x (LTS)
- npm or pnpm

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd vstrader

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local
```

### Configuration

Edit `.env.local` and add your API keys:

```env
# Required for strategy parsing
GEMINI_API_KEY=your_gemini_api_key

# Optional for live trading (NEVER commit real keys!)
BINANCE_API_KEY=your_binance_key
BINANCE_API_SECRET=your_binance_secret
```

### Development

```bash
# Start development server
npm run dev

# Build for production
npm run build
```

## Project Structure

```
/app
  /dashboard      # Market overview with real-time data
  /strategy       # Gemini NL strategy builder + backtester
  /terminal       # TradingView charts + live orderbook
  /bots           # Dry run and live bot management
  /api            # API routes for Gemini and exchange proxy
    /market       # Market data endpoints
    /strategy     # Strategy parsing endpoint

/lib
  /exchanges      # Binance/Hyperliquid connectors
  /engine         # Vectorized backtest logic
  /stores         # Zustand state management
```

## Safety Features

### 🔐 Security
- API keys stored in environment variables only
- Keys never logged or exposed to client
- `.gitignore` configured to exclude all secrets

### ⚡ Rate Limiting
- Automatic 429 error handling
- Exponential backoff on rate limits
- Request counting per minute

### 🛑 Kill Switch
- Instant stop for all trading bots
- Hold-to-activate safety mechanism
- Automatic dry-run mode fallback

## API Reference

### Strategy Parser

```typescript
POST /api/strategy/parse
{
  "prompt": "Buy BTC when RSI(14) < 30 and sell when RSI > 70"
}
```

### Market Data

```typescript
GET /api/market/tickers
GET /api/market/klines?symbol=BTCUSDT&interval=1h&limit=500
```

## Example Strategy Prompts

- "Buy BTC when RSI(14) drops below 30 and sell when it goes above 70"
- "Enter long when MACD crosses above signal line, exit when it crosses below"
- "Buy when price touches lower Bollinger Band and RSI < 40"
- "Use 2% stop loss and 5% take profit on all trades"

## Contributing

1. Fork the repository
2. Create a feature branch
3. Write tests for new functionality
4. Ensure all tests pass
5. Submit a pull request

## License

MIT

## Disclaimer

This software is for educational purposes only. Trading cryptocurrencies carries significant risk. Always test strategies thoroughly in dry-run mode before using real funds. The developers are not responsible for any financial losses.
