/**
 * Prompt System - Public API
 * Exports all public interfaces and services
 */

// Types
export type {
  PromptTemplate,
  PromptContext,
  UserContext,
  UserPreferences,
  UserProfile,
  MemoryContext,
  Memory,
  ToolContext,
  WebSearchContext,
  WebSearchResult,
  BuildOptions,
  TokenBudget,
  TemplateVersionRegistry,
} from './types';

// Constants
export {
  TOKEN_LIMITS,
  getTokenLimits,
  DEFAULT_BUILD_OPTIONS,
  TEMPLATE_CATEGORIES,
} from './constants';

// Services
export {
  PromptBuilder,
  createPromptBuilder,
} from './services/prompt-builder';

// Templates - System
export {
  baseSystemPrompt,
} from './templates/system/base';

export {
  professionalPersonality,
  casualPersonality,
  technicalPersonality,
  friendlyPersonality,
  getPersonalityTemplate,
} from './templates/system/personality';

