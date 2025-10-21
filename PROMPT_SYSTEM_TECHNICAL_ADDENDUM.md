# LEA Browser - Prompt System: Technical Addendum

**Date:** October 21, 2025  
**Purpose:** Address technical concerns and add web search integration  
**Status:** Enhanced Implementation Plan

---

## 🎯 Overview

This document addresses critical technical suggestions from the review and incorporates the newly added **web search capabilities** (Brave + SERP APIs) into the prompt system architecture.

---

## 📊 Technical Improvements

### 1. Token Budget Management (CRITICAL) ✅

**Issue:** Plan mentions optimization but lacks specific limits and strategies.

**Solution:** Explicit token budgeting system

#### Token Budget Constants

```typescript
// lea-browser/app/features/prompts/constants.ts

export const TOKEN_LIMITS = {
  'gpt-4': {
    maxContext: 128000,
    reserveForResponse: 4096,
    maxSystemPrompt: 2000,
    maxMemoryContext: 1000,
    maxToolInstructions: 500,
    maxConversationHistory: 6000,
    maxWebSearchContext: 800,
    buffer: 500, // Safety margin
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

export function getTokenLimits(model: string): typeof TOKEN_LIMITS['gpt-4'] {
  const normalizedModel = model as ModelName;
  return TOKEN_LIMITS[normalizedModel] || TOKEN_LIMITS['opera-auto'];
}
```

#### Token Budget Calculator

```typescript
// lea-browser/app/features/prompts/services/token-budget.ts

import { getTokenLimits } from '../constants';

export interface TokenBudget {
  model: string;
  limits: typeof TOKEN_LIMITS['gpt-4'];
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

export class TokenBudgetCalculator {
  /**
   * Calculate token budget for a conversation
   */
  calculateBudget(
    model: string,
    systemPromptTokens: number,
    memoryContextTokens: number,
    toolInstructionsTokens: number,
    webSearchTokens: number,
    conversationHistoryTokens: number
  ): TokenBudget {
    const limits = getTokenLimits(model);
    const warnings: string[] = [];

    const total = 
      systemPromptTokens +
      memoryContextTokens +
      toolInstructionsTokens +
      webSearchTokens +
      conversationHistoryTokens;

    const maxAllowedInput = limits.maxContext - limits.reserveForResponse - limits.buffer;
    const remaining = maxAllowedInput - total;

    // Check individual limits
    if (systemPromptTokens > limits.maxSystemPrompt) {
      warnings.push(`System prompt (${systemPromptTokens}) exceeds limit (${limits.maxSystemPrompt})`);
    }

    if (memoryContextTokens > limits.maxMemoryContext) {
      warnings.push(`Memory context (${memoryContextTokens}) exceeds limit (${limits.maxMemoryContext})`);
    }

    if (toolInstructionsTokens > limits.maxToolInstructions) {
      warnings.push(`Tool instructions (${toolInstructionsTokens}) exceeds limit (${limits.maxToolInstructions})`);
    }

    if (webSearchTokens > limits.maxWebSearchContext) {
      warnings.push(`Web search context (${webSearchTokens}) exceeds limit (${limits.maxWebSearchContext})`);
    }

    if (conversationHistoryTokens > limits.maxConversationHistory) {
      warnings.push(`Conversation history (${conversationHistoryTokens}) exceeds limit (${limits.maxConversationHistory})`);
    }

    if (remaining < 0) {
      warnings.push(`Total tokens (${total}) exceeds max allowed input (${maxAllowedInput})`);
    } else if (remaining < 500) {
      warnings.push(`Low token budget remaining (${remaining})`);
    }

    return {
      model,
      limits,
      allocated: {
        systemPrompt: systemPromptTokens,
        memoryContext: memoryContextTokens,
        toolInstructions: toolInstructionsTokens,
        webSearchContext: webSearchTokens,
        conversationHistory: conversationHistoryTokens,
        total,
      },
      remaining,
      warnings,
    };
  }

  /**
   * Get truncation strategy when over budget
   */
  getTruncationStrategy(budget: TokenBudget): {
    truncateHistory: number;
    truncateMemory: number;
    truncateWebSearch: number;
    truncateTools: number;
  } {
    if (budget.remaining >= 0) {
      return {
        truncateHistory: 0,
        truncateMemory: 0,
        truncateWebSearch: 0,
        truncateTools: 0,
      };
    }

    const overBudget = Math.abs(budget.remaining);
    
    // Priority: Preserve system prompt, truncate in order:
    // 1. Conversation history (oldest first)
    // 2. Web search results (least relevant)
    // 3. Memory context (oldest, less relevant)
    // 4. Tool instructions (only if desperate)

    return {
      truncateHistory: Math.min(overBudget, budget.allocated.conversationHistory * 0.5),
      truncateMemory: Math.min(overBudget * 0.3, budget.allocated.memoryContext * 0.3),
      truncateWebSearch: Math.min(overBudget * 0.2, budget.allocated.webSearchContext * 0.4),
      truncateTools: 0, // Never truncate tools unless critical
    };
  }
}

export const tokenBudgetCalculator = new TokenBudgetCalculator();
```

