# Titanium Trading Platform v1.0.8 - Production Deployment Guide

## 🚀 Quick Start

This guide will help you deploy Titanium Trading Platform to production.

## Prerequisites

- Node.js 18.x or higher
- npm or pnpm
- Git
- A Gemini API key (for AI strategy parsing)
- (Optional) Exchange API keys for live trading

## Deployment Options

### 1. Vercel (Recommended - Easiest)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/your-repo/vstrader)

**Steps:**

1. **Fork/Clone the repository**
   ```bash
   git clone https://github.com/your-username/vstrader.git
   cd vstrader
   ```

2. **Install Vercel CLI**
   ```bash
   npm install -g vercel
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env.production
   # Edit .env.production with your values
   ```

4. **Deploy**
   ```bash
   vercel --prod
   ```

5. **Set environment variables in Vercel Dashboard**
   - Go to Project Settings → Environment Variables
   - Add `GEMINI_API_KEY` and any other required keys
   - Redeploy

### 2. Docker Deployment

**Build and run with Docker:**

```bash
# Build the image
docker build -t titanium-trading:1.0.8 .

# Run the container
docker run -d \
  -p 3000:3000 \
  -e GEMINI_API_KEY=your_key \
  -e NODE_ENV=production \
  --name titanium-trading \
  titanium-trading:1.0.8
```

**Using Docker Compose:**

```bash
docker-compose up -d
```

### 3. Traditional VPS/Server Deployment

**On Ubuntu/Debian:**

```bash
# Install Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Clone repository
git clone https://github.com/your-username/vstrader.git
cd vstrader

# Install dependencies
npm install

# Configure environment
cp .env.example .env.production
nano .env.production

# Build for production
npm run build

# Start with PM2 (process manager)
npm install -g pm2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### 4. Netlify

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Build and deploy
npm run build
netlify deploy --prod
```

## Environment Variables

### Required

```env
GEMINI_API_KEY=your_gemini_api_key
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://your-domain.com
```

### Optional (For Live Trading)

```env
BINANCE_API_KEY=your_binance_key
BINANCE_API_SECRET=your_binance_secret
HYPERLIQUID_API_KEY=your_hyperliquid_key
HYPERLIQUID_API_SECRET=your_hyperliquid_secret
```

## Post-Deployment

### 1. Verify Deployment

```bash
curl https://your-domain.com
```

### 2. Test API Endpoints

```bash
# Test market data
curl https://your-domain.com/api/market/tickers

# Test strategy parser
curl -X POST https://your-domain.com/api/strategy/parse \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Buy when RSI < 30"}'
```

### 3. Monitor Performance

- Check application logs
- Monitor API rate limits
- Set up uptime monitoring (UptimeRobot, Pingdom)
- Configure error tracking (Sentry)

## Performance Optimization

### 1. Enable Caching

```javascript
// next.config.js
module.exports = {
  headers: async () => [
    {
      source: '/api/market/:path*',
      headers: [
        {
          key: 'Cache-Control',
          value: 'public, s-maxage=10, stale-while-revalidate=59',
        },
      ],
    },
  ],
};
```

### 2. Use CDN

- Deploy static assets to CDN (Cloudflare, AWS CloudFront)
- Enable compression
- Optimize images

### 3. Database Optimization

If using persistent storage:
- Enable connection pooling
- Add indexes on frequently queried fields
- Use read replicas for analytics

## Security Checklist

- [ ] Never commit API keys to git
- [ ] Use environment variables for secrets
- [ ] Enable HTTPS (Vercel/Netlify do this automatically)
- [ ] Set up rate limiting
- [ ] Enable CORS properly
- [ ] Use secure headers (helmet.js)
- [ ] Implement API authentication
- [ ] Regular security audits
- [ ] Keep dependencies updated

## Monitoring & Logging

### Recommended Tools

1. **Application Monitoring**
   - Vercel Analytics
   - New Relic
   - DataDog

2. **Error Tracking**
   - Sentry
   - Rollbar

3. **Uptime Monitoring**
   - UptimeRobot
   - Pingdom
   - Better Uptime

## Backup Strategy

```bash
# Backup strategies and bot configurations
# Add cron job:
0 2 * * * /path/to/backup-script.sh
```

## Scaling

### Horizontal Scaling

- Use load balancer (Nginx, HAProxy)
- Deploy multiple instances
- Use Redis for session management

### Database Scaling

- Implement caching layer (Redis)
- Use read replicas
- Shard database by exchange or user

## Troubleshooting

### Build Fails

```bash
# Clear cache
rm -rf .next node_modules
npm install
npm run build
```

### WebSocket Connection Issues

- Check firewall rules
- Verify WebSocket support on hosting platform
- Use polling fallback if needed

### High Memory Usage

- Increase Node.js memory limit
  ```bash
  NODE_OPTIONS="--max-old-space-size=4096" npm start
  ```

## Support & Updates

- Check GitHub for latest releases
- Join community Discord/Slack
- Review changelog before updating

## CI/CD Pipeline

**GitHub Actions Example:**

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      - run: npm install
      - run: npm run build
      - run: npm test
      - uses: vercel/action@v1
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
```

## License & Credits

- Built with Next.js 16, React 19, and TailwindCSS 4
- Trading data from Binance & Hyperliquid
- AI powered by Google Gemini

---

**Version:** 1.0.8  
**Last Updated:** January 26, 2026  
**Status:** Production Ready ✅
