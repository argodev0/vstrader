'use client';

import { useState, useEffect, useRef } from 'react';
import { 
  Plus, 
  MoreHorizontal, 
  Pause, 
  Play, 
  LineChart,
  Bot,
  AlertCircle,
  X,
  TestTube,
  Zap,
  Activity,
} from 'lucide-react';
import { Card } from '@/components/ui';
import { useBotStore, type BotState, BotExecutionEngine } from '@/lib/stores/bot';
import { useStrategyStore, type Strategy } from '@/lib/stores/strategy';

interface FuturesPair {
  symbol: string;
  quoteVolume: number;
  priceChangePercent: number;
}

export default function BotsPage() {
  const { bots, startBot, pauseBot, removeBot, createBot, updateBotTicker, initShadowWallet } = useBotStore();
  const { strategies } = useStrategyStore();
  const [mounted, setMounted] = useState(false);
  const [showDeployModal, setShowDeployModal] = useState(false);
  const [selectedStrategyId, setSelectedStrategyId] = useState<string>('');
  const [selectedSymbol, setSelectedSymbol] = useState<string>('BTCUSDT');
  const [selectedTimeframe, setSelectedTimeframe] = useState<Strategy['timeframe']>('15m');
  const [deployMode, setDeployMode] = useState<'dry-run' | 'live'>('dry-run');
  const [initialBalance, setInitialBalance] = useState(10000);
  const [topPairs, setTopPairs] = useState<FuturesPair[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const botTickerIntervalRef = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const engineRefs = useRef<Map<string, BotExecutionEngine>>(new Map());
  const lastPriceRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    setMounted(true);
    
    // Fetch top pairs for symbol selection
    const fetchTopPairs = async () => {
      try {
        const response = await fetch('/api/market/futures-pairs');
        const data = await response.json();
        if (data.success && data.pairs) {
          setTopPairs(data.pairs.slice(0, 100)); // Top 100 pairs
        }
      } catch (err) {
        console.error('Failed to fetch top pairs:', err);
      }
    };
    fetchTopPairs();
    
    // Cleanup WebSocket on unmount
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      botTickerIntervalRef.current.forEach(interval => clearInterval(interval));
      engineRefs.current.forEach((engine) => engine.stop());
      engineRefs.current.clear();
    };
  }, []);

  const getStrategyName = (strategyId: string) => {
    const strategy = strategies.find(s => s.id === strategyId);
    return strategy?.name || 'Unknown Strategy';
  };

  const getStrategySymbol = (strategyId: string) => {
    const bot = bots.find(b => b.strategyId === strategyId);
    const strategy = strategies.find(s => s.id === strategyId);
    // Return bot's symbol if available (for decoupled bots), otherwise strategy's symbol
    return bot?.symbol || strategy?.symbol || 'N/A';
  };

  const getBotSymbol = (bot: BotState) => {
    return bot.symbol || getStrategySymbol(bot.strategyId);
  };

  const getBotTimeframe = (bot: BotState) => {
    const strategy = strategies.find(s => s.id === bot.strategyId);
    return bot.timeframe || strategy?.timeframe || '15m';
  };

  const cleanupBot = (botId: string) => {
    const interval = botTickerIntervalRef.current.get(botId);
    if (interval) {
      clearInterval(interval);
      botTickerIntervalRef.current.delete(botId);
    }
    const engine = engineRefs.current.get(botId);
    if (engine) {
      engine.stop();
      engineRefs.current.delete(botId);
    }
    lastPriceRef.current.delete(botId);
  };

  const toggleBotStatus = (bot: BotState) => {
    if (bot.status === 'running') {
      pauseBot(bot.id);
      cleanupBot(bot.id);
    } else {
      startBot(bot.id);
      // Start WebSocket feed for dry-run mode
      if (bot.mode === 'dry-run') {
        startWebSocketFeed(bot);
      }
    }
  };

  const handleDeployStrategy = () => {
    if (!selectedStrategyId) return;
    
    try {
      if (deployMode === 'dry-run') {
        initShadowWallet(initialBalance);
      }
      const botId = createBot(selectedStrategyId, deployMode, selectedSymbol, selectedTimeframe);
      
      // Start the bot immediately
      startBot(botId);
      
      // If dry-run mode, start ticker feed
      if (deployMode === 'dry-run') {
        // Find the newly created bot
        setTimeout(() => {
          const newBot = bots.find(b => b.id === botId);
          if (newBot) {
            startWebSocketFeed(newBot);
          }
        }, 500);
      }
      
      setShowDeployModal(false);
      setSelectedStrategyId('');
      setSelectedSymbol('BTCUSDT');
      setSelectedTimeframe('15m');
    } catch (error) {
      console.error('Failed to deploy strategy:', error);
      alert('Failed to deploy strategy. Please try again.');
    }
  };

  const startWebSocketFeed = (bot: BotState) => {
    const strategy = strategies.find(s => s.id === bot.strategyId);
    if (!strategy) return;

    const ensureEngine = () => {
      let engine = engineRefs.current.get(bot.id);
      if (!engine) {
        engine = new BotExecutionEngine();
        engineRefs.current.set(bot.id, engine);
      }
      engine.start(bot.id, strategy, () => lastPriceRef.current.get(bot.id) || 0);
    };

    // Use bot's symbol if specified, otherwise fallback to strategy's symbol
    const symbol = bot.symbol || strategy.symbol;

    // Use our API endpoint instead of calling Binance directly
    const fetchTicker = async () => {
      try {
        const response = await fetch(`/api/market/ticker?symbol=${symbol}&type=spot`);
        const result = await response.json();
        
        if (result.success && result.ticker) {
          lastPriceRef.current.set(bot.id, result.ticker.lastPrice);
          updateBotTicker(bot.id, result.ticker);
          ensureEngine();
        }
      } catch (error) {
        console.error('Failed to fetch ticker:', error);
        // Don't throw, just log - we'll retry on next interval
      }
    };
    
    // Initial fetch
    fetchTicker();
    ensureEngine();
    
    // Set up interval for continuous updates
    const interval = setInterval(fetchTicker, 3000); // Update every 3 seconds
    
    botTickerIntervalRef.current.set(bot.id, interval);
  };

  const formatPnl = (pnl: number) => {
    return pnl >= 0 ? `+$${pnl.toFixed(2)}` : `-$${Math.abs(pnl).toFixed(2)}`;
  };

  const formatUptime = (startedAt: number) => {
    if (!startedAt) return '0h 0m';
    const ms = Date.now() - startedAt;
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  // Stats calculations
  const activeBots = bots.filter(b => b.status === 'running');
  const totalPnl = bots.reduce((sum, b) => sum + b.pnl, 0);
  const totalExecutions = bots.reduce((sum, b) => sum + b.tradesCount, 0);
  const avgWinRate = bots.length > 0 
    ? (bots.filter(b => b.pnl > 0).length / bots.length * 100).toFixed(1) 
    : '0.0';

  if (!mounted) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-7 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex justify-between items-center bg-slate-900/40 p-6 rounded-xl border border-slate-800/60 backdrop-blur-md">
        <div>
          <h2 className="text-2xl font-black tracking-tight uppercase text-slate-100">Bot Command</h2>
          <p className="text-xs text-slate-500 uppercase font-bold tracking-wider mt-1">Real-time execution monitoring</p>
        </div>
        <button 
          className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider shadow-lg shadow-blue-500/20 transition-all active:scale-95 group"
          onClick={() => setShowDeployModal(true)}
        >
          <Plus size={14} className="group-hover:rotate-90 transition-transform" />
          <span>Deploy Strategy</span>
        </button>
      </div>

      {/* Deploy Strategy Modal */}
      {showDeployModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-2xl w-full mx-4 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold">Deploy Strategy</h3>
              <button
                onClick={() => setShowDeployModal(false)}
                className="text-slate-500 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-6">
              {/* Strategy Selection */}
              <div>
                <label className="block text-xs text-slate-500 uppercase tracking-wider mb-2 font-bold">
                  Select Strategy (Logic/Rules)
                </label>
                {strategies.length > 0 ? (
                  <select
                    value={selectedStrategyId}
                    onChange={(e) => setSelectedStrategyId(e.target.value)}
                    className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                  >
                    <option value="">-- Select a strategy --</option>
                    {strategies.map((strategy) => (
                      <option key={strategy.id} value={strategy.id}>
                        {strategy.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-500 text-sm">
                    No strategies available. Create one first in AI Strategy Forge.
                  </div>
                )}
                <p className="text-xs text-slate-500 mt-2">
                  The trading logic and entry/exit rules
                </p>
              </div>

              {/* Symbol and Timeframe Selection */}
              <div className="grid grid-cols-2 gap-4">
                {/* Symbol Selection */}
                <div>
                  <label className="block text-xs text-slate-500 uppercase tracking-wider mb-2 font-bold">
                    Trading Pair
                  </label>
                  {topPairs.length > 0 ? (
                    <select
                      value={selectedSymbol}
                      onChange={(e) => setSelectedSymbol(e.target.value)}
                      className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                    >
                      {topPairs.map((pair) => (
                        <option key={pair.symbol} value={pair.symbol}>
                          {pair.symbol}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={selectedSymbol}
                      onChange={(e) => setSelectedSymbol(e.target.value.toUpperCase())}
                      className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                      placeholder="BTCUSDT"
                    />
                  )}
                </div>

                {/* Timeframe Selection */}
                <div>
                  <label className="block text-xs text-slate-500 uppercase tracking-wider mb-2 font-bold">
                    Timeframe
                  </label>
                  <select
                    value={selectedTimeframe}
                    onChange={(e) => setSelectedTimeframe(e.target.value as any)}
                    className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                  >
                    <option value="1m">1 minute</option>
                    <option value="5m">5 minutes</option>
                    <option value="15m">15 minutes</option>
                    <option value="30m">30 minutes</option>
                    <option value="1h">1 hour</option>
                    <option value="4h">4 hours</option>
                    <option value="1d">1 day</option>
                  </select>
                </div>
              </div>

              {/* Deployment Mode */}
              <div>
                <label className="block text-xs text-slate-500 uppercase tracking-wider mb-3 font-bold">
                  Deployment Mode
                </label>
                <div className="grid grid-cols-2 gap-4">
                  {/* Dry Run */}
                  <button
                    onClick={() => setDeployMode('dry-run')}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      deployMode === 'dry-run'
                        ? 'border-blue-500 bg-blue-500/10'
                        : 'border-slate-800 bg-slate-950/50 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <TestTube size={24} className={deployMode === 'dry-run' ? 'text-blue-500' : 'text-slate-500'} />
                      <h4 className="font-bold text-left">Dry Run</h4>
                    </div>
                    <p className="text-xs text-slate-500 text-left">
                      Forward testing with real-time WebSocket data. No real trades executed. Perfect for testing strategies.
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <Activity size={14} className="text-emerald-500" />
                      <span className="text-xs text-emerald-500 font-bold">Live Price Feed</span>
                    </div>
                  </button>

                  {/* Live Trading */}
                  <button
                    onClick={() => setDeployMode('live')}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      deployMode === 'live'
                        ? 'border-amber-500 bg-amber-500/10'
                        : 'border-slate-800 bg-slate-950/50 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <Zap size={24} className={deployMode === 'live' ? 'text-amber-500' : 'text-slate-500'} />
                      <h4 className="font-bold text-left">Live Trading</h4>
                    </div>
                    <p className="text-xs text-slate-500 text-left">
                      Execute real trades on connected exchange. Real money at risk. Requires API keys configured.
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <AlertCircle size={14} className="text-amber-500" />
                      <span className="text-xs text-amber-500 font-bold">Real Money</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Initial Balance (for dry-run) */}
              {deployMode === 'dry-run' && (
                <div>
                  <label className="block text-xs text-slate-500 uppercase tracking-wider mb-2 font-bold">
                    Initial Balance (USDT)
                  </label>
                  <input
                    type="number"
                    value={initialBalance}
                    onChange={(e) => setInitialBalance(parseFloat(e.target.value))}
                    className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-3 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                    placeholder="10000"
                  />
                  <p className="text-xs text-slate-500 mt-2">
                    Virtual balance for simulated trading
                  </p>
                </div>
              )}

              {/* Deploy Button */}
              <div className="flex gap-3 pt-4 border-t border-slate-800">
                <button
                  onClick={() => setShowDeployModal(false)}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-bold py-3 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeployStrategy}
                  disabled={!selectedStrategyId || strategies.length === 0}
                  className={`flex-1 font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 ${
                    deployMode === 'dry-run'
                      ? 'bg-blue-600 hover:bg-blue-500 text-white'
                      : 'bg-amber-600 hover:bg-amber-500 text-white'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {deployMode === 'dry-run' ? <TestTube size={18} /> : <Zap size={18} />}
                  <span>Deploy {deployMode === 'dry-run' ? 'for Testing' : 'Live'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bot Grid */}
      {bots.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {bots.map((bot) => (
            <Card 
              key={bot.id} 
              title={getStrategyName(bot.strategyId)} 
              action={
                <button
                  onClick={() => {
                    cleanupBot(bot.id);
                    removeBot(bot.id);
                  }}
                  className="p-1 rounded-md hover:bg-slate-800 text-slate-600 hover:text-rose-400 transition-all cursor-pointer"
                >
                  <MoreHorizontal size={14} />
                </button>
              }
            >
              <div className="space-y-5">
                {/* Market & Performance */}
                <div className="flex justify-between items-end bg-slate-950/40 p-3 rounded-lg border border-slate-800/40">
                  <div className="space-y-0.5">
                    <div className="text-[8px] text-slate-600 font-black uppercase tracking-[0.2em]">Market Context</div>
                    <div className="text-sm font-black text-slate-100">{getBotSymbol(bot)}</div>
                    <div className="text-[10px] text-blue-500 font-bold uppercase tracking-widest">{getBotTimeframe(bot)}</div>
                    {bot.mode === 'dry-run' && bot.lastTickerPrice > 0 && (
                      <div className="text-[10px] text-emerald-400 font-mono font-bold flex items-center gap-1.5 mt-1">
                        <Activity size={10} className="animate-pulse" />
                        ${bot.lastTickerPrice.toFixed(2)}
                      </div>
                    )}
                  </div>
                  <div className="text-right space-y-0.5">
                    <div className="text-[8px] text-slate-600 font-black uppercase tracking-[0.2em]">Performance</div>
                    <div className={`text-sm font-black font-mono ${bot.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {formatPnl(bot.pnl)} <span className="text-[10px] opacity-60 ml-1 font-bold">({bot.pnlPercent.toFixed(1)}%)</span>
                    </div>
                  </div>
                </div>
                
                {/* Stats */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-2.5 rounded-lg bg-slate-900/40 border border-slate-800/60">
                    <div className="text-[8px] text-slate-600 uppercase font-black tracking-widest">Uptime</div>
                    <div className="text-xs font-mono font-black text-slate-300 mt-0.5">{formatUptime(bot.startedAt)}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900/40 border border-slate-800/60">
                    <div className="text-[8px] text-slate-600 uppercase font-black tracking-widest">Executions</div>
                    <div className="text-xs font-mono font-black text-slate-300 mt-0.5">{bot.tradesCount.toLocaleString()}</div>
                  </div>
                </div>

                {/* Errors */}
                {bot.errors.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-rose-500/5 border border-rose-500/20 text-rose-400 text-[10px] font-bold">
                    <div className="flex items-center gap-2">
                      <AlertCircle size={12} />
                      <span className="line-clamp-1">{bot.errors[bot.errors.length - 1]}</span>
                    </div>
                  </div>
                )}

                {/* Controls */}
                <div className="flex items-center space-x-3 pt-4 border-t border-slate-800/50">
                  <div className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest border transition-all ${
                    bot.mode === 'live' 
                      ? 'bg-amber-500/10 text-amber-500 border-amber-500/30' 
                      : 'bg-slate-800 text-slate-500 border-slate-700/50'
                  }`}>
                    {bot.mode === 'live' ? 'Production' : 'Simulation'}
                  </div>
                  <div className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest transition-all ${
                    bot.status === 'running' 
                      ? 'bg-emerald-500/10 text-emerald-500' 
                      : bot.status === 'error'
                      ? 'bg-rose-500/10 text-rose-400'
                      : 'bg-slate-800 text-slate-500'
                  }`}>
                    {bot.status}
                  </div>
                  <div className="flex-1"></div>
                  <div className="flex items-center space-x-2">
                    <button 
                      onClick={() => toggleBotStatus(bot)}
                      className={`p-2 rounded-lg border transition-all ${
                        bot.status === 'running' 
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-500 hover:bg-amber-500 hover:text-white' 
                          : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500 hover:bg-emerald-500 hover:text-white'
                      }`}
                      title={bot.status === 'running' ? 'Pause Execution' : 'Resume Execution'}
                    >
                      {bot.status === 'running' ? <Pause size={14} /> : <Play size={14} />}
                    </button>
                    <button className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-400 hover:bg-blue-600 hover:text-white hover:border-blue-500 transition-all">
                      <LineChart size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card title="No Active Bots">
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Bot size={48} className="text-slate-700 mb-4" />
            <h3 className="text-lg font-bold text-slate-400 mb-2">No bots deployed yet</h3>
            <p className="text-sm text-slate-600 mb-4">Create a strategy first, then deploy it as a bot</p>
            <button 
              onClick={() => window.location.href = '/strategy'}
              className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-xl text-sm font-bold transition-all"
            >
              Create Strategy
            </button>
          </div>
        </Card>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border bg-slate-900/50 border-slate-800 backdrop-blur-md">
          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Active Bots</div>
          <div className="text-xl font-black font-mono text-emerald-400">
            {activeBots.length}
          </div>
        </div>
        <div className="p-5 rounded-2xl border bg-slate-900/50 border-slate-800 backdrop-blur-md">
          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Total PnL</div>
          <div className={`text-xl font-black font-mono ${totalPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {formatPnl(totalPnl)}
          </div>
        </div>
        <div className="p-5 rounded-2xl border bg-slate-900/50 border-slate-800 backdrop-blur-md">
          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Total Executions</div>
          <div className="text-xl font-black font-mono text-slate-200">
            {totalExecutions.toLocaleString()}
          </div>
        </div>
        <div className="p-5 rounded-2xl border bg-slate-900/50 border-slate-800 backdrop-blur-md">
          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Win Rate</div>
          <div className="text-xl font-black font-mono text-blue-400">
            {avgWinRate}%
          </div>
        </div>
      </div>
    </div>
  );
}
