/**
 * Design System Example Component
 * Demonstrates how to use the Titanium UI Design System
 */

'use client';

import React from 'react';
import { TrendingUp, TrendingDown, Zap, MoreHorizontal } from 'lucide-react';
import {
  DESIGN_TOKENS,
  CARD_PATTERN,
  BUTTON_PATTERNS,
  GRID_PATTERNS,
  ANIMATION_PATTERNS,
  COLOR_SCHEMES,
  DATA_FORMATTERS,
  UTILITY_CLASSES,
  ICON_PATTERNS,
} from '@/components';

export default function DesignSystemExample() {
  return (
    <div className="space-y-12 p-10 max-w-[1400px] mx-auto">
      {/* HEADER */}
      <div>
        <h1 className={`${DESIGN_TOKENS.typography.heading1} mb-2`}>
          Design System Examples
        </h1>
        <p className={DESIGN_TOKENS.colors.text.muted}>
          Live examples of design patterns from the Titanium platform
        </p>
      </div>

      {/* CARDS & LAYOUT */}
      <section className="space-y-4">
        <h2 className={DESIGN_TOKENS.typography.heading2}>Cards & Layout</h2>
        <div className={GRID_PATTERNS.overview}>
          {/* Card 1 */}
          <div className={CARD_PATTERN.className}>
            <div className={CARD_PATTERN.header.className}>
              <h3 className={CARD_PATTERN.header.title}>Card Example 1</h3>
            </div>
            <p className={DESIGN_TOKENS.colors.text.secondary}>
              Base card pattern with header and content area.
            </p>
          </div>

          {/* Card 2 */}
          <div className={CARD_PATTERN.className}>
            <div className={CARD_PATTERN.header.className}>
              <h3 className={CARD_PATTERN.header.title}>Card Example 2</h3>
              <MoreHorizontal size={18} className={CARD_PATTERN.header.action} />
            </div>
            <p className={DESIGN_TOKENS.colors.text.secondary}>
              Card with action button in header.
            </p>
          </div>

          {/* Card 3 */}
          <div className={CARD_PATTERN.className}>
            <div className={CARD_PATTERN.header.className}>
              <h3 className={CARD_PATTERN.header.title}>Card Example 3</h3>
            </div>
            <p className={DESIGN_TOKENS.colors.text.secondary}>
              All cards use consistent styling.
            </p>
          </div>
        </div>
      </section>

      {/* BUTTONS */}
      <section className="space-y-4">
        <h2 className={DESIGN_TOKENS.typography.heading2}>Button Patterns</h2>
        <div className={CARD_PATTERN.className}>
          <div className="flex flex-wrap gap-4">
            <button className={BUTTON_PATTERNS.primary}>
              <Zap size={18} className="mr-2 inline" />
              Primary Button
            </button>
            <button className={BUTTON_PATTERNS.secondary}>
              Secondary Button
            </button>
            <button className={BUTTON_PATTERNS.ghost}>
              Ghost Button
            </button>
            <button className={BUTTON_PATTERNS.danger}>
              Danger Button
            </button>
            <button className={`${BUTTON_PATTERNS.icon.base} ${BUTTON_PATTERNS.icon.accent}`}>
              <Zap size={20} />
            </button>
            <button className={`${BUTTON_PATTERNS.icon.base} ${BUTTON_PATTERNS.icon.default}`}>
              <MoreHorizontal size={20} />
            </button>
          </div>
        </div>
      </section>

      {/* COLORS & TYPOGRAPHY */}
      <section className="space-y-4">
        <h2 className={DESIGN_TOKENS.typography.heading2}>Colors & Typography</h2>

        {/* Text Hierarchy */}
        <div className={CARD_PATTERN.className}>
          <div className={CARD_PATTERN.header.className}>
            <h3 className={CARD_PATTERN.header.title}>Text Hierarchy</h3>
          </div>
          <div className="space-y-3">
            <p className={DESIGN_TOKENS.typography.heading1}>Heading 1 - text-3xl font-black</p>
            <p className={DESIGN_TOKENS.typography.heading2}>Heading 2 - text-2xl font-black</p>
            <p className={DESIGN_TOKENS.typography.heading3}>Heading 3 - text-xl font-bold</p>
            <p className={DESIGN_TOKENS.typography.body}>Body text - text-sm text-slate-300</p>
            <p className={DESIGN_TOKENS.typography.label}>Label - text-[10px] uppercase tracking-widest</p>
            <code className={DESIGN_TOKENS.typography.mono}>Mono - font-mono (for numbers)</code>
          </div>
        </div>

        {/* Status Colors */}
        <div className={CARD_PATTERN.className}>
          <div className={CARD_PATTERN.header.className}>
            <h3 className={CARD_PATTERN.header.title}>Status Colors</h3>
          </div>
          <div className="space-y-3 flex flex-wrap gap-4">
            <div>
              <p className={DESIGN_TOKENS.colors.status.success}>Success (Emerald)</p>
              <p className={`text-sm ${DESIGN_TOKENS.colors.text.muted}`}>+12.4%</p>
            </div>
            <div>
              <p className={DESIGN_TOKENS.colors.status.error}>Error (Rose)</p>
              <p className={`text-sm ${DESIGN_TOKENS.colors.text.muted}`}>-3.2%</p>
            </div>
            <div>
              <p className={DESIGN_TOKENS.colors.status.warning}>Warning (Amber)</p>
              <p className={`text-sm ${DESIGN_TOKENS.colors.text.muted}`}>Attention Needed</p>
            </div>
            <div>
              <p className={DESIGN_TOKENS.colors.status.info}>Info (Blue)</p>
              <p className={`text-sm ${DESIGN_TOKENS.colors.text.muted}`}>Live v3</p>
            </div>
          </div>
        </div>

        {/* Gradients */}
        <div className={CARD_PATTERN.className}>
          <div className={CARD_PATTERN.header.className}>
            <h3 className={CARD_PATTERN.header.title}>Gradients</h3>
          </div>
          <div className="space-y-3">
            <div className={`${COLOR_SCHEMES.gradients.default} p-4 rounded-lg`}>
              Default Gradient (bg-slate-950 to blue-900)
            </div>
            <div className={`${COLOR_SCHEMES.gradients.success} p-4 rounded-lg`}>
              Success Gradient (emerald)
            </div>
            <div className={`${COLOR_SCHEMES.gradients.error} p-4 rounded-lg`}>
              Error Gradient (rose)
            </div>
          </div>
        </div>
      </section>

      {/* GRIDS */}
      <section className="space-y-4">
        <h2 className={DESIGN_TOKENS.typography.heading2}>Grid Patterns</h2>

        {/* Market Movers Grid */}
        <div className={GRID_PATTERNS.marketMovers}>
          <div className={CARD_PATTERN.className}>
            <div className={CARD_PATTERN.header.className}>
              <h3 className={CARD_PATTERN.header.title}>24h Gainers</h3>
              <TrendingUp size={16} className={DESIGN_TOKENS.colors.status.success} />
            </div>
            <p className={DESIGN_TOKENS.colors.text.secondary}>
              2-column responsive grid pattern
            </p>
          </div>
          <div className={CARD_PATTERN.className}>
            <div className={CARD_PATTERN.header.className}>
              <h3 className={CARD_PATTERN.header.title}>24h Losers</h3>
              <TrendingDown size={16} className={DESIGN_TOKENS.colors.status.error} />
            </div>
            <p className={DESIGN_TOKENS.colors.text.secondary}>
              Stacks on mobile, 2-col on lg screens
            </p>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className={GRID_PATTERNS.metrics}>
          {['Profit', 'Drawdown', 'Trades', 'Sharpe'].map((metric) => (
            <div
              key={metric}
              className={CARD_PATTERN.className}
            >
              <div className="text-center">
                <p className={DESIGN_TOKENS.colors.text.muted}>
                  {metric}
                </p>
                <p className={`${DESIGN_TOKENS.typography.heading2} ${DESIGN_TOKENS.colors.status.success}`}>
                  +24.5%
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* DATA FORMATTING */}
      <section className="space-y-4">
        <h2 className={DESIGN_TOKENS.typography.heading2}>Data Formatting</h2>
        <div className={CARD_PATTERN.className}>
          <div className="space-y-4">
            <div>
              <p className={DESIGN_TOKENS.colors.text.muted}>Price</p>
              <code className={DESIGN_TOKENS.typography.mono}>
                ${DATA_FORMATTERS.formatPrice(42500.5)}
              </code>
            </div>
            <div>
              <p className={DESIGN_TOKENS.colors.text.muted}>Change</p>
              <code className={`${DESIGN_TOKENS.typography.mono} ${DESIGN_TOKENS.colors.status.success}`}>
                {DATA_FORMATTERS.formatPercentage(12.5)}
              </code>
            </div>
            <div>
              <p className={DESIGN_TOKENS.colors.text.muted}>Volume</p>
              <code className={DESIGN_TOKENS.typography.mono}>
                {DATA_FORMATTERS.formatVolume(1250000)}
              </code>
            </div>
            <div>
              <p className={DESIGN_TOKENS.colors.text.muted}>Balance</p>
              <code className={`${DESIGN_TOKENS.typography.mono} text-lg font-black`}>
                {DATA_FORMATTERS.formatBalance(124592.10)}
              </code>
            </div>
          </div>
        </div>
      </section>

      {/* UTILITY CLASSES */}
      <section className="space-y-4">
        <h2 className={DESIGN_TOKENS.typography.heading2}>Utility Classes</h2>
        <div className={CARD_PATTERN.className}>
          <div className="space-y-4">
            <div>
              <p className={DESIGN_TOKENS.colors.text.muted}>Status Indicators</p>
              <div className="flex gap-4 mt-2">
                <div className="flex items-center gap-2">
                  <div className={UTILITY_CLASSES.status.online} />
                  <span className={DESIGN_TOKENS.colors.text.secondary}>Online</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={UTILITY_CLASSES.status.offline} />
                  <span className={DESIGN_TOKENS.colors.text.secondary}>Offline</span>
                </div>
              </div>
            </div>

            <div>
              <p className={DESIGN_TOKENS.colors.text.muted}>Badges</p>
              <div className="flex gap-4 mt-2">
                <span className={UTILITY_CLASSES.badges.live}>Live Trading</span>
                <span className={UTILITY_CLASSES.badges.dryRun}>Dry Run</span>
                <span className={UTILITY_CLASSES.badges.running}>Running</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ANIMATIONS */}
      <section className="space-y-4">
        <h2 className={DESIGN_TOKENS.typography.heading2}>Animations</h2>
        <div className={`${CARD_PATTERN.className} ${ANIMATION_PATTERNS.fadeIn}`}>
          <p className={DESIGN_TOKENS.colors.text.secondary}>
            This card fades in with a slide animation
          </p>
        </div>
      </section>
    </div>
  );
}
