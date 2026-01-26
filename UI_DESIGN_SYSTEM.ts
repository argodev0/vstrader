/**
 * TITANIUM TRADING PLATFORM - UI DESIGN SYSTEM
 * Complete TypeScript Reference for UI/UX Implementation
 * 
 * This file serves as a master reference for building consistent,
 * professional trading platform interfaces using React + Tailwind CSS.
 */

// ============================================================================
// 1. DESIGN TOKENS & THEME CONFIGURATION
// ============================================================================

export const DESIGN_TOKENS = {
  // Color Palette
  colors: {
    background: 'bg-slate-950',           // #020617
    surface: 'bg-slate-900/50',           // Cards & sections
    border: 'border-slate-800',            // #1e293b
    text: {
      primary: 'text-white',
      secondary: 'text-slate-200',
      muted: 'text-slate-400',
      faint: 'text-slate-600',
    },
    accent: {
      primary: 'bg-blue-600',             // #2563eb
      hover: 'hover:bg-blue-500',
      light: 'bg-blue-600/10 border-blue-500/20',
      text: 'text-blue-400',
    },
    status: {
      success: 'text-emerald-400',        // #34d399
      error: 'text-rose-400',             // #f472b6
      warning: 'text-amber-400',          // #fbbf24
      info: 'text-blue-400',
    },
  },

  // Spacing Scale
  spacing: {
    xs: 'px-2 py-1.5',
    sm: 'px-3 py-2',
    md: 'px-4 py-2.5',
    lg: 'px-5 py-3',
    xl: 'px-6 py-4',
  },

  // Border Radius
  radius: {
    sm: 'rounded-lg',
    md: 'rounded-xl',
    lg: 'rounded-2xl',
    full: 'rounded-full',
  },

  // Typography
  typography: {
    heading1: 'text-3xl md:text-4xl font-black tracking-tighter',
    heading2: 'text-2xl md:text-3xl font-black tracking-tight',
    heading3: 'text-xl md:text-2xl font-bold',
    body: 'text-sm text-slate-300',
    label: 'text-[10px] font-bold uppercase tracking-widest',
    mono: 'font-mono',
  },

  // Shadows
  shadows: {
    sm: 'shadow-sm',
    md: 'shadow-md',
    lg: 'shadow-lg',
    xl: 'shadow-xl shadow-blue-900/20',
    glow: 'shadow-[0_0_20px_rgba(37,99,235,0.1)]',
  },

  // Transitions
  transitions: {
    default: 'transition-all duration-200',
    smooth: 'transition-all duration-300',
    bounce: 'transition-transform duration-300',
  },
};

// ============================================================================
// 2. COMPONENT PATTERNS & STRUCTURES
// ============================================================================

/**
 * CARD COMPONENT PATTERN
 * Base container for all content sections
 * Used for Account Overview, Exchange Status, Bot Management, etc.
 */
export const CARD_PATTERN = {
  className: 'rounded-2xl border border-slate-800 p-5 bg-slate-900/50 backdrop-blur-md',
  header: {
    className: 'flex justify-between items-center mb-4',
    title: 'font-semibold text-slate-200',
    action: 'text-slate-500 hover:text-white transition-colors cursor-pointer',
  },
};

/**
 * BUTTON PATTERNS
 */
export const BUTTON_PATTERNS = {
  primary: 'bg-blue-600 hover:bg-blue-500 text-white font-bold px-4 py-2.5 rounded-2xl transition-all shadow-lg shadow-blue-900/20 active:scale-[0.98]',
  secondary: 'border border-slate-800 bg-slate-900/50 hover:bg-slate-800 text-slate-200 font-medium px-4 py-2.5 rounded-2xl transition-all',
  ghost: 'text-slate-500 hover:text-white hover:bg-slate-800/50 px-4 py-2.5 rounded-2xl transition-all',
  danger: 'bg-rose-600 hover:bg-rose-500 text-white font-bold px-4 py-2.5 rounded-2xl transition-all active:scale-95',
  
  // Icon buttons
  icon: {
    base: 'p-2.5 rounded-xl transition-all',
    default: 'bg-slate-800 hover:bg-slate-700 text-slate-300',
    accent: 'bg-blue-600/10 border border-blue-500/20 text-blue-400 hover:bg-blue-600 hover:text-white',
  },
};

