'use client';

import { useEffect, useState } from 'react';
import { Wallet, Activity } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useAccountStore } from '@/lib/stores/account';

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/strategy': 'AI Strategy Forge',
  '/terminal': 'Market Terminal',
  '/bots': 'Bot Command',
  '/analysis': 'AI Market Analysis',
  '/history': 'Trade Ledger',
  '/settings': 'Accounts Management',
  '/futures': 'Futures Trading',
};

export function Header() {
  const pathname = usePathname();
  const title = pageTitles[pathname] || 'Dashboard';
  const { totalNetWorth, fetchBalances, isLoading } = useAccountStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    fetchBalances();
  }, [fetchBalances]);

  const formatBalance = (balance: number) => {
    if (balance >= 1000000) {
      return `$${(balance / 1000000).toFixed(2)}M`;
    }
    return `$${balance.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  };

  return (
    <header className="h-20 border-b border-slate-800 flex items-center justify-between px-10 bg-slate-950/60 backdrop-blur-xl z-20">
      <div className="text-sm font-bold text-slate-200 capitalize tracking-wide">{title} Space</div>
      <div className="flex items-center space-x-6">
        {/* Latency Indicator */}
        <div className="hidden lg:flex items-center space-x-6 mr-6 border-r border-slate-800 pr-6">
          <div className="flex flex-col items-end">
            <span className="text-[9px] text-slate-600 uppercase font-bold tracking-tighter">Gas Price (HL)</span>
            <span className="text-xs font-mono font-bold text-slate-300">12.4 Gwei</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[9px] text-slate-600 uppercase font-bold tracking-tighter">Latency</span>
            <span className="text-xs font-mono font-bold text-emerald-500">24ms</span>
          </div>
        </div>
        {/* Global Wallet */}
        <div className="flex items-center space-x-3 bg-slate-900/50 px-4 py-2 border border-slate-800 rounded-2xl shadow-inner transition-all hover:bg-slate-900 cursor-pointer group">
          <Wallet className="w-4 h-4 text-blue-500 group-hover:text-blue-400 transition-colors" />
          <span className="text-sm font-black font-mono">
            {mounted && !isLoading ? formatBalance(totalNetWorth) : '$---'}
          </span>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-slate-700 to-slate-900 border border-slate-700 flex items-center justify-center cursor-pointer hover:border-slate-400 transition-colors shadow-lg">
          <span className="text-xs font-black text-white">JD</span>
        </div>
      </div>
    </header>
  );
}
