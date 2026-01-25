'use client';

import { useState, useEffect } from 'react';
import { History, Download, FileText } from 'lucide-react';
import { Card } from '@/components/ui';
import { useBotStore, type BotOrder } from '@/lib/stores/bot';
import { useStrategyStore } from '@/lib/stores/strategy';

interface TradeRecord {
  id: string;
  time: string;
  timestamp: number;
  symbol: string;
  side: 'buy' | 'sell';
  price: number;
  amount: number;
  pnl: number;
  status: string;
  botId: string;
  strategyName: string;
}

export default function HistoryPage() {
  const { bots } = useBotStore();
  const { strategies } = useStrategyStore();
  const [mounted, setMounted] = useState(false);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    setMounted(true);
  }, []);

  const getStrategyName = (strategyId: string) => {
    const strategy = strategies.find(s => s.id === strategyId);
    return strategy?.name || 'Unknown';
  };

  const getStrategySymbol = (strategyId: string) => {
    const strategy = strategies.find(s => s.id === strategyId);
    return strategy?.symbol || 'N/A';
  };

  // Collect all trades from all bots
  const allTrades: TradeRecord[] = bots.flatMap(bot => 
    bot.orders
      .filter(order => order.status === 'filled')
      .map(order => ({
        id: order.id,
        time: formatTimeAgo(order.filledAt || order.createdAt),
        timestamp: order.filledAt || order.createdAt,
        symbol: getStrategySymbol(bot.strategyId),
        side: order.side,
        price: order.price,
        amount: order.size,
        pnl: 0, // Will be calculated based on position
        status: 'closed',
        botId: bot.id,
        strategyName: getStrategyName(bot.strategyId),
      }))
  ).sort((a, b) => b.timestamp - a.timestamp);

  const filteredTrades = filter === 'all' 
    ? allTrades 
    : allTrades.filter(t => {
        if (filter === 'wins') return t.pnl > 0;
        if (filter === 'losses') return t.pnl < 0;
        return true;
      });

  // Stats
  const totalTrades = allTrades.length;
  const winningTrades = allTrades.filter(t => t.pnl > 0).length;
  const winRate = totalTrades > 0 ? ((winningTrades / totalTrades) * 100).toFixed(1) : '0.0';
  const totalPnl = allTrades.reduce((sum, t) => sum + t.pnl, 0);
  const avgTrade = totalTrades > 0 ? totalPnl / totalTrades : 0;

  function formatTimeAgo(timestamp: number): string {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return 'Just now';
  }

  const exportCSV = () => {
    const headers = ['Time', 'Symbol', 'Side', 'Price', 'Amount', 'PnL', 'Strategy'];
    const rows = allTrades.map(t => [
      new Date(t.timestamp).toISOString(),
      t.symbol,
      t.side,
      t.price.toString(),
      t.amount.toString(),
      t.pnl.toString(),
      t.strategyName,
    ]);
    
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trades_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  if (!mounted) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-black tracking-tight">Trade Ledger</h2>
          <p className="text-xs text-slate-500">Complete trading history</p>
        </div>
        <div className="flex items-center gap-4">
          <select 
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-sm"
          >
            <option value="all">All Trades</option>
            <option value="wins">Winning Only</option>
            <option value="losses">Losing Only</option>
          </select>
          <button 
            onClick={exportCSV}
            disabled={allTrades.length === 0}
            className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download size={14} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border bg-slate-900/50 border-slate-800 backdrop-blur-md">
          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Total Trades</div>
          <div className="text-xl font-black font-mono text-slate-200">{totalTrades}</div>
        </div>
        <div className="p-5 rounded-2xl border bg-slate-900/50 border-slate-800 backdrop-blur-md">
          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Win Rate</div>
          <div className="text-xl font-black font-mono text-emerald-400">{winRate}%</div>
        </div>
        <div className="p-5 rounded-2xl border bg-slate-900/50 border-slate-800 backdrop-blur-md">
          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Total PnL</div>
          <div className={`text-xl font-black font-mono ${totalPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {totalPnl >= 0 ? '+' : ''}${totalPnl.toFixed(2)}
          </div>
        </div>
        <div className="p-5 rounded-2xl border bg-slate-900/50 border-slate-800 backdrop-blur-md">
          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Avg Trade</div>
          <div className="text-xl font-black font-mono text-blue-400">
            ${avgTrade.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Trade Table */}
      <Card title="Trade History" action={<History size={16} className="text-slate-500" />}>
        {filteredTrades.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-800">
                  <th className="text-left py-3 px-2">Time</th>
                  <th className="text-left py-3 px-2">Symbol</th>
                  <th className="text-left py-3 px-2">Side</th>
                  <th className="text-right py-3 px-2">Price</th>
                  <th className="text-right py-3 px-2">Amount</th>
                  <th className="text-right py-3 px-2">PnL</th>
                  <th className="text-left py-3 px-2">Strategy</th>
                </tr>
              </thead>
              <tbody>
                {filteredTrades.map((trade) => (
                  <tr key={trade.id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-2 text-slate-500 font-mono text-xs">{trade.time}</td>
                    <td className="py-3 px-2 font-bold">{trade.symbol}</td>
                    <td className="py-3 px-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        trade.side === 'buy' 
                          ? 'bg-emerald-500/10 text-emerald-400' 
                          : 'bg-rose-500/10 text-rose-400'
                      }`}>
                        {trade.side}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right font-mono">${trade.price.toLocaleString()}</td>
                    <td className="py-3 px-2 text-right font-mono text-slate-400">{trade.amount}</td>
                    <td className={`py-3 px-2 text-right font-mono font-bold ${
                      trade.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}>
                      {trade.pnl >= 0 ? '+' : ''}${trade.pnl.toFixed(2)}
                    </td>
                    <td className="py-3 px-2 text-slate-400 text-xs">{trade.strategyName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <FileText size={48} className="text-slate-700 mb-4" />
            <h3 className="text-lg font-bold text-slate-400 mb-2">No trades recorded yet</h3>
            <p className="text-sm text-slate-600">Start a trading bot to see your trade history here</p>
          </div>
        )}
      </Card>
    </div>
  );
}
