/**
 * DESIGN SYSTEM USAGE GUIDE
 * How to import and use the Titanium Trading Platform Design System
 */

// ============================================================================
// BASIC IMPORTS
// ============================================================================

/**
 * Import design tokens directly:
 */
import {
  DESIGN_TOKENS,
  BUTTON_PATTERNS,
  INPUT_PATTERNS,
  GRID_PATTERNS,
  CARD_PATTERN,
  ANIMATION_PATTERNS,
  COLOR_SCHEMES,
  DATA_FORMATTERS,
} from '@/components';

/**
 * Or import from lib:
 */
import {
  DESIGN_TOKENS,
  BUTTON_PATTERNS,
  useDesignTokens,
  useButtonPatterns,
  useGridPatterns,
} from '@/lib/design-system';

/**
 * Import type definitions:
 */
import type {
  TickerData,
  BotInstance,
  ChatMessage,
  OHLCData,
  DeployConfig,
} from '@/components';

// ============================================================================
// USAGE EXAMPLES
// ============================================================================

/**
 * EXAMPLE 1: Using Design Tokens in a Component
 */
export function ExampleCard() {
  return (
    <div className={CARD_PATTERN.className}>
      <div className={CARD_PATTERN.header.className}>
        <h3 className={CARD_PATTERN.header.title}>Card Title</h3>
      </div>
      <p className={DESIGN_TOKENS.colors.text.secondary}>
        Card content goes here
      </p>
    </div>
  );
}

/**
 * EXAMPLE 2: Using Button Patterns
 */
export function ExampleButtons() {
  return (
    <div className="flex gap-4">
      <button className={BUTTON_PATTERNS.primary}>
        Primary Button
      </button>
      <button className={BUTTON_PATTERNS.secondary}>
        Secondary Button
      </button>
      <button className={BUTTON_PATTERNS.ghost}>
        Ghost Button
      </button>
    </div>
  );
}

/**
 * EXAMPLE 3: Using Grid Patterns
 */
export function ExampleLayout() {
  return (
    <>
      {/* Dashboard grid */}
      <div className={GRID_PATTERNS.overview}>
        <div>Card 1</div>
        <div>Card 2</div>
        <div>Card 3</div>
      </div>

      {/* Market movers grid */}
      <div className={GRID_PATTERNS.marketMovers}>
        <div>Gainers</div>
        <div>Losers</div>
      </div>
    </>
  );
}

/**
 * EXAMPLE 4: Using Data Formatters
 */
export function ExampleFormatting() {
  const price = 42500.5;
  const change = 12.5;
  const balance = 124592.10;

  return (
    <div>
      {/* Format price */}
      <p>Price: ${DATA_FORMATTERS.formatPrice(price)}</p>

      {/* Format percentage change */}
      <p className={change > 0 ? DESIGN_TOKENS.colors.status.success : DESIGN_TOKENS.colors.status.error}>
        {DATA_FORMATTERS.formatPercentage(change)}
      </p>

      {/* Format balance */}
      <p className="font-mono font-black">
        {DATA_FORMATTERS.formatBalance(balance)}
      </p>
    </div>
  );
}

/**
 * EXAMPLE 5: Using Color Schemes
 */
export function ExampleColors() {
  return (
    <div>
      {/* Background gradient */}
      <div className={COLOR_SCHEMES.gradients.default}>
        Default gradient background
      </div>

      {/* Exchange colors */}
      <div className={`h-2 w-full ${COLOR_SCHEMES.exchanges.binance}`}>
        Binance (Amber)
      </div>
      <div className={`h-2 w-full ${COLOR_SCHEMES.exchanges.hyperliquid}`}>
        Hyperliquid (Blue)
      </div>

      {/* Performance colors */}
      <p className={COLOR_SCHEMES.performance.bullish}>Bullish (Green)</p>
      <p className={COLOR_SCHEMES.performance.bearish}>Bearish (Red)</p>
    </div>
  );
}

