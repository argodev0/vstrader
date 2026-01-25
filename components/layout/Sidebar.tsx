'use client';

import Link from 'next/link';
import {
  LayoutDashboard,
  BrainCircuit,
  Terminal,
  Bot,
  LineChart,
  History,
  Settings,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { SidebarItem } from '../ui/SidebarItem';
import { Card } from '@/components/ui';

export function Sidebar() {
  return (
    <aside className="w-72 border-r border-slate-900/70 bg-slate-950/80 backdrop-blur-2xl z-30 px-6 py-7 flex flex-col gap-8 shadow-[0_25px_70px_-45px_rgba(0,0,0,0.8)]">
      <Card className="p-4 flex items-center gap-3 bg-slate-900/70 border-slate-800/70 shadow-inner shadow-slate-900/50">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-700 via-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 ring-1 ring-white/10">
          <ShieldCheck className="text-white" size={26} />
        </div>
        <div className="flex flex-col gap-0.5">
          <Link href="/dashboard" className="text-xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-200 to-slate-500 uppercase">
            TITANIUM
          </Link>
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.28em]">Terminal v1.0.7</div>
        </div>
      </Card>

      <nav className="flex-1 space-y-3 overflow-y-auto custom-scrollbar pr-1">
        <Card className="p-3 space-y-2 bg-slate-900/60 border-slate-800/70 shadow-[0_20px_60px_-50px_rgba(59,130,246,0.6)]">
          <div className="text-[10px] uppercase font-black tracking-[0.28em] text-slate-500 px-1">Navigate</div>
          <SidebarItem icon={LayoutDashboard} label="Dashboard" href="/dashboard" />
          <SidebarItem icon={BrainCircuit} label="AI Strategy Forge" href="/strategy" />
          <SidebarItem icon={Terminal} label="Market Terminal" href="/terminal" />
          <SidebarItem icon={Bot} label="Bot Command" href="/bots" />
          <SidebarItem icon={LineChart} label="AI Market Analysis" href="/analysis" />
          <SidebarItem icon={History} label="Trade Ledger" href="/history" />
        </Card>
      </nav>

      <div className="space-y-3">
        <Card className="p-3 space-y-2 bg-slate-900/60 border-slate-800/70">
          <div className="text-[10px] uppercase font-black tracking-[0.28em] text-slate-500 px-1">Systems</div>
          <SidebarItem icon={Settings} label="Accounts Mgmt" href="/settings" />
        </Card>
        <Card className="p-4 flex items-center justify-between bg-gradient-to-r from-slate-900/70 via-slate-900/40 to-slate-900/70 border-slate-800/70 hover:border-emerald-500/30 transition-all cursor-pointer shadow-[0_18px_40px_-30px_rgba(16,185,129,0.6)]">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.45)] animate-pulse"></div>
            <span className="text-[11px] text-slate-200 font-semibold tracking-tight">
              Mainnet Node
            </span>
          </div>
          <Zap size={14} className="text-emerald-400 group-hover:scale-110 transition-transform" />
        </Card>
      </div>
    </aside>
  );
}
