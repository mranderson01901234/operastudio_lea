/**
 * Prompt System Constants
 * Token limits, defaults, and configuration
 */

export const TOKEN_LIMITS = {
  'gpt-4': {
    maxContext: 128000,
    reserveForResponse: 4096,
    maxSystemPrompt: 2000,
    maxMemoryContext: 1000,
    maxToolInstructions: 500,
    maxConversationHistory: 6000,
    maxWebSearchContext: 800,
    buffer: 500,
  },
  'gpt-4-turbo-preview': {
    maxContext: 128000,
    reserveForResponse: 4096,
    maxSystemPrompt: 2000,
    maxMemoryContext: 1000,
    maxToolInstructions: 500,
    maxConversationHistory: 6000,
    maxWebSearchContext: 800,
    buffer: 500,
  },
  'gpt-3.5-turbo': {
    maxContext: 16385,
    reserveForResponse: 2048,
    maxSystemPrompt: 1000,
    maxMemoryContext: 500,
    maxToolInstructions: 300,
    maxConversationHistory: 3000,
    maxWebSearchContext: 400,
    buffer: 200,
  },
  'claude-3-5-sonnet-20241022': {
    maxContext: 200000,
    reserveForResponse: 4096,
    maxSystemPrompt: 3000,
    maxMemoryContext: 2000,
    maxToolInstructions: 800,
    maxConversationHistory: 10000,
    maxWebSearchContext: 1200,
    buffer: 500,
  },
  'claude-3-opus': {
    maxContext: 200000,
    reserveForResponse: 4096,
    maxSystemPrompt: 3000,
    maxMemoryContext: 2000,
    maxToolInstructions: 800,
    maxConversationHistory: 10000,
    maxWebSearchContext: 1200,
    buffer: 500,
  },
  'opera-auto': {
    // Defaults to GPT-4 Turbo limits
    maxContext: 128000,
    reserveForResponse: 4096,
    maxSystemPrompt: 2000,
    maxMemoryContext: 1000,
    maxToolInstructions: 500,
    maxConversationHistory: 6000,
    maxWebSearchContext: 800,
    buffer: 500,
  },
} as const;

export type ModelName = keyof typeof TOKEN_LIMITS;

/**
 * Get token limits for a specific model
 */
export function getTokenLimits(model: string): typeof TOKEN_LIMITS['gpt-4'] {
  const normalizedModel = model as ModelName;
  return TOKEN_LIMITS[normalizedModel] || TOKEN_LIMITS['opera-auto'];
}

/**
 * Default build options
 */
export const DEFAULT_BUILD_OPTIONS = {
  maxTokens: 8000,
  optimizeTokens: true,
  includeMemory: true,
  includeTools: true,
  version: 'v1.0',
  model: 'opera-auto',
};

/**
 * Template categories
 */
export const TEMPLATE_CATEGORIES = {
  SYSTEM: 'system',
  PERSONALITY: 'personality',
  TOOL: 'tool',
  SAFETY: 'safety',
  CONTEXT: 'context',
} as const;