#### Integration with PromptBuilder

```typescript
// Add to PromptBuilder class

async build(): Promise<AIMessage[]> {
  // 1. Compose all templates
  const systemMessage = await this.composeSystemMessage();
  
  // 2. Calculate token usage
  const budget = tokenBudgetCalculator.calculateBudget(
    this.options.model,
    promptOptimizer.countTokens(systemMessage),
    promptOptimizer.countTokens(this.context.memory?.formatted || ''),
    promptOptimizer.countTokens(this.context.tools?.formatted || ''),
    promptOptimizer.countTokens(this.context.webSearch?.formatted || ''),
    promptOptimizer.countTokens(
      this.context.conversationHistory?.map(m => m.content).join('') || ''
    )
  );

  // 3. Apply truncation if needed
  if (budget.remaining < 0) {
    console.warn('[PromptBuilder] Over token budget, applying truncation', budget);
    const strategy = tokenBudgetCalculator.getTruncationStrategy(budget);
    
    // Truncate as needed
    if (strategy.truncateHistory > 0) {
      this.context.conversationHistory = this.truncateHistory(
        this.context.conversationHistory,
        strategy.truncateHistory
      );
    }
    
    if (strategy.truncateMemory > 0) {
      this.context.memory = this.truncateMemory(
        this.context.memory,
        strategy.truncateMemory
      );
    }
    
    if (strategy.truncateWebSearch > 0) {
      this.context.webSearch = this.truncateWebSearch(
        this.context.webSearch,
        strategy.truncateWebSearch
      );
    }
  }

  // Log warnings
  if (budget.warnings.length > 0) {
    console.warn('[PromptBuilder] Token budget warnings:', budget.warnings);
  }

  // 4. Build final messages
  const messages: AIMessage[] = [
    {
      role: 'system',
      content: systemMessage
    }
  ];

  if (this.context.conversationHistory) {
    messages.push(...this.context.conversationHistory);
  }

  return messages;
}
```

**Add to Week 1 Deliverables:**
- ✅ Token budget calculator
- ✅ Automatic truncation strategy
- ✅ Warning when approaching limits
- ✅ Model-specific limits

---

### 2. Template Versioning Strategy ✅

**Issue:** No migration path for template updates

**Solution:** Version management with migration strategy

#### Enhanced Template Interface

```typescript
// lea-browser/app/features/prompts/types.ts

export interface PromptTemplate {
  id: string;
  version: string;
  category: 'system' | 'personality' | 'tool' | 'safety' | 'context';
  name: string;
  description?: string;
  
  // NEW: Migration support
  compatibleWith?: string[]; // Which versions this works with
  deprecatedAfter?: Date;    // When this version becomes obsolete
  migrateFrom?: (oldVersion: string, oldTemplate: PromptTemplate) => PromptTemplate;
  
  render: (context: PromptContext) => Promise<string>;
}

// NEW: Template version registry
export interface TemplateVersionRegistry {
  [templateId: string]: {
    current: string;           // Current version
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
```

#### Template Registry with Versioning

```typescript
// lea-browser/app/features/prompts/services/prompt-registry.ts

export class PromptRegistry {
  private registry: TemplateVersionRegistry = {};

  /**
   * Register a template version
   */
  register(template: PromptTemplate): void {
    if (!this.registry[template.id]) {
      this.registry[template.id] = {
        current: template.version,
        versions: {},
        changelog: [],
      };
    }

    this.registry[template.id].versions[template.version] = template;

    // Update current if newer
    if (this.isNewerVersion(template.version, this.registry[template.id].current)) {
      this.registry[template.id].current = template.version;
    }
  }

  /**
   * Get template by ID and optional version
   */
  get(category: string, id: string, version?: string): PromptTemplate {
    const templateGroup = this.registry[id];
    
    if (!templateGroup) {
      throw new Error(`Template not found: ${id}`);
    }

    const targetVersion = version || templateGroup.current;
    const template = templateGroup.versions[targetVersion];

    if (!template) {
      throw new Error(`Template version not found: ${id}@${targetVersion}`);
    }

    return template;
  }

  /**
   * Get or migrate template
   */
  getWithMigration(
    id: string,
    requestedVersion: string,
    currentVersion: string
  ): PromptTemplate {
    const templateGroup = this.registry[id];
    
    if (!templateGroup) {
      throw new Error(`Template not found: ${id}`);
    }

    // If versions match, return current
    if (requestedVersion === currentVersion) {
      return templateGroup.versions[currentVersion];
    }

    // Check if migration is needed
    const oldTemplate = templateGroup.versions[requestedVersion];
    const newTemplate = templateGroup.versions[currentVersion];

    if (!oldTemplate || !newTemplate) {
      // Fallback to current version
      return templateGroup.versions[templateGroup.current];
    }

    // Check if new template can migrate from old
    if (newTemplate.migrateFrom) {
      return newTemplate.migrateFrom(requestedVersion, oldTemplate);
    }

    // Default: use new version
    return newTemplate;
  }

  private isNewerVersion(v1: string, v2: string): boolean {
    // Simple semver comparison (v1.2.3)
    const [major1, minor1, patch1] = v1.replace('v', '').split('.').map(Number);
    const [major2, minor2, patch2] = v2.replace('v', '').split('.').map(Number);

    if (major1 > major2) return true;
    if (major1 < major2) return false;
    if (minor1 > minor2) return true;
    if (minor1 < minor2) return false;
    return patch1 > patch2;
  }
}

export const promptRegistry = new PromptRegistry();
```