/**
 * INPUT PATTERNS
 */
export const INPUT_PATTERNS = {
  text: 'w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/5 text-slate-200 placeholder:text-slate-600',
  
  select: 'w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold appearance-none outline-none cursor-pointer text-slate-200',
  
  textarea: 'w-full bg-slate-950/30 border border-slate-800 rounded-2xl p-4 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none resize-none placeholder:text-slate-600 shadow-inner',
  
  label: 'text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1',
};

/**
 * GRID LAYOUT PATTERNS
 */
export const GRID_PATTERNS = {
  // Dashboard Overview - 3 column grid
  overview: 'grid grid-cols-1 md:grid-cols-3 gap-4',
  
  // Market Movers - 2 column grid
  marketMovers: 'grid grid-cols-1 lg:grid-cols-2 gap-6',
  
  // Bot Cards - Responsive
  botGrid: 'grid grid-cols-1 md:grid-cols-2 gap-6',
  
  // Metrics - 4 column
  metrics: 'grid grid-cols-2 md:grid-cols-4 gap-4',
  
  // Analysis - 3 column with sidebar
  analysis: 'grid grid-cols-1 lg:grid-cols-3 gap-6',
};

/**
 * ANIMATION PATTERNS
 */
export const ANIMATION_PATTERNS = {
  fadeIn: 'animate-in fade-in slide-in-from-bottom-2 duration-500',
  pulse: 'animate-pulse',
  spin: 'animate-spin',
  bounce: 'animate-bounce',
  
  // Custom animations (add to globals.css)
  custom: {
    fadeIn: '@keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }',
    slideIn: '@keyframes slideIn { from { opacity: 0; transform: translateX(-10px); } to { opacity: 1; transform: translateX(0); } }',
  },
};

// ============================================================================
// 3. LAYOUT STRUCTURES
// ============================================================================

export const LAYOUT_STRUCTURE = {
  // Page Container
  page: {
    className: 'p-4 md:p-10 max-w-[1400px] mx-auto pb-32',
  },

  // Main Content Area
  main: {
    className: 'flex-1 overflow-y-auto custom-scrollbar bg-gradient-to-br from-slate-950 via-slate-950 to-blue-900/10',
  },

  // Sidebar
  sidebar: {
    className: 'fixed inset-y-0 left-0 z-50 w-72 border-r border-slate-800 p-6 flex flex-col space-y-10 bg-slate-950/95 backdrop-blur-3xl transform transition-transform duration-300 md:relative md:translate-x-0 md:bg-slate-950/50',
  },

  // Header
  header: {
    className: 'h-16 md:h-20 border-b border-slate-800 flex items-center justify-between px-4 md:px-10 bg-slate-950/60 backdrop-blur-xl z-20',
  },
};

// ============================================================================
// 4. COMPONENT TYPE DEFINITIONS
// ============================================================================

export interface TickerData {
  symbol: string;
  price: string;
  change: string;
  changeVal: number;
  volume: string;
  exchange: 'Binance' | 'Hyperliquid';
}