/**
 * EXAMPLE 6: Using Input Patterns
 */
export function ExampleForm() {
  return (
    <form className="space-y-6">
      {/* Text Input */}
      <div className={FORM_PATTERNS.wrapper}>
        <label className={FORM_PATTERNS.label}>Email Address</label>
        <input
          type="email"
          className={INPUT_PATTERNS.text}
          placeholder="you@example.com"
        />
      </div>

      {/* Select Input */}
      <div className={FORM_PATTERNS.selectWrapper}>
        <label className={FORM_PATTERNS.label}>Exchange</label>
        <select className={INPUT_PATTERNS.select}>
          <option>Binance Futures</option>
          <option>Hyperliquid Perps</option>
        </select>
      </div>

      {/* Textarea Input */}
      <div className={FORM_PATTERNS.wrapper}>
        <label className={FORM_PATTERNS.label}>Strategy Description</label>
        <textarea
          className={INPUT_PATTERNS.textarea}
          placeholder="Describe your strategy..."
          rows={6}
        />
      </div>
    </form>
  );
}

/**
 * EXAMPLE 7: Using Typography Classes
 */
export function ExampleTypography() {
  const { typography } = DESIGN_TOKENS;

  return (
    <div className="space-y-4">
      <h1 className={typography.heading1}>Heading 1</h1>
      <h2 className={typography.heading2}>Heading 2</h2>
      <h3 className={typography.heading3}>Heading 3</h3>
      <p className={typography.body}>Body text</p>
      <span className={typography.label}>Label</span>
      <code className={typography.mono}>monospace.text</code>
    </div>
  );
}

/**
 * EXAMPLE 8: Using Animation Patterns
 */
export function ExampleAnimations() {
  return (
    <div className={ANIMATION_PATTERNS.fadeIn}>
      This content fades in and slides up
    </div>
  );
}

/**
 * EXAMPLE 9: Using Utility Classes
 */
export function ExampleUtilities() {
  return (
    <div className="space-y-4">
      {/* Status indicator - online */}
      <div className="flex items-center gap-2">
        <div className={UTILITY_CLASSES.status.online} />
        <span>Live Stream</span>
      </div>

      {/* Badge - Live trading */}
      <span className={UTILITY_CLASSES.badges.live}>Live</span>

      {/* Badge - Dry run */}
      <span className={UTILITY_CLASSES.badges.dryRun}>Dry Run</span>
    </div>
  );
}

/**
 * EXAMPLE 10: Combining Multiple Patterns
 */
export function ExampleBotCard({
  botName,
  pair,
  pnl,
  roi,
}: {
  botName: string;
  pair: string;
  pnl: string;
  roi: string;
}) {
  const isProfitable = pnl.includes('+');

  return (
    <div className={CARD_PATTERN.className}>
      <div className={CARD_PATTERN.header.className}>
        <h3 className={CARD_PATTERN.header.title}>{botName}</h3>
      </div>

      <div className="space-y-4">
        {/* Pair & Performance */}
        <div className="flex justify-between items-end">
          <div>
            <span className={DESIGN_TOKENS.colors.text.muted}>
              {DESIGN_TOKENS.typography.label}
            </span>
            <div className={DESIGN_TOKENS.typography.mono}>
              {pair}
            </div>
          </div>
          <div className="text-right">
            <div
              className={`${DESIGN_TOKENS.typography.mono} font-black ${
                isProfitable
                  ? DESIGN_TOKENS.colors.status.success
                  : DESIGN_TOKENS.colors.status.error
              }`}
            >
              {pnl}
            </div>
            <span className={DESIGN_TOKENS.colors.text.muted}>
              ({roi})
            </span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 pt-4 border-t border-slate-800/50">
          <button className={BUTTON_PATTERNS.icon.default}>
            Pause
          </button>
          <button className={BUTTON_PATTERNS.icon.default}>
            Settings
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// COMMON PATTERNS IN REAL COMPONENTS
// ============================================================================

/**
 * PATTERN 1: Dashboard Section
 */
export function DashboardExample() {
  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Overview cards - 3 column */}
      <div className={GRID_PATTERNS.overview}>
        <div className={CARD_PATTERN.className}>Overview</div>
        <div className={CARD_PATTERN.className}>Quick Actions</div>
        <div className={CARD_PATTERN.className}>Exchange Status</div>
      </div>

      {/* Market movers - 2 column */}
      <div className={GRID_PATTERNS.marketMovers}>
        <div className={CARD_PATTERN.className}>24h Gainers</div>
        <div className={CARD_PATTERN.className}>24h Losers</div>
      </div>
    </div>
  );
}

