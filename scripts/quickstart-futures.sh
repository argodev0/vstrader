#!/bin/bash

# Quick Start Script for Binance Futures Integration
# This script demonstrates how to use the new futures features

echo "🚀 VSTrader - Binance Futures Quick Start"
echo "=========================================="
echo ""

# Check if server is running
if ! curl -s http://localhost:3001 > /dev/null 2>&1; then
    echo "⚠️  Server is not running on port 3001"
    echo "   Starting development server..."
    echo ""
    cd "$(dirname "$0")/.."
    npm run dev &
    SERVER_PID=$!
    echo "   Waiting for server to start..."
    sleep 8
else
    echo "✓ Server is already running on http://localhost:3001"
fi

echo ""
echo "📊 Testing API Endpoints..."
echo ""

# Test 1: Futures Pairs
echo "1️⃣  Fetching all Binance futures pairs..."
PAIRS_RESPONSE=$(curl -s http://localhost:3001/api/market/futures-pairs)
PAIRS_COUNT=$(echo "$PAIRS_RESPONSE" | grep -o '"count":[0-9]*' | cut -d':' -f2)
echo "   ✓ Found $PAIRS_COUNT perpetual futures contracts"
echo ""

# Test 2: Download Sample Data
echo "2️⃣  Downloading 1 month of 5-minute data for BTCUSDT..."
HISTORY_RESPONSE=$(curl -s "http://localhost:3001/api/market/futures-history?symbol=BTCUSDT&months=1")
CANDLES_COUNT=$(echo "$HISTORY_RESPONSE" | grep -o '"count":[0-9]*' | cut -d':' -f2)
echo "   ✓ Downloaded $CANDLES_COUNT candles"
echo ""

# Test 3: Balance Check
echo "3️⃣  Checking futures balance..."
BALANCE_RESPONSE=$(curl -s "http://localhost:3001/api/account/balance?type=futures")
if echo "$BALANCE_RESPONSE" | grep -q '"success":true'; then
    echo "   ✓ Balance fetched successfully"
elif echo "$BALANCE_RESPONSE" | grep -q "Authentication failed"; then
    echo "   ⚠️  Authentication failed - Check API keys in .env file"
    echo "      Note: Futures balance requires futures trading permissions"
else
    echo "   ⚠️  Unable to fetch balance"
fi
echo ""

echo "=========================================="
echo "✅ Quick Start Complete!"
echo ""
echo "🌐 Access the application:"
echo "   Main Dashboard:    http://localhost:3001/dashboard"
echo "   Futures Trading:   http://localhost:3001/futures"
echo "   Market Terminal:   http://localhost:3001/terminal"
echo ""
echo "📚 Documentation:"
echo "   Implementation Guide:  FUTURES_IMPLEMENTATION.md"
echo "   API Integration:       BINANCE_API_INTEGRATION.md"
echo "   Quick Start:           QUICKSTART.md"
echo ""
echo "🧪 Test the APIs:"
echo "   node scripts/test-futures-api.js"
echo ""
echo "Happy Trading! 🚀"
