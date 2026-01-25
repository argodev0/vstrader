#!/bin/bash

# Binance API Integration Test Suite
# Tests all endpoints and validates data flow

set -e

echo "════════════════════════════════════════════════════════════════"
echo "BINANCE API INTEGRATION TEST SUITE"
echo "════════════════════════════════════════════════════════════════"
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
API_BASE="http://localhost:3000/api"
PASS_COUNT=0
FAIL_COUNT=0

# Test function
test_endpoint() {
    local name=$1
    local endpoint=$2
    local expected_code=$3
    local description=$4

    echo -n "Testing: $name... "
    
    # Capture output to temp file to avoid pipe issues
    tmpfile=$(mktemp)
    curl -s -w "\n%{http_code}" "$API_BASE$endpoint" > "$tmpfile" 2>&1
    http_code=$(tail -n1 "$tmpfile")
    body=$(head -n-1 "$tmpfile")
    rm -f "$tmpfile"
    
    if [[ "$http_code" == "$expected_code" ]]; then
        echo -e "${GREEN}✓ PASS${NC} (HTTP $http_code)"
        ((PASS_COUNT++))
        
        # Show data preview if successful
        if [[ "$expected_code" == "200" ]] && [[ ! -z "$body" ]]; then
            echo "  └─ Data: $(echo "$body" | jq -c 'if type == "array" then "Array with " + (length | tostring) + " items" elif .tickers then "Tickers: " + (.tickers | length | tostring) + " pairs" elif .klines then "Klines: " + (.klines | length | tostring) + " candles" elif .error then .error else "Success" end' 2>/dev/null || echo 'JSON response')"
        fi
    else
        echo -e "${RED}✗ FAIL${NC} (Expected $expected_code, got $http_code)"
        ((FAIL_COUNT++))
        
        # Show error details
        if [[ ! -z "$body" ]]; then
            error=$(echo "$body" | jq -r '.error // .message // .' 2>/dev/null)
            echo "  └─ Error: $error"
        fi
    fi
    echo ""
}

# ═══════════════════════════════════════════════════════════════════════════════
echo "📊 PUBLIC MARKET DATA TESTS (No Authentication Required)"
echo "───────────────────────────────────────────────────────────────────────────"
echo ""

test_endpoint \
    "Market Klines (1h)" \
    "/market/klines?symbol=BTCUSDT&interval=1h&limit=10" \
    "200" \
    "Fetch 10 candlesticks for BTCUSDT"

test_endpoint \
    "Market Klines (15m)" \
    "/market/klines?symbol=ETHUSDT&interval=15m&limit=5" \
    "200" \
    "Fetch 5 candlesticks for ETHUSDT"

test_endpoint \
    "Market Tickers (24h)" \
    "/market/tickers" \
    "200" \
    "Fetch all USDT pairs with 24h stats"

test_endpoint \
    "Market Ticker Single" \
    "/market/tickers" \
    "200" \
    "Verify ticker includes BTCUSDT"

# ═══════════════════════════════════════════════════════════════════════════════
echo ""
echo "🔐 PRIVATE ACCOUNT DATA TESTS (Requires Valid API Keys)"
echo "───────────────────────────────────────────────────────────────────────────"
echo ""

test_endpoint \
    "Account Balance (Spot)" \
    "/account/balance?type=spot" \
    "200" \
    "Fetch spot wallet balance"

test_endpoint \
    "Account Balance (Futures)" \
    "/account/balance?type=futures" \
    "200" \
    "Fetch futures wallet balance"

# ═══════════════════════════════════════════════════════════════════════════════
echo ""
echo "📋 TRADING OPERATIONS TESTS"
echo "───────────────────────────────────────────────────────────────────────────"
echo ""

test_endpoint \
    "Trade Orders (Placeholder)" \
    "/account/orders" \
    "404" \
    "Check if orders endpoint exists (404 = not implemented)"

# ═══════════════════════════════════════════════════════════════════════════════
echo ""
echo "════════════════════════════════════════════════════════════════"
echo "TEST RESULTS"
echo "════════════════════════════════════════════════════════════════"
echo ""
echo -e "Total Tests: $((PASS_COUNT + FAIL_COUNT))"
echo -e "✓ Passed: ${GREEN}$PASS_COUNT${NC}"
echo -e "✗ Failed: ${RED}$FAIL_COUNT${NC}"
echo ""

# Detailed status
if [[ $FAIL_COUNT -eq 0 ]]; then
    echo -e "${GREEN}✓ ALL TESTS PASSED!${NC}"
    echo ""
    echo "Your Binance API integration is working correctly."
    echo ""
    exit 0
else
    echo -e "${YELLOW}⚠ SOME TESTS FAILED${NC}"
    echo ""
    
    if curl -s "$API_BASE/account/balance?type=spot" | jq '.error' | grep -q "Invalid API"; then
        echo "The public market data is working, but account authentication failed."
        echo ""
        echo "To fix:"
        echo "1. Verify your API keys in .env are correct"
        echo "2. Check Binance account for API key restrictions"
        echo "3. Ensure IP whitelist includes your server IP"
        echo "4. Confirm 'Enable Reading' is checked in API settings"
    fi
    echo ""
    exit 1
fi
