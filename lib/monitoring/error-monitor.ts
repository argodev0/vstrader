'use client';

/**
 * Global Error Monitor
 * Catches unhandled errors and promise rejections across the application
 */

interface ErrorLogEntry {
  timestamp: string;
  type: 'error' | 'unhandledRejection' | 'networkError';
  message: string;
  stack?: string;
  context?: Record<string, unknown>;
}

class ErrorMonitor {
  private static instance: ErrorMonitor;
  private errorLog: ErrorLogEntry[] = [];
  private maxLogSize = 100;
  private isInitialized = false;

  private constructor() {}

  static getInstance(): ErrorMonitor {
    if (!ErrorMonitor.instance) {
      ErrorMonitor.instance = new ErrorMonitor();
    }
    return ErrorMonitor.instance;
  }

  initialize() {
    if (this.isInitialized || typeof window === 'undefined') return;

    // Global error handler
    window.onerror = (message, source, lineno, colno, error) => {
      this.logError({
        type: 'error',
        message: String(message),
        stack: error?.stack,
        context: { source, lineno, colno }
      });
      return false; // Don't suppress the error
    };

    // Unhandled promise rejection handler
    window.onunhandledrejection = (event) => {
      this.logError({
        type: 'unhandledRejection',
        message: event.reason?.message || String(event.reason),
        stack: event.reason?.stack,
        context: { reason: event.reason }
      });
    };

    // Network error monitoring via fetch interception
    this.interceptFetch();

    this.isInitialized = true;
    console.log('[ErrorMonitor] Initialized global error handlers');
  }

  private interceptFetch() {
    const originalFetch = window.fetch;
    
    window.fetch = async (...args) => {
      const startTime = Date.now();
      const url = typeof args[0] === 'string' ? args[0] : (args[0] as Request).url;
      
      try {
        const response = await originalFetch(...args);
        
        // Log slow requests (> 10s)
        const duration = Date.now() - startTime;
        if (duration > 10000) {
          console.warn(`[ErrorMonitor] Slow request detected: ${duration}ms`, url);
        }
        
        // Log failed API responses (only 500+ in production to avoid spam)
        if (!response.ok) {
          const isProduction = process.env.NODE_ENV === 'production';
          const shouldLog = isProduction ? response.status >= 500 : response.status >= 400;
          
          if (shouldLog) {
            this.logError({
              type: 'networkError',
              message: `API Error: ${response.status} ${response.statusText}`,
              context: {
                url,
                status: response.status,
                duration
              }
            });
          }
        }
        
        return response;
      } catch (error) {
        // Don't log AbortError - these are expected when requests are cancelled
        // (component unmounts, navigation, user cancels request, etc.)
        if (error instanceof Error && error.name === 'AbortError') {
          throw error; // Re-throw without logging
        }

        // Only log actual network errors
        this.logError({
          type: 'networkError',
          message: error instanceof Error ? error.message : 'Network request failed',
          stack: error instanceof Error ? error.stack : undefined,
          context: {
            url: typeof args[0] === 'string' ? args[0] : (args[0] as Request).url,
            duration: Date.now() - startTime
          }
        });
        throw error;
      }
    };
  }

  private shouldIgnoreError(entry: Omit<ErrorLogEntry, 'timestamp'>): boolean {
    // Ignore empty context errors that don't provide useful information
    if (entry.type === 'networkError' && (!entry.message || entry.message === '')) {
      return true;
    }

    // Ignore common benign network errors
    const message = entry.message.toLowerCase();
    const benignErrors = [
      'the operation was aborted',
      'aborted',
      'user aborted',
      'user cancelled',
    ];

    if (benignErrors.some((err) => message.includes(err))) {
      return true;
    }

    return false;
  }

  private logError(entry: Omit<ErrorLogEntry, 'timestamp'>) {
    // Skip logging errors we don't care about
    if (this.shouldIgnoreError(entry)) {
      return;
    }

    const logEntry: ErrorLogEntry = {
      ...entry,
      timestamp: new Date().toISOString()
    };

    this.errorLog.push(logEntry);
    
    // Keep log size manageable
    if (this.errorLog.length > this.maxLogSize) {
      this.errorLog = this.errorLog.slice(-this.maxLogSize);
    }

    // Persist to localStorage for debugging
    try {
      localStorage.setItem('error_log', JSON.stringify(this.errorLog));
    } catch {
      // Storage might be full
    }

    // Console output for development - only critical errors in production
    const isProduction = process.env.NODE_ENV === 'production';
    const isCritical = entry.type === 'error' || entry.type === 'unhandledRejection';
    
    if (!isProduction || isCritical) {
      console.error(`[ErrorMonitor] ${entry.type}:`, entry.message);
      if (entry.context && Object.keys(entry.context).length > 0) {
        console.error('  Context:', entry.context);
      }
    }
  }

  getErrorLog(): ErrorLogEntry[] {
    return [...this.errorLog];
  }

  clearErrorLog() {
    this.errorLog = [];
    try {
      localStorage.removeItem('error_log');
    } catch {
      // Ignore
    }
  }

  // Load persisted errors from previous session
  loadPersistedErrors() {
    try {
      const stored = localStorage.getItem('error_log');
      if (stored) {
        this.errorLog = JSON.parse(stored);
      }
    } catch {
      // Ignore parse errors
    }
  }
}

export const errorMonitor = ErrorMonitor.getInstance();

// Auto-initialize in browser
if (typeof window !== 'undefined') {
  errorMonitor.initialize();
  errorMonitor.loadPersistedErrors();
}

export default errorMonitor;