#### Store Template Versions in Database

```prisma
// Add to prisma/schema.prisma

model Conversation {
  id        String   @id @default(cuid())
  userId    String
  title     String
  model     String
  archived  Boolean  @default(false)
  
  // NEW: Template versions used
  templateVersions Json? // { system: 'v1.0', personality: 'casual-v1.0', ... }
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  messages  Message[]
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([userId])
  @@index([updatedAt])
}
```

#### Example: Template with Migration

```typescript
// lea-browser/app/features/prompts/templates/system/base.ts

export const baseSystemPromptV1: PromptTemplate = {
  id: 'base',
  version: 'v1.0',
  category: 'system',
  name: 'Base System Prompt',
  
  render: async (context: PromptContext): Promise<string> => {
    return `You are LEA (Local Environment Assistant)...`;
  }
};

export const baseSystemPromptV2: PromptTemplate = {
  id: 'base',
  version: 'v2.0',
  category: 'system',
  name: 'Base System Prompt (Enhanced)',
  compatibleWith: ['v1.0'],
  
  // Migration from v1.0
  migrateFrom: (oldVersion: string, oldTemplate: PromptTemplate) => {
    if (oldVersion === 'v1.0') {
      // Seamless upgrade - v2.0 is backward compatible
      return baseSystemPromptV2;
    }
    return oldTemplate;
  },
  
  render: async (context: PromptContext): Promise<string> => {
    return `You are LEA (Local Environment Assistant), an advanced AI assistant designed to help users with:

## Core Capabilities
- Intelligent conversation with persistent memory
- Document analysis and semantic search  
- Web search for real-time information (NEW in v2.0)
- Personal task management and organization
${context.tools?.length > 0 ? '- Direct access to local computer via desktop tools' : ''}

...`;
  }
};

// Register both versions
promptRegistry.register(baseSystemPromptV1);
promptRegistry.register(baseSystemPromptV2);
```

**Add to Week 5 (Optimization):**
- ✅ Template migration strategy
- ✅ Version per-conversation storage
- ✅ A/B testing framework
- ✅ Changelog tracking

---

### 3. Memory Context Caching ✅

**Issue:** Fetching memories on every message is slow

**Solution:** Cache with intelligent invalidation

```typescript
// lea-browser/app/features/prompts/services/memory-context.ts

import { queryCache } from '../../../lib/cache/query-cache';

export class MemoryContextService {
  /**
   * Get memory context with caching
   */
  async getMemoryContext(
    userId: string,
    conversationId: string,
    query?: string,
    options: {
      includeRecent?: boolean;
      includeRelevant?: boolean;
      maxMemories?: number;
      bypassCache?: boolean;
    } = {}
  ): Promise<MemoryContext> {
    const {
      includeRecent = true,
      includeRelevant = true,
      maxMemories = 10,
      bypassCache = false
    } = options;

    // Cache key per conversation
    const cacheKey = `memory-context:${conversationId}`;

    // Try cache first (unless bypassed)
    if (!bypassCache) {
      const cached = await queryCache.get(cacheKey);
      if (cached) {
        console.log('[MemoryContext] Cache hit:', cacheKey);
        return cached as MemoryContext;
      }
    }

    console.log('[MemoryContext] Cache miss, fetching from database');

    // Fetch from database
    const context: MemoryContext = {
      recentMemories: [],
      relevantMemories: [],
      totalMemories: 0
    };

    // Get recent memories
    if (includeRecent) {
      context.recentMemories = await memoryStorageService.getRecentMemories(
        userId,
        5
      );
    }

    // Get semantically relevant memories (if query provided)
    if (includeRelevant && query) {
      context.relevantMemories = await memorySearchService.search(
        userId,
        query,
        {
          limit: Math.min(maxMemories - context.recentMemories.length, 10),
          minSimilarity: 0.7
        }
      );
    }

    // Get total count
    context.totalMemories = await memoryStorageService.getMemoryCount(userId);

    // Cache for 5 minutes
    await queryCache.set(cacheKey, context, { 
      ttl: 300,
      tags: [`user:${userId}`, `conversation:${conversationId}`]
    });

    return context;
  }

  /**
   * Invalidate cache when new memory is added
   */
  async invalidateCache(conversationId: string): Promise<void> {
    const cacheKey = `memory-context:${conversationId}`;
    await queryCache.delete(cacheKey);
    console.log('[MemoryContext] Cache invalidated:', cacheKey);
  }

  /**
   * Invalidate all memory caches for a user
   */
  async invalidateUserCache(userId: string): Promise<void> {
    await queryCache.invalidateByTag(`user:${userId}`);
    console.log('[MemoryContext] User cache invalidated:', userId);
  }
}

export const memoryContextService = new MemoryContextService();
```

