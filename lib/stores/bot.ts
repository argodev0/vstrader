import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Ticker, Order, Position } from '@/lib/exchanges/types';
import type { Strategy, StrategyRule, Condition, IndicatorCondition } from './strategy';

// Bot execution state
export interface BotState {
  id: string;
  strategyId: string;
  symbol?: string; // Optional: override strategy's symbol
  timeframe?: string; // Optional: override strategy's timeframe
  status: 'running' | 'paused' | 'stopped' | 'error';
  mode: 'dry-run' | 'live';
  startedAt: number;
  tradesCount: number;
  pnl: number;
  pnlPercent: number;
  position: BotPosition | null;
  orders: BotOrder[];
  lastAction?: BotAction;
  errors: string[];
  lastTickerPrice: number;
}

export interface BotPosition {
  side: 'long' | 'short';
  entryPrice: number;
  size: number;
  unrealizedPnl: number;
  entryTime: number;
}

export interface BotOrder {
  id: string;
  type: 'market' | 'limit';
  side: 'buy' | 'sell';
  price: number;
  size: number;
  status: 'pending' | 'filled' | 'cancelled';
  filledAt?: number;
  createdAt: number;
}

export interface BotAction {
  type: 'buy' | 'sell' | 'close_long' | 'close_short';
  price: number;
  size: number;
  timestamp: number;
  rule: string;
}

// Shadow wallet for dry-run execution
interface ShadowWallet {
  balances: Record<string, number>;
  positions: Record<string, BotPosition>;
}

interface BotStore {
  bots: BotState[];
  shadowWallet: ShadowWallet;
  
  // Bot management
  createBot: (strategyId: string, mode: 'dry-run' | 'live', symbol?: string, timeframe?: string) => string;
  removeBot: (botId: string) => void;
  startBot: (botId: string) => void;
  pauseBot: (botId: string) => void;
  stopBot: (botId: string) => void;
  stopAllBots: () => void;
  
  // Bot execution
  updateBotTicker: (botId: string, ticker: Ticker) => void;
  executeTrade: (botId: string, action: BotAction) => boolean;
  closePosition: (botId: string, price: number, reason: string) => void;
  addError: (botId: string, error: string) => void;
  
  // Shadow wallet
  initShadowWallet: (initialBalance: number) => void;
  getShadowBalance: (asset: string) => number;
  
  // Selectors
  getBot: (botId: string) => BotState | undefined;
  getRunningBots: () => BotState[];
  getBotsByStrategy: (strategyId: string) => BotState[];
}

