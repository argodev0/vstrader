import { NextRequest, NextResponse } from 'next/server';

const BINANCE_FUTURES_REST_URL = 'https://fapi.binance.com';

// Helper to download klines for a symbol
async function downloadKlines(symbol: string, interval: string, startTime: number, endTime: number, limit: number = 1500) {
  const url = `${BINANCE_FUTURES_REST_URL}/fapi/v1/klines?symbol=${symbol}&interval=${interval}&startTime=${startTime}&endTime=${endTime}&limit=${limit}`;
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch klines for ${symbol}: ${response.statusText}`);
  }
  
  const data = await response.json();
  return data.map((k: any) => ({
    openTime: k[0],
    open: parseFloat(k[1]),
    high: parseFloat(k[2]),
    low: parseFloat(k[3]),
    close: parseFloat(k[4]),
    volume: parseFloat(k[5]),
    closeTime: k[6],
    quoteVolume: parseFloat(k[7]),
    trades: k[8],
  }));
}

// Download data in batches to avoid rate limits
async function downloadAllKlines(symbol: string, months: number = 6) {
  const interval = '5m';
  const endTime = Date.now();
  const startTime = endTime - (months * 30 * 24 * 60 * 60 * 1000); // Approximate months
  
  const allKlines: any[] = [];
  let currentStart = startTime;
  const batchSize = 1500; // Binance max limit per request
  const intervalMs = 5 * 60 * 1000; // 5 minutes in milliseconds
  
  while (currentStart < endTime) {
    const currentEnd = Math.min(currentStart + (batchSize * intervalMs), endTime);
    
    try {
      const klines = await downloadKlines(symbol, interval, currentStart, currentEnd, batchSize);
      
      if (klines.length === 0) break;
      
      allKlines.push(...klines);
      
      // Move to next batch (start from last candle's close time + 1ms)
      currentStart = klines[klines.length - 1].closeTime + 1;
      
      // Small delay to respect rate limits
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error) {
      console.error(`Error downloading klines for ${symbol}:`, error);
      break;
    }
  }
  
  return allKlines;
}

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const symbol = searchParams.get('symbol');
    const months = parseInt(searchParams.get('months') || '6', 10);
    
    if (!symbol) {
      return NextResponse.json(
        { success: false, error: 'Symbol parameter is required' },
        { status: 400 }
      );
    }

    console.log(`Downloading ${months} months of 5-minute data for ${symbol}...`);
    
    const klines = await downloadAllKlines(symbol, months);
    
    return NextResponse.json({
      success: true,
      symbol,
      interval: '5m',
      months,
      count: klines.length,
      startTime: klines.length > 0 ? klines[0].openTime : null,
      endTime: klines.length > 0 ? klines[klines.length - 1].closeTime : null,
      data: klines,
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error('Failed to download futures history:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

// POST endpoint to download data for multiple symbols
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { symbols, months = 6 } = body;
    
    if (!symbols || !Array.isArray(symbols) || symbols.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Symbols array is required' },
        { status: 400 }
      );
    }

    console.log(`Downloading ${months} months of data for ${symbols.length} symbols...`);
    
    const results: any[] = [];
    
    for (const symbol of symbols) {
      try {
        console.log(`Processing ${symbol}...`);
        const klines = await downloadAllKlines(symbol, months);
        
        results.push({
          symbol,
          success: true,
          count: klines.length,
          startTime: klines.length > 0 ? klines[0].openTime : null,
          endTime: klines.length > 0 ? klines[klines.length - 1].closeTime : null,
          data: klines,
        });
        
        // Delay between symbols to respect rate limits
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        results.push({
          symbol,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }
    
    return NextResponse.json({
      success: true,
      months,
      processed: results.length,
      results,
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error('Failed to download futures history (batch):', error);
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
