import Decimal from 'decimal.js';
import type { Kline } from '@/lib/exchanges/types';
import type { Strategy, StrategyRule, BacktestResult, BacktestTrade, Condition, IndicatorCondition } from '@/lib/stores/strategy';

// Configure Decimal for financial precision
Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

// Technical Indicators (Vectorized)
export function calculateSMA(closes: number[], period: number): (number | null)[] {
  const result: (number | null)[] = [];
  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1) {
      result.push(null);
    } else {
      const sum = closes.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
      result.push(sum / period);
    }
  }
  return result;
}

export function calculateEMA(closes: number[], period: number): (number | null)[] {
  const result: (number | null)[] = [];
  const multiplier = 2 / (period + 1);
  
  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1) {
      result.push(null);
    } else if (i === period - 1) {
      // First EMA is SMA
      const sum = closes.slice(0, period).reduce((a, b) => a + b, 0);
      result.push(sum / period);
    } else {
      const prevEma = result[i - 1];
      if (prevEma !== null) {
        result.push((closes[i] - prevEma) * multiplier + prevEma);
      } else {
        result.push(null);
      }
    }
  }
  return result;
}

export function calculateRSI(closes: number[], period: number = 14): (number | null)[] {
  const result: (number | null)[] = [];
  const gains: number[] = [];
  const losses: number[] = [];
  
  for (let i = 0; i < closes.length; i++) {
    if (i === 0) {
      result.push(null);
      continue;
    }
    
    const change = closes[i] - closes[i - 1];
    gains.push(change > 0 ? change : 0);
    losses.push(change < 0 ? Math.abs(change) : 0);
    
    if (i < period) {
      result.push(null);
    } else if (i === period) {
      const avgGain = gains.slice(0, period).reduce((a, b) => a + b, 0) / period;
      const avgLoss = losses.slice(0, period).reduce((a, b) => a + b, 0) / period;
      const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
      result.push(100 - (100 / (1 + rs)));
    } else {
      const prevRsi = result[i - 1];
      if (prevRsi === null) {
        result.push(null);
        continue;
      }
      
      const avgGain = (gains.slice(-period - 1, -1).reduce((a, b) => a + b, 0) / period * (period - 1) + gains[gains.length - 1]) / period;
      const avgLoss = (losses.slice(-period - 1, -1).reduce((a, b) => a + b, 0) / period * (period - 1) + losses[losses.length - 1]) / period;
      const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
      result.push(100 - (100 / (1 + rs)));
    }
  }
  return result;
}

export function calculateMACD(
  closes: number[], 
  fastPeriod: number = 12, 
  slowPeriod: number = 26, 
  signalPeriod: number = 9
): { macd: (number | null)[]; signal: (number | null)[]; histogram: (number | null)[] } {
  const fastEma = calculateEMA(closes, fastPeriod);
  const slowEma = calculateEMA(closes, slowPeriod);
  
  const macdLine: (number | null)[] = [];
  for (let i = 0; i < closes.length; i++) {
    if (fastEma[i] !== null && slowEma[i] !== null) {
      macdLine.push(fastEma[i]! - slowEma[i]!);
    } else {
      macdLine.push(null);
    }
  }
  
  // Calculate signal line (EMA of MACD)
  const validMacd = macdLine.filter(v => v !== null) as number[];
  const signalEma = calculateEMA(validMacd, signalPeriod);
  
  const signal: (number | null)[] = [];
  const histogram: (number | null)[] = [];
  let validIdx = 0;
  
  for (let i = 0; i < closes.length; i++) {
    if (macdLine[i] !== null) {
      if (validIdx < signalEma.length && signalEma[validIdx] !== null) {
        signal.push(signalEma[validIdx]);
        histogram.push(macdLine[i]! - signalEma[validIdx]!);
      } else {
        signal.push(null);
        histogram.push(null);
      }
      validIdx++;
    } else {
      signal.push(null);
      histogram.push(null);
    }
  }
  
  return { macd: macdLine, signal, histogram };
}

export function calculateBollingerBands(
  closes: number[], 
  period: number = 20, 
  stdDev: number = 2
): { upper: (number | null)[]; middle: (number | null)[]; lower: (number | null)[] } {
  const sma = calculateSMA(closes, period);
  const upper: (number | null)[] = [];
  const lower: (number | null)[] = [];
  
  for (let i = 0; i < closes.length; i++) {
    if (sma[i] === null || i < period - 1) {
      upper.push(null);
      lower.push(null);
    } else {
      const slice = closes.slice(i - period + 1, i + 1);
      const mean = sma[i]!;
      const variance = slice.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / period;
      const std = Math.sqrt(variance);
      upper.push(mean + stdDev * std);
      lower.push(mean - stdDev * std);
    }
  }
  
  return { upper, middle: sma, lower };
}

