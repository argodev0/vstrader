'use client';

import { useState, useEffect } from 'react';
import { 
  BrainCircuit, 
  TrendingUp, 
  TrendingDown,
  Zap, 
  ShieldCheck,
  ExternalLink,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { Card } from '@/components/ui';
import { useMarketStore } from '@/lib/stores/market';

interface MarketSentiment {
  fearGreedIndex: number;
  fearGreedLabel: string;
  btcDominance: number;
  marketTrend: 'bullish' | 'bearish' | 'neutral';
  volatility: 'low' | 'medium' | 'high';
}

interface AlphaSignal {
  tag: string;
  desc: string;
  risk: 'Low' | 'Med' | 'High' | 'Info';
  icon: typeof Zap;
  timestamp: number;
}

export default function AnalysisPage() {
  const { tickers, isConnected } = useMarketStore();
  const [sentiment, setSentiment] = useState<MarketSentiment | null>(null);
  const [signals, setSignals] = useState<AlphaSignal[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch Fear & Greed Index and generate signals
  useEffect(() => {
    const fetchSentiment = async () => {
      setLoading(true);
      try {
        // Fetch Fear & Greed Index from Alternative.me API
        const response = await fetch('https://api.alternative.me/fng/?limit=1');
        const data = await response.json();
        
        if (data.data && data.data[0]) {
          const fng = data.data[0];
          setSentiment({
            fearGreedIndex: parseInt(fng.value),
            fearGreedLabel: fng.value_classification,
            btcDominance: 0, // Would need another API
            marketTrend: parseInt(fng.value) > 50 ? 'bullish' : parseInt(fng.value) < 30 ? 'bearish' : 'neutral',
            volatility: parseInt(fng.value) > 70 || parseInt(fng.value) < 25 ? 'high' : 'medium',
          });
        }
      } catch (error) {
        console.error('Failed to fetch sentiment:', error);
        // Use fallback data
        setSentiment({
          fearGreedIndex: 50,
          fearGreedLabel: 'Neutral',
          btcDominance: 0,
          marketTrend: 'neutral',
          volatility: 'medium',
        });
      }
      setLoading(false);
    };

    fetchSentiment();
    const interval = setInterval(fetchSentiment, 300000); // Refresh every 5 minutes
    return () => clearInterval(interval);
  }, []);

  // Generate signals based on market data
  useEffect(() => {
    if (tickers.size === 0) return;

    const tickerArray = Array.from(tickers.values());
    const newSignals: AlphaSignal[] = [];

    // Find significant movers
    const bigGainers = tickerArray.filter(t => t.priceChangePercent > 10).slice(0, 2);
    const bigLosers = tickerArray.filter(t => t.priceChangePercent < -10).slice(0, 2);
    const highVolume = tickerArray
      .sort((a, b) => b.quoteVolume - a.quoteVolume)
      .slice(0, 3);

    bigGainers.forEach(t => {
      newSignals.push({
        tag: 'Momentum',
        desc: `${t.symbol} surging +${t.priceChangePercent.toFixed(1)}% with significant buy pressure.`,
        risk: 'Med',
        icon: TrendingUp,
        timestamp: Date.now(),
      });
    });

    bigLosers.forEach(t => {
      newSignals.push({
        tag: 'Alert',
        desc: `${t.symbol} dropping ${t.priceChangePercent.toFixed(1)}%. Potential support test incoming.`,
        risk: 'High',
        icon: TrendingDown,
        timestamp: Date.now(),
      });
    });

    // Volume analysis
    const avgVolume = tickerArray.reduce((sum, t) => sum + t.quoteVolume, 0) / tickerArray.length;
    highVolume.forEach(t => {
      if (t.quoteVolume > avgVolume * 3) {
        newSignals.push({
          tag: 'Volume Spike',
          desc: `${t.symbol} showing ${(t.quoteVolume / 1000000).toFixed(0)}M USDT volume - ${(t.quoteVolume / avgVolume).toFixed(1)}x average.`,
          risk: 'Info',
          icon: Zap,
          timestamp: Date.now(),
        });
      }
    });

    // Market health signal
    const gainersCount = tickerArray.filter(t => t.priceChangePercent > 0).length;
    const losersCount = tickerArray.filter(t => t.priceChangePercent < 0).length;
    const ratio = gainersCount / (losersCount || 1);

    if (ratio > 1.5) {
      newSignals.push({
        tag: 'Market Health',
        desc: `Strong bullish sentiment detected. ${gainersCount} gainers vs ${losersCount} losers.`,
        risk: 'Low',
        icon: ShieldCheck,
        timestamp: Date.now(),
      });
    } else if (ratio < 0.67) {
      newSignals.push({
        tag: 'Market Health',
        desc: `Bearish pressure across the market. ${losersCount} losers vs ${gainersCount} gainers.`,
        risk: 'High',
        icon: ShieldCheck,
        timestamp: Date.now(),
      });
    }

    setSignals(newSignals.slice(0, 5));
  }, [tickers]);

  const getMarketHealthText = () => {
    if (!sentiment) return 'Analyzing market conditions...';
    
    const trend = sentiment.marketTrend;
    const volatility = sentiment.volatility;
    
    if (trend === 'bullish' && volatility !== 'high') {
      return 'Optimization-Ready Bullish';
    } else if (trend === 'bullish' && volatility === 'high') {
      return 'Volatile Bullish';
    } else if (trend === 'bearish') {
      return 'Caution - Bearish Trend';
    }
    return 'Neutral - Ranging Market';
  };

  const getMarketHealthColor = () => {
    if (!sentiment) return 'text-slate-400';
    if (sentiment.marketTrend === 'bullish') return 'text-emerald-400';
    if (sentiment.marketTrend === 'bearish') return 'text-rose-400';
    return 'text-amber-400';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-700">
      <div className="lg:col-span-2 space-y-6">
        <Card 
          title="Market Sentiment Analysis" 
          action={
            loading ? (
              <Loader2 className="animate-spin text-blue-400" size={18} />
            ) : (
              <BrainCircuit className="text-purple-400" size={20} />
            )
          }
        >
          <div className="space-y-6 text-sm leading-relaxed text-slate-300">
            <p className="text-lg font-medium text-slate-100">
              Market health is{' '}
              <span className={`font-black underline underline-offset-4 decoration-current/30 ${getMarketHealthColor()}`}>
                {getMarketHealthText()}
              </span>.
            </p>
            <p className="opacity-80">
              {isConnected 
                ? `Analysis based on ${tickers.size} active trading pairs from Binance. Real-time data feeds are connected and processing market movements.`
                : 'Connecting to market data feeds...'}
            </p>
            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800 flex flex-col items-center">
                <div className="text-[10px] text-slate-500 font-bold uppercase mb-2">Fear & Greed</div>
                <div className={`text-2xl font-black ${
                  (sentiment?.fearGreedIndex ?? 50) > 55 ? 'text-emerald-400' : 
                  (sentiment?.fearGreedIndex ?? 50) < 45 ? 'text-rose-400' : 'text-amber-400'
                }`}>
                  {sentiment?.fearGreedIndex ?? '---'}
                </div>
                <div className="text-[10px] text-slate-600">{sentiment?.fearGreedLabel ?? 'Loading...'}</div>
              </div>
              <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800 flex flex-col items-center">
                <div className="text-[10px] text-slate-500 font-bold uppercase mb-2">Volatility</div>
                <div className={`text-2xl font-black ${
                  sentiment?.volatility === 'high' ? 'text-rose-400' : 
                  sentiment?.volatility === 'medium' ? 'text-amber-400' : 'text-emerald-400'
                }`}>
                  {sentiment?.volatility ? sentiment.volatility.charAt(0).toUpperCase() + sentiment.volatility.slice(1) : '---'}
                </div>
                <div className="text-[10px] text-slate-600">Current Level</div>
              </div>
              <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800 flex flex-col items-center">
                <div className="text-[10px] text-slate-500 font-bold uppercase mb-2">Active Pairs</div>
                <div className="text-2xl font-black text-blue-400">{tickers.size || '---'}</div>
                <div className="text-[10px] text-slate-600">Tracked</div>
              </div>
            </div>
          </div>
        </Card>

        <Card title="Alpha Intelligence Feed">
          <div className="space-y-4">
            {signals.length > 0 ? signals.map((signal, i) => (
              <div key={i} className="p-4 rounded-2xl bg-slate-800/20 border border-slate-800/50 hover:border-blue-500/40 transition-all group flex items-start space-x-4">
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-blue-400 group-hover:scale-110 transition-transform">
                  <signal.icon size={20} />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-black text-blue-400 uppercase tracking-tighter">{signal.tag}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      signal.risk === 'Low' ? 'bg-emerald-500/10 text-emerald-400' : 
                      signal.risk === 'High' ? 'bg-rose-500/10 text-rose-400' :
                      signal.risk === 'Info' ? 'bg-blue-500/10 text-blue-400' :
                      'bg-amber-500/10 text-amber-400'
                    }`}>
                      {signal.risk} Risk
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 group-hover:text-slate-200 transition-colors leading-relaxed">{signal.desc}</p>
                </div>
              </div>
            )) : (
              <div className="text-center py-8 text-slate-500">
                <RefreshCw className="mx-auto mb-3 animate-spin" size={24} />
                <p className="text-sm">Analyzing market for signals...</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      <div className="space-y-6">
        <Card title="Quick Stats">
          <div className="space-y-4">
            {Array.from(tickers.values())
              .sort((a, b) => Math.abs(b.priceChangePercent) - Math.abs(a.priceChangePercent))
              .slice(0, 5)
              .map((ticker, i) => (
                <div key={ticker.symbol} className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-800/30 transition-colors">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-600 text-xs w-4">{i + 1}</span>
                    <span className="font-bold text-sm">{ticker.symbol.replace('USDT', '')}</span>
                  </div>
                  <span className={`text-sm font-mono font-bold ${
                    ticker.priceChangePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}>
                    {ticker.priceChangePercent >= 0 ? '+' : ''}{ticker.priceChangePercent.toFixed(2)}%
                  </span>
                </div>
              ))}
            {tickers.size === 0 && (
              <div className="text-center py-4 text-slate-500 text-sm">
                Loading market data...
              </div>
            )}
          </div>
        </Card>

        <Card title="Data Sources">
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-2 rounded-lg bg-slate-800/30">
              <span className="text-slate-400">Binance WebSocket</span>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`}></div>
                <span className={isConnected ? 'text-emerald-400' : 'text-rose-400'}>
                  {isConnected ? 'Live' : 'Offline'}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between p-2 rounded-lg bg-slate-800/30">
              <span className="text-slate-400">Fear & Greed API</span>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${sentiment ? 'bg-emerald-500' : 'bg-amber-500'}`}></div>
                <span className={sentiment ? 'text-emerald-400' : 'text-amber-400'}>
                  {sentiment ? 'Active' : 'Loading'}
                </span>
              </div>
            </div>
            <a 
              href="https://alternative.me/crypto/fear-and-greed-index/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-blue-400 hover:text-blue-300 mt-2"
            >
              <span>View Fear & Greed Index</span>
              <ExternalLink size={12} />
            </a>
          </div>
        </Card>
      </div>
    </div>
  );
}