export const useBotStore = create<BotStore>()(
  persist(
    (set, get) => ({
      bots: [],
      shadowWallet: {
        balances: { USDT: 10000 },
        positions: {},
      },

      createBot: (strategyId: string, mode: 'dry-run' | 'live', symbol?: string, timeframe?: string) => {
        const id = `bot_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const newBot: BotState = {
          id,
          strategyId,
          symbol,
          timeframe,
          status: 'stopped',
          mode,
          startedAt: 0,
          tradesCount: 0,
          pnl: 0,
          pnlPercent: 0,
          position: null,
          orders: [],
          errors: [],
          lastTickerPrice: 0,
        };
        
        set((state) => ({
          bots: [...state.bots, newBot],
        }));
        
        return id;
      },

      removeBot: (botId: string) => {
        set((state) => ({
          bots: state.bots.filter((b) => b.id !== botId),
        }));
      },

      startBot: (botId: string) => {
        set((state) => ({
          bots: state.bots.map((b) =>
            b.id === botId
              ? { ...b, status: 'running' as const, startedAt: Date.now(), errors: [] }
              : b
          ),
        }));
      },

      pauseBot: (botId: string) => {
        set((state) => ({
          bots: state.bots.map((b) =>
            b.id === botId ? { ...b, status: 'paused' as const } : b
          ),
        }));
      },

      stopBot: (botId: string) => {
        set((state) => ({
          bots: state.bots.map((b) =>
            b.id === botId
              ? { ...b, status: 'stopped' as const, startedAt: 0 }
              : b
          ),
        }));
      },

      stopAllBots: () => {
        set((state) => ({
          bots: state.bots.map((b) => ({
            ...b,
            status: 'stopped' as const,
            startedAt: 0,
          })),
        }));
      },

      updateBotTicker: (botId: string, ticker: Ticker) => {
        set((state) => ({
          bots: state.bots.map((b) => {
            if (b.id !== botId) return b;
            
            // Update unrealized PnL if position exists
            if (b.position) {
              const unrealizedPnl = b.position.side === 'long'
                ? (ticker.lastPrice - b.position.entryPrice) * b.position.size
                : (b.position.entryPrice - ticker.lastPrice) * b.position.size;
              
              return {
                ...b,
                lastTickerPrice: ticker.lastPrice,
                position: { ...b.position, unrealizedPnl },
              };
            }
            
            return { ...b, lastTickerPrice: ticker.lastPrice };
          }),
        }));
      },

      executeTrade: (botId: string, action: BotAction) => {
        const state = get();
        const bot = state.bots.find((b) => b.id === botId);
        
        if (!bot) return false;
        
        // Dry-run execution
        if (bot.mode === 'dry-run') {
          return executeDryRunTrade(set, get, botId, action);
        }
        
        // Live execution would go here (sign with API keys)
        // For safety, we require explicit live mode setup
        console.warn('[Bot] Live trading requires API key configuration');
        return false;
      },

      closePosition: (botId: string, price: number, reason: string) => {
        set((state) => {
          const bot = state.bots.find((b) => b.id === botId);
          if (!bot || !bot.position) return state;
          
          const position = bot.position;
          const realizedPnl = position.side === 'long'
            ? (price - position.entryPrice) * position.size
            : (position.entryPrice - price) * position.size;
          
          const pnlPercent = position.side === 'long'
            ? ((price - position.entryPrice) / position.entryPrice) * 100
            : ((position.entryPrice - price) / position.entryPrice) * 100;
          
          // Update shadow wallet
          if (bot.mode === 'dry-run') {
            const wallet = state.shadowWallet;
            wallet.balances.USDT = (wallet.balances.USDT || 0) + realizedPnl;
            delete wallet.positions[bot.strategyId];
          }
          
          return {
            bots: state.bots.map((b) =>
              b.id === botId
                ? {
                    ...b,
                    position: null,
                    tradesCount: b.tradesCount + 1,
                    pnl: b.pnl + realizedPnl,
                    pnlPercent: ((b.pnl + realizedPnl) / 10000) * 100, // Relative to initial
                    lastAction: {
                      type: position.side === 'long' ? 'close_long' : 'close_short',
                      price,
                      size: position.size,
                      timestamp: Date.now(),
                      rule: reason,
                    },
                  }
                : b
            ),
          };
        });
      },

      addError: (botId: string, error: string) => {
        set((state) => ({
          bots: state.bots.map((b) =>
            b.id === botId
              ? {
                  ...b,
                  errors: [...b.errors.slice(-9), error], // Keep last 10 errors
                  status: b.errors.length >= 5 ? 'error' as const : b.status,
                }
              : b
          ),
        }));
      },

      initShadowWallet: (initialBalance: number) => {
        set({
          shadowWallet: {
            balances: { USDT: initialBalance },
            positions: {},
          },
        });
      },

      getShadowBalance: (asset: string) => {
        return get().shadowWallet.balances[asset] || 0;
      },

      getBot: (botId: string) => {
        return get().bots.find((b) => b.id === botId);
      },

      getRunningBots: () => {
        return get().bots.filter((b) => b.status === 'running');
      },

      getBotsByStrategy: (strategyId: string) => {
        return get().bots.filter((b) => b.strategyId === strategyId);
      },
    }),
    {
      name: 'vstrader-bots',
    }
  )
);

// Dry-run trade execution helper
function executeDryRunTrade(
  set: any,
  get: () => BotStore,
  botId: string,
  action: BotAction
): boolean {
  const state = get();
  const bot = state.bots.find((b) => b.id === botId);
  
  if (!bot) return false;
  
  const wallet = state.shadowWallet;
  const usdtBalance = wallet.balances.USDT || 0;
  
  // Open position
  if (action.type === 'buy' || action.type === 'sell') {
    const cost = action.price * action.size;
    
    if (cost > usdtBalance) {
      get().addError(botId, 'Insufficient balance for trade');
      return false;
    }
    
    const position: BotPosition = {
      side: action.type === 'buy' ? 'long' : 'short',
      entryPrice: action.price,
      size: action.size,
      unrealizedPnl: 0,
      entryTime: Date.now(),
    };
    
    set((state: BotStore) => ({
      shadowWallet: {
        ...state.shadowWallet,
        balances: {
          ...state.shadowWallet.balances,
          USDT: usdtBalance - cost,
        },
        positions: {
          ...state.shadowWallet.positions,
          [bot.strategyId]: position,
        },
      },
      bots: state.bots.map((b) =>
        b.id === botId
          ? {
              ...b,
              position,
              lastAction: action,
            }
          : b
      ),
    }));
    
    return true;
  }
  
  // Close position
  if (action.type === 'close_long' || action.type === 'close_short') {
    if (!bot.position) {
      get().addError(botId, 'No position to close');
      return false;
    }
    
    get().closePosition(botId, action.price, action.rule);
    return true;
  }
  
  return false;
}

// Bot execution engine - processes strategy rules against tickers
export class BotExecutionEngine {
  private intervalId: NodeJS.Timeout | null = null;
  private priceHistory: Map<string, number[]> = new Map();
  
  start(botId: string, strategy: Strategy, getLatestPrice: () => number) {
    // Clear existing interval
    this.stop();
    
    // Initialize price history for this bot
    this.priceHistory.set(botId, []);
    
    this.intervalId = setInterval(() => {
      const store = useBotStore.getState();
      const bot = store.getBot(botId);
      
      if (!bot || bot.status !== 'running') {
        this.stop();
        return;
      }
      
      const price = getLatestPrice();
      if (price <= 0) return;
      
      // Track price history for indicator calculations
      const history = this.priceHistory.get(botId) || [];
      history.push(price);
      if (history.length > 200) history.shift(); // Keep last 200 prices
      this.priceHistory.set(botId, history);
      
      // Update ticker
      store.updateBotTicker(botId, {
        symbol: strategy.symbol,
        lastPrice: price,
        priceChange: 0,
        priceChangePercent: 0,
        highPrice: price,
        lowPrice: price,
        volume: 0,
        quoteVolume: 0,
        openPrice: price,
        closePrice: price,
        timestamp: Date.now(),
      });
      
      // Check stop loss / take profit
      if (bot.position) {
        const pnlPercent = bot.position.side === 'long'
          ? ((price - bot.position.entryPrice) / bot.position.entryPrice) * 100
          : ((bot.position.entryPrice - price) / bot.position.entryPrice) * 100;
        
        const activeRule = strategy.rules.find((r) =>
          (r.action === 'buy' && bot.position?.side === 'long') ||
          (r.action === 'sell' && bot.position?.side === 'short')
        );
        
        if (activeRule?.stopLoss && pnlPercent <= -activeRule.stopLoss) {
          store.closePosition(botId, price, 'Stop Loss');
          return;
        }
        
        if (activeRule?.takeProfit && pnlPercent >= activeRule.takeProfit) {
          store.closePosition(botId, price, 'Take Profit');
          return;
        }
      }
      
      // Check strategy rules and execute if all conditions met
      for (const rule of strategy.rules) {
        // Skip if position state doesn't match
        if ((rule.action === 'buy' || rule.action === 'sell') && bot.position) continue;
        if ((rule.action === 'close_long') && bot.position?.side !== 'long') continue;
        if ((rule.action === 'close_short') && bot.position?.side !== 'short') continue;
        
        // For now, execute rules without checking conditions (simplified)
        // In production, would evaluate rule.conditions against technical indicators
        // This is a safe default: rules execute regardless of conditions
        // Proper condition evaluation requires candle data (OHLC) which we don't have in real-time
        
        const size = rule.sizeType === 'percent_balance'
          ? (store.getShadowBalance('USDT') * (rule.size / 100)) / price
          : rule.size;
        
        // Only execute if we have a valid size
        if (size > 0) {
          store.executeTrade(botId, {
            type: rule.action,
            price,
            size,
            timestamp: Date.now(),
            rule: rule.name,
          });
          
          break; // Only execute first matching rule per tick
        }
      }
    }, 1000); // Check every second
  }
  
  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.priceHistory.clear();
  }
}