export function calculateATR(klines: Kline[], period: number = 14): (number | null)[] {
  const tr: number[] = [];
  
  for (let i = 0; i < klines.length; i++) {
    if (i === 0) {
      tr.push(klines[i].high - klines[i].low);
    } else {
      const high = klines[i].high;
      const low = klines[i].low;
      const prevClose = klines[i - 1].close;
      tr.push(Math.max(high - low, Math.abs(high - prevClose), Math.abs(low - prevClose)));
    }
  }
  
  const atr: (number | null)[] = [];
  for (let i = 0; i < tr.length; i++) {
    if (i < period - 1) {
      atr.push(null);
    } else if (i === period - 1) {
      atr.push(tr.slice(0, period).reduce((a, b) => a + b, 0) / period);
    } else {
      const prevAtr = atr[i - 1];
      if (prevAtr !== null) {
        atr.push((prevAtr * (period - 1) + tr[i]) / period);
      } else {
        atr.push(null);
      }
    }
  }
  
  return atr;
}

// Indicator value getter
function getIndicatorValue(
  condition: IndicatorCondition,
  idx: number,
  klines: Kline[],
  indicatorCache: Map<string, any>
): number | null {
  const closes = klines.map(k => k.close);
  const cacheKey = `${condition.indicator}_${condition.period}_${condition.period2}`;
  
  if (!indicatorCache.has(cacheKey)) {
    switch (condition.indicator) {
      case 'RSI':
        indicatorCache.set(cacheKey, calculateRSI(closes, condition.period || 14));
        break;
      case 'SMA':
        indicatorCache.set(cacheKey, calculateSMA(closes, condition.period || 20));
        break;
      case 'EMA':
        indicatorCache.set(cacheKey, calculateEMA(closes, condition.period || 20));
        break;
      case 'MACD':
        indicatorCache.set(cacheKey, calculateMACD(closes, condition.period || 12, condition.period2 || 26, 9));
        break;
      case 'BOLLINGER':
        indicatorCache.set(cacheKey, calculateBollingerBands(closes, condition.period || 20, 2));
        break;
      case 'ATR':
        indicatorCache.set(cacheKey, calculateATR(klines, condition.period || 14));
        break;
      case 'VOLUME':
        indicatorCache.set(cacheKey, klines.map(k => k.volume));
        break;
    }
  }
  
  const data = indicatorCache.get(cacheKey);
  if (!data) return null;
  
  if (condition.indicator === 'MACD') {
    if (condition.value === 'signal') {
      return data.signal[idx];
    }
    return data.macd[idx];
  }
  
  if (condition.indicator === 'BOLLINGER') {
    if (condition.value === 'upper') return data.upper[idx];
    if (condition.value === 'lower') return data.lower[idx];
    return data.middle[idx];
  }
  
  return Array.isArray(data) ? data[idx] : null;
}

// Check single condition
function checkCondition(
  condition: Condition,
  idx: number,
  klines: Kline[],
  indicatorCache: Map<string, any>
): boolean {
  if ('indicator' in condition) {
    const value = getIndicatorValue(condition, idx, klines, indicatorCache);
    if (value === null) return false;
    
    const target = typeof condition.value === 'number' ? condition.value : 0;
    
    switch (condition.comparison) {
      case '<': return value < target;
      case '>': return value > target;
      case '<=': return value <= target;
      case '>=': return value >= target;
      case '==': return Math.abs(value - target) < 0.0001;
      case 'crosses_above': {
        if (idx === 0) return false;
        const prevValue = getIndicatorValue(condition, idx - 1, klines, indicatorCache);
        return prevValue !== null && prevValue <= target && value > target;
      }
      case 'crosses_below': {
        if (idx === 0) return false;
        const prevValue = getIndicatorValue(condition, idx - 1, klines, indicatorCache);
        return prevValue !== null && prevValue >= target && value < target;
      }
    }
  } else {
    // Price condition
    const price = klines[idx].close;
    if (condition.type === 'price') {
      switch (condition.comparison) {
        case '<': return price < condition.value;
        case '>': return price > condition.value;
        case '<=': return price <= condition.value;
        case '>=': return price >= condition.value;
        case '==': return Math.abs(price - condition.value) < 0.0001;
      }
    }
  }
  
  return false;
}