#### Invalidate on Memory Extraction

```typescript
// In memory extraction hook/service
// After extracting new memories:

await memoryContextService.invalidateCache(conversationId);
```

**Add to Week 2 (Memory Integration):**
- ✅ Memory context caching
- ✅ Cache invalidation on new memories
- ✅ Performance testing (target <50ms)
- ✅ TTL configuration

---

### 4. Tool Instructions Conditional Logic ✅

**Issue:** Unclear when/how tools are detected and injected

**Solution:** LEA connection service with health checks

```typescript
// lea-browser/app/features/lea-tools/services/lea-connection.ts

export interface LEAStatus {
  connected: boolean;
  version?: string;
  lastPing?: Date;
  tools: LEATool[];
  capabilities: string[];
}

export interface LEATool {
  id: string;
  name: string;
  category: string;
  available: boolean;
  description: string;
}

export class LEAConnectionService {
  private status: LEAStatus = {
    connected: false,
    tools: [],
    capabilities: [],
  };

  private pingInterval?: NodeJS.Timeout;

  /**
   * Initialize connection monitoring
   */
  async initialize(): Promise<void> {
    // Try to connect to LEA desktop (WebSocket on localhost:3002)
    await this.checkConnection();

    // Set up periodic health checks
    this.pingInterval = setInterval(() => {
      this.checkConnection();
    }, 30000); // Check every 30 seconds
  }

  /**
   * Check if LEA desktop is available
   */
  async checkConnection(): Promise<boolean> {
    try {
      // Try to connect to LEA desktop WebSocket
      const response = await fetch('http://localhost:3002/health', {
        method: 'GET',
        timeout: 2000, // 2 second timeout
      });

      if (response.ok) {
        const data = await response.json();
        
        this.status = {
          connected: true,
          version: data.version,
          lastPing: new Date(),
          tools: data.tools || [],
          capabilities: data.capabilities || [],
        };

        return true;
      }
    } catch (error) {
      // Connection failed
      this.status = {
        connected: false,
        tools: [],
        capabilities: [],
      };
    }

    return false;
  }

  /**
   * Get current status (cached)
   */
  getStatus(): LEAStatus {
    return { ...this.status };
  }

  /**
   * Get available tools
   */
  getAvailableTools(): LEATool[] {
    return this.status.tools.filter(t => t.available);
  }

  /**
   * Check if specific tool is available
   */
  isToolAvailable(toolId: string): boolean {
    return this.status.tools.some(t => t.id === toolId && t.available);
  }

  /**
   * Cleanup
   */
  destroy(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
    }
  }
}

export const leaConnectionService = new LEAConnectionService();
```

#### Integration with PromptBuilder

```typescript
// In PromptBuilder

async withLEATools(conversationId: string): Promise<this> {
  // Check LEA connection
  const leaStatus = leaConnectionService.getStatus();

  if (leaStatus.connected && leaStatus.tools.length > 0) {
    console.log('[PromptBuilder] LEA connected, adding tool instructions');
    
    // Add tool template
    const toolTemplate = promptRegistry.get('tool', 'lea-desktop');
    this.templates.push(toolTemplate);

    // Add tool context
    this.context.tools = leaStatus.tools.filter(t => t.available);
  } else {
    console.log('[PromptBuilder] LEA not connected, skipping tool instructions');
  }

  return this;
}
```

#### Fallback Strategy

```typescript
// In chat API route

try {
  const messages = await promptBuilder
    .withTemplate(baseSystemPrompt)
    .withTemplate(casualPersonality)
    .withMemoryContext(userId, conversationId, message)
    .withLEATools(conversationId) // Gracefully handles disconnection
    .withConversationHistory(history)
    .build();

  // If LEA disconnects mid-conversation, prompts automatically exclude tools
} catch (error) {
  // Error handling
}
```

**Add to Week 3 (Tool Prep):**
- ✅ LEA connection detection service
- ✅ Tool availability caching
- ✅ Fallback when disconnected
- ✅ Test without desktop app
- ✅ Health check endpoint

---

### 5. User Settings Database Schema ✅

