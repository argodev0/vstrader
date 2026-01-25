'use client';

import { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  title?: string;
  action?: ReactNode;
  className?: string;
}

export function Card({ children, title, action, className = '' }: CardProps) {
  return (
    <div className={`rounded-2xl border bg-slate-900/40 border-slate-800/80 p-7 lg:p-8 backdrop-blur-md hover:border-slate-700/50 transition-colors flex flex-col gap-5 ${className}`}>
      {(title || action) && (
        <div className="flex justify-between items-center gap-3 mb-2 px-1">
          {title && <h3 className="text-sm font-bold text-slate-200 uppercase tracking-[0.15em]">{title}</h3>}
          {action}
        </div>
      )}
      <div className="flex flex-col gap-4">
        {children}
      </div>
    </div>
  );
}
