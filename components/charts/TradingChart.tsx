'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import {
  createChart,
  ColorType,
  CrosshairMode,
  CandlestickSeries,
  HistogramSeries,
  type IChartApi,
  type ISeriesApi,
  type CandlestickData,
  type HistogramData,
  type Time,
} from 'lightweight-charts';
import type { Kline } from '@/lib/exchanges/types';

interface TradingChartProps {
  symbol: string;
  timeframe: string;
  klines?: Kline[];
  onCrosshairMove?: (price: number | null, time: number | null) => void;
}

export function TradingChart({ symbol, timeframe, klines, onCrosshairMove }: TradingChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initialize chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#9ca3af',
      },
      grid: {
        vertLines: { color: 'rgba(42, 46, 57, 0.5)' },
        horzLines: { color: 'rgba(42, 46, 57, 0.5)' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          width: 1,
          color: 'rgba(59, 130, 246, 0.5)',
          style: 2,
        },
        horzLine: {
          width: 1,
          color: 'rgba(59, 130, 246, 0.5)',
          style: 2,
        },
      },
      rightPriceScale: {
        borderColor: '#27272a',
        scaleMargins: {
          top: 0.1,
          bottom: 0.2,
        },
      },
      timeScale: {
        borderColor: '#27272a',
        timeVisible: true,
        secondsVisible: false,
      },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: false,
      },
      handleScale: {
        axisPressedMouseMove: true,
        mouseWheel: true,
        pinch: true,
      },
    });

    // Create candlestick series
    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderUpColor: '#22c55e',
      borderDownColor: '#ef4444',
      wickUpColor: '#22c55e',
      wickDownColor: '#ef4444',
    });

    // Create volume series
    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: {
        type: 'volume',
      },
      priceScaleId: '',
    });

    volumeSeries.priceScale().applyOptions({
      scaleMargins: {
        top: 0.85,
        bottom: 0,
      },
    });

    chartRef.current = chart;
    candlestickSeriesRef.current = candlestickSeries;
    volumeSeriesRef.current = volumeSeries;

    // Handle crosshair move
    if (onCrosshairMove) {
      chart.subscribeCrosshairMove((param) => {
        if (param.point && param.time) {
          const price = param.seriesData.get(candlestickSeries);
          if (price && 'close' in price) {
            onCrosshairMove(price.close as number, param.time as number);
          }
        } else {
          onCrosshairMove(null, null);
        }
      });
    }

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({
          width: chartContainerRef.current.clientWidth,
          height: chartContainerRef.current.clientHeight,
        });
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
      chartRef.current = null;
      candlestickSeriesRef.current = null;
      volumeSeriesRef.current = null;
    };
  }, [onCrosshairMove]);

  // Fetch and update data
  useEffect(() => {
    const fetchData = async () => {
      if (!candlestickSeriesRef.current || !volumeSeriesRef.current) return;

      setIsLoading(true);
      setError(null);

      try {
        // Use provided klines or fetch from API
        let data: Kline[];
        
        if (klines && klines.length > 0) {
          data = klines;
        } else {
          const response = await fetch(
            `/api/market/klines?symbol=${symbol}&interval=${timeframe}&limit=500`
          );
          
          if (!response.ok) {
            throw new Error('Failed to fetch chart data');
          }
          
          const result = await response.json();
          data = result.klines;
        }

        if (!data || data.length === 0) {
          setError('No data available');
          setIsLoading(false);
          return;
        }

        // Transform to chart format
        const candleData: CandlestickData[] = data.map((k) => ({
          time: (k.openTime / 1000) as Time,
          open: k.open,
          high: k.high,
          low: k.low,
          close: k.close,
        }));

        const volumeData: HistogramData[] = data.map((k) => ({
          time: (k.openTime / 1000) as Time,
          value: k.volume,
          color: k.close >= k.open ? 'rgba(34, 197, 94, 0.5)' : 'rgba(239, 68, 68, 0.5)',
        }));

        candlestickSeriesRef.current.setData(candleData);
        volumeSeriesRef.current.setData(volumeData);

        // Fit content
        chartRef.current?.timeScale().fitContent();
      } catch (err) {
        console.error('Chart data error:', err);
        setError(err instanceof Error ? err.message : 'Failed to load chart');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [symbol, timeframe, klines]);

  // Real-time updates via WebSocket
  useEffect(() => {
    if (!candlestickSeriesRef.current || !volumeSeriesRef.current) return;
    if (!symbol) return;

    let ws: WebSocket | null = null;
    let reconnectTimer: NodeJS.Timeout;
    let isMounted = true;
    let reconnectAttempts = 0;
    const maxReconnectAttempts = 5;

    const connect = () => {
      if (!isMounted || reconnectAttempts >= maxReconnectAttempts) {
        return;
      }

      try {
        const streamName = `${symbol.toLowerCase()}@kline_${timeframe}`;
        const wsUrl = `wss://stream.binance.com:9443/ws/${streamName}`;
        
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          reconnectAttempts = 0; // Reset on successful connection
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            const k = data.k;

            if (k && candlestickSeriesRef.current && volumeSeriesRef.current && isMounted) {
              const candle: CandlestickData = {
                time: (k.t / 1000) as Time,
                open: parseFloat(k.o),
                high: parseFloat(k.h),
                low: parseFloat(k.l),
                close: parseFloat(k.c),
              };

              const volume: HistogramData = {
                time: (k.t / 1000) as Time,
                value: parseFloat(k.v),
                color: candle.close >= candle.open
                  ? 'rgba(34, 197, 94, 0.5)'
                  : 'rgba(239, 68, 68, 0.5)',
              };

              candlestickSeriesRef.current.update(candle);
              volumeSeriesRef.current.update(volume);
            }
          } catch (e) {
            // Silently handle parse errors to avoid console spam
            if (process.env.NODE_ENV === 'development') {
              console.warn('WebSocket parse error:', e);
            }
          }
        };

        ws.onclose = (event) => {
          if (isMounted && reconnectAttempts < maxReconnectAttempts) {
            reconnectAttempts++;
            const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000); // Exponential backoff
            reconnectTimer = setTimeout(connect, delay);
          }
        };

        ws.onerror = (error) => {
          // WebSocket errors are often empty objects, so we handle them gracefully
          if (process.env.NODE_ENV === 'development') {
            console.warn(`WebSocket connection issue for ${symbol}, will attempt reconnect`);
          }
          // Close the socket to trigger reconnect
          ws?.close();
        };
      } catch (error) {
        if (process.env.NODE_ENV === 'development') {
          console.error('Failed to create WebSocket:', error);
        }
      }
    };

    // Small delay before connecting to ensure component is mounted
    const initTimer = setTimeout(connect, 100);

    return () => {
      isMounted = false;
      clearTimeout(initTimer);
      clearTimeout(reconnectTimer);
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
      ws = null;
    };
  }, [symbol, timeframe]);

  return (
    <div className="relative w-full h-full">
      <div ref={chartContainerRef} className="w-full h-full" />
      
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-[var(--background)]/80">
          <div className="flex flex-col items-center gap-2">
            <div className="w-8 h-8 border-2 border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
            <span className="text-sm text-[var(--muted-foreground)]">Loading chart...</span>
          </div>
        </div>
      )}
      
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-[var(--background)]/80">
          <div className="text-center">
            <div className="text-[var(--destructive)] mb-2">⚠️</div>
            <div className="text-sm text-[var(--muted-foreground)]">{error}</div>
          </div>
        </div>
      )}
      
      {/* Symbol and Price Overlay */}
      <div className="absolute top-2 left-2 bg-[var(--background)]/80 px-2 py-1 rounded text-sm">
        <span className="font-medium">{symbol}</span>
        <span className="text-[var(--muted-foreground)] ml-2">{timeframe}</span>
      </div>
    </div>
  );
}

// Mini chart for dashboard cards
interface MiniChartProps {
  data: number[];
  width?: number;
  height?: number;
  positive?: boolean;
}

export function MiniChart({ data, width = 100, height = 40, positive = true }: MiniChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length < 2) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Calculate min/max for scaling
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;

    // Draw line
    ctx.beginPath();
    ctx.strokeStyle = positive ? '#22c55e' : '#ef4444';
    ctx.lineWidth = 1.5;

    data.forEach((value, index) => {
      const x = (index / (data.length - 1)) * width;
      const y = height - ((value - min) / range) * height;

      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });

    ctx.stroke();

    // Draw gradient fill
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, positive ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
  }, [data, width, height, positive]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="block"
    />
  );
}