**Issue:** Schema not specified in detail

**Solution:** Complete database schema with migrations

```prisma
// prisma/schema.prisma

model User {
  id        String   @id @default(cuid())
  clerkId   String   @unique
  email     String   @unique
  name      String?
  
  conversations     Conversation[]
  memories          Memory[]
  promptSettings    UserPromptSettings?
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@index([clerkId])
  @@index([email])
}

model UserPromptSettings {
  id                    String   @id @default(cuid())
  userId                String   @unique
  
  // Personality settings
  personality           String   @default("casual") // professional, casual, technical, friendly
  responseLength        String   @default("balanced") // concise, balanced, detailed
  expertiseLevel        String   @default("intermediate") // beginner, intermediate, expert
  
  // Custom instructions
  customInstructions    String?  @db.Text
  
  // Memory preferences
  includeMemoryContext  Boolean  @default(true)
  memoryDepth           String   @default("relevant") // recent, relevant, comprehensive
  
  // Tool preferences
  autoUseLEATools       Boolean  @default(true)
  preferredTools        Json?    // Array of preferred tool IDs
  
  // Web search preferences
  autoWebSearch         Boolean  @default(false) // Auto search for factual queries
  preferredSearchAPI    String   @default("brave") // brave, serp
  
  // Version tracking
  version               Int      @default(1)
  
  createdAt             DateTime @default(now())
  updatedAt             DateTime @updatedAt
  
  user                  User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([userId])
}

// Track template versions used per conversation
model ConversationTemplateVersion {
  id              String   @id @default(cuid())
  conversationId  String
  
  templateId      String   // e.g., 'base', 'casual', 'lea-desktop'
  templateVersion String   // e.g., 'v1.0', 'v2.0'
  appliedAt       DateTime @default(now())
  
  conversation    Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  
  @@index([conversationId])
  @@unique([conversationId, templateId])
}

// Update Conversation model
model Conversation {
  id        String   @id @default(cuid())
  userId    String
  title     String
  model     String
  archived  Boolean  @default(false)
  
  // Template versions
  templateVersions         ConversationTemplateVersion[]
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  messages  Message[]
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([userId])
  @@index([updatedAt])
}
```

#### Migration Script

```sql
-- Migration: add_user_prompt_settings

CREATE TABLE "UserPromptSettings" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL UNIQUE,
  "personality" TEXT NOT NULL DEFAULT 'casual',
  "responseLength" TEXT NOT NULL DEFAULT 'balanced',
  "expertiseLevel" TEXT NOT NULL DEFAULT 'intermediate',
  "customInstructions" TEXT,
  "includeMemoryContext" BOOLEAN NOT NULL DEFAULT true,
  "memoryDepth" TEXT NOT NULL DEFAULT 'relevant',
  "autoUseLEATools" BOOLEAN NOT NULL DEFAULT true,
  "preferredTools" TEXT, -- JSON
  "autoWebSearch" BOOLEAN NOT NULL DEFAULT false,
  "preferredSearchAPI" TEXT NOT NULL DEFAULT 'brave',
  "version" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);

CREATE INDEX "UserPromptSettings_userId_idx" ON "UserPromptSettings"("userId");

CREATE TABLE "ConversationTemplateVersion" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "conversationId" TEXT NOT NULL,
  "templateId" TEXT NOT NULL,
  "templateVersion" TEXT NOT NULL,
  "appliedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE,
  UNIQUE ("conversationId", "templateId")
);

CREATE INDEX "ConversationTemplateVersion_conversationId_idx" ON "ConversationTemplateVersion"("conversationId");
```

#### Settings API

```typescript
// lea-browser/app/api/user/prompt-settings/route.ts

import { NextRequest, NextResponse } from 'next/server';
import prisma from '../../../lib/database/prisma';
import { queryCache } from '../../../lib/cache/query-cache';

export async function GET(req: NextRequest) {
  try {
    // Get userId from auth (implement based on Clerk)
    const userId = 'user-id'; // TODO: Get from Clerk auth

    const settings = await prisma.userPromptSettings.findUnique({
      where: { userId }
    });

    // Return default settings if not found
    if (!settings) {
      return NextResponse.json({
        settings: {
          personality: 'casual',
          responseLength: 'balanced',
          expertiseLevel: 'intermediate',
          includeMemoryContext: true,
          memoryDepth: 'relevant',
          autoUseLEATools: true,
          autoWebSearch: false,
          preferredSearchAPI: 'brave',
        }
      });
    }

    return NextResponse.json({ settings });
  } catch (error) {
    console.error('[Settings API] Failed to get settings:', error);
    return NextResponse.json(
      { error: 'Failed to get settings' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const userId = 'user-id'; // TODO: Get from Clerk
    const updates = await req.json();

    const settings = await prisma.userPromptSettings.upsert({
      where: { userId },
      update: {
        ...updates,
        version: { increment: 1 },
        updatedAt: new Date(),
      },
      create: {
        userId,
        ...updates,
      }
    });

    // Invalidate cache
    await queryCache.invalidateByTag(`user:${userId}`);

    return NextResponse.json({ settings });
  } catch (error) {
    console.error('[Settings API] Failed to update settings:', error);
    return NextResponse.json(
      { error: 'Failed to update settings' },
      { status: 500 }
    );
  }
}
```