export interface BotInstance {
  id: string;
  name: string;
  pair: string;
  status: 'Running' | 'Paused' | 'Stopped';
  type: 'Live' | 'Dry Run';
  pnl: string;
  roi: string;
  exchange: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface OHLCData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface DeployConfig {
  exchange: string;
  mode: 'Live' | 'Dry Run';
  pair: string;
  strategy: string;
  size: number;
  leverage: number;
  allocation: number;
}

// ============================================================================
// 5. REUSABLE COMPONENT TEMPLATES
// ============================================================================

/**
 * CARD COMPONENT
 * @example
 * <Card title="Account Overview" action={<Icon />}>
 *   {children}
 * </Card>
 */
export function CardTemplate({ children, title, action }: Readonly<{ children: React.ReactNode; title: string; action?: React.ReactNode }>) {
  return `
    <div className="${CARD_PATTERN.className}">
      <div className="${CARD_PATTERN.header.className}">
        <h3 className="${CARD_PATTERN.header.title}">${title}</h3>
        ${action ? `<div className="${CARD_PATTERN.header.action}">${action}</div>` : ''}
      </div>
      ${children}
    </div>
  `;
}

/**
 * STAT CARD COMPONENT
 * Shows label, value, and optional icon
 */
export function StatCardTemplate(label: string, value: string, icon?: string, color: string = 'text-blue-400') {
  return `
    <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/50 flex flex-col items-center text-center">
      ${icon ? `<div className="mb-3 ${color} opacity-80">${icon}</div>` : ''}
      <div className="text-[10px] text-slate-500 font-bold uppercase">${label}</div>
      <div className="text-xl font-black font-mono ${color}">${value}</div>
    </div>
  `;
}

/**
 * LIST ITEM COMPONENT
 * For ticker lists, bot lists, trade history
 */
export function ListItemTemplate(props: {
  icon?: string;
  iconBg: string;
  title: string;
  subtitle?: string;
  rightValue: string;
  rightSubtext?: string;
  highlight?: 'success' | 'error' | 'warning';
}) {
  const highlightClass = {
    success: 'text-emerald-400',
    error: 'text-rose-400',
    warning: 'text-amber-400',
  }[props.highlight || 'success'];

  return `
    <div className="flex items-center justify-between p-3 hover:bg-slate-800/40 rounded-xl transition-all border border-transparent hover:border-slate-800 cursor-pointer">
      <div className="flex items-center space-x-3">
        ${props.icon ? `<div className="${props.iconBg}">${props.icon}</div>` : ''}
        <div>
          <div className="font-bold text-sm tracking-tight font-mono text-white">${props.title}</div>
          ${props.subtitle ? `<div className="text-[10px] text-slate-500 uppercase">${props.subtitle}</div>` : ''}
        </div>
      </div>
      <div className="text-right">
        <div className="font-mono text-sm text-slate-200">${props.rightValue}</div>
        ${props.rightSubtext ? `<div className="text-xs font-bold ${highlightClass}">${props.rightSubtext}</div>` : ''}
      </div>
    </div>
  `;
}

/**
 * MODAL PATTERN
 * Full-screen overlay with centered card
 */
export const MODAL_TEMPLATE = {
  overlay: 'fixed inset-0 z-50 flex items-center justify-center p-4',
  backdrop: 'absolute inset-0 bg-slate-950/80 backdrop-blur-sm',
  content: 'relative w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden animate-in max-h-[90vh] overflow-y-auto',
  header: 'p-6 border-b border-slate-800 flex justify-between items-center sticky top-0 bg-slate-900 z-10',
  body: 'p-6 md:p-8 space-y-6',
};

// ============================================================================
// 6. UTILITY CLASSES & HELPERS
// ============================================================================

export const UTILITY_CLASSES = {
  // Status indicators
  status: {
    online: 'w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]',
    offline: 'w-2 h-2 rounded-full bg-slate-600',
  },

  // Badge styles
  badges: {
    live: 'px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-amber-500/10 text-amber-500 border border-amber-500/20',
    dryRun: 'px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-slate-800 text-slate-400',
    running: 'px-2 py-1 rounded-lg text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20',
  },

  // Scrollbar styling (add to globals.css)
  scrollbar: `
    .custom-scrollbar::-webkit-scrollbar {
      width: 5px;
    }
    .custom-scrollbar::-webkit-scrollbar-track {
      background: transparent;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb {
      background: rgb(71, 85, 105);
      border-radius: 10px;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover {
      background: rgb(100, 116, 139);
    }
  `,
};

// ============================================================================
// 7. RESPONSIVE BREAKPOINTS & PATTERNS
// ============================================================================

export const RESPONSIVE_PATTERNS = {
  // Mobile-first approach
  header: 'text-sm md:text-lg lg:text-xl',
  text: 'text-xs md:text-sm',
  icon: 'size-4 md:size-5 lg:size-6',
  
  // Common responsive patterns
  flexDirection: 'flex-col md:flex-row',
  gridCols: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  padding: 'p-4 md:p-6 lg:p-8',
  gap: 'gap-3 md:gap-4 lg:gap-6',
};

// ============================================================================
// 8. COLOR SCHEMES & GRADIENTS
// ============================================================================

export const COLOR_SCHEMES = {
  // Background gradients
  gradients: {
    default: 'bg-gradient-to-br from-slate-950 via-slate-950 to-blue-900/10',
    success: 'bg-gradient-to-r from-emerald-500/10 to-emerald-400/5',
    error: 'bg-gradient-to-r from-rose-500/10 to-rose-400/5',
    accent: 'bg-gradient-to-tr from-blue-700 via-blue-600 to-indigo-500',
  },

  // Exchange colors
  exchanges: {
    binance: 'bg-amber-500',      // Yellow for Binance
    hyperliquid: 'bg-blue-500',   // Blue for Hyperliquid
  },

  // Performance colors
  performance: {
    bullish: 'text-emerald-400',   // Green
    bearish: 'text-rose-400',      // Red
    neutral: 'text-slate-400',     // Gray
  },
};

// ============================================================================
// 9. ICON USAGE & INTEGRATION
// ============================================================================

export const ICON_PATTERNS = {
  // Using lucide-react icons
  sizes: {
    xs: 'size-3',
    sm: 'size-4',
    md: 'size-5',
    lg: 'size-6',
    xl: 'size-8',
    '2xl': 'size-10',
  },

  // Common icon colors
  colors: {
    primary: 'text-blue-400',
    success: 'text-emerald-400',
    error: 'text-rose-400',
    warning: 'text-amber-400',
    muted: 'text-slate-500',
  },

  // Animation classes
  animations: {
    spin: 'animate-spin',
    pulse: 'animate-pulse',
    bounce: 'animate-bounce',
    hoverScale: 'group-hover:scale-110 transition-transform',
  },
};

// ============================================================================
// 10. FORM PATTERNS & VALIDATION
// ============================================================================

export const FORM_PATTERNS = {
  // Input wrapper
  wrapper: 'space-y-1.5',
  
  // Label styling
  label: 'text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center ml-1',
  
  // Error styling
  error: 'text-rose-400 text-xs mt-1',
  
  // Select wrapper with chevron
  selectWrapper: 'relative',
  selectChevron: 'absolute right-3 top-2.5 text-slate-500 pointer-events-none',
  
  // Form validation
  valid: 'border-emerald-500 focus:ring-emerald-500/20',
  invalid: 'border-rose-500 focus:ring-rose-500/20',
};

// ============================================================================
// 11. DATA FORMATTING HELPERS
// ============================================================================

export const DATA_FORMATTERS = {
  formatPrice: (price: number | string): string => {
    const num = typeof price === 'string' ? parseFloat(price) : price;
    return num.toFixed(2);
  },

  formatPercentage: (value: number): string => {
    return (value > 0 ? '+' : '') + value.toFixed(2) + '%';
  },

  formatVolume: (volume: number): string => {
    if (volume >= 1000000) return (volume / 1000000).toFixed(1) + 'M';
    if (volume >= 1000) return (volume / 1000).toFixed(1) + 'K';
    return volume.toFixed(0);
  },

  formatBalance: (balance: number | string): string => {
    const num = typeof balance === 'string' ? parseFloat(balance) : balance;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(num);
  },
};

// ============================================================================
// 12. API INTEGRATION PATTERNS
// ============================================================================

export const API_PATTERNS = {
  // Backend endpoint structure
  endpoints: {
    account: {
      balance: 'GET /api/account/balance',
      orders: 'GET /api/account/orders',
      trade: 'POST /api/account/trade',
    },
    market: {
      ticker: 'GET /api/market/ticker',
      klines: 'GET /api/market/klines',
      pairs: 'GET /api/market/futures-pairs',
    },
    bots: {
      list: 'GET /api/bots',
      deploy: 'POST /api/bots/deploy',
      status: 'GET /api/bots/{id}/status',
    },
    strategy: {
      parse: 'POST /api/strategy/parse',
      backtest: 'POST /api/strategy/backtest',
    },
  },

  // WebSocket patterns
  websockets: {
    ticker: 'wss://stream.binance.com:9443/ws/!ticker@arr',
    klines: 'wss://stream.binance.com:9443/ws/{symbol}@klines_{interval}',
  },
};

// ============================================================================
// 13. STATE MANAGEMENT PATTERNS (Zustand)
// ============================================================================

export const STATE_PATTERNS = {
  // Market store example
  marketStore: `
    import { create } from 'zustand';
    interface MarketState {
      tickers: TickerData[];
      selectedCoin: string;
      selectedTimeframe: string;
      setTickers: (tickers: TickerData[]) => void;
      setSelectedCoin: (coin: string) => void;
    }
    export const useMarketStore = create<MarketState>((set) => ({
      tickers: [],
      selectedCoin: 'BTC/USDT',
      selectedTimeframe: '15m',
      setTickers: (tickers) => set({ tickers }),
      setSelectedCoin: (coin) => set({ selectedCoin: coin }),
    }));
  `,

  // Account store example
  accountStore: `
    interface AccountState {
      balance: number;
      exchange: 'Binance' | 'Hyperliquid';
      isConnected: boolean;
      setBalance: (balance: number) => void;
      setConnected: (connected: boolean) => void;
    }
  `,
};

// ============================================================================
// 14. BEST PRACTICES & GUIDELINES
// ============================================================================

export const BEST_PRACTICES = {
  // Typography usage
  typography: [
    'Use font-black for headings and important metrics',
    'Use font-bold for section titles and labels',
    'Use font-semibold for secondary headings',
    'Use font-medium for regular text',
    'Always use font-mono for prices, balances, and numeric values',
  ],

  // Color usage
  colors: [
    'Green (emerald-400/500) for bullish/positive movements',
    'Red (rose-400) for bearish/negative movements',
    'Blue (blue-500/600) for primary actions and accents',
    'Amber (amber-500) for Binance exchange indicator',
    'Slate colors for text hierarchy',
  ],

  // Spacing
  spacing: [
    'Use consistent gap-4 or gap-6 for grid layouts',
    'Use p-5 for card padding',
    'Use space-y-6 for vertical sections',
    'Use space-x-3 for horizontal element spacing',
  ],

  // Accessibility
  accessibility: [
    'All interactive elements should have :hover states',
    'Use focus:ring-4 focus:ring-blue-500/5 for inputs',
    'Ensure color contrast meets WCAG AA standards',
    'Label all form inputs with aria-label or <label>',
  ],

  // Performance
  performance: [
    'Use backdrop-blur-md for frosted glass effect',
    'Use shadow-lg shadow-blue-900/20 for depth',
    'Memoize components that receive large data props',
    'Use useCallback for event handlers in lists',
    'Implement virtual scrolling for long lists (VirtualizedList)',
  ],
};

// ============================================================================
// 15. COMMON PAGE LAYOUTS
// ============================================================================

export const PAGE_LAYOUTS = {
  // Dashboard layout
  dashboard: `
    <div className="space-y-6">
      <!-- Top row: 3-column grid -->
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <!-- Account Overview, Quick Actions, Exchange Status -->
      </div>
      
      <!-- Bottom row: 2-column grid -->
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- 24h Gainers, 24h Losers -->
      </div>
    </div>
  `,

  // Strategy page layout
  strategy: `
    <div className="space-y-6">
      <!-- Forge card with inputs and textarea -->
      <Card title="AI Strategy Forge">
        <!-- Grid of SelectInput components -->
        <!-- textarea for strategy description -->
        <!-- Submit button -->
      </Card>
      
      <!-- Backtest results metrics (conditionally rendered) -->
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <!-- MetricCards for Profit, Drawdown, Trades, Sharpe -->
      </div>
    </div>
  `,

  // Terminal layout
  terminal: `
    <div className="space-y-4">
      <!-- Coin selector & timeframe buttons -->
      <div className="flex gap-4 items-center">
        <!-- SelectInput for coin -->
        <!-- Timeframe button group -->
      </div>
      
      <!-- Chart -->
      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
        <!-- ChartContainer ref -->
      </div>
      
      <!-- Orderbook & Recent Trades -->
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <!-- Live Orderbook Card -->
        <!-- Recent Trades Card -->
      </div>
    </div>
  `,

  // Bots layout
  bots: `
    <div className="space-y-6">
      <!-- Header with title & Deploy button -->
      <!-- Grid of bot cards -->
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- BotCard components -->
      </div>
    </div>
  `,

  // Analysis layout
  analysis: `
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Sidebar: Neural Sentiment card -->
      <div className="lg:col-span-1">
        <!-- Sentiment indicator -->
      </div>
      
      <!-- Main: AI Chat interface -->
      <div className="lg:col-span-2">
        <!-- Chat messages display -->
        <!-- Chat input form -->
      </div>
    </div>
  `,
};

export default DESIGN_TOKENS;
