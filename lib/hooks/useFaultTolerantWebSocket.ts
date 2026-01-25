'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

interface UseWebSocketOptions {
  url: string;
  onMessage?: (data: any) => void;
  onError?: (error: Event) => void;
  onOpen?: () => void;
  onClose?: () => void;
  reconnectAttempts?: number;
  reconnectInterval?: number;
  heartbeatInterval?: number;
}

interface WebSocketState {
  isConnected: boolean;
  isConnecting: boolean;
  reconnectCount: number;
  lastError: string | null;
}

/**
 * Fault-tolerant WebSocket hook with auto-reconnection
 */
export function useFaultTolerantWebSocket({
  url,
  onMessage,
  onError,
  onOpen,
  onClose,
  reconnectAttempts = 10,
  reconnectInterval = 3000,
  heartbeatInterval = 30000,
}: UseWebSocketOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const heartbeatTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectCountRef = useRef(0);
  const isUnmountedRef = useRef(false);

  const [state, setState] = useState<WebSocketState>({
    isConnected: false,
    isConnecting: false,
    reconnectCount: 0,
    lastError: null,
  });

  const clearTimeouts = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (heartbeatTimeoutRef.current) {
      clearTimeout(heartbeatTimeoutRef.current);
      heartbeatTimeoutRef.current = null;
    }
  }, []);

  const startHeartbeat = useCallback(() => {
    if (heartbeatTimeoutRef.current) {
      clearTimeout(heartbeatTimeoutRef.current);
    }
    heartbeatTimeoutRef.current = setTimeout(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        // Send ping to keep connection alive
        try {
          wsRef.current.send(JSON.stringify({ type: 'ping' }));
        } catch (e) {
          console.warn('[WebSocket] Heartbeat failed:', e);
        }
      }
      startHeartbeat();
    }, heartbeatInterval);
  }, [heartbeatInterval]);

  const connect = useCallback(() => {
    if (isUnmountedRef.current) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    setState(prev => ({ ...prev, isConnecting: true, lastError: null }));

    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (isUnmountedRef.current) {
          ws.close();
          return;
        }
        console.log('[WebSocket] Connected:', url);
        reconnectCountRef.current = 0;
        setState({
          isConnected: true,
          isConnecting: false,
          reconnectCount: 0,
          lastError: null,
        });
        startHeartbeat();
        onOpen?.();
      };

      ws.onmessage = (event) => {
        if (isUnmountedRef.current) return;
        try {
          const data = JSON.parse(event.data);
          onMessage?.(data);
        } catch (e) {
          // Handle non-JSON messages
          onMessage?.(event.data);
        }
      };

      ws.onerror = (error) => {
        console.error('[WebSocket] Error:', error);
        setState(prev => ({
          ...prev,
          lastError: 'Connection error occurred',
        }));
        onError?.(error);
      };

      ws.onclose = (event) => {
        if (isUnmountedRef.current) return;
        
        console.log('[WebSocket] Closed:', event.code, event.reason);
        clearTimeouts();
        
        setState(prev => ({
          ...prev,
          isConnected: false,
          isConnecting: false,
        }));
        
        onClose?.();

        // Auto-reconnect with exponential backoff
        if (reconnectCountRef.current < reconnectAttempts) {
          const delay = Math.min(
            reconnectInterval * Math.pow(1.5, reconnectCountRef.current),
            30000 // Max 30 seconds
          );
          
          console.log(`[WebSocket] Reconnecting in ${delay}ms (attempt ${reconnectCountRef.current + 1}/${reconnectAttempts})`);
          
          reconnectCountRef.current++;
          setState(prev => ({ ...prev, reconnectCount: reconnectCountRef.current }));
          
          reconnectTimeoutRef.current = setTimeout(() => {
            if (!isUnmountedRef.current) {
              connect();
            }
          }, delay);
        } else {
          console.error('[WebSocket] Max reconnection attempts reached');
          setState(prev => ({
            ...prev,
            lastError: 'Max reconnection attempts reached',
          }));
        }
      };
    } catch (error) {
      console.error('[WebSocket] Connection error:', error);
      setState(prev => ({
        ...prev,
        isConnecting: false,
        lastError: error instanceof Error ? error.message : 'Connection failed',
      }));
    }
  }, [url, onMessage, onError, onOpen, onClose, reconnectAttempts, reconnectInterval, startHeartbeat, clearTimeouts]);

  const disconnect = useCallback(() => {
    clearTimeouts();
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setState({
      isConnected: false,
      isConnecting: false,
      reconnectCount: 0,
      lastError: null,
    });
  }, [clearTimeouts]);

  const send = useCallback((data: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(typeof data === 'string' ? data : JSON.stringify(data));
        return true;
      } catch (e) {
        console.error('[WebSocket] Send error:', e);
        return false;
      }
    }
    return false;
  }, []);

  const reconnect = useCallback(() => {
    reconnectCountRef.current = 0;
    disconnect();
    connect();
  }, [connect, disconnect]);

  useEffect(() => {
    isUnmountedRef.current = false;
    connect();

    return () => {
      isUnmountedRef.current = true;
      clearTimeouts();
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect, clearTimeouts]);

  return {
    ...state,
    send,
    disconnect,
    reconnect,
  };
}

export default useFaultTolerantWebSocket;