/**
 * PATTERN 2: Modal Pattern
 */
export function ModalExample({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen) return null;

  return (
    <div className={MODAL_TEMPLATE.overlay}>
      <div className={MODAL_TEMPLATE.backdrop} onClick={onClose} />
      <div className={MODAL_TEMPLATE.content}>
        <div className={MODAL_TEMPLATE.header}>
          <h3>Modal Title</h3>
          <button onClick={onClose}>Close</button>
        </div>
        <div className={MODAL_TEMPLATE.body}>
          {/* Modal content */}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// RESPONSIVE PATTERNS
// ============================================================================

/**
 * PATTERN 3: Responsive Layout
 */
export function ResponsiveExample() {
  const { header, text, icon, flexDirection, gridCols, padding, gap } =
    RESPONSIVE_PATTERNS;

  return (
    <div className={`${padding} ${flexDirection}`}>
      {/* Mobile-friendly heading */}
      <h1 className={header}>Responsive Heading</h1>

      {/* Grid that adapts to screen size */}
      <div className={`${gridCols} ${gap}`}>
        <div>Item 1</div>
        <div>Item 2</div>
        <div>Item 3</div>
      </div>
    </div>
  );
}

// ============================================================================
// TYPE-SAFE DATA STRUCTURES
// ============================================================================

/**
 * Using Type Definitions
 */
export function TickerListExample(tickers: TickerData[]) {
  return (
    <div className="space-y-2">
      {tickers.map((ticker) => (
        <div key={ticker.symbol} className={CARD_PATTERN.className}>
          <span className={DESIGN_TOKENS.typography.mono}>
            {ticker.symbol}
          </span>
          <span className={`font-mono text-sm ${ticker.changeVal > 0 ? DESIGN_TOKENS.colors.status.success : DESIGN_TOKENS.colors.status.error}`}>
            {ticker.change}%
          </span>
        </div>
      ))}
    </div>
  );
}

export function BotListExample(bots: BotInstance[]) {
  return (
    <div className={GRID_PATTERNS.botGrid}>
      {bots.map((bot) => (
        <ExampleBotCard
          key={bot.id}
          botName={bot.name}
          pair={bot.pair}
          pnl={bot.pnl}
          roi={bot.roi}
        />
      ))}
    </div>
  );
}

// ============================================================================
// IMPORT PATHS REFERENCE
// ============================================================================

/*
MAIN ENTRY POINTS FOR IMPORTS:

1. From components (recommended):
   import { DESIGN_TOKENS, CARD_PATTERN, ... } from '@/components';

2. From lib:
   import { DESIGN_TOKENS, ... } from '@/lib/design-system';

3. Full path (not recommended but works):
   import { DESIGN_TOKENS, ... } from '@/UI_DESIGN_SYSTEM';

QUICK ACCESS HOOKS:
   import { useDesignTokens, useButtonPatterns, useGridPatterns } from '@/lib/design-system';

TYPE IMPORTS:
   import type { TickerData, BotInstance, ChatMessage, OHLCData, DeployConfig } from '@/components';
*/
