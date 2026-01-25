import { NextRequest, NextResponse } from 'next/server';

const BINANCE_FUTURES_REST_URL = 'https://fapi.binance.com';
const BINANCE_SPOT_REST_URL = 'https://api.binance.com';

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const symbol = searchParams.get('symbol');
    const type = searchParams.get('type') || 'spot'; // spot or futures
    
    if (!symbol) {
      return NextResponse.json(
        { success: false, error: 'Symbol parameter is required' },
        { status: 400 }
      );
    }

    const baseUrl = type === 'futures' ? BINANCE_FUTURES_REST_URL : BINANCE_SPOT_REST_URL;
    const endpoint = type === 'futures' ? '/fapi/v1/ticker/24hr' : '/api/v3/ticker/24hr';
    
    const response = await fetch(`${baseUrl}${endpoint}?symbol=${symbol.toUpperCase()}`);
    
    if (!response.ok) {
      throw new Error(`Binance API error: ${response.statusText}`);
    }

    const data = await response.json();
    
    return NextResponse.json({
      success: true,
      ticker: {
        symbol: data.symbol,
        lastPrice: parseFloat(data.lastPrice),
        priceChange: parseFloat(data.priceChange || 0),
        priceChangePercent: parseFloat(data.priceChangePercent || 0),
        highPrice: parseFloat(data.highPrice || 0),
        lowPrice: parseFloat(data.lowPrice || 0),
        volume: parseFloat(data.volume || 0),
        quoteVolume: parseFloat(data.quoteVolume || 0),
        openPrice: parseFloat(data.openPrice || 0),
        closePrice: parseFloat(data.lastPrice),
        timestamp: Date.now(),
      },
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error('Failed to fetch ticker:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
