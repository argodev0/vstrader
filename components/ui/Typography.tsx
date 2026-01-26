'use client';

import { ReactNode, ElementType } from 'react';

interface HeadingProps {
  children: ReactNode;
  level?: 1 | 2 | 3 | 4;
  className?: string;
}

export function Heading({ children, level = 1, className = '' }: Readonly<HeadingProps>) {
  const styles = {
    1: 'text-2xl font-black tracking-tight text-slate-200',
    2: 'text-xl font-bold tracking-tight text-slate-200',
    3: 'text-lg font-bold text-slate-200',
    4: 'text-base font-semibold text-slate-200',
  };

  const tagMap: Record<number, ElementType> = {
    1: 'h1',
    2: 'h2',
    3: 'h3',
    4: 'h4',
  };
  const Tag = tagMap[level] || 'h1';

  return (
    <Tag className={`${styles[level]} ${className}`}>
      {children}
    </Tag>
  );
}

interface TextProps {
  children: ReactNode;
  size?: 'xs' | 'sm' | 'base' | 'lg';
  weight?: 'normal' | 'medium' | 'semibold' | 'bold';
  color?: 'primary' | 'secondary' | 'muted' | 'success' | 'danger' | 'warning';
  mono?: boolean;
  className?: string;
}

export function Text({ 
  children, 
  size = 'sm', 
  weight = 'normal', 
  color = 'primary',
  mono = false,
  className = '' 
}: Readonly<TextProps>) {
  const sizes = {
    xs: 'text-xs',
    sm: 'text-sm',
    base: 'text-base',
    lg: 'text-lg',
  };
  
  const weights = {
    normal: 'font-normal',
    medium: 'font-medium',
    semibold: 'font-semibold',
    bold: 'font-bold',
  };
  
  const colors = {
    primary: 'text-slate-200',
    secondary: 'text-slate-300',
    muted: 'text-slate-500',
    success: 'text-emerald-400',
    danger: 'text-rose-400',
    warning: 'text-amber-400',
  };
  
  return (
    <span className={`${sizes[size]} ${weights[weight]} ${colors[color]} ${mono ? 'font-mono' : ''} ${className}`}>
      {children}
    </span>
  );
}

interface LabelProps {
  children: ReactNode;
  className?: string;
}

export function Label({ children, className = '' }: Readonly<LabelProps>) {
  return (
    <span className={`text-[10px] font-bold text-slate-500 uppercase tracking-widest ${className}`}>
      {children}
    </span>
  );
}
