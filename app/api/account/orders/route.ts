import { NextRequest, NextResponse } from 'next/server';
import { getBinanceOpenOrders } from '@/lib/exchanges/binance-signed';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const symbol = searchParams.get('symbol');

  try {
    // Get API credentials from environment
    const apiKey = process.env.BINANCE_API_KEY;
    const apiSecret = process.env.BINANCE_API_SECRET;

    if (!apiKey || !apiSecret) {
      return NextResponse.json(
        { 
          error: 'Binance API credentials not configured',
          message: 'Please set BINANCE_API_KEY and BINANCE_API_SECRET environment variables'
        },
        { status: 400 }
      );
    }

    // Fetch open orders
    const orders = await getBinanceOpenOrders(apiKey, apiSecret, symbol || undefined);

    // Format orders
    const formattedOrders = orders.map((order: any) => ({
      orderId: order.orderId,
      clientOrderId: order.clientOrderId,
      symbol: order.symbol,
      side: order.side,
      type: order.type,
      timeInForce: order.timeInForce,
      price: parseFloat(order.price),
      origQty: parseFloat(order.origQty),
      executedQty: parseFloat(order.executedQty),
      cumulativeQuoteQty: parseFloat(order.cumulativeQuoteQty),
      status: order.status,
      time: order.time,
      updateTime: order.updateTime,
      fills: order.fills || [],
    }));

    return NextResponse.json({
      success: true,
      symbol: symbol || 'ALL',
      count: formattedOrders.length,
      orders: formattedOrders,
      timestamp: Date.now(),
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorStack = error instanceof Error ? error.stack : '';
    
    console.error('[API] Orders fetch failed:', {
      message: errorMessage,
      stack: errorStack,
      symbol: symbol || 'ALL',
      timestamp: new Date().toISOString()
    });

    if (errorMessage.includes('401')) {
      return NextResponse.json(
        { error: 'Authentication failed', message: 'Invalid API key or secret', details: errorMessage },
        { status: 401 }
      );
    }
    
    // Check for circuit breaker
    if (errorMessage.includes('Circuit breaker')) {
      return NextResponse.json(
        { error: 'Service temporarily unavailable', message: errorMessage },
        { status: 503 }
      );
    }
    
    // Check for timeout
    if (errorMessage.includes('timeout') || errorMessage.includes('aborted')) {
      return NextResponse.json(
        { error: 'Request timeout', message: 'Binance API request exceeded timeout limit' },
        { status: 504 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to fetch open orders', message: errorMessage, details: process.env.NODE_ENV === 'development' ? errorMessage : undefined },
      { status: 500 }
    );
  }
}
