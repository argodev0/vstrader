'use client';

import React, { useRef, useState, useCallback, useEffect, useMemo, memo } from 'react';

interface VirtualizedListProps<T> {
  items: T[];
  itemHeight: number;
  containerHeight: number;
  renderItem: (item: T, index: number) => React.ReactNode;
  keyExtractor: (item: T, index: number) => string;
  overscan?: number;
  className?: string;
}

function VirtualizedListInner<T>({
  items,
  itemHeight,
  containerHeight,
  renderItem,
  keyExtractor,
  overscan = 5,
  className = '',
}: Readonly<VirtualizedListProps<T>>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  const { startIndex, endIndex, offsetY, visibleItems } = useMemo(() => {
    const totalHeight = items.length * itemHeight;
    const startIdx = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const visibleCount = Math.ceil(containerHeight / itemHeight);
    const endIdx = Math.min(items.length - 1, startIdx + visibleCount + overscan * 2);
    
    return {
      startIndex: startIdx,
      endIndex: endIdx,
      offsetY: startIdx * itemHeight,
      visibleItems: items.slice(startIdx, endIdx + 1),
    };
  }, [items, itemHeight, scrollTop, containerHeight, overscan]);

  const totalHeight = items.length * itemHeight;

  return (
    <div
      ref={containerRef}
      className={`overflow-y-auto ${className}`}
      style={{ height: containerHeight }}
      onScroll={handleScroll}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        <div style={{ transform: `translateY(${offsetY}px)` }}>
          {visibleItems.map((item, idx) => (
            <div
              key={keyExtractor(item, startIndex + idx)}
              style={{ height: itemHeight }}
            >
              {renderItem(item, startIndex + idx)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Memoized wrapper to prevent unnecessary re-renders
export const VirtualizedList = memo(VirtualizedListInner) as typeof VirtualizedListInner;

// Hook for managing virtualized list state with real-time updates
export function useVirtualizedData<T>(
  data: Map<string, T>,
  sortFn: (a: T, b: T) => number,
  limit: number = 50
) {
  const [sortedData, setSortedData] = useState<T[]>([]);

  useEffect(() => {
    const sorted = Array.from(data.values())
      .sort(sortFn)
      .slice(0, limit);
    setSortedData(sorted);
  }, [data, sortFn, limit]);

  return sortedData;
}

// Optimized ticker row with memo for preventing re-renders
interface TickerItemProps {
  symbol: string;
  price: number;
  priceChange: number;
  priceChangePercent: number;
  volume: number;
  rank: number;
  onClick?: () => void;
}

export const TickerItem = memo(function TickerItem({
  symbol,
  price,
  priceChange,
  priceChangePercent,
  volume,
  rank,
  onClick,
}: TickerItemProps) {
  const isPositive = priceChangePercent >= 0;
  
  return (
    <div
      className="flex items-center justify-between px-4 py-3 hover:bg-[var(--secondary)] transition-colors border-b border-[var(--border)] cursor-pointer"
      onClick={onClick}
    >
      <div className="flex items-center gap-3">
        <span className="text-sm text-[var(--muted-foreground)] w-6">{rank}</span>
        <div>
          <span className="font-medium">{symbol.replace('USDT', '')}</span>
          <span className="text-[var(--muted-foreground)]">/USDT</span>
        </div>
      </div>
      
      <div className="text-right">
        <div className="font-mono">
          ${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 8 })}
        </div>
        <div className={`flex items-center justify-end gap-1 text-sm ${isPositive ? 'text-[var(--chart-green)]' : 'text-[var(--chart-red)]'}`}>
          <span>{isPositive ? '▲' : '▼'}</span>
          <span>{isPositive ? '+' : ''}{priceChangePercent.toFixed(2)}%</span>
        </div>
      </div>
      
      <div className="text-right text-sm text-[var(--muted-foreground)] hidden md:block w-24">
        <div>Vol: ${(volume / 1000000).toFixed(2)}M</div>
      </div>
    </div>
  );
});

// Price flash animation hook
export function usePriceFlash(price: number): 'up' | 'down' | null {
  const prevPriceRef = useRef(price);
  const [flash, setFlash] = useState<'up' | 'down' | null>(null);

  useEffect(() => {
    if (price !== prevPriceRef.current) {
      setFlash(price > prevPriceRef.current ? 'up' : 'down');
      prevPriceRef.current = price;
      
      const timer = setTimeout(() => setFlash(null), 300);
      return () => clearTimeout(timer);
    }
  }, [price]);

  return flash;
}
