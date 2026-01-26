'use client';

import { ReactNode } from 'react';

interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: string | number;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  iconColor?: string;
  className?: string;
}

export function StatCard({ 
  icon, 
  label, 
  value, 
  change, 
  changeType = 'neutral',
  iconColor = 'text-slate-400',
  className = '' 
}: Readonly<StatCardProps>) {
  const changeColors = {
    positive: 'text-emerald-400',
    negative: 'text-rose-400',
    neutral: 'text-slate-400',
  };
  
  return (
    <div className={`rounded-2xl border border-slate-800 p-5 bg-slate-900/50 backdrop-blur-md hover:border-slate-700/50 transition-all ${className}`}>
      <div className="flex flex-col items-center text-center space-y-3">
        <div className={iconColor}>
          {icon}
        </div>
        <div>
          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">
            {label}
          </div>
          <div className="text-xl font-black font-mono text-slate-200">
            {value}
          </div>
          {change && (
            <div className={`text-xs font-bold mt-1 ${changeColors[changeType]}`}>
              {change}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
