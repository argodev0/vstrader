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
  Loader2,
} from 'lucide-react';
import Link from 'next/link';
import { useMarketStore } from '@/lib/stores/market';
import { useAccountStore } from '@/lib/stores/account';
import { useBotStore } from '@/lib/stores/bot';
import type { Ticker } from '@/lib/exchanges/types';

export default function DashboardPage() {
  const { tickers, isConnected, updateTickers, setConnected } = useMarketStore();
  const { totalNetWorth, exchangeBalances, isApiSecured, isLoading: balanceLoading, fetchBalances } = useAccountStore();
  const { bots } = useBotStore();
  const [isLoading, setIsLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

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
    
    const balanceInterval = setInterval(fetchBalances, 30000);
    
    return () => {
      if (ws) ws.close();
      clearTimeout(reconnectTimer);
      clearInterval(balanceInterval);
    };
  }, [fetchTickers, fetchBalances, updateTickers, setConnected]);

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

  const binanceBalance = exchangeBalances.find(e => e.exchange === 'binance');
  const hyperliquidBalance = exchangeBalances.find(e => e.exchange === 'hyperliquid');
  const binancePercent = totalNetWorth > 0 ? ((binanceBalance?.totalBalance || 0) / totalNetWorth) * 100 : 0;
  const hyperliquidPercent = totalNetWorth > 0 ? ((hyperliquidBalance?.totalBalance || 0) / totalNetWorth) * 100 : 0;
  
  const activeBots = bots.filter(b => b.status === 'running').length;

  if (!mounted) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-blue-500" size={32} />
      </div>
    );
  }

  return (
    <section className="space-y-6 animate-in">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-800 p-5 bg-slate-900/50 backdrop-blur-md">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-slate-200">Account Overview</h3>
          </div>
          <div className="space-y-6">
            <div className="flex justify-between items-end">
              <div>
                <span className="text-slate-400 text-[10px] font-bold uppercase tracking-widest block mb-1">Total Net Worth</span>
                <span className="text-3xl font-black font-mono tracking-tighter text-white leading-none">
                  {balanceLoading ? '...' : `$${formatBalance(totalNetWorth)}`}
                </span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-emerald-400 text-xs font-bold">+12.4%</span>
                <span className="text-[9px] text-slate-600 font-bold uppercase">30D Change</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800/50">
              <div className="space-y-1">
                <div className="flex items-center space-x-1.5 mb-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-500"></div>
                  <span className="text-[9px] font-bold text-slate-500 uppercase">Binance</span>
                </div>
                <div className="text-sm font-black font-mono text-slate-200">${formatBalance(binanceBalance?.totalBalance || 0)}</div>
                <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-500" style={{ width: `${binancePercent}%` }}></div>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center space-x-1.5 mb-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                  <span className="text-[9px] font-bold text-slate-500 uppercase">Hyperliquid</span>
                </div>
                <div className="text-sm font-black font-mono text-slate-200">${formatBalance(hyperliquidBalance?.totalBalance || 0)}</div>
                <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500" style={{ width: `${hyperliquidPercent}%` }}></div>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center text-[10px] pt-2 border-t border-slate-800/30">
              <span className="flex items-center text-slate-400 font-medium">
                <ShieldCheck size={12} className="mr-1 text-blue-500" />
                {isApiSecured ? 'API Secured' : 'API Offline'}
              </span>
              <span className="text-slate-500"><strong className="text-white">{activeBots}</strong> Active Bots</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 p-5 bg-slate-900/50 backdrop-blur-md">
          <h3 className="font-semibold text-slate-200 mb-4">Quick Action</h3>
          <div className="grid grid-cols-2 gap-3 h-32">
            <Link href="/terminal">
              <button className="w-full h-full flex flex-col items-center justify-center p-3 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400 hover:bg-blue-600 hover:text-white transition-all group">
                <Zap size={24} className="mb-2 group-hover:scale-110 transition-transform" />
                <span className="text-[10px] font-bold uppercase tracking-tight">Fast Trade</span>
              </button>
            </Link>
            <Link href="/strategy">
              <button className="w-full h-full flex flex-col items-center justify-center p-3 rounded-xl bg-emerald-600/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-600 hover:text-white transition-all group">
                <Bot size={24} className="mb-2 group-hover:scale-110 transition-transform" />
                <span className="text-[10px] font-bold uppercase tracking-tight">Deploy AI</span>
              </button>
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 p-5 bg-slate-900/50 backdrop-blur-md">
          <h3 className="font-semibold text-slate-200 mb-4">Exchange Status</h3>
          <div className="space-y-3">
            {[
              { name: 'Binance', connected: binanceBalance?.isConnected ?? isConnected },
              { name: 'Hyperliquid', connected: hyperliquidBalance?.isConnected ?? false },
            ].map(ex => (
              <div key={ex.name} className="flex items-center justify-between p-2 rounded-lg bg-slate-800/30">
                <div className="flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full ${ex.connected ? 'bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-slate-700'}`}></div>
                  <span className="text-sm font-medium text-slate-300">{ex.name}</span>
                </div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">Live v3</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-800 p-5 bg-slate-900/50 backdrop-blur-md">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-slate-200">24h Gainers</h3>
            <TrendingUp size={16} className="text-emerald-500" />
          </div>
          <div className="space-y-2">
            {gainers.length > 0 ? gainers.map((ticker: Ticker) => (
              <div key={ticker.symbol} className="flex items-center justify-between p-3 hover:bg-slate-800/40 rounded-xl transition-all border border-transparent hover:border-slate-800 cursor-pointer">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                    <ArrowUpRight size={16} />
                  </div>
                  <div>
                    <div className="font-bold text-sm text-slate-200">{ticker.symbol}</div>
                    <div className="text-[10px] text-slate-500 font-medium uppercase">Binance</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm font-bold text-slate-200">${formatPrice(ticker.lastPrice)}</div>
                  <div className="text-xs font-bold text-emerald-400">+{ticker.priceChangePercent.toFixed(2)}%</div>
                </div>
              </div>
            )) : (
              <div className="text-center text-slate-600 py-6 text-xs font-bold uppercase tracking-widest">
                {isLoading ? 'Scanning Markets...' : 'No data available'}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 p-5 bg-slate-900/50 backdrop-blur-md">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-slate-200">24h Losers</h3>
            <TrendingDown size={16} className="text-rose-500" />
          </div>
          <div className="space-y-2">
            {losers.length > 0 ? losers.map((ticker: Ticker) => (
              <div key={ticker.symbol} className="flex items-center justify-between p-3 hover:bg-slate-800/40 rounded-xl transition-all border border-transparent hover:border-slate-800 cursor-pointer">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center">
                    <ArrowDownRight size={16} />
                  </div>
                  <div>
                    <div className="font-bold text-sm text-slate-200">{ticker.symbol}</div>
                    <div className="text-[10px] text-slate-500 font-medium uppercase">Binance</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm font-bold text-slate-200">${formatPrice(ticker.lastPrice)}</div>
                  <div className="text-xs font-bold text-rose-400">{ticker.priceChangePercent.toFixed(2)}%</div>
                </div>
              </div>
            )) : (
              <div className="text-center text-slate-600 py-6 text-xs font-bold uppercase tracking-widest">
                {isLoading ? 'Scanning Markets...' : 'No data available'}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