**Add to Week 4:**
- ✅ Complete database schema
- ✅ Migration scripts
- ✅ Settings API endpoints
- ✅ Settings caching strategy
- ✅ Default settings handling

---

### 6. Analytics Tracking Specification ✅

**Issue:** "Analytics tracking" is vague

**Solution:** Detailed analytics schema and implementation

```typescript
// lea-browser/app/features/prompts/services/prompt-analytics.ts

export interface PromptAnalytics {
  id: string;
  conversationId: string;
  messageId: string;
  userId: string;
  
  // Template versions used
  templateVersions: {
    system: string;
    personality: string;
    memory?: string;
    tools?: string;
    webSearch?: string;
  };
  
  // Token usage breakdown
  tokenUsage: {
    systemPrompt: number;
    memoryContext: number;
    toolInstructions: number;
    webSearchContext: number;
    conversationHistory: number;
    total: number;
    model: string;
    estimatedCost: number; // USD
  };
  
  // Memory context metrics
  memoryContext?: {
    recentCount: number;
    relevantCount: number;
    retrievalTimeMs: number;
    cacheHit: boolean;
  };
  
  // Web search metrics
  webSearchContext?: {
    queryUsed: string;
    resultsCount: number;
    apiUsed: 'brave' | 'serp';
    retrievalTimeMs: number;
  };
  
  // Tool context metrics
  toolContext?: {
    availableTools: number;
    injectedTools: number;
    leaConnected: boolean;
  };
  
  // User settings at time of prompt
  userSettings: {
    personality: string;
    responseLength: string;
    expertiseLevel: string;
    hasCustomInstructions: boolean;
  };
  
  // Response quality (if user provides feedback)
  responseQuality?: {
    rating: number; // 1-5
    helpful: boolean;
    accurate: boolean;
    wellFormatted: boolean;
    feedback?: string;
  };
  
  // Performance metrics
  performance: {
    promptBuildTimeMs: number;
    totalRequestTimeMs: number;
    streamingStartMs: number;
    tokenBudgetWarnings: string[];
  };
  
  timestamp: Date;
}

export class PromptAnalyticsService {
  /**
   * Track prompt usage
   */
  async track(analytics: PromptAnalytics): Promise<void> {
    try {
      // Store in database
      await prisma.promptAnalytics.create({
        data: analytics
      });

      // Also send to analytics service (Posthog, etc.)
      // await posthog.capture('prompt_used', analytics);
    } catch (error) {
      console.error('[PromptAnalytics] Failed to track:', error);
      // Don't throw - analytics failure shouldn't break chat
    }
  }

  /**
   * Get analytics for conversation
   */
  async getConversationAnalytics(conversationId: string): Promise<PromptAnalytics[]> {
    return await prisma.promptAnalytics.findMany({
      where: { conversationId },
      orderBy: { timestamp: 'desc' }
    });
  }

  /**
   * Get user analytics summary
   */
  async getUserAnalyticsSummary(userId: string, days: number = 30): Promise<{
    totalMessages: number;
    totalTokens: number;
    estimatedCost: number;
    averageTokensPerMessage: number;
    mostUsedPersonality: string;
    memoryHitRate: number;
    averageResponseQuality?: number;
  }> {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const analytics = await prisma.promptAnalytics.findMany({
      where: {
        userId,
        timestamp: { gte: since }
      }
    });

    if (analytics.length === 0) {
      return {
        totalMessages: 0,
        totalTokens: 0,
        estimatedCost: 0,
        averageTokensPerMessage: 0,
        mostUsedPersonality: 'casual',
        memoryHitRate: 0,
      };
    }

    const totalTokens = analytics.reduce((sum, a) => sum + a.tokenUsage.total, 0);
    const totalCost = analytics.reduce((sum, a) => sum + a.tokenUsage.estimatedCost, 0);
    
    const memoryCacheHits = analytics.filter(a => a.memoryContext?.cacheHit).length;
    const memoryQueries = analytics.filter(a => a.memoryContext).length;

    const personalities = analytics.map(a => a.userSettings.personality);
    const mostUsedPersonality = this.mostCommon(personalities);

    const qualityRatings = analytics
      .filter(a => a.responseQuality?.rating)
      .map(a => a.responseQuality!.rating);
    
    const averageQuality = qualityRatings.length > 0
      ? qualityRatings.reduce((sum, r) => sum + r, 0) / qualityRatings.length
      : undefined;

    return {
      totalMessages: analytics.length,
      totalTokens,
      estimatedCost: totalCost,
      averageTokensPerMessage: Math.round(totalTokens / analytics.length),
      mostUsedPersonality,
      memoryHitRate: memoryQueries > 0 ? memoryCacheHits / memoryQueries : 0,
      averageResponseQuality: averageQuality,
    };
  }

  private mostCommon<T>(arr: T[]): T {
    const counts = new Map<T, number>();
    arr.forEach(item => counts.set(item, (counts.get(item) || 0) + 1));
    
    let maxCount = 0;
    let mostCommon = arr[0];
    
    counts.forEach((count, item) => {
      if (count > maxCount) {
        maxCount = count;
        mostCommon = item;
      }
    });
    
    return mostCommon;
  }
}

export const promptAnalyticsService = new PromptAnalyticsService();
```

