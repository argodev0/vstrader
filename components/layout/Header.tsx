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
    <header className="min-h-[78px] border-b border-slate-800/60 bg-slate-950/70 backdrop-blur-xl z-20">
      <div className="h-full w-full max-w-[1600px] mx-auto flex items-center justify-between px-8 lg:px-12 gap-6 py-3">
        <div className="flex flex-col gap-1">
          <div className="text-[10px] font-black text-blue-500 uppercase tracking-[0.3em]">
            System Space
          </div>
          <div className="text-sm font-bold text-slate-100 tracking-tight">{title}</div>
        </div>
        <div className="flex items-center gap-3.5">
          <div className="hidden lg:flex items-center gap-5 mr-2 border-r border-slate-800/60 pr-4">
            <div className="flex flex-col items-end">
              <span className="text-[8px] text-slate-600 uppercase font-black tracking-tight">
                Network
              </span>
              <div className="flex items-center space-x-1">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-[10px] font-mono font-bold text-emerald-500">Live</span>
              </div>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[8px] text-slate-600 uppercase font-black tracking-tight">
                Latency
              </span>
              <span className="text-[10px] font-mono font-bold text-emerald-500">24ms</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5 bg-slate-900/60 hover:bg-slate-900/80 rounded-xl px-4 py-2 border border-slate-800 transition-all cursor-pointer group shadow-sm">
            <Wallet size={14} className="text-blue-500 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-black font-mono text-slate-200">
              {mounted && !isLoading ? formatBalance(totalNetWorth) : '$---'}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-700 to-slate-900 border border-slate-700 flex items-center justify-center cursor-pointer hover:border-slate-500 transition-all shadow-md">
            <span className="text-[10px] font-black text-white">JD</span>
          </div>
        </div>
      </div>
    </header>
  );
}
