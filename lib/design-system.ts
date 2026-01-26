/**
 * Design System Configuration & Exports
 * Central entry point for all design tokens, patterns, and utilities
 */

export {
  DESIGN_TOKENS,
  BUTTON_PATTERNS,
  INPUT_PATTERNS,
  GRID_PATTERNS,
  ANIMATION_PATTERNS,
  LAYOUT_STRUCTURE,
  CARD_PATTERN,
  UTILITY_CLASSES,
  RESPONSIVE_PATTERNS,
  COLOR_SCHEMES,
  ICON_PATTERNS,
  FORM_PATTERNS,
  DATA_FORMATTERS,
  API_PATTERNS,
  STATE_PATTERNS,
  BEST_PRACTICES,
  PAGE_LAYOUTS,
  MODAL_TEMPLATE,
} from '../UI_DESIGN_SYSTEM';

export type {
  TickerData,
  BotInstance,
  ChatMessage,
  OHLCData,
  DeployConfig,
} from '../UI_DESIGN_SYSTEM';

// Quick access to commonly used tokens
export const useDesignTokens = () => {
  const { DESIGN_TOKENS } = require('../UI_DESIGN_SYSTEM');
  return DESIGN_TOKENS;
};

export const useCardPattern = () => {
  const { CARD_PATTERN } = require('../UI_DESIGN_SYSTEM');
  return CARD_PATTERN;
};

export const useButtonPatterns = () => {
  const { BUTTON_PATTERNS } = require('../UI_DESIGN_SYSTEM');
  return BUTTON_PATTERNS;
};

export const useGridPatterns = () => {
  const { GRID_PATTERNS } = require('../UI_DESIGN_SYSTEM');
  return GRID_PATTERNS;
};
