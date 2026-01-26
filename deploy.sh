#!/bin/bash
#
# Titanium Trading Platform v1.0.8
# Production Deployment Script
#
# Usage: ./deploy.sh

set -e

echo "🚀 Titanium Trading Platform - Production Deployment"
echo "=================================================="
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check Node.js version
echo -e "${BLUE}→ Checking Node.js version...${NC}"
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}✗ Node.js 18+ required. Current: $(node -v)${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Node.js version OK${NC}"
echo ""

# Check if .env exists
echo -e "${BLUE}→ Checking environment configuration...${NC}"
if [ ! -f .env.local ] && [ ! -f .env.production ]; then
    echo -e "${RED}✗ No .env.local or .env.production found${NC}"
    echo "  Create one from .env.example and add your GEMINI_API_KEY"
    exit 1
fi
echo -e "${GREEN}✓ Environment configured${NC}"
echo ""

# Install dependencies
echo -e "${BLUE}→ Installing dependencies...${NC}"
npm install
echo -e "${GREEN}✓ Dependencies installed${NC}"
echo ""

# Run TypeScript check
echo -e "${BLUE}→ Running type check...${NC}"
npm run type-check || {
    echo -e "${RED}✗ TypeScript errors found${NC}"
    exit 1
}
echo -e "${GREEN}✓ Type check passed${NC}"
echo ""

# Build for production
echo -e "${BLUE}→ Building for production...${NC}"
npm run build || {
    echo -e "${RED}✗ Build failed${NC}"
    exit 1
}
echo -e "${GREEN}✓ Build successful${NC}"
echo ""

# Ask about starting server
echo -e "${BLUE}→ Start production server now? (y/n)${NC}"
read -r START_SERVER

if [ "$START_SERVER" = "y" ]; then
    echo ""
    echo -e "${BLUE}→ Starting production server...${NC}"
    PORT=${PORT:-3000}
    echo "  Server will run on http://localhost:$PORT"
    echo "  Press Ctrl+C to stop"
    echo ""
    npm start
else
    echo ""
    echo -e "${GREEN}✓ Deployment complete!${NC}"
    echo ""
    echo "To start the server, run:"
    echo "  npm start"
    echo ""
    echo "Or with PM2:"
    echo "  pm2 start ecosystem.config.js"
    echo "  pm2 save"
fi
