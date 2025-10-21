/**
 * Core Prompt System Types
 * Defines interfaces for the modular prompt system
 */

import { AIMessage } from '../chat/services/ai-provider';

export interface PromptTemplate {
  id: string;
  version: string;
  category: 'system' | 'personality' | 'tool' | 'safety' | 'context';
  name: string;
  description?: string;
  
  // Versioning support
  compatibleWith?: string[];
  deprecatedAfter?: Date;
  migrateFrom?: (oldVersion: string, oldTemplate: PromptTemplate) => PromptTemplate;
  
  render: (context: PromptContext) => Promise<string>;
}

export interface PromptContext {
  user?: UserContext;
  memory?: MemoryContext;
  conversationHistory?: AIMessage[];
  tools?: ToolContext[];
  webSearch?: WebSearchContext;
  query?: string;
}

export interface UserContext {
  preferences: UserPreferences;
  profile: UserProfile;
}

export interface UserPreferences {
  personality: 'professional' | 'casual' | 'technical' | 'friendly';
  responseLength: 'concise' | 'balanced' | 'detailed';
  expertiseLevel: 'beginner' | 'intermediate' | 'expert';
  customInstructions?: string;
  includeMemoryContext?: boolean;
  memoryDepth?: 'recent' | 'relevant' | 'comprehensive';
  autoUseLEATools?: boolean;
  autoWebSearch?: boolean;
  preferredSearchAPI?: 'brave' | 'serp';
}

export interface UserProfile {
  name?: string;
  interests?: string[];
  timezone?: string;
}

export interface MemoryContext {
  recentMemories: Memory[];
  relevantMemories: Memory[];
  totalMemories: number;
}

export interface Memory {
  id: string;
  content: string;
  category: string;
  importance: number;
  createdAt: Date;
}

export interface ToolContext {
  id: string;
  name: string;
  available: boolean;
  capabilities: string[];
}

export interface WebSearchContext {
  query: string;
  results: WebSearchResult[];
  apiUsed: 'brave' | 'serp';
  searchedAt: Date;
  resultsCount: number;
}

export interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

export interface BuildOptions {
  maxTokens: number;
  optimizeTokens: boolean;
  includeMemory: boolean;
  includeTools: boolean;
  version: string;
  model: string;
}

export interface TokenBudget {
  model: string;
  limits: {
    maxContext: number;
    reserveForResponse: number;
    maxSystemPrompt: number;
    maxMemoryContext: number;
    maxToolInstructions: number;
    maxConversationHistory: number;
    maxWebSearchContext: number;
    buffer: number;
  };
  allocated: {
    systemPrompt: number;
    memoryContext: number;
    toolInstructions: number;
    webSearchContext: number;
    conversationHistory: number;
    total: number;
  };
  remaining: number;
  warnings: string[];
}

export interface TemplateVersionRegistry {
  [templateId: string]: {
    current: string;
    versions: {
      [version: string]: PromptTemplate;
    };
    changelog: {
      version: string;
      date: Date;
      changes: string[];
    }[];
  };
}

