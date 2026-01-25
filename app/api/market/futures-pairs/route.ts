import { NextRequest, NextResponse } from 'next/server';

const BINANCE_FUTURES_REST_URL = 'https://fapi.binance.com';

export async function GET(req: NextRequest) {
  try {
    // Fetch exchange info and 24hr ticker data in parallel
    const [exchangeResponse, tickerResponse] = await Promise.all([
      fetch(`${BINANCE_FUTURES_REST_URL}/fapi/v1/exchangeInfo`),
      fetch(`${BINANCE_FUTURES_REST_URL}/fapi/v1/ticker/24hr`)
    ]);
    
    if (!exchangeResponse.ok) {
      throw new Error(`Binance API error: ${exchangeResponse.statusText}`);
    }

    const exchangeData = await exchangeResponse.json();
    const tickerData = tickerResponse.ok ? await tickerResponse.json() : [];
    
    // Create a map of ticker data for quick lookup
    interface TickerData {
      volume: number;
      quoteVolume: number;
      priceChangePercent: number;
      lastPrice: number;
    }
    
    const tickerMap = new Map<string, TickerData>(
      tickerData.map((t: any) => [t.symbol, {
        volume: parseFloat(t.volume || 0),
        quoteVolume: parseFloat(t.quoteVolume || 0),
        priceChangePercent: parseFloat(t.priceChangePercent || 0),
        lastPrice: parseFloat(t.lastPrice || 0),
      }])
    );
    
    // Filter for active trading pairs and add volume data
    const activePairs = exchangeData.symbols
      .filter((symbol: any) => 
        symbol.status === 'TRADING' && 
        symbol.contractType === 'PERPETUAL'
      )
      .map((symbol: any) => {
        const ticker: TickerData = tickerMap.get(symbol.symbol) || {
          volume: 0,
          quoteVolume: 0,
          priceChangePercent: 0,
          lastPrice: 0,
        };
        
        return {
          symbol: symbol.symbol,
          pair: symbol.pair,
          baseAsset: symbol.baseAsset,
          quoteAsset: symbol.quoteAsset,
          contractType: symbol.contractType,
          pricePrecision: symbol.pricePrecision,
          quantityPrecision: symbol.quantityPrecision,
          volume: ticker.volume,
          quoteVolume: ticker.quoteVolume,
          priceChangePercent: ticker.priceChangePercent,
          lastPrice: ticker.lastPrice,
          filters: symbol.filters,
        };
      })
      .sort((a: any, b: any) => b.quoteVolume - a.quoteVolume); // Sort by quote volume descending

    return NextResponse.json({
      success: true,
      count: activePairs.length,
      pairs: activePairs,
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error('Failed to fetch futures pairs:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
