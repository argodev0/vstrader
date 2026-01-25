'use client';

import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Search, TrendingUp, TrendingDown, Loader2, Activity, ChevronDown } from 'lucide-react';
import dynamic from 'next/dynamic';
import { Card } from '@/components/ui';
import { useMarketStore } from '@/lib/stores/market';
import { useSafeApi } from '@/lib/hooks/useSafeApi';

// Dynamically import lightweight-charts to ensure it loads properly
const ChartComponent = dynamic(() => import('lightweight-charts').then(mod => {
  // Create a wrapper component that uses the library
  return { default: () => null };
}), { ssr: false });

interface Kline {
  openTime: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface OrderbookLevel {
  price: string;
  amount: string;
  depth: number;
}

interface Trade {
  price: string;
  amount: string;
  time: string;
  isBuy: boolean;
}

export default function TerminalPage() {
  const { tickers } = useMarketStore();
  const { data: futuresPairs } = useSafeApi<{ success: boolean; pairs: { symbol: string }[] }>(
    '/api/market/futures-pairs',
    'market/futures-pairs',
    { useFallback: false, retries: 1 }
  );
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);
  const seriesRef = useRef<any>(null);
  const ema20SeriesRef = useRef<any>(null);
  const ema50SeriesRef = useRef<any>(null);
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [timeframe, setTimeframe] = useState('15m');
  const [livePrice, setLivePrice] = useState<string>('---');
  const [priceChange, setPriceChange] = useState<string>('---');
  const [volume24h, setVolume24h] = useState<string>('---');
  const [isLoading, setIsLoading] = useState(true);
  const [orderbook, setOrderbook] = useState<{ asks: OrderbookLevel[], bids: OrderbookLevel[] }>({ asks: [], bids: [] });
  const [recentTrades, setRecentTrades] = useState<Trade[]>([]);

  const symbolOptions = useMemo(() => {
    const pairSymbols = futuresPairs?.pairs?.map((p) => p.symbol) || [];
    const tickerSymbols = Array.from(tickers.values())
      .map((t) => t.symbol)
      .filter((s) => s.endsWith('USDT'));
    const deduped = Array.from(new Set([symbol, 'BTCUSDT', 'ETHUSDT', ...pairSymbols, ...tickerSymbols]));
    return deduped.slice(0, 150);
  }, [futuresPairs, tickers, symbol]);

