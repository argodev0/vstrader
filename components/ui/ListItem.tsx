'use client';

import { ReactNode } from 'react';

interface ListItemProps {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
}

export function ListItem({ children, onClick, className = '' }: Readonly<ListItemProps>) {
  return (
    <div
      onClick={onClick}
      className={`flex items-center justify-between p-3 hover:bg-slate-800/40 rounded-xl transition-all border border-transparent hover:border-slate-800 ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

interface StatusIndicatorProps {
  status: 'online' | 'offline' | 'warning';
  label: string;
  sublabel?: string;
  className?: string;
}

export function StatusIndicator({ status, label, sublabel, className = '' }: StatusIndicatorProps) {
  const statusColors = {
    online: 'bg-emerald-500',
    offline: 'bg-slate-600',
    warning: 'bg-amber-500',
  };
  
  return (
    <div className={`flex items-center justify-between p-2 rounded-lg bg-slate-800/30 ${className}`}>
      <div className="flex items-center space-x-2">
        <div className={`w-2 h-2 rounded-full ${statusColors[status]} animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]`} />
        <span className="text-sm font-medium text-slate-300">{label}</span>
      </div>
      {sublabel && (
        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">
          {sublabel}
        </span>
      )}
    </div>
  );
}