// Check all conditions for a rule
function checkRuleConditions(
  rule: StrategyRule,
  idx: number,
  klines: Kline[],
  indicatorCache: Map<string, any>
): boolean {
  if (rule.conditions.length === 0) return false;
  
  const results = rule.conditions.map(c => checkCondition(c, idx, klines, indicatorCache));
  
  return rule.conditionLogic === 'AND' 
    ? results.every(r => r)
    : results.some(r => r);
}

// Calculate PnL helper
export function calculatePnL(
  mockData: { close: number }[],
  strategy: { type: string }
): { netProfitPercent: number } {
  if (mockData.length < 2) return { netProfitPercent: 0 };
  
  const entryPrice = mockData[0].close;
  const exitPrice = mockData[mockData.length - 1].close;
  const netProfitPercent = ((exitPrice - entryPrice) / entryPrice) * 100;
  
  return { netProfitPercent };
}

// Main backtest function
export function runBacktest(
  strategy: Strategy,
  klines: Kline[],
  initialBalance: number = 10000
): BacktestResult {
  const trades: BacktestTrade[] = [];
  const equityCurve: { timestamp: number; equity: number }[] = [];
  const indicatorCache = new Map<string, any>();
  
  let balance = new Decimal(initialBalance);
  let position: { side: 'long' | 'short'; entryPrice: Decimal; size: Decimal; entryTime: number } | null = null;
  let maxEquity = balance;
  let maxDrawdown = new Decimal(0);
  let tradeId = 0;
  
  // Pre-calculate all indicators
  const closes = klines.map(k => k.close);
  
  for (let i = 50; i < klines.length; i++) { // Start after warmup period
    const kline = klines[i];
    const price = new Decimal(kline.close);
    
    // Check stop loss / take profit for open position
    if (position) {
      const pnlPercent = position.side === 'long'
        ? price.minus(position.entryPrice).div(position.entryPrice).times(100)
        : position.entryPrice.minus(price).div(position.entryPrice).times(100);
      
      // Find the rule that opened this position to get SL/TP
      const activeRule = strategy.rules.find(r => 
        (r.action === 'buy' && position?.side === 'long') ||
        (r.action === 'sell' && position?.side === 'short')
      );
      
      let exitReason: 'signal' | 'stop_loss' | 'take_profit' | null = null;
      
      if (activeRule?.stopLoss && pnlPercent.lessThan(-activeRule.stopLoss)) {
        exitReason = 'stop_loss';
      } else if (activeRule?.takeProfit && pnlPercent.greaterThan(activeRule.takeProfit)) {
        exitReason = 'take_profit';
      }
      
      if (exitReason) {
        const pnl = position.side === 'long'
          ? price.minus(position.entryPrice).times(position.size)
          : position.entryPrice.minus(price).times(position.size);
        
        balance = balance.plus(pnl);
        
        trades.push({
          id: `trade_${tradeId++}`,
          entryTime: position.entryTime,
          exitTime: kline.openTime,
          entryPrice: position.entryPrice.toNumber(),
          exitPrice: price.toNumber(),
          side: position.side,
          size: position.size.toNumber(),
          pnl: pnl.toNumber(),
          pnlPercent: pnlPercent.toNumber(),
          exitReason,
        });
        
        position = null;
      }
    }
    
    // Check strategy rules
    for (const rule of strategy.rules) {
      if (!checkRuleConditions(rule, i, klines, indicatorCache)) continue;
      
      // Execute action
      if (rule.action === 'buy' && !position) {
        const size = rule.sizeType === 'percent_balance'
          ? balance.times(rule.size / 100).div(price)
          : new Decimal(rule.size);
        
        position = {
          side: 'long',
          entryPrice: price,
          size,
          entryTime: kline.openTime,
        };
      } else if (rule.action === 'sell' && !position) {
        const size = rule.sizeType === 'percent_balance'
          ? balance.times(rule.size / 100).div(price)
          : new Decimal(rule.size);
        
        position = {
          side: 'short',
          entryPrice: price,
          size,
          entryTime: kline.openTime,
        };
      } else if ((rule.action === 'close_long' && position?.side === 'long') ||
                 (rule.action === 'close_short' && position?.side === 'short')) {
        const pnl = position.side === 'long'
          ? price.minus(position.entryPrice).times(position.size)
          : position.entryPrice.minus(price).times(position.size);
        
        const pnlPercent = position.side === 'long'
          ? price.minus(position.entryPrice).div(position.entryPrice).times(100)
          : position.entryPrice.minus(price).div(position.entryPrice).times(100);
        
        balance = balance.plus(pnl);
        
        trades.push({
          id: `trade_${tradeId++}`,
          entryTime: position.entryTime,
          exitTime: kline.openTime,
          entryPrice: position.entryPrice.toNumber(),
          exitPrice: price.toNumber(),
          side: position.side,
          size: position.size.toNumber(),
          pnl: pnl.toNumber(),
          pnlPercent: pnlPercent.toNumber(),
          exitReason: 'signal',
        });
        
        position = null;
      }
    }
    
    // Calculate equity (balance + unrealized PnL)
    let equity = balance;
    if (position) {
      const unrealizedPnl = position.side === 'long'
        ? price.minus(position.entryPrice).times(position.size)
        : position.entryPrice.minus(price).times(position.size);
      equity = balance.plus(unrealizedPnl);
    }
    
    equityCurve.push({
      timestamp: kline.openTime,
      equity: equity.toNumber(),
    });
    
    // Track max drawdown
    if (equity.greaterThan(maxEquity)) {
      maxEquity = equity;
    }
    const drawdown = maxEquity.minus(equity);
    if (drawdown.greaterThan(maxDrawdown)) {
      maxDrawdown = drawdown;
    }
  }
  
  // Close any remaining position at end
  if (position) {
    const lastKline = klines[klines.length - 1];
    const price = new Decimal(lastKline.close);
    const pnl = position.side === 'long'
      ? price.minus(position.entryPrice).times(position.size)
      : position.entryPrice.minus(price).times(position.size);
    
    const pnlPercent = position.side === 'long'
      ? price.minus(position.entryPrice).div(position.entryPrice).times(100)
      : position.entryPrice.minus(price).div(position.entryPrice).times(100);
    
    balance = balance.plus(pnl);
    
    trades.push({
      id: `trade_${tradeId++}`,
      entryTime: position.entryTime,
      exitTime: lastKline.openTime,
      entryPrice: position.entryPrice.toNumber(),
      exitPrice: price.toNumber(),
      side: position.side,
      size: position.size.toNumber(),
      pnl: pnl.toNumber(),
      pnlPercent: pnlPercent.toNumber(),
      exitReason: 'end_of_data',
    });
  }
  
  // Calculate statistics
  const winningTrades = trades.filter(t => t.pnl > 0);
  const losingTrades = trades.filter(t => t.pnl <= 0);
  const netProfit = balance.minus(initialBalance).toNumber();
  const netProfitPercent = balance.minus(initialBalance).div(initialBalance).times(100).toNumber();
  
  const avgWin = winningTrades.length > 0
    ? winningTrades.reduce((sum, t) => sum + t.pnl, 0) / winningTrades.length
    : 0;
  const avgLoss = losingTrades.length > 0
    ? Math.abs(losingTrades.reduce((sum, t) => sum + t.pnl, 0) / losingTrades.length)
    : 0;
  
  const grossProfit = winningTrades.reduce((sum, t) => sum + t.pnl, 0);
  const grossLoss = Math.abs(losingTrades.reduce((sum, t) => sum + t.pnl, 0));
  const profitFactor = grossLoss === 0 ? grossProfit > 0 ? Infinity : 0 : grossProfit / grossLoss;
  
  // Calculate Sharpe Ratio (simplified, assuming daily returns)
  const returns = equityCurve.slice(1).map((e, i) => 
    (e.equity - equityCurve[i].equity) / equityCurve[i].equity
  );
  const avgReturn = returns.length > 0 ? returns.reduce((a, b) => a + b, 0) / returns.length : 0;
  const stdReturn = returns.length > 1
    ? Math.sqrt(returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / (returns.length - 1))
    : 0;
  const sharpeRatio = stdReturn === 0 ? 0 : (avgReturn / stdReturn) * Math.sqrt(252); // Annualized
  
  return {
    strategyId: strategy.id,
    startDate: klines[50]?.openTime || 0,
    endDate: klines[klines.length - 1]?.openTime || 0,
    initialBalance,
    finalBalance: balance.toNumber(),
    netProfit,
    netProfitPercent,
    totalTrades: trades.length,
    winningTrades: winningTrades.length,
    losingTrades: losingTrades.length,
    winRate: trades.length > 0 ? (winningTrades.length / trades.length) * 100 : 0,
    maxDrawdown: maxDrawdown.toNumber(),
    maxDrawdownPercent: maxEquity.greaterThan(0) ? maxDrawdown.div(maxEquity).times(100).toNumber() : 0,
    sharpeRatio,
    profitFactor,
    averageWin: avgWin,
    averageLoss: avgLoss,
    trades,
    equityCurve,
  };
}