#### Database Schema for Analytics

```prisma
model PromptAnalytics {
  id              String   @id @default(cuid())
  conversationId  String
  messageId       String
  userId          String
  
  templateVersions    Json // { system: 'v1.0', personality: 'casual-v1.0', ... }
  tokenUsage          Json // Full token breakdown
  memoryContext       Json? // Memory metrics
  webSearchContext    Json? // Web search metrics
  toolContext         Json? // Tool metrics
  userSettings        Json // Settings snapshot
  responseQuality     Json? // User feedback
  performance         Json // Performance metrics
  
  timestamp       DateTime @default(now())
  
  @@index([conversationId])
  @@index([userId, timestamp])
  @@index([timestamp])
}
```

**Add to Week 5:**
- ✅ Complete analytics schema
- ✅ Tracking middleware
- ✅ Analytics API endpoints
- ✅ Dashboard queries
- ✅ User summary endpoint

---

## 🌐 Web Search Integration (NEW)

### Context: Brave + SERP APIs Available

You've added web search capabilities with Brave and SERP APIs. This needs to be integrated into the prompt system.

### Web Search Context Template

```typescript
// lea-browser/app/features/prompts/templates/user-context/web-search.ts

import { PromptTemplate, PromptContext } from '../../types';

export interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

export interface WebSearchContext {
  query: string;
  results: WebSearchResult[];
  apiUsed: 'brave' | 'serp';
  searchedAt: Date;
  resultsCount: number;
}

export const webSearchContextTemplate: PromptTemplate = {
  id: 'web-search',
  version: 'v1.0',
  category: 'context',
  name: 'Web Search Context',
  description: 'Injects web search results into prompt',
  
  render: async (context: PromptContext): Promise<string> => {
    if (!context.webSearch || context.webSearch.results.length === 0) {
      return '';
    }

    const { query, results, apiUsed } = context.webSearch;

    const formattedResults = results
      .slice(0, 5) // Top 5 results
      .map((result, index) => 
        `${index + 1}. **${result.title}**\n   ${result.snippet}\n   Source: ${result.url}`
      )
      .join('\n\n');

    return `## Web Search Results

Search query: "${query}"
Source: ${apiUsed === 'brave' ? 'Brave Search' : 'SERP API'}

${formattedResults}

Use these search results to provide up-to-date, factual information in your response. Cite sources when referencing specific information.`;
  }
};
```

### Web Search Service

```typescript
// lea-browser/app/features/prompts/services/web-search-context.ts

import { WebSearchContext, WebSearchResult } from '../templates/user-context/web-search';

export class WebSearchContextService {
  /**
   * Perform web search and format for prompt
   */
  async searchAndFormat(
    query: string,
    apiPreference: 'brave' | 'serp' = 'brave',
    maxResults: number = 5
  ): Promise<WebSearchContext | null> {
    try {
      const startTime = Date.now();

      // Call your web search API
      const response = await fetch('/api/web-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          api: apiPreference,
          limit: maxResults
        })
      });

      if (!response.ok) {
        console.error('[WebSearchContext] Search failed:', response.statusText);
        return null;
      }

      const data = await response.json();
      const searchTime = Date.now() - startTime;

      console.log(`[WebSearchContext] Search completed in ${searchTime}ms`);

      return {
        query,
        results: data.results,
        apiUsed: apiPreference,
        searchedAt: new Date(),
        resultsCount: data.results.length,
      };
    } catch (error) {
      console.error('[WebSearchContext] Search error:', error);
      return null;
    }
  }

  /**
   * Determine if query should trigger web search
   */
  shouldSearchWeb(query: string, userSettings: any): boolean {
    // Auto search if enabled in settings
    if (userSettings.autoWebSearch) {
      return this.isFactualQuery(query);
    }

    // Check for explicit search keywords
    const searchKeywords = [
      'search for',
      'look up',
      'find information about',
      'what is the latest',
      'current',
      'recent news',
      'today\'s',
      'this week\'s',
    ];

    const lowerQuery = query.toLowerCase();
    return searchKeywords.some(keyword => lowerQuery.includes(keyword));
  }

  /**
   * Detect if query is asking for factual/current information
   */
  private isFactualQuery(query: string): boolean {
    const factualIndicators = [
      /what is .+ stock price/i,
      /latest news (about|on)/i,
      /current (temperature|weather|time)/i,
      /(who|what|when|where) (is|are|was|were) .+ (now|today|currently)/i,
      /\d{4}.*?(news|update|announcement|release)/i, // Year + event
    ];

    return factualIndicators.some(pattern => pattern.test(query));
  }
}

export const webSearchContextService = new WebSearchContextService();
```

