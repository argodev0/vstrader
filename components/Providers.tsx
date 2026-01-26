'use client';

import { useEffect, ReactNode, useState } from 'react';
import { errorMonitor } from '@/lib/monitoring';

interface ProvidersProps {
  children: ReactNode;
}

export default function Providers({ children }: Readonly<ProvidersProps>) {
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    // Initialize error monitoring
    errorMonitor.initialize();
    
    // Handle visibility changes (tab focus/blur)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        // Page became visible - good place to refresh stale data
        console.log('[Providers] Tab became visible, refreshing connections...');
      }
    };

    // Handle online/offline status
    const handleOnline = () => {
      console.log('[Providers] Connection restored');
    };

    const handleOffline = () => {
      console.warn('[Providers] Connection lost');
    };

    // Add event listeners
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    setIsHydrated(true);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Prevent hydration mismatch by rendering a placeholder until hydrated
  if (!isHydrated) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950">
        <div className="animate-pulse">
          <div className="w-12 h-12 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
