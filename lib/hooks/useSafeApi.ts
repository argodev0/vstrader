/**
 * Safe API call hook with fallback support and better error handling
 */
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getFallbackData, createFallbackResponse } from '@/lib/stores/fallback-data';

interface ApiCallOptions {
  retries?: number;
  timeout?: number;
  useFallback?: boolean;
}

interface ApiResponse<T> {
  data: T | null;
  error: Error | null;
  isLoading: boolean;
  isFallback: boolean;
  retry: () => Promise<void>;
}

/**
 * Hook for making safe API calls with automatic retry and fallback support
 */
export function useSafeApi<T = any>(
  url: string | null,
  endpoint: string,
  options: ApiCallOptions = {}
): ApiResponse<T> {
  const {
    retries = 3,
    timeout = 10000,
    useFallback = true,
  } = options;

  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isFallback, setIsFallback] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const retryCountRef = useRef(0);

  const fetchWithRetry = useCallback(async () => {
    if (!url) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    setIsFallback(false);
    abortControllerRef.current = new AbortController();

    try {
      const timeoutId = setTimeout(
        () => abortControllerRef.current?.abort(),
        timeout
      );

      const response = await fetch(url, {
        signal: abortControllerRef.current.signal,
        headers: {
          'Content-Type': 'application/json',
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      setData(result);
      setError(null);
      setIsFallback(false);
      retryCountRef.current = 0;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);

      // Try fallback if enabled
      if (useFallback) {
        const fallbackData = getFallbackData(endpoint);
        if (fallbackData) {
          setData(createFallbackResponse(fallbackData, endpoint));
          setIsFallback(true);
          setError(null);
          return;
        }
      }

      // Retry logic
      if (retryCountRef.current < retries) {
        retryCountRef.current++;
        const backoffDelay = Math.min(1000 * Math.pow(2, retryCountRef.current - 1), 10000);
        
        setTimeout(() => {
          fetchWithRetry();
        }, backoffDelay);
      } else {
        setIsLoading(false);
      }
    }
  }, [url, endpoint, timeout, retries, useFallback]);

  const retry = useCallback(async () => {
    retryCountRef.current = 0;
    await fetchWithRetry();
  }, [fetchWithRetry]);

  useEffect(() => {
    if (!url) return;

    abortControllerRef.current = new AbortController();
    retryCountRef.current = 0;
    fetchWithRetry();

    return () => {
      abortControllerRef.current?.abort();
    };
  }, [url, fetchWithRetry]);

  return {
    data,
    error,
    isLoading,
    isFallback,
    retry,
  };
}

/**
 * Simple wrapper for one-time API calls
 */
export async function safeApiCall<T = any>(
  url: string,
  options: ApiCallOptions = {}
): Promise<{ data: T | null; error: Error | null }> {
  const { timeout = 10000 } = options;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return { data, error: null };
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    return { data: null, error };
  }
}
