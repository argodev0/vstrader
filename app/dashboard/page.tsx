'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Zap,
  Bot,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  RefreshCw,
  Wifi,
  WifiOff,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';
import { useMarketStore } from '@/lib/stores/market';
import { useAccountStore } from '@/lib/stores/account';
import { useBotStore } from '@/lib/stores/bot';
import { Card } from '@/components/ui';
import type { Ticker } from '@/lib/exchanges/types';

export default function DashboardPage() {
  const { tickers, isConnected, updateTickers, setConnected, exchange, setExchange } = useMarketStore();
  const { totalNetWorth, exchangeBalances, isApiSecured, isLoading: balanceLoading, fetchBalances } = useAccountStore();
  const { bots } = useBotStore();
  const [isLoading, setIsLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  // Fetch initial data
  const fetchTickers = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/market/tickers');
      const data = await response.json();
      if (data.tickers) {
        updateTickers(data.tickers);
        setConnected(true);
      }
    } catch (error) {
      console.error('Failed to fetch tickers:', error);
      setConnected(false);
    } finally {
      setIsLoading(false);
    }
  }, [updateTickers, setConnected]);

  useEffect(() => {
    setMounted(true);
    fetchTickers();
    fetchBalances();
    
    // Set up WebSocket connection for real-time updates
    let ws: WebSocket | null = null;
    let reconnectTimer: NodeJS.Timeout;
    
    const connectWebSocket = () => {
      ws = new WebSocket('wss://stream.binance.com:9443/ws/!ticker@arr');
      
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          const tickers = data
            .filter((t: any) => t.s.endsWith('USDT'))
            .map((t: any) => ({
              symbol: t.s,
              lastPrice: parseFloat(t.c),
              priceChange: parseFloat(t.p),
              priceChangePercent: parseFloat(t.P),
              highPrice: parseFloat(t.h),
              lowPrice: parseFloat(t.l),
              volume: parseFloat(t.v),
              quoteVolume: parseFloat(t.q),
              openPrice: parseFloat(t.o),
              closePrice: parseFloat(t.c),
              timestamp: Date.now(),
            }));
          updateTickers(tickers);
          setConnected(true);
        } catch (e) {
          console.error('WebSocket parse error:', e);
        }
      };
      
      ws.onclose = () => {
        setConnected(false);
        reconnectTimer = setTimeout(connectWebSocket, 5000);
      };
      
      ws.onerror = () => {
        setConnected(false);
      };
    };
    
    connectWebSocket();
    
    // Refresh balances every 30 seconds
    const balanceInterval = setInterval(fetchBalances, 30000);
    
    return () => {
      if (ws) ws.close();
      clearTimeout(reconnectTimer);
      clearInterval(balanceInterval);
    };
  }, [fetchTickers, fetchBalances, updateTickers, setConnected]);

  // Memoized sorted tickers
  const { gainers, losers } = useMemo(() => {
    const tickerArray = Array.from(tickers.values());
    const sorted = [...tickerArray].sort((a, b) => b.priceChangePercent - a.priceChangePercent);
    const gainers = sorted.filter(t => t.priceChangePercent > 0).slice(0, 5);
    const losers = sorted.filter(t => t.priceChangePercent < 0).slice(-5).reverse();
    
    return { gainers, losers };
  }, [tickers]);

  const formatPrice = (price: number) => {
    if (price >= 1000) return price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (price >= 1) return price.toFixed(2);
    return price.toPrecision(4);
  };

  const formatBalance = (balance: number) => {
    return balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  // Calculate percentage allocation
  const binanceBalance = exchangeBalances.find(e => e.exchange === 'binance');
  const hyperliquidBalance = exchangeBalances.find(e => e.exchange === 'hyperliquid');
  const binancePercent = totalNetWorth > 0 ? ((binanceBalance?.totalBalance || 0) / totalNetWorth) * 100 : 0;
  const hyperliquidPercent = totalNetWorth > 0 ? ((hyperliquidBalance?.totalBalance || 0) / totalNetWorth) * 100 : 0;
  
  // Active bots count
  const activeBots = bots.filter(b => b.status === 'running').length;

  if (!mounted) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-blue-500" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-7 animate-in fade-in slide-in-from-bottom-2 duration-700">
      {/* Top Row Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Account Overview Card */}
        <Card title="Account Overview">
          <div className="space-y-5">
            {/* Total Section */}
            <div className="flex justify-between items-end bg-slate-800/20 p-3 rounded-lg border border-slate-800/40">
              <div>
                <span className="text-slate-500 text-[9px] font-black uppercase tracking-widest block mb-0.5">
                  Total Net Worth
                </span>
                <span className="text-2xl font-black font-mono tracking-tighter text-white leading-none">
                  {balanceLoading ? (
                    <span className="text-slate-500 text-lg">Loading...</span>
                  ) : (
                    `$${formatBalance(totalNetWorth)}`
                  )}
                </span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-emerald-400 text-[11px] font-black">+12.4%</span>
                <span className="text-[8px] text-slate-600 font-black uppercase tracking-tighter">30D</span>
              </div>
            </div>

            {/* Exchange Breakdown Section */}
            <div className="grid grid-cols-2 gap-4 pt-1">
              {/* Binance */}
              <div className="space-y-1">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-[8px] font-black text-slate-500 uppercase tracking-tighter">Binance</span>
                  <span className="text-[9px] font-mono font-bold text-slate-400">{binancePercent.toFixed(0)}%</span>
                </div>
                <div className="text-xs font-black font-mono text-slate-200">
                  ${formatBalance(binanceBalance?.totalBalance || 0)}
                </div>
                <div className="w-full h-1 bg-slate-800/80 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.3)] transition-all duration-700" 
                    style={{ width: `${binancePercent}%` }}
                  ></div>
                </div>
              </div>

              {/* Hyperliquid */}
              <div className="space-y-1">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-[8px] font-black text-slate-500 uppercase tracking-tighter">Hyperliquid</span>
                  <span className="text-[9px] font-mono font-bold text-slate-400">{hyperliquidPercent.toFixed(0)}%</span>
                </div>
                <div className="text-xs font-black font-mono text-slate-200">
                  ${formatBalance(hyperliquidBalance?.totalBalance || 0)}
                </div>
                <div className="w-full h-1 bg-slate-800/80 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.3)] transition-all duration-700" 
                    style={{ width: `${hyperliquidPercent}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Bot Activity Indicator */}
            <div className="flex justify-between items-center text-[9px] pt-1">
              <span className="flex items-center text-slate-500 font-bold uppercase tracking-tighter">
                <ShieldCheck size={10} className={`mr-1 ${isApiSecured ? 'text-blue-500' : 'text-slate-700'}`} />
                {isApiSecured ? 'Nodes Secured' : 'Node Offline'}
              </span>
              <span className="text-slate-500 font-bold uppercase tracking-tighter">
                <strong className="text-blue-400">{activeBots}</strong> Active Sessions
              </span>
            </div>
          </div>
        </Card>

        {/* Quick Actions Card */}
        <Card title="Operational Directives">
          <div className="grid grid-cols-2 gap-3 h-full pb-1">
            <Link href="/terminal" className="h-full">
              <button className="w-full h-full flex flex-col items-center justify-center p-3 rounded-lg bg-blue-600/5 border border-blue-500/10 text-blue-400 hover:bg-blue-600 hover:text-white hover:border-blue-500 transition-all group overflow-hidden relative">
                <div className="absolute inset-0 bg-blue-600 opacity-0 group-hover:opacity-10 transition-opacity"></div>
                <Zap size={18} className="mb-2 group-hover:scale-110 group-hover:-rotate-12 transition-transform z-10" />
                <span className="text-[9px] font-black uppercase tracking-wider z-10">Market Terminal</span>
              </button>
            </Link>
            <Link href="/strategy" className="h-full">
              <button className="w-full h-full flex flex-col items-center justify-center p-3 rounded-lg bg-emerald-600/5 border border-emerald-500/10 text-emerald-400 hover:bg-emerald-600 hover:text-white hover:border-emerald-500 transition-all group overflow-hidden relative">
                <div className="absolute inset-0 bg-emerald-600 opacity-0 group-hover:opacity-10 transition-opacity"></div>
                <Bot size={18} className="mb-2 group-hover:scale-110 transition-transform z-10" />
                <span className="text-[9px] font-black uppercase tracking-wider z-10">Forge Strategy</span>
              </button>
            </Link>
          </div>
        </Card>

        {/* Exchange Status Card */}
        <Card 
          title="Network Status" 
          action={
            <div className="flex items-center gap-2">
              <button 
                onClick={() => { fetchTickers(); fetchBalances(); }}
                className="p-1.5 rounded-lg hover:bg-slate-800 transition-colors border border-transparent hover:border-slate-700"
                disabled={isLoading}
              >
                <RefreshCw size={12} className={`text-slate-500 ${isLoading ? 'animate-spin text-blue-400' : ''}`} />
              </button>
            </div>
          }
        >
          <div className="space-y-2.5">
            {[
              { name: 'Binance Global', key: 'binance' as const, connected: binanceBalance?.isConnected },
              { name: 'Hyperliquid L1', key: 'hyperliquid' as const, connected: hyperliquidBalance?.isConnected },
            ].map(ex => (
              <div 
                key={ex.key} 
                className={`flex items-center justify-between px-3 py-2 rounded-lg border transition-all cursor-pointer ${
                  exchange === ex.key 
                    ? 'bg-blue-500/10 border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.1)]' 
                    : 'bg-slate-800/20 border-slate-800/60 hover:border-slate-700 hover:bg-slate-800/40'
                }`}
                onClick={() => setExchange(ex.key)}
              >
                <div className="flex items-center space-x-2.5">
                  <div className={`w-1.5 h-1.5 rounded-full ${
                    ex.connected || (ex.key === 'binance' && isConnected)
                      ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' 
                      : 'bg-slate-700'
                  }`}></div>
                  <span className={`text-xs font-bold tracking-tight ${exchange === ex.key ? 'text-blue-100' : 'text-slate-300'}`}>
                    {ex.name}
                  </span>
                </div>
                <span className={`text-[8px] font-black uppercase tracking-widest ${
                  ex.connected || (ex.key === 'binance' && isConnected) ? 'text-emerald-500' : 'text-slate-600'
                }`}>
                  {ex.connected || (ex.key === 'binance' && isConnected) ? 'Optimized' : 'Ready'}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Top Market Movers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Top Gainers" action={<TrendingUp size={14} className="text-emerald-500" />}>
          <div className="space-y-1">
            {gainers.length > 0 ? gainers.map((ticker: Ticker) => (
              <div 
                key={ticker.symbol} 
                className="flex items-center justify-between px-3 py-2.5 hover:bg-slate-800/30 rounded-lg transition-all border border-transparent hover:border-slate-800/60 group cursor-pointer"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/5 text-emerald-500 flex items-center justify-center border border-emerald-500/10 group-hover:border-emerald-500/30 transition-colors">
                    <ArrowUpRight size={14} />
                  </div>
                  <div>
                    <div className="font-black text-xs tracking-tight font-mono text-slate-100">{ticker.symbol}</div>
                    <div className="text-[8px] text-slate-500 font-black uppercase tracking-widest leading-none mt-0.5">{exchange}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-xs font-bold text-slate-200">${formatPrice(ticker.lastPrice)}</div>
                  <div className="text-[10px] font-black text-emerald-400">
                    +{ticker.priceChangePercent.toFixed(2)}%
                  </div>
                </div>
              </div>
            )) : (
              <div className="text-center text-slate-600 py-6 text-xs font-bold uppercase tracking-widest">
                {isLoading ? 'Scanning Markets...' : 'No data available'}
              </div>
            )}
          </div>
        </Card>

        <Card title="Top Losers" action={<TrendingDown size={14} className="text-rose-500" />}>
          <div className="space-y-1">
            {losers.length > 0 ? losers.map((ticker: Ticker) => (
              <div 
                key={ticker.symbol} 
                className="flex items-center justify-between px-3 py-2.5 hover:bg-slate-800/30 rounded-lg transition-all border border-transparent hover:border-slate-800/60 group cursor-pointer"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-lg bg-rose-500/5 text-rose-500 flex items-center justify-center border border-rose-500/10 group-hover:border-rose-500/30 transition-colors">
                    <ArrowDownRight size={14} />
                  </div>
                  <div>
                    <div className="font-black text-xs tracking-tight font-mono text-slate-100">{ticker.symbol}</div>
                    <div className="text-[8px] text-slate-500 font-black uppercase tracking-widest leading-none mt-0.5">{exchange}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-xs font-bold text-slate-200">${formatPrice(ticker.lastPrice)}</div>
                  <div className="text-[10px] font-black text-rose-400">
                    {ticker.priceChangePercent.toFixed(2)}%
                  </div>
                </div>
              </div>
            )) : (
              <div className="text-center text-slate-600 py-6 text-xs font-bold uppercase tracking-widest">
                {isLoading ? 'Scanning Markets...' : 'No data available'}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