### Integration with PromptBuilder

```typescript
// Add to PromptBuilder class

/**
 * Add web search context if applicable
 */
async withWebSearch(
  conversationId: string,
  query: string,
  userSettings: any
): Promise<this> {
  // Check if should search web
  if (!webSearchContextService.shouldSearchWeb(query, userSettings)) {
    return this;
  }

  console.log('[PromptBuilder] Performing web search for query');

  // Perform search
  const searchContext = await webSearchContextService.searchAndFormat(
    query,
    userSettings.preferredSearchAPI || 'brave',
    5
  );

  if (searchContext) {
    // Add web search template
    const webSearchTemplate = promptRegistry.get('context', 'web-search');
    this.templates.push(webSearchTemplate);

    // Add search results to context
    this.context.webSearch = searchContext;
  }

  return this;
}
```

### Usage in Chat API

```typescript
// In messages route POST handler

const messages = await promptBuilder
  .withTemplate(baseSystemPrompt)
  .withTemplate(casualPersonality)
  .withMemoryContext(userId, conversationId, message)
  .withLEATools(conversationId)
  .withWebSearch(conversationId, message, userSettings) // NEW
  .withConversationHistory(history)
  .build();
```

**Add to Week 2:**
- ✅ Web search context template
- ✅ Web search service
- ✅ Auto-detection of search queries
- ✅ Integration with PromptBuilder
- ✅ User preference for auto-search
- ✅ Token budgeting for search results

---

## 📋 Updated Implementation Timeline

### Week 1: Foundation + Token Management
- Create PromptBuilder
- Define templates
- **NEW:** Token budget calculator
- **NEW:** Token limits per model
- **NEW:** Truncation strategies
- Integration with API

### Week 2: Memory + Web Search Integration
- Memory context service
- **NEW:** Memory caching
- Context injector
- **NEW:** Web search context
- **NEW:** Auto-search detection

### Week 3: Tool Preparation
- Tool templates
- **NEW:** LEA connection service
- **NEW:** Health check endpoint
- Conditional injection
- Fallback strategies

### Week 4: User Customization
- **NEW:** Complete database schema
- Settings API
- **NEW:** Web search preferences
- Settings UI
- Template versioning

### Week 5: Optimization + Analytics
- Token optimizer
- **NEW:** Complete analytics schema
- **NEW:** Analytics tracking
- **NEW:** Template migration
- Performance testing

### Week 6: Polish + Deploy
- Code review
- Documentation
- Migration scripts
- Production deployment

---

## 🎯 Summary of Improvements

### ✅ Addressed All Concerns

1. **Token Budget Management** - Complete implementation with per-model limits
2. **Template Versioning** - Migration strategy and per-conversation tracking
3. **Memory Caching** - Cache with intelligent invalidation
4. **Tool Conditional Logic** - LEA connection service with health checks
5. **Database Schema** - Complete schema with migrations
6. **Analytics Tracking** - Detailed metrics and tracking

### 🌐 Added Web Search Integration

1. Web search context template
2. Auto-detection of search queries
3. User preferences for search API
4. Token budgeting for search results
5. Integration with Brave + SERP APIs

---

## 📊 Enhanced Architecture

```
PromptBuilder
    ↓
┌──────────────────────────────────────────┐
│ 1. Base System (with token budget)       │
│ 2. Personality (versioned)               │
│ 3. Memory Context (cached)               │
│ 4. Web Search Context (NEW)              │
│ 5. Tool Instructions (conditional)       │
│ 6. User Preferences (from DB)            │
└──────────────────────────────────────────┘
    ↓
Token Budget Calculator
    ↓
Context Injection & Optimization
    ↓
Analytics Tracking
    ↓
Final Messages for OpenAI/Anthropic
```

---

## 🚀 Ready to Implement

All technical concerns addressed. Plan is now **production-ready** with:

✅ Token management  
✅ Template versioning  
✅ Memory caching  
✅ Tool detection  
✅ Database schema  
✅ Analytics tracking  
✅ **Web search integration** (NEW)  

**Start with:** `PROMPT_SYSTEM_QUICK_START.md` (updated to include these improvements)

---

**Status:** ✅ Technical Review Complete  
**Next:** Begin Implementation with Enhanced Plan

