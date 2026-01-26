'use client';

import { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  title?: string | ReactNode;
  subtitle?: string;
  action?: ReactNode;
  hover?: boolean;
  className?: string;
}

export function Card({ children, title, subtitle, action, hover = false, className = '' }: Readonly<CardProps>) {
  return (
    <div className={`rounded-2xl border border-slate-800 p-5 bg-slate-900/50 backdrop-blur-md ${className}`}>
      {(title || action) && (
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-semibold text-slate-200">{title}</h3>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}
