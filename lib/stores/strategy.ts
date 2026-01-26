import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Strategy Schema Types
export interface IndicatorCondition {
  indicator: 'RSI' | 'MACD' | 'EMA' | 'SMA' | 'BOLLINGER' | 'ATR' | 'VOLUME';
  period?: number;
  period2?: number; // For MACD signal line, etc.
  comparison: '<' | '>' | '<=' | '>=' | '==' | 'crosses_above' | 'crosses_below';
  value: number | 'signal' | 'upper' | 'lower' | 'middle';
}

export interface PriceCondition {
  type: 'price' | 'change_percent';
  timeframe?: '1m' | '5m' | '1h' | '4h' | '1d';
  comparison: '<' | '>' | '<=' | '>=' | '==';
  value: number;
}

export type Condition = IndicatorCondition | PriceCondition;

export interface StrategyRule {
  id: string;
  name: string;
  action: 'buy' | 'sell' | 'close_long' | 'close_short';
  conditions: Condition[];
  conditionLogic: 'AND' | 'OR';
  orderType: 'market' | 'limit';
  sizeType: 'fixed' | 'percent_balance' | 'percent_position';
  size: number;
  limitOffsetPercent?: number;
  stopLoss?: number;
  takeProfit?: number;
}

export interface Strategy {
  id: string;
  name: string;
  description: string;
  symbol: string;
  timeframe: '1m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d';
  rules: StrategyRule[];
  createdAt: number;
  updatedAt: number;
  isActive: boolean;
  backtest?: BacktestResult;
  generatedCode?: {
    prompt: string;
    strategyJson: string;
    geminiResponse?: string;
  };
}

export interface BacktestResult {
  strategyId: string;
  startDate: number;
  endDate: number;
  initialBalance: number;
  finalBalance: number;
  netProfit: number;
  netProfitPercent: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  maxDrawdown: number;
  maxDrawdownPercent: number;
  sharpeRatio: number;
  profitFactor: number;
  averageWin: number;
  averageLoss: number;
  trades: BacktestTrade[];
  equityCurve: { timestamp: number; equity: number }[];
}

export interface BacktestTrade {
  id: string;
  entryTime: number;
  exitTime: number;
  entryPrice: number;
  exitPrice: number;
  side: 'long' | 'short';
  size: number;
  pnl: number;
  pnlPercent: number;
  exitReason: 'signal' | 'stop_loss' | 'take_profit' | 'end_of_data';
}

interface StrategyState {
  strategies: Strategy[];
  activeStrategyId: string | null;
  isBacktesting: boolean;
  
  // Actions
  addStrategy: (strategy: Omit<Strategy, 'id' | 'createdAt' | 'updatedAt'>) => string;
  updateStrategy: (id: string, updates: Partial<Strategy>) => void;
  deleteStrategy: (id: string) => void;
  setActiveStrategy: (id: string | null) => void;
  setBacktestResult: (strategyId: string, result: BacktestResult) => void;
  setBacktesting: (value: boolean) => void;
  toggleStrategyActive: (id: string) => void;
  
  // Selectors
  getStrategy: (id: string) => Strategy | undefined;
  getActiveStrategies: () => Strategy[];
}

export const useStrategyStore = create<StrategyState>()(
  persist(
    (set, get) => ({
      strategies: [],
      activeStrategyId: null,
      isBacktesting: false,

      addStrategy: (strategy) => {
        const id = `strategy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const newStrategy: Strategy = {
          ...strategy,
          id,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        set((state) => ({
          strategies: [...state.strategies, newStrategy],
        }));
        return id;
      },

      updateStrategy: (id, updates) => {
        set((state) => ({
          strategies: state.strategies.map((s) =>
            s.id === id ? { ...s, ...updates, updatedAt: Date.now() } : s
          ),
        }));
      },

      deleteStrategy: (id) => {
        set((state) => ({
          strategies: state.strategies.filter((s) => s.id !== id),
          activeStrategyId: state.activeStrategyId === id ? null : state.activeStrategyId,
        }));
      },

      setActiveStrategy: (id) => set({ activeStrategyId: id }),

      setBacktestResult: (strategyId, result) => {
        set((state) => ({
          strategies: state.strategies.map((s) =>
            s.id === strategyId ? { ...s, backtest: result, updatedAt: Date.now() } : s
          ),
        }));
      },

      setBacktesting: (value) => set({ isBacktesting: value }),

      toggleStrategyActive: (id) => {
        set((state) => ({
          strategies: state.strategies.map((s) =>
            s.id === id ? { ...s, isActive: !s.isActive, updatedAt: Date.now() } : s
          ),
        }));
      },

      getStrategy: (id) => get().strategies.find((s) => s.id === id),
      
      getActiveStrategies: () => get().strategies.filter((s) => s.isActive),
    }),
    {
      name: 'vstrader-strategies',
    }
  )
);
