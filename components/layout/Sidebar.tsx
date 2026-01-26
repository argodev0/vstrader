'use client';

import Link from 'next/link';
import {
  LayoutDashboard,
  BrainCircuit,
  Terminal,
  Bot,
  LineChart,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { SidebarItem } from '../ui/SidebarItem';

export function Sidebar() {
  return (
    <aside className="w-72 border-r border-slate-800 p-6 flex flex-col space-y-10 bg-slate-950/50 backdrop-blur-3xl z-30">
      <Link href="/dashboard" className="flex items-center space-x-4 px-2 cursor-pointer group">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-700 via-blue-600 to-indigo-500 flex items-center justify-center shadow-xl shadow-blue-500/20 group-hover:shadow-blue-500/40 transition-all">
          <ShieldCheck className="text-white w-7 h-7" />
        </div>
        <div>
          <div className="text-xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 uppercase">
            TITANIUM
          </div>
          <div className="text-[9px] font-bold text-slate-600 uppercase tracking-[0.2em] -mt-1">
            Terminal v1.0.8
          </div>
        </div>
      </Link>

      <nav className="flex-1 space-y-1" id="nav-list">
        <div className="text-[10px] font-bold text-slate-600 uppercase tracking-widest px-4 mb-4">
          Operations
        </div>
        <SidebarItem icon={LayoutDashboard} label="Dashboard" href="/dashboard" />
        <SidebarItem icon={BrainCircuit} label="AI Strategy Forge" href="/strategy" />
        <SidebarItem icon={Terminal} label="Market Terminal" href="/terminal" />
        <SidebarItem icon={Bot} label="Bot Command" href="/bots" />
        
        <div className="text-[10px] font-bold text-slate-600 uppercase tracking-widest px-4 mb-4 mt-8">
          Intelligence
        </div>
        <SidebarItem icon={LineChart} label="AI Market Analysis" href="/analysis" />
      </nav>

      <div className="pt-6 border-t border-slate-800">
        <SidebarItem icon={Settings} label="Accounts Mgmt" href="/settings" />
      </div>
    </aside>
  );
}
