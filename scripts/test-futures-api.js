#!/usr/bin/env node

/**
 * Test script for Binance Futures API endpoints
 * Run with: node scripts/test-futures-api.js
 */

const BASE_URL = 'http://localhost:3001';

async function testEndpoint(name, url, options = {}) {
  console.log(`\n🧪 Testing: ${name}`);
  console.log(`   URL: ${url}`);
  
  try {
    const response = await fetch(url, options);
    const data = await response.json();
    
    if (response.ok && data.success !== false) {
      console.log(`   ✓ Success`);
      if (data.count !== undefined) {
        console.log(`   📊 Count: ${data.count}`);
      }
      return data;
    } else {
      console.log(`   ✗ Failed: ${data.error || response.statusText}`);
      return null;
    }
  } catch (error) {
    console.log(`   ✗ Error: ${error.message}`);
    return null;
  }
}

async function runTests() {
  console.log('🚀 Starting Binance Futures API Tests\n');
  console.log('=' .repeat(60));

  // Test 1: Fetch Futures Pairs
  const pairsData = await testEndpoint(
    'Fetch All Futures Pairs',
    `${BASE_URL}/api/market/futures-pairs`
  );

  if (pairsData && pairsData.pairs && pairsData.pairs.length > 0) {
    console.log(`   📋 First 5 pairs: ${pairsData.pairs.slice(0, 5).map(p => p.symbol).join(', ')}`);
  }

  // Test 2: Fetch Spot Balance
  await testEndpoint(
    'Fetch Spot Balance',
    `${BASE_URL}/api/account/balance?type=spot`
  );

  // Test 3: Fetch Futures Balance
  const balanceData = await testEndpoint(
    'Fetch Futures Balance',
    `${BASE_URL}/api/account/balance?type=futures`
  );

  if (balanceData) {
    console.log(`   💰 Total Balance: $${balanceData.totalWalletBalance || 0}`);
    console.log(`   💵 Available: $${balanceData.totalAvailableBalance || 0}`);
  }

  // Test 4: Download Historical Data for BTCUSDT
  console.log('\n⏳ Downloading 6 months of 5m data for BTCUSDT (this may take a minute)...');
  const historyData = await testEndpoint(
    'Download Historical Data (BTCUSDT)',
    `${BASE_URL}/api/market/futures-history?symbol=BTCUSDT&months=6`
  );

  if (historyData && historyData.data) {
    console.log(`   📈 Downloaded ${historyData.count} candles`);
    console.log(`   📅 Date Range: ${new Date(historyData.startTime).toLocaleDateString()} to ${new Date(historyData.endTime).toLocaleDateString()}`);
    console.log(`   🕒 First Candle: Open=${historyData.data[0].open}, Close=${historyData.data[0].close}`);
    console.log(`   🕒 Last Candle: Open=${historyData.data[historyData.data.length - 1].open}, Close=${historyData.data[historyData.data.length - 1].close}`);
  }

  console.log('\n' + '=' .repeat(60));
  console.log('✅ Tests Complete!\n');
}

// Run tests
runTests().catch(console.error);
