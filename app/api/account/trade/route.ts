import { NextRequest, NextResponse } from 'next/server';
import { 
  createBinanceOrder, 
  cancelBinanceOrder 
} from '@/lib/exchanges/binance-signed';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, symbol, side, type, quantity, price } = body;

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

    // Check if live trading is enabled
    if (process.env.ENABLE_LIVE_TRADING !== 'true') {
      return NextResponse.json(
        { 
          error: 'Live trading is disabled',
          message: 'Set ENABLE_LIVE_TRADING=true in environment variables to enable trading'
        },
        { status: 403 }
      );
    }

    if (action === 'create') {
      // Validate required fields
      if (!symbol || !side || !type || !quantity) {
        return NextResponse.json(
          { error: 'Missing required fields: symbol, side, type, quantity' },
          { status: 400 }
        );
      }

      if (type === 'LIMIT' && !price) {
        return NextResponse.json(
          { error: 'Price is required for LIMIT orders' },
          { status: 400 }
        );
      }

      // Create order
      const order = await createBinanceOrder(apiKey, apiSecret, {
        symbol,
        side: side.toUpperCase() as 'BUY' | 'SELL',
        type: type.toUpperCase(),
        quantity: parseFloat(quantity),
        price: price ? parseFloat(price) : undefined,
      });

      return NextResponse.json({
        success: true,
        message: 'Order created successfully',
        order: {
          orderId: order.orderId,
          clientOrderId: order.clientOrderId,
          transactTime: order.transactTime,
          symbol: order.symbol,
          side: order.side,
          type: order.type,
          timeInForce: order.timeInForce,
          origQty: parseFloat(order.origQty),
          price: parseFloat(order.price),
          executedQty: parseFloat(order.executedQty),
          cumulativeQuoteQty: parseFloat(order.cumulativeQuoteQty),
          status: order.status,
          fills: order.fills || [],
        },
        timestamp: Date.now(),
      });
    } else if (action === 'cancel') {
      const { orderId, clientOrderId } = body;

      if (!symbol) {
        return NextResponse.json(
          { error: 'Symbol is required' },
          { status: 400 }
        );
      }

      if (!orderId && !clientOrderId) {
        return NextResponse.json(
          { error: 'Either orderId or clientOrderId is required' },
          { status: 400 }
        );
      }

      // Cancel order
      const result = await cancelBinanceOrder(
        apiKey,
        apiSecret,
        symbol,
        orderId,
        clientOrderId
      );

      return NextResponse.json({
        success: true,
        message: 'Order cancelled successfully',
        order: {
          orderId: result.orderId,
          clientOrderId: result.clientOrderId,
          symbol: result.symbol,
          side: result.side,
          status: result.status,
          origQty: parseFloat(result.origQty),
          price: parseFloat(result.price),
        },
        timestamp: Date.now(),
      });
    } else {
      return NextResponse.json(
        { error: 'Invalid action. Use "create" or "cancel"' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('Order operation failed:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('401')) {
      return NextResponse.json(
        { error: 'Authentication failed', message: 'Invalid API key or secret' },
        { status: 401 }
      );
    }

    if (errorMessage.includes('insufficient balance')) {
      return NextResponse.json(
        { error: 'Insufficient balance', message: errorMessage },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Order operation failed', message: errorMessage },
      { status: 500 }
    );
  }
}