  // Fetch kline data
  const fetchKlines = useCallback(async () => {
    if (!seriesRef.current) return;
    
    setIsLoading(true);
    try {
      const response = await fetch(`/api/market/klines?symbol=${symbol}&interval=${timeframe}&limit=500`);
      const data = await response.json();
      
      if (data.klines && Array.isArray(data.klines)) {
        const chartData = data.klines.map((k: Kline) => ({
          time: Math.floor(k.openTime / 1000),
          open: k.open,
          high: k.high,
          low: k.low,
          close: k.close,
        }));
        seriesRef.current.setData(chartData);

        // Overlay indicators (EMA 20/50)
        const calcEma = (period: number) => {
          const result: { time: number; value: number }[] = [];
          let ema = 0;
          const multiplier = 2 / (period + 1);
          chartData.forEach((c, idx) => {
            if (idx === 0) {
              ema = c.close;
            } else {
              ema = (c.close - ema) * multiplier + ema;
            }
            if (idx + 1 >= period) {
              result.push({ time: c.time, value: parseFloat(ema.toFixed(2)) });
            }
          });
          return result;
        };

        const ema20 = calcEma(20);
        const ema50 = calcEma(50);

        ema20SeriesRef.current?.setData(ema20);
        ema50SeriesRef.current?.setData(ema50);
        
        // Set latest price info
        const latest = data.klines[data.klines.length - 1];
        const first = data.klines[0];
        if (latest && first) {
          setLivePrice(latest.close.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
          const change = ((latest.close - first.open) / first.open * 100);
          setPriceChange(`${change >= 0 ? '+' : ''}${change.toFixed(2)}%`);
          const totalVol = data.klines.reduce((sum: number, k: Kline) => sum + k.volume, 0);
          setVolume24h((totalVol / 1000).toFixed(1) + 'K');
        }
      }
    } catch (error) {
      console.error('Failed to fetch klines:', error);
    } finally {
      setIsLoading(false);
    }
  }, [symbol, timeframe]);

  // Initialize chart using lazy loading to ensure library is available
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const initChart = async () => {
      try {
        // Import here to ensure it's available in browser context
        const { createChart, CandlestickSeries } = await import('lightweight-charts');
        
        if (!createChart) {
          console.error('createChart not found in lightweight-charts');
          return;
        }

        // Create chart
        const chart = createChart(chartContainerRef.current!, {
          layout: {
            background: { color: 'transparent' },
            textColor: '#94a3b8',
          },
          grid: {
            vertLines: { color: '#1e293b' },
            horzLines: { color: '#1e293b' },
          },
          crosshair: {
            vertLine: { labelBackgroundColor: '#3b82f6' },
            horzLine: { labelBackgroundColor: '#3b82f6' },
          },
          width: chartContainerRef.current!.clientWidth,
          height: 400,
          timeScale: {
            borderVisible: false,
            timeVisible: true,
            secondsVisible: false,
          },
        });

        chartRef.current = chart;

        // Add candlestick series (v5 API)
        const series = chart.addSeries(CandlestickSeries, {
          upColor: '#10b981',
          downColor: '#f43f5e',
          borderVisible: false,
          wickUpColor: '#10b981',
          wickDownColor: '#f43f5e',
        });

        seriesRef.current = series;

        // Overlay indicators
        ema20SeriesRef.current = chart.addLineSeries({
          color: '#22c55e',
          lineWidth: 2,
          priceLineVisible: false,
        });
        ema50SeriesRef.current = chart.addLineSeries({
          color: '#818cf8',
          lineWidth: 2,
          priceLineVisible: false,
        });

        // Fetch initial data
        fetchKlines();

        // Handle resize
        const handleResize = () => {
          if (chartRef.current && chartContainerRef.current) {
            chartRef.current.applyOptions({
              width: chartContainerRef.current.clientWidth,
            });
          }
        };

        window.addEventListener('resize', handleResize);

        return () => {
          window.removeEventListener('resize', handleResize);
          if (chartRef.current) {
            try {
              chartRef.current.remove();
            } catch (e) {
              // Cleanup error
            }
          }
        };
      } catch (error) {
        console.error('Failed to initialize chart:', error);
      }
    };

    initChart();
  }, [fetchKlines]);

  // Fetch real-time orderbook and trades via WebSocket
  useEffect(() => {
    const wsDepth = new WebSocket(`wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}@depth10@100ms`);
    const wsTrades = new WebSocket(`wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}@trade`);
    
    wsDepth.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.bids && data.asks) {
          const maxBidVol = Math.max(...data.bids.map((b: string[]) => parseFloat(b[1])));
          const maxAskVol = Math.max(...data.asks.map((a: string[]) => parseFloat(a[1])));
          
          setOrderbook({
            asks: data.asks.slice(0, 5).map((a: string[]) => ({
              price: parseFloat(a[0]).toFixed(2),
              amount: parseFloat(a[1]).toFixed(4),
              depth: (parseFloat(a[1]) / maxAskVol) * 100,
            })).reverse(),
            bids: data.bids.slice(0, 5).map((b: string[]) => ({
              price: parseFloat(b[0]).toFixed(2),
              amount: parseFloat(b[1]).toFixed(4),
              depth: (parseFloat(b[1]) / maxBidVol) * 100,
            })),
          });
        }
      } catch (e) {}
    };
    
    wsTrades.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        const newTrade: Trade = {
          price: parseFloat(data.p).toFixed(2),
          amount: parseFloat(data.q).toFixed(4),
          time: new Date(data.T).toLocaleTimeString('en-US', { hour12: false }),
          isBuy: !data.m,
        };
        setRecentTrades(prev => [newTrade, ...prev.slice(0, 11)]);
        setLivePrice(parseFloat(data.p).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
      } catch (e) {}
    };

    return () => {
      wsDepth.close();
      wsTrades.close();
    };
  }, [symbol]);

  // Refetch on symbol/timeframe change
  useEffect(() => {
    if (seriesRef.current) {
      fetchKlines();
    }
  }, [symbol, timeframe, fetchKlines]);

  const handleSymbolChange = (newSymbol: string) => {
    setSymbol(newSymbol.toUpperCase());
    setRecentTrades([]);
  };

  const isPriceUp = priceChange.startsWith('+');

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-[1600px] mx-auto">
      {/* Header Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/30 p-3 rounded-xl border border-slate-800/60 backdrop-blur-md">
        <div className="flex items-center space-x-3">
          <div className="hidden sm:flex items-center space-x-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 shadow-inner">
            <ChevronDown size={12} className="text-slate-600" />
            <select
              className="bg-transparent text-xs font-black tracking-tight text-slate-100 uppercase outline-none"
              value={symbol}
              onChange={(e) => handleSymbolChange(e.target.value)}
            >
              {symbolOptions.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center space-x-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 shadow-inner focus-within:border-blue-500/50 transition-colors">
            <Search size={12} className="text-slate-600" />
            <input 
              className="bg-transparent border-none outline-none text-xs w-28 font-black tracking-tight placeholder:text-slate-800 text-slate-100 uppercase" 
              placeholder="BTCUSDT" 
              value={symbol}
              onChange={(e) => handleSymbolChange(e.target.value)}
            />
          </div>
          <div className="flex bg-slate-950 border border-slate-800 rounded-lg p-0.5">
            {['1m', '5m', '15m', '1h', '4h'].map((tf) => (
              <button 
                key={tf} 
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1 text-[9px] font-black uppercase tracking-tighter rounded-md transition-all ${
                  timeframe === tf ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-600 hover:text-slate-400'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center space-x-5 px-1 font-mono">
          <div className="flex flex-col items-end">
            <span className="text-[8px] text-slate-600 font-black uppercase tracking-widest">Live Price</span>
            <span className={`text-xs font-black ${isPriceUp ? 'text-emerald-400' : 'text-rose-400'}`}>${livePrice}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[8px] text-slate-600 font-black uppercase tracking-widest">24h Change</span>
            <span className={`text-xs font-black ${isPriceUp ? 'text-emerald-400' : 'text-rose-400'}`}>{priceChange}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[8px] text-slate-600 font-black uppercase tracking-widest">24h Volume</span>
            <span className="text-xs font-black text-slate-200">{volume24h}</span>
          </div>
          <div className="flex flex-col items-center justify-center pl-4 border-l border-slate-800">
            <Activity size={12} className="text-blue-500 animate-pulse" />
            <span className="text-[7px] text-blue-500/80 font-black uppercase mt-0.5">Live</span>
          </div>
        </div>
      </div>
      
      {/* Chart */}
      <div className="w-full rounded-xl border bg-slate-900/40 border-slate-800/80 overflow-hidden p-3 min-h-[420px] relative backdrop-blur-md hover:border-slate-800 transition-colors">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/40 backdrop-blur-sm z-20">
            <div className="flex flex-col items-center space-y-2">
              <div className="w-8 h-8 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
              <span className="text-[9px] text-slate-500 font-black uppercase tracking-widest">Syncing Candles</span>
            </div>
          </div>
        )}
        <div ref={chartContainerRef} className="w-full" />
      </div>

      {/* Orderbook and Recent Trades */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card title="Order Flow">
          <div className="text-[10px] font-mono space-y-0.5">
            <div className="flex justify-between text-slate-600 border-b border-slate-800/40 pb-1 mb-2 px-1">
              <span className="font-black uppercase tracking-tighter text-[8px]">Price (USDT)</span>
              <span className="font-black uppercase tracking-tighter text-[8px]">Amount (BTC)</span>
            </div>
            {/* Asks */}
            {orderbook.asks.length > 0 ? orderbook.asks.map((ask, i) => (
              <div key={`ask-${i}`} className="flex justify-between relative h-5 items-center px-1 group">
                <div 
                  className="absolute inset-y-0 right-0 bg-rose-500/10 transition-all duration-300" 
                  style={{ width: `${ask.depth}%` }}
                ></div>
                <span className="text-rose-400 relative z-10 font-bold">{ask.price}</span>
                <span className="text-slate-500 relative z-10 font-medium group-hover:text-slate-300 transition-colors">{ask.amount}</span>
              </div>
            )) : (
              <div className="text-slate-700 text-center py-4 uppercase font-black text-[8px] tracking-widest">Initializing...</div>
            )}
            {/* Spread */}
            <div className="py-2.5 text-center flex items-center justify-center space-x-3 bg-slate-800/20 my-1 rounded-sm border-y border-slate-800/40">
              <span className={`text-sm font-black tracking-tight ${isPriceUp ? 'text-emerald-400' : 'text-rose-400'}`}>${livePrice}</span>
              {isPriceUp ? (
                <TrendingUp size={12} className="text-emerald-500/50" />
              ) : (
                <TrendingDown size={12} className="text-rose-500/50" />
              )}
            </div>
            {/* Bids */}
            {orderbook.bids.length > 0 ? orderbook.bids.map((bid, i) => (
              <div key={`bid-${i}`} className="flex justify-between relative h-5 items-center px-1 group">
                <div 
                  className="absolute inset-y-0 right-0 bg-emerald-500/10 transition-all duration-300" 
                  style={{ width: `${bid.depth}%` }}
                ></div>
                <span className="text-emerald-400 relative z-10 font-bold">{bid.price}</span>
                <span className="text-slate-500 relative z-10 font-medium group-hover:text-slate-300 transition-colors">{bid.amount}</span>
              </div>
            )) : (
              <div className="text-slate-700 text-center py-4 uppercase font-black text-[8px] tracking-widest">Initializing...</div>
            )}
          </div>
        </Card>

        <Card title="Tape Feed">
          <div className="text-[10px] font-mono space-y-1 max-h-[200px] overflow-y-auto custom-scrollbar pr-1">
            <div className="flex justify-between text-slate-600 border-b border-slate-800/40 pb-1 mb-2 px-1">
              <span className="font-black uppercase tracking-tighter text-[8px]">Price</span>
              <span className="font-black uppercase tracking-tighter text-[8px]">Qty</span>
              <span className="font-black uppercase tracking-tighter text-[8px]">Time</span>
            </div>
            {recentTrades.length > 0 ? recentTrades.map((trade, i) => (
              <div key={i} className="flex justify-between items-center px-1 py-0.5 hover:bg-slate-800/40 rounded transition-colors group">
                <span className={`font-bold ${trade.isBuy ? 'text-emerald-400' : 'text-rose-400'}`}>
                  ${trade.price}
                </span>
                <span className="text-slate-500 font-medium group-hover:text-slate-300 transition-colors uppercase">{trade.amount}</span>
                <span className="text-slate-700 font-bold text-[8px]">{trade.time}</span>
              </div>
            )) : (
              <div className="text-slate-700 text-center py-6 uppercase font-black text-[8px] tracking-widest">Watching tape...</div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
