'use client';

import { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface SidebarItemProps {
  icon: LucideIcon;
  label: string;
  href: string;
}

export function SidebarItem({ icon: Icon, label, href }: SidebarItemProps) {
  const pathname = usePathname();
  const active = pathname === href || (href !== '/' && pathname.startsWith(href));

  return (
    <Link
      href={href}
      className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border transition-all duration-200 group shadow-sm ${
        active
          ? 'bg-blue-600/10 text-blue-50 border-blue-500/40 shadow-[0_20px_50px_-35px_rgba(59,130,246,0.7)]'
          : 'border-slate-800/70 bg-slate-900/30 text-slate-400 hover:border-slate-700/70 hover:bg-slate-900/60 hover:text-slate-100'
      }`}
    >
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center border text-sm font-black ${
        active ? 'border-blue-500/40 bg-blue-500/10 text-blue-300' : 'border-slate-800 bg-slate-950/60 text-slate-400 group-hover:text-slate-100'
      }`}>
        <Icon size={18} className="shrink-0" />
      </div>
      <span className="font-semibold text-sm tracking-tight leading-none">{label}</span>
    </Link>
  );
}
