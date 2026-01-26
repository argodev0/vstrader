'use client';

import { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, className = '', ...props }: Readonly<InputProps>) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">
          {label}
        </label>
      )}
      <input
        className={`w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold font-mono text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all ${error ? 'border-rose-500' : ''} ${className}`}
        {...props}
      />
      {error && (
        <p className="text-[10px] text-rose-400 ml-1 mt-1">{error}</p>
      )}
    </div>
  );
}
