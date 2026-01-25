import { NextRequest, NextResponse } from 'next/server';
import { getBinanceBalance, getBinanceFuturesBalance } from '@/lib/exchanges/binance-signed';

export async function GET(req: NextRequest) {
  try {
    // Get API credentials from environment
    const apiKey = process.env.BINANCE_API_KEY;
    const apiSecret = process.env.BINANCE_API_SECRET;

    // Check if credentials are available
    if (!apiKey || !apiSecret) {
      return NextResponse.json(
        { 
          error: 'Binance API credentials not configured',
          message: 'Please set BINANCE_API_KEY and BINANCE_API_SECRET environment variables'
        },
        { status: 400 }
      );
    }

    // Check if requesting futures or spot balance
    const searchParams = req.nextUrl.searchParams;
    const type = searchParams.get('type') || 'spot';

    if (type === 'futures') {
      // Fetch balance from Binance Futures
      const futuresData = await getBinanceFuturesBalance(apiKey, apiSecret);

      // Parse and format futures balances
      const balances = futuresData.assets
        .filter((a: any) => parseFloat(a.walletBalance) > 0)
        .map((a: any) => ({
          asset: a.asset,
          walletBalance: parseFloat(a.walletBalance),
          unrealizedProfit: parseFloat(a.unrealizedProfit),
          marginBalance: parseFloat(a.marginBalance),
          availableBalance: parseFloat(a.availableBalance),
        }))
        .sort((a: any, b: any) => b.walletBalance - a.walletBalance);

      // Parse positions
      const positions = futuresData.positions
        .filter((p: any) => parseFloat(p.positionAmt) !== 0)
        .map((p: any) => ({
          symbol: p.symbol,
          positionAmt: parseFloat(p.positionAmt),
          entryPrice: parseFloat(p.entryPrice),
          markPrice: parseFloat(p.markPrice),
          unrealizedProfit: parseFloat(p.unrealizedProfit),
          leverage: parseInt(p.leverage),
          side: parseFloat(p.positionAmt) > 0 ? 'LONG' : 'SHORT',
        }));

      return NextResponse.json({
        success: true,
        type: 'futures',
        totalWalletBalance: parseFloat(futuresData.totalWalletBalance),
        totalUnrealizedProfit: parseFloat(futuresData.totalUnrealizedProfit),
        totalMarginBalance: parseFloat(futuresData.totalMarginBalance),
        totalAvailableBalance: parseFloat(futuresData.availableBalance),
        canTrade: futuresData.canTrade,
        canWithdraw: futuresData.canWithdraw,
        canDeposit: futuresData.canDeposit,
        updateTime: futuresData.updateTime,
        balances,
        positions,
        timestamp: Date.now(),
      });
    }

    // Fetch balance from Binance Spot
    const accountData = await getBinanceBalance(apiKey, apiSecret);

    // Parse and format balances
    const balances = accountData.balances
      .filter((b: any) => parseFloat(b.free) > 0 || parseFloat(b.locked) > 0)
      .map((b: any) => ({
        asset: b.asset,
        free: parseFloat(b.free),
        locked: parseFloat(b.locked),
        total: parseFloat(b.free) + parseFloat(b.locked),
      }))
      .sort((a: any, b: any) => b.total - a.total); // Sort by total balance descending

    return NextResponse.json({
      success: true,
      type: 'spot',
      makerCommission: accountData.makerCommission,
      takerCommission: accountData.takerCommission,
      buyerCommission: accountData.buyerCommission,
      sellerCommission: accountData.sellerCommission,
      canTrade: accountData.canTrade,
      canWithdraw: accountData.canWithdraw,
      canDeposit: accountData.canDeposit,
      updateTime: accountData.updateTime,
      balances,
      timestamp: Date.now(),
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorStack = error instanceof Error ? error.stack : '';
    
    console.error('[API] Balance fetch failed:', {
      message: errorMessage,
      stack: errorStack,
      timestamp: new Date().toISOString()
    });
    
    // Check if it's an authentication error
    if (errorMessage.includes('401') || errorMessage.includes('Unauthorized')) {
      return NextResponse.json(
        { 
          error: 'Authentication failed',
          message: 'Invalid API key or secret',
          details: errorMessage
        },
        { status: 401 }
      );
    }
    
    // Check for circuit breaker
    if (errorMessage.includes('Circuit breaker')) {
      return NextResponse.json(
        { 
          error: 'Service temporarily unavailable',
          message: errorMessage
        },
        { status: 503 }
      );
    }
    
    // Check for timeout
    if (errorMessage.includes('timeout') || errorMessage.includes('aborted')) {
      return NextResponse.json(
        { 
          error: 'Request timeout',
          message: 'Binance API request exceeded timeout limit'
        },
        { status: 504 }
      );
    }

    return NextResponse.json(
      { 
        error: 'Failed to fetch balance',
        message: errorMessage,
        details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
      },
      { status: 500 }
    );
  }
}
