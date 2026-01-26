'use client';

import { useState, useCallback, useEffect } from 'react';
import { 
  Sparkles, 
  Zap, 
  Cpu,
  TrendingUp,
  TrendingDown,
  History,
  ShieldCheck,
  Loader2,
  AlertCircle,
  CheckCircle,
  Play,
  Trash2,
} from 'lucide-react';
import { Card } from '@/components/ui';
import { useStrategyStore, type Strategy } from '@/lib/stores/strategy';

interface FuturesPair {
  symbol: string;
  quoteVolume: number;
  priceChangePercent: number;
}

export default function StrategyPage() {
  const { 
    strategies, 
    activeStrategyId, 
    isBacktesting,
    addStrategy, 
    updateStrategy,
    deleteStrategy, 
    setActiveStrategy,
    setBacktestResult,
    setBacktesting,
    toggleStrategyActive,
  } = useStrategyStore();
  
  const [prompt, setPrompt] = useState('');
  const [symbol, setSymbol] = useState('SOLUSDT');
  const [timeframe, setTimeframe] = useState<Strategy['timeframe']>('15m');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [topPairs, setTopPairs] = useState<FuturesPair[]>([]);
  const [backtestResult, setLocalBacktestResult] = useState<{
    profit: string;
    drawdown: string;
    trades: number;
    sharpe: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [logs, setLogs] = useState<{ time: string; message: string; color: string }[]>([
    { time: '04:22:10', message: 'Initializing Gemini 3.0 Reasoning Engine (v3.4.2)...', color: 'text-blue-500' },
    { time: '04:22:11', message: 'Local DuckDB instance verified. Storage state: Healthy.', color: 'text-blue-500' },
    { time: '04:22:12', message: 'System ready. Awaiting strategy input...', color: 'text-emerald-500' },
  ]);

  // Editable strategy selection & state
  const [selectedStrategyIdForEdit, setSelectedStrategyIdForEdit] = useState<string>('');
  const [editableStrategy, setEditableStrategy] = useState<Strategy | null>(null);
  const [selectedStrategyForView, setSelectedStrategyForView] = useState<string | null>(null);

  const selectedStrategy = strategies.find(s => s.id === activeStrategyId);
  const viewStrategy = strategies.find(s => s.id === selectedStrategyForView);

  // Fetch top pairs on mount and add demo strategy if none exist
  useEffect(() => {
    const fetchTopPairs = async () => {
      try {
        const response = await fetch('/api/market/futures-pairs');
        const data = await response.json();
        if (data.success && data.pairs) {
          setTopPairs(data.pairs.slice(0, 50)); // Top 50 pairs
        }
      } catch (err) {
        console.error('Failed to fetch top pairs:', err);
      }
    };
    fetchTopPairs();

    // Add demo RSI strategy if no strategies exist
    if (strategies.length === 0) {
      const demoStrategyData = {
        name: "Demo RSI Mean Reversion Strategy",
        description: "Buy when RSI indicates oversold conditions (< 30) and sell when overbought (> 70). Classic mean reversion approach with risk management.",
        symbol: "BTCUSDT",
        timeframe: "15m" as const,
        rules: [
          {
            id: "rule_1_buy_oversold",
            name: "Buy on RSI Oversold",
            action: "buy" as const,
            conditions: [
              {
                indicator: "RSI" as const,
                period: 14,
                comparison: "<" as const,
                value: 30
              }
            ],
            conditionLogic: "AND" as const,
            orderType: "market" as const,
            sizeType: "percent_balance" as const,
            size: 10,
            limitOffsetPercent: 0,
            stopLoss: 2,
            takeProfit: 5
          },
          {
            id: "rule_2_sell_overbought",
            name: "Sell on RSI Overbought",
            action: "close_long" as const,
            conditions: [
              {
                indicator: "RSI" as const,
                period: 14,
                comparison: ">" as const,
                value: 70
              }
            ],
            conditionLogic: "AND" as const,
            orderType: "market" as const,
            sizeType: "percent_balance" as const,
            size: 100,
            limitOffsetPercent: 0,
            stopLoss: 0,
            takeProfit: 0
          }
        ],
        isActive: false,
        generatedCode: {
          prompt: "Create a mean reversion strategy using RSI. Buy when RSI drops below 30 (oversold), sell when RSI goes above 70 (overbought). Use 15-minute timeframe on BTCUSDT with 10% position size and 2% stop loss.",
          strategyJson: JSON.stringify({
            name: "Demo RSI Mean Reversion Strategy",
            description: "Buy when RSI indicates oversold conditions (< 30) and sell when overbought (> 70). Classic mean reversion approach with risk management.",
            rules: [
              {
                id: "rule_1_buy_oversold",
                name: "Buy on RSI Oversold",
                action: "buy",
                conditions: [
                  {
                    indicator: "RSI",
                    period: 14,
                    comparison: "<",
                    value: 30
                  }
                ],
                conditionLogic: "AND",
                orderType: "market",
                sizeType: "percent_balance",
                size: 10,
                limitOffsetPercent: 0,
                stopLoss: 2,
                takeProfit: 5
              },
              {
                id: "rule_2_sell_overbought",
                name: "Sell on RSI Overbought",
                action: "close_long",
                conditions: [
                  {
                    indicator: "RSI",
                    period: 14,
                    comparison: ">",
                    value: 70
                  }
                ],
                conditionLogic: "AND",
                orderType: "market",
                sizeType: "percent_balance",
                size: 100,
                limitOffsetPercent: 0,
                stopLoss: 0,
                takeProfit: 0
              }
            ]
          }, null, 2)
        }
      };
      
      const demoId = addStrategy(demoStrategyData);
      setSelectedStrategyForView(demoId);
      addLog('📘 Demo RSI strategy loaded for your reference', 'text-blue-500');
    }
  }, []);

  // Load editable strategy when selected
  useEffect(() => {
    if (selectedStrategyIdForEdit) {
      const strat = strategies.find(s => s.id === selectedStrategyIdForEdit) || null;
      // Deep clone to avoid mutating store until save
      setEditableStrategy(strat ? JSON.parse(JSON.stringify(strat)) : null);
    } else {
      setEditableStrategy(null);
    }
  }, [selectedStrategyIdForEdit, strategies]);

  // Editing helpers
  const updateEditableField = (field: keyof Strategy, value: any) => {
    if (!editableStrategy) return;
    setEditableStrategy({ ...editableStrategy, [field]: value });
  };

  const updateRuleField = (ruleId: string, field: keyof Strategy['rules'][number], value: any) => {
    if (!editableStrategy) return;
    setEditableStrategy({
      ...editableStrategy,
      rules: editableStrategy.rules.map(r => r.id === ruleId ? { ...r, [field]: value } : r)
    });
  };

  const addRule = () => {
    if (!editableStrategy) return;
    const newRuleId = `rule_${editableStrategy.rules.length + 1}_${Math.random().toString(36).slice(2,7)}`;
    const newRule = {
      id: newRuleId,
      name: `Rule ${editableStrategy.rules.length + 1}`,
      action: 'buy' as const,
      conditions: [],
      conditionLogic: 'AND' as const,
      orderType: 'market' as const,
      sizeType: 'percent_balance' as const,
      size: 1,
      limitOffsetPercent: 0,
      stopLoss: 0,
      takeProfit: 0,
    };
    setEditableStrategy({ ...editableStrategy, rules: [...editableStrategy.rules, newRule] });
  };

  const removeRule = (ruleId: string) => {
    if (!editableStrategy) return;
    setEditableStrategy({
      ...editableStrategy,
      rules: editableStrategy.rules.filter(r => r.id !== ruleId)
    });
  };

  const updateRuleConditionsJson = (ruleId: string, json: string) => {
    try {
      const parsed = JSON.parse(json);
      updateRuleField(ruleId, 'conditions', parsed);
      setError(null);
    } catch (e) {
      setError('Invalid JSON for conditions.');
    }
  };

  const saveStrategyEdits = () => {
    if (!editableStrategy) return;
    updateStrategy(editableStrategy.id, {
      name: editableStrategy.name,
      description: editableStrategy.description,
      symbol: editableStrategy.symbol,
      timeframe: editableStrategy.timeframe,
      rules: editableStrategy.rules,
    });
    setSuccess('Strategy updated successfully');
  };

  const addLog = (message: string, color: string = 'text-blue-500') => {
    const time = new Date().toLocaleTimeString('en-US', { hour12: false }).slice(0, 8);
    setLogs(prev => [...prev, { time, message, color }]);
  };

  // Generate strategy and backtest
  const runBacktest = useCallback(async () => {
    if (!prompt.trim()) return;
    
    setIsAnalyzing(true);
    setError(null);
    setSuccess(null);
    setLocalBacktestResult(null);
    
    addLog(`Parsing strategy: "${prompt.slice(0, 50)}..."`, 'text-blue-500');
    
    try {
      // Parse strategy
      addLog('Sending to Gemini 3.0 for analysis...', 'text-blue-500');
      const parseResponse = await fetch('/api/strategy/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      
      const parseData = await parseResponse.json();
      
      if (!parseResponse.ok) {
        throw new Error(parseData.error || 'Failed to generate strategy');
      }
      
      addLog('Strategy logic compiled successfully.', 'text-emerald-500');
      
      const strategyData = parseData.strategy;
      const id = addStrategy({
        name: strategyData.name,
        description: strategyData.description,
        symbol,
        timeframe,
        rules: strategyData.rules.map((r: any, idx: number) => ({
          ...r,
          id: r.id || `rule_${idx + 1}`,
        })),
        isActive: false,
        generatedCode: {
          prompt: prompt,
          strategyJson: JSON.stringify(strategyData, null, 2),
          geminiResponse: parseData.raw || undefined,
        },
      });
      
      setActiveStrategy(id);
      setSelectedStrategyForView(id);
      
      // Fetch klines and run backtest
      addLog(`Fetching historical data for ${symbol}...`, 'text-blue-500');
      const klinesResponse = await fetch(
        `/api/market/klines?symbol=${symbol}&interval=${timeframe}&limit=1000`
      );
      const klinesData = await klinesResponse.json();
      
      if (!klinesResponse.ok || !klinesData.klines) {
        throw new Error('Failed to fetch historical data');
      }
      
      addLog(`Loaded ${klinesData.klines.length} candles. Running backtest...`, 'text-blue-500');
      
      // Run backtest
      const { runBacktest: runBacktestEngine } = await import('@/lib/engine/backtest');
      const result = runBacktestEngine(
        { ...strategyData, id, symbol, timeframe, isActive: false },
        klinesData.klines,
        10000
      );
      
      setBacktestResult(id, result);
      
      // Format results for display
      setLocalBacktestResult({
        profit: `${result.netProfitPercent >= 0 ? '+' : ''}${result.netProfitPercent.toFixed(1)}%`,
        drawdown: `${result.maxDrawdownPercent.toFixed(1)}%`,
        trades: result.totalTrades,
        sharpe: parseFloat(result.sharpeRatio.toFixed(1)),
      });
      
      addLog('Strategy compiled. PnL Vectorization successful.', 'text-emerald-500');
      setSuccess('Strategy created and backtested successfully!');
      
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Generation failed';
      setError(errorMsg);
      addLog(`Error: ${errorMsg}`, 'text-rose-500');
    } finally {
      setIsAnalyzing(false);
    }
  }, [prompt, symbol, timeframe, addStrategy, setActiveStrategy, setBacktestResult]);

  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
      {/* AI Strategy Forge Card */}
      <Card title="AI Strategy Forge" action={<Sparkles className="text-purple-400" size={18} />}>
        <div className="space-y-4">
          {/* Generated Strategies Selector */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-1">
              <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-2">Generated Strategies</label>
              <select
                value={selectedStrategyIdForEdit}
                onChange={(e) => setSelectedStrategyIdForEdit(e.target.value)}
                className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
              >
                <option value="">-- Select a strategy --</option>
                {strategies.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.symbol} · {s.timeframe})
                  </option>
                ))}
              </select>
            </div>

            {/* Symbol and Timeframe Selection */}
            <div>
              <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-2">Trading Pair</label>
              {topPairs.length > 0 ? (
                <select
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value)}
                  className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                >
                  {topPairs.map((pair) => (
                    <option key={pair.symbol} value={pair.symbol}>
                      {pair.symbol} - ${(pair.quoteVolume / 1e9).toFixed(2)}B vol ({pair.priceChangePercent >= 0 ? '+' : ''}{pair.priceChangePercent.toFixed(2)}%)
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                  className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                  placeholder="SOLUSDT"
                />
              )}
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-2">Timeframe</label>
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value as Strategy['timeframe'])}
                className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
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

          {/* Strategy Prompt */}
          <div className="relative">
            <textarea 
              className="w-full h-40 bg-slate-950/50 border border-slate-800 rounded-2xl p-4 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none resize-none transition-all placeholder:text-slate-600"
              placeholder="Describe your strategy in natural language (e.g., 'Buy SOL on Hyperliquid when RSI < 30 on 15m chart, sell when profit hits 5% or EMA crossover...')"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
            <div className="absolute bottom-4 right-4 text-[10px] text-slate-600 font-mono uppercase tracking-widest">
              Gemini 3.0 Flash Engine
            </div>
          </div>

          {/* Generate Button */}
          <div className="flex space-x-3">
            <button 
              onClick={runBacktest}
              disabled={isAnalyzing || !prompt}
              className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-4 rounded-2xl transition-all flex items-center justify-center space-x-2 shadow-lg shadow-blue-900/20 active:scale-[0.98]"
            >
              {isAnalyzing ? <Cpu className="animate-spin" size={20} /> : <Zap size={20} />}
              <span>{isAnalyzing ? 'Processing Logic...' : 'Generate & Backtest'}</span>
            </button>
          </div>

          {/* Status Messages */}
          {error && (
            <div className="flex items-center gap-2 text-sm text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3">
              <AlertCircle size={16} />
              {error}
            </div>
          )}
          
          {success && (
            <div className="flex items-center gap-2 text-sm text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3">
              <CheckCircle size={16} />
              {success}
            </div>
          )}
        </div>
      </Card>

      {/* Selected Strategy Editor */}
      {editableStrategy && (
        <Card title="Edit Selected Strategy">
          <div className="space-y-4">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-2">Name</label>
                <input
                  type="text"
                  value={editableStrategy.name}
                  onChange={(e) => updateEditableField('name', e.target.value)}
                  className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-2">Timeframe</label>
                <select
                  value={editableStrategy.timeframe}
                  onChange={(e) => updateEditableField('timeframe', e.target.value as Strategy['timeframe'])}
                  className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                >
                  <option value="1m">1m</option>
                  <option value="5m">5m</option>
                  <option value="15m">15m</option>
                  <option value="30m">30m</option>
                  <option value="1h">1h</option>
                  <option value="4h">4h</option>
                  <option value="1d">1d</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-2">Description</label>
              <textarea
                value={editableStrategy.description}
                onChange={(e) => updateEditableField('description', e.target.value)}
                className="w-full h-24 bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
              />
            </div>

            {/* Rules Editor */}
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold">Order Implementation Rules</h4>
              <button onClick={addRule} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs">+ Add Rule</button>
            </div>
            <div className="space-y-3">
              {editableStrategy.rules.map((rule) => (
                <div key={rule.id} className="p-3 rounded-xl bg-slate-950/40 border border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <input
                      value={rule.name}
                      onChange={(e) => updateRuleField(rule.id, 'name', e.target.value)}
                      className="bg-transparent border-b border-slate-700 focus:border-blue-500 outline-none text-sm flex-1 mr-3"
                    />
                    <button onClick={() => removeRule(rule.id)} className="text-xs text-rose-400 hover:text-rose-300">Remove</button>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[10px] text-slate-500 uppercase mb-1">Action</label>
                      <select value={rule.action} onChange={(e) => updateRuleField(rule.id, 'action', e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs">
                        <option value="buy">Buy</option>
                        <option value="sell">Sell</option>
                        <option value="close_long">Close Long</option>
                        <option value="close_short">Close Short</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 uppercase mb-1">Order Type</label>
                      <select value={rule.orderType} onChange={(e) => updateRuleField(rule.id, 'orderType', e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs">
                        <option value="market">Market</option>
                        <option value="limit">Limit</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 uppercase mb-1">Sizing</label>
                      <select value={rule.sizeType} onChange={(e) => updateRuleField(rule.id, 'sizeType', e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs">
                        <option value="fixed">Fixed</option>
                        <option value="percent_balance">% Balance</option>
                        <option value="percent_position">% Position</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 uppercase mb-1">Size</label>
                      <input type="number" value={rule.size} onChange={(e) => updateRuleField(rule.id, 'size', parseFloat(e.target.value))} className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 uppercase mb-1">Condition Logic</label>
                      <select value={rule.conditionLogic} onChange={(e) => updateRuleField(rule.id, 'conditionLogic', e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs">
                        <option value="AND">AND</option>
                        <option value="OR">OR</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 uppercase mb-1">Limit Offset %</label>
                      <input type="number" value={rule.limitOffsetPercent || 0} onChange={(e) => updateRuleField(rule.id, 'limitOffsetPercent', parseFloat(e.target.value))} className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 uppercase mb-1">Stop Loss %</label>
                      <input type="number" value={rule.stopLoss || 0} onChange={(e) => updateRuleField(rule.id, 'stopLoss', parseFloat(e.target.value))} className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 uppercase mb-1">Take Profit %</label>
                      <input type="number" value={rule.takeProfit || 0} onChange={(e) => updateRuleField(rule.id, 'takeProfit', parseFloat(e.target.value))} className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs" />
                    </div>
                  </div>

                  {/* Conditions JSON Editor */}
                  <div className="mt-3">
                    <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-1">Conditions (JSON)</label>
                    <textarea
                      defaultValue={JSON.stringify(rule.conditions, null, 2)}
                      onBlur={(e) => updateRuleConditionsJson(rule.id, e.target.value)}
                      className="w-full h-28 bg-slate-900 border border-slate-800 rounded px-2 py-2 text-xs font-mono"
                    />
                    <div className="text-[10px] text-slate-500 mt-1">Edit indicator/price conditions as JSON for flexibility</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-3 pt-2">
              <button onClick={saveStrategyEdits} className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 rounded-xl">Save Changes</button>
              <button onClick={() => setSelectedStrategyIdForEdit('')} className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-bold py-2 rounded-xl">Close Editor</button>
            </div>
          </div>
        </Card>
      )}

      {/* Backtest Results */}
      {backtestResult && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-in zoom-in-95 duration-500">
          {[
            { label: 'Net Profit', val: backtestResult.profit, color: backtestResult.profit.startsWith('+') ? 'text-emerald-400' : 'text-rose-400', icon: TrendingUp, bg: 'bg-emerald-500/10' },
            { label: 'Max Drawdown', val: backtestResult.drawdown, color: 'text-rose-400', icon: TrendingDown, bg: 'bg-rose-500/10' },
            { label: 'Total Trades', val: backtestResult.trades, color: 'text-slate-200', icon: History, bg: 'bg-slate-500/10' },
            { label: 'Sharpe Ratio', val: backtestResult.sharpe, color: 'text-blue-400', icon: ShieldCheck, bg: 'bg-blue-500/10' },
          ].map((item, idx) => (
            <div key={idx} className="p-5 rounded-2xl border bg-slate-900/50 border-slate-800 flex flex-col items-center text-center group hover:border-slate-700 transition-colors">
              <div className={`mb-3 p-2 rounded-lg ${item.bg}`}>
                <item.icon className={item.color} size={24} />
              </div>
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">{item.label}</div>
              <div className={`text-xl font-black font-mono ${item.color}`}>{item.val}</div>
            </div>
          ))}
        </div>
      )}

      {/* Strategy List */}
      {strategies.length > 0 && (
        <Card title="Your Strategies">
          <div className="space-y-3 max-h-60 overflow-y-auto custom-scrollbar">
            {strategies.map(strategy => (
              <div 
                key={strategy.id}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  selectedStrategyForView === strategy.id
                    ? 'bg-purple-600/10 border-purple-500/30 ring-2 ring-purple-500/20' 
                    : strategy.id === activeStrategyId 
                    ? 'bg-blue-600/10 border-blue-500/30' 
                    : 'bg-slate-800/30 border-slate-800 hover:border-slate-700'
                }`}
                onClick={() => {
                  console.log('Strategy clicked:', strategy.name, strategy.id);
                  setSelectedStrategyForView(strategy.id);
                  setActiveStrategy(strategy.id);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setSelectedStrategyForView(strategy.id);
                    setActiveStrategy(strategy.id);
                  }
                }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm">{strategy.name}</div>
                    <div className="text-[10px] text-slate-500">{strategy.symbol} • {strategy.timeframe}</div>
                    {selectedStrategyForView === strategy.id && (
                      <div className="text-[9px] text-purple-400 mt-1 font-bold uppercase tracking-wider">
                        ● Selected - View code below
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {strategy.isActive && (
                      <span className="px-2 py-0.5 text-[10px] bg-emerald-500/10 text-emerald-400 rounded-lg font-bold">
                        ACTIVE
                      </span>
                    )}
                    {strategy.backtest && (
                      <span className={`text-xs font-mono font-bold ${
                        strategy.backtest.netProfitPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}>
                        {strategy.backtest.netProfitPercent >= 0 ? '+' : ''}{strategy.backtest.netProfitPercent.toFixed(1)}%
                      </span>
                    )}
                    <button
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        deleteStrategy(strategy.id);
                        if (selectedStrategyForView === strategy.id) {
                          setSelectedStrategyForView(null);
                        }
                      }}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Generated Code Display */}
      {viewStrategy && (
        <Card 
          title={
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-purple-400" />
              <span>Strategy Details - {viewStrategy.name}</span>
            </div>
          }
        >
          <div className="space-y-4">
            {/* Original Prompt (if available) */}
            {viewStrategy.generatedCode?.prompt && (
              <div>
                <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-2 font-bold">
                  Original AI Prompt
                </label>
                <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-4 text-sm text-slate-300">
                  {viewStrategy.generatedCode.prompt}
                </div>
              </div>
            )}

            {/* Strategy Description */}
            {viewStrategy.description && (
              <div>
                <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-2 font-bold">
                  Description
                </label>
                <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-4 text-sm text-slate-300">
                  {viewStrategy.description}
                </div>
              </div>
            )}

            {/* Generated Strategy JSON */}
            <div>
              <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-2 font-bold">
                {viewStrategy.generatedCode ? 'Generated Strategy JSON (Gemini API)' : 'Strategy Configuration'}
              </label>
              <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-4 overflow-x-auto">
                <pre className="text-xs font-mono text-slate-300 whitespace-pre">
                  <code>{viewStrategy.generatedCode?.strategyJson || JSON.stringify({
                    name: viewStrategy.name,
                    description: viewStrategy.description,
                    symbol: viewStrategy.symbol,
                    timeframe: viewStrategy.timeframe,
                    rules: viewStrategy.rules
                  }, null, 2)}</code>
                </pre>
              </div>
              {!viewStrategy.generatedCode && (
                <div className="mt-2 text-xs text-slate-500 italic">
                  💡 This strategy was created before code tracking. Showing current configuration.
                </div>
              )}
            </div>

            {/* Strategy Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-slate-950/30 border border-slate-800 rounded-xl p-3 text-center">
                <div className="text-[10px] text-slate-500 uppercase mb-1">Rules</div>
                <div className="text-lg font-bold text-blue-400">{viewStrategy.rules.length}</div>
              </div>
              <div className="bg-slate-950/30 border border-slate-800 rounded-xl p-3 text-center">
                <div className="text-[10px] text-slate-500 uppercase mb-1">Symbol</div>
                <div className="text-lg font-bold text-purple-400">{viewStrategy.symbol}</div>
              </div>
              <div className="bg-slate-950/30 border border-slate-800 rounded-xl p-3 text-center">
                <div className="text-[10px] text-slate-500 uppercase mb-1">Timeframe</div>
                <div className="text-lg font-bold text-emerald-400">{viewStrategy.timeframe}</div>
              </div>
              <div className="bg-slate-950/30 border border-slate-800 rounded-xl p-3 text-center">
                <div className="text-[10px] text-slate-500 uppercase mb-1">Created</div>
                <div className="text-lg font-bold text-slate-300">
                  {new Date(viewStrategy.createdAt).toLocaleDateString()}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={() => {
                  const jsonToCopy = viewStrategy.generatedCode?.strategyJson || JSON.stringify({
                    name: viewStrategy.name,
                    description: viewStrategy.description,
                    symbol: viewStrategy.symbol,
                    timeframe: viewStrategy.timeframe,
                    rules: viewStrategy.rules
                  }, null, 2);
                  navigator.clipboard.writeText(jsonToCopy);
                  setSuccess('Strategy JSON copied to clipboard!');
                  setTimeout(() => setSuccess(null), 3000);
                }}
                className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2"
              >
                <Cpu size={16} />
                Copy JSON
              </button>
              <button
                onClick={() => setSelectedStrategyIdForEdit(viewStrategy.id)}
                className="flex-1 bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2"
              >
                <Zap size={16} />
                Edit Strategy
              </button>
            </div>
          </div>
        </Card>
      )}
      
      
      {/* System Logs */}
      <Card title="System Logs">
        <div className="text-[11px] font-mono text-slate-500 space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar">
          {logs.map((log, idx) => (
            <div key={idx} className="flex items-center space-x-2">
              <span className={log.color}>[{log.time}]</span>
              <span>{log.message}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
