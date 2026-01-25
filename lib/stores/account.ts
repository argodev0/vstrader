'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { fallbackBalance, createFallbackResponse } from '@/lib/stores/fallback-data';

export interface ExchangeBalance {
  exchange: 'binance' | 'hyperliquid';
  totalBalance: number;
  availableBalance: number;
  unrealizedPnl: number;
  positions: number;
  isConnected: boolean;
}

interface AccountState {
  totalNetWorth: number;
  monthlyChange: number;
  monthlyChangePercent: number;
  exchangeBalances: ExchangeBalance[];
  activeBots: number;
  isApiSecured: boolean;
  isLoading: boolean;
  lastUpdate: number;
  
  // Actions
  fetchBalances: () => Promise<void>;
  setExchangeBalance: (exchange: 'binance' | 'hyperliquid', balance: Partial<ExchangeBalance>) => void;
  setActiveBots: (count: number) => void;
  setApiSecured: (secured: boolean) => void;
}

export const useAccountStore = create<AccountState>()(
  persist(
    (set, get) => ({
      totalNetWorth: 0,
      monthlyChange: 0,
      monthlyChangePercent: 0,
      exchangeBalances: [
        { exchange: 'binance', totalBalance: 0, availableBalance: 0, unrealizedPnl: 0, positions: 0, isConnected: false },
        { exchange: 'hyperliquid', totalBalance: 0, availableBalance: 0, unrealizedPnl: 0, positions: 0, isConnected: false },
      ],
      activeBots: 0,
      isApiSecured: false,
      isLoading: false,
      lastUpdate: 0,

      fetchBalances: async () => {
        set({ isLoading: true });
        
        try {
          // Fetch Binance Spot balance
          const spotResponse = await fetch('/api/account/balance?type=spot');
          const spotData = spotResponse.ok ? await spotResponse.json() : null;
          
          // Fetch Binance Futures balance
          const futuresResponse = await fetch('/api/account/balance?type=futures');
          const futuresData = futuresResponse.ok ? await futuresResponse.json() : null;
          
          let binanceTotal = 0;
          let binanceAvailable = 0;
          let binancePnl = 0;
          let binancePositions = 0;
          let binanceConnected = false;
          
          if (spotData?.success) {
            // Calculate total from USDT equivalent (simplified)
            const usdtBalance = spotData.balances?.find((b: any) => b.asset === 'USDT');
            binanceTotal += usdtBalance?.total || 0;
            binanceAvailable += usdtBalance?.free || 0;
            binanceConnected = true;
          }
          
          if (futuresData?.success) {
            binanceTotal += futuresData.totalWalletBalance || 0;
            binanceAvailable += futuresData.totalAvailableBalance || 0;
            binancePnl = futuresData.totalUnrealizedProfit || 0;
            binancePositions = futuresData.positions?.length || 0;
            binanceConnected = true;
          }
          
          // If neither endpoint succeeded, fall back to stubbed balances so UI stays informative
          if (!binanceConnected) {
            const fallback = createFallbackResponse(fallbackBalance, 'account/balance');
            const totalFallback = fallback.balances.reduce((sum, b) => sum + (b.total || 0), 0);
            const usdtFallback = fallback.balances.find((b) => b.asset === 'USDT');

            binanceTotal = totalFallback;
            binanceAvailable = usdtFallback?.free || 0;
            binancePnl = 0;
            binancePositions = 0;
          }
          
          const { exchangeBalances } = get();
          const hyperliquidBalance = exchangeBalances.find(e => e.exchange === 'hyperliquid');
          const hyperliquidTotal = hyperliquidBalance?.totalBalance || 0;
          
          const total = binanceTotal + hyperliquidTotal;
          
          set({
            totalNetWorth: total,
            exchangeBalances: [
              { 
                exchange: 'binance', 
                totalBalance: binanceTotal, 
                availableBalance: binanceAvailable,
                unrealizedPnl: binancePnl,
                positions: binancePositions,
                isConnected: binanceConnected,
              },
              exchangeBalances.find(e => e.exchange === 'hyperliquid') || {
                exchange: 'hyperliquid',
                totalBalance: 0,
                availableBalance: 0,
                unrealizedPnl: 0,
                positions: 0,
                isConnected: false,
              },
            ],
            isApiSecured: binanceConnected,
            lastUpdate: Date.now(),
            isLoading: false,
          });
          
        } catch (error) {
          console.error('Failed to fetch balances:', error);
          // Use fallback data on hard failure so balance UI is never blank
          const fallback = createFallbackResponse(fallbackBalance, 'account/balance');
          const totalFallback = fallback.balances.reduce((sum, b) => sum + (b.total || 0), 0);
          const usdtFallback = fallback.balances.find((b) => b.asset === 'USDT');

          set({
            totalNetWorth: totalFallback,
            exchangeBalances: [
              {
                exchange: 'binance',
                totalBalance: totalFallback,
                availableBalance: usdtFallback?.free || 0,
                unrealizedPnl: 0,
                positions: 0,
                isConnected: false,
              },
              get().exchangeBalances.find(e => e.exchange === 'hyperliquid') || {
                exchange: 'hyperliquid',
                totalBalance: 0,
                availableBalance: 0,
                unrealizedPnl: 0,
                positions: 0,
                isConnected: false,
              },
            ],
            isApiSecured: false,
            lastUpdate: Date.now(),
            isLoading: false,
          });
        }
      },

      setExchangeBalance: (exchange, balance) => {
        set((state) => ({
          exchangeBalances: state.exchangeBalances.map(eb =>
            eb.exchange === exchange ? { ...eb, ...balance } : eb
          ),
        }));
      },

      setActiveBots: (count) => set({ activeBots: count }),
      setApiSecured: (secured) => set({ isApiSecured: secured }),
    }),
    {
      name: 'account-storage',
      partialize: (state) => ({ 
        exchangeBalances: state.exchangeBalances,
        totalNetWorth: state.totalNetWorth,
      }),
    }
  )
);
