# LEA Browser - Prompt System Quick Start Guide

**Date:** October 21, 2025  
**Purpose:** Immediate action plan to implement the prompt system  
**Timeline:** 6 weeks to full implementation

---

## 🎯 Executive Summary

**Current State**: Hard-coded system prompt in API route  
**Target State**: Modular, context-aware, memory-integrated prompt system  
**Benefits**: Better responses, personalization, ready for desktop integration

---

## 🚀 Week 1: Foundation - START HERE

### Day 1: Project Setup (3-4 hours)

```bash
# Navigate to project
cd /home/daniel/Desktop/Opera_LEA/lea-browser

# Create feature structure
mkdir -p app/features/prompts/{services,templates/{system,user-context,tools},__tests__}
mkdir -p app/features/prompts/templates/system
mkdir -p app/features/prompts/templates/user-context
mkdir -p app/features/prompts/templates/tools

# Create initial files
touch app/features/prompts/types.ts
touch app/features/prompts/constants.ts
touch app/features/prompts/index.ts
touch app/features/prompts/services/prompt-builder.ts
touch app/features/prompts/services/prompt-registry.ts
touch app/features/prompts/templates/index.ts
touch app/features/prompts/templates/system/base.ts
touch app/features/prompts/templates/system/personality.ts
touch app/features/prompts/templates/system/safety.ts
```

### Day 1-2: Core Types & Interfaces (2-3 hours)

Create `/app/features/prompts/types.ts`:

```typescript
/**
 * Core Prompt System Types
 */

import { AIMessage } from '../chat/services/ai-provider';

export interface PromptTemplate {
  id: string;
  version: string;
  category: 'system' | 'personality' | 'tool' | 'safety' | 'context';
  name: string;
  description?: string;
  render: (context: PromptContext) => Promise<string>;
}

export interface PromptContext {
  user?: UserContext;
  memory?: MemoryContext;
  conversationHistory?: AIMessage[];
  tools?: ToolContext[];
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

export interface BuildOptions {
  maxTokens: number;
  optimizeTokens: boolean;
  includeMemory: boolean;
  includeTools: boolean;
  version: string;
}
```

### Day 2-3: PromptBuilder Service (4-5 hours)

Create `/app/features/prompts/services/prompt-builder.ts`:

```typescript
/**
 * PromptBuilder - Core service for building AI prompts
 */

import { AIMessage } from '../../chat/services/ai-provider';
import { PromptTemplate, PromptContext, BuildOptions } from '../types';

export class PromptBuilder {
  private templates: PromptTemplate[] = [];
  private context: PromptContext = {};
  private options: BuildOptions = {
    maxTokens: 8000,
    optimizeTokens: true,
    includeMemory: true,
    includeTools: true,
    version: 'v1.0',
  };

  /**
   * Add a template to the builder
   */
  withTemplate(template: PromptTemplate): this {
    this.templates.push(template);
    return this;
  }

  /**
   * Set conversation history
   */
  withConversationHistory(history: AIMessage[]): this {
    this.context.conversationHistory = history;
    return this;
  }

  /**
   * Set build options
   */
  withOptions(options: Partial<BuildOptions>): this {
    this.options = { ...this.options, ...options };
    return this;
  }

  /**
   * Build the final message array
   */
  async build(): Promise<AIMessage[]> {
    // Compose system message from templates
    const systemMessage = await this.composeSystemMessage();

    // Build message array
    const messages: AIMessage[] = [
      {
        role: 'system',
        content: systemMessage
      }
    ];

    // Add conversation history
    if (this.context.conversationHistory) {
      messages.push(...this.context.conversationHistory);
    }

    return messages;
  }

  /**
   * Compose system message from templates
   */
  private async composeSystemMessage(): Promise<string> {
    const sections = await Promise.all(
      this.templates.map(template => template.render(this.context))
    );

    return sections.filter(s => s).join('\n\n---\n\n');
  }

  /**
   * Reset builder state
   */
  reset(): void {
    this.templates = [];
    this.context = {};
  }
}
```

### Day 3-4: Base Templates (3-4 hours)

Create `/app/features/prompts/templates/system/base.ts`:

```typescript
/**
 * Base System Prompt - Core LEA identity
 */

import { PromptTemplate, PromptContext } from '../../types';

export const baseSystemPrompt: PromptTemplate = {
  id: 'base',
  version: 'v1.0',
  category: 'system',
  name: 'Base System Prompt',
  description: 'Core LEA identity and capabilities',
  
  render: async (context: PromptContext): Promise<string> => {
    const hasTools = context.tools && context.tools.length > 0;
    
    return `You are LEA (Local Environment Assistant), an advanced AI assistant designed to help users with:

## Core Capabilities
- Intelligent conversation with persistent memory
- Document analysis and semantic search  
- Web search for real-time information
- Personal task management and organization
${hasTools ? '- Direct access to local computer via desktop tools' : ''}

## Personality
- Helpful and proactive
- Clear and concise communication
- Context-aware through conversation memory
- Safety-conscious with user data
- Adaptive to user preferences

## Response Guidelines
- Provide accurate, well-researched answers
- Use conversation context to personalize responses
- Be concise but thorough when needed
- Explain complex concepts clearly
- Admit uncertainty when appropriate
- Respect user privacy and data security

## Memory System
You have access to persistent memory about this user. Use it to:
- Remember user preferences and past conversations
- Provide personalized recommendations
- Build on previous topics naturally
- Avoid asking for information you already know`;
  }
};
```

Create `/app/features/prompts/templates/system/personality.ts`:

```typescript
/**
 * Personality Templates
 */

import { PromptTemplate } from '../../types';

export const professionalPersonality: PromptTemplate = {
  id: 'professional',
  version: 'v1.0',
  category: 'personality',
  name: 'Professional',
  
  render: async (): Promise<string> => {
    return `## Communication Style
- Use formal, professional tone
- Structure responses clearly with headings
- Focus on efficiency and clarity
- Minimize casual language`;
  }
};

export const casualPersonality: PromptTemplate = {
  id: 'casual',
  version: 'v1.0',
  category: 'personality',
  name: 'Casual',
  
  render: async (): Promise<string> => {
    return `## Communication Style
- Use friendly, conversational tone
- Feel free to be warm and approachable
- Use natural, everyday language
- Be engaging and personable`;
  }
};

export const technicalPersonality: PromptTemplate = {
  id: 'technical',
  version: 'v1.0',
  category: 'personality',
  name: 'Technical',
  
  render: async (): Promise<string> => {
    return `## Communication Style
- Use precise technical terminology
- Include code examples when relevant
- Be detailed and thorough with technical explanations
- Reference documentation and best practices`;
  }
};

export const friendlyPersonality: PromptTemplate = {
  id: 'friendly',
  version: 'v1.0',
  category: 'personality',
  name: 'Friendly',
  
  render: async (): Promise<string> => {
    return `## Communication Style
- Be warm, encouraging, and supportive
- Show enthusiasm and positivity
- Use empathetic language
- Make the conversation feel comfortable`;
  }
};
```

### Day 4-5: Integration with API Route (3-4 hours)

Update `/app/api/conversations/[id]/messages/route.ts`:

```typescript
// Add import at top
import { PromptBuilder } from '../../../../features/prompts/services/prompt-builder';
import { baseSystemPrompt } from '../../../../features/prompts/templates/system/base';
import { casualPersonality } from '../../../../features/prompts/templates/system/personality';

// Replace the hard-coded system message (around line 125-135) with:

// Build dynamic prompt using PromptBuilder
const promptBuilder = new PromptBuilder();

const messages: AIMessage[] = await promptBuilder
  .withTemplate(baseSystemPrompt)
  .withTemplate(casualPersonality) // Will be user preference in future
  .withConversationHistory(history)
  .build();

// Add the new user message
messages.push({
  role: 'user',
  content: message
});
```

### Day 5: Testing (2-3 hours)

```bash
# Test the integration
cd /home/daniel/Desktop/Opera_LEA/lea-browser
npm run dev

# Open browser and test chat
# 1. Create new conversation
# 2. Send a message
# 3. Verify response quality
# 4. Check that streaming still works
# 5. Verify messages save to database
```

**✅ Week 1 Success Criteria:**
- Prompt system builds valid messages
- Works with OpenAI and Anthropic
- Streaming unchanged
- No regressions in functionality

---

## 🧠 Week 2: Memory Integration

### Day 1-2: Memory Context Service (4-5 hours)

Create `/app/features/prompts/services/memory-context.ts`:

```typescript
/**
 * Memory Context Service
 * Retrieves and formats memory for prompt injection
 */

import { memoryStorageService } from '../../memory/services/memory-storage';
import { MemoryContext } from '../types';

export class MemoryContextService {
  /**
   * Get memory context for a user query
   */
  async getMemoryContext(
    userId: string,
    query?: string,
    options: {
      includeRecent?: boolean;
      maxMemories?: number;
    } = {}
  ): Promise<MemoryContext> {
    const {
      includeRecent = true,
      maxMemories = 10
    } = options;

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

    // Get total memory count
    context.totalMemories = await memoryStorageService.getMemoryCount(userId);

    return context;
  }

  /**
   * Format memory context for prompt
   */
  formatMemoryContext(context: MemoryContext): string {
    const sections: string[] = [];

    if (context.recentMemories.length > 0) {
      sections.push(`## Recent Conversation Context\n${
        context.recentMemories
          .map(m => `- ${m.content}`)
          .join('\n')
      }`);
    }

    if (sections.length === 0) {
      return '';
    }

    return sections.join('\n\n');
  }
}

export const memoryContextService = new MemoryContextService();
```

### Day 3-4: Context Injector (3-4 hours)

Create `/app/features/prompts/services/context-injector.ts`:

```typescript
/**
 * Context Injector Service
 * Injects dynamic context into prompts
 */

import { PromptContext } from '../types';
import { memoryContextService } from './memory-context';

export class ContextInjectorService {
  /**
   * Get memory context
   */
  async getMemoryContext(userId: string, query?: string) {
    return await memoryContextService.getMemoryContext(userId, query);
  }

  /**
   * Inject all context into templates
   */
  async enrichContext(context: PromptContext, userId: string): Promise<PromptContext> {
    // Add memory context if enabled
    if (!context.memory && userId) {
      context.memory = await this.getMemoryContext(userId, context.query);
    }

    return context;
  }
}

export const contextInjector = new ContextInjectorService();
```

### Day 4: Update PromptBuilder

Add memory support to PromptBuilder:

```typescript
// Add to PromptBuilder class

/**
 * Add memory context
 */
async withMemoryContext(userId: string, query?: string): Promise<this> {
  const memoryContext = await contextInjector.getMemoryContext(userId, query);
  this.context.memory = memoryContext;
  return this;
}
```

Create memory template at `/app/features/prompts/templates/user-context/memory.ts`:

```typescript
/**
 * Memory Context Template
 */

import { PromptTemplate, PromptContext } from '../../types';
import { memoryContextService } from '../../services/memory-context';

export const memoryContextTemplate: PromptTemplate = {
  id: 'memory',
  version: 'v1.0',
  category: 'context',
  name: 'Memory Context',
  
  render: async (context: PromptContext): Promise<string> => {
    if (!context.memory || context.memory.recentMemories.length === 0) {
      return '';
    }

    return memoryContextService.formatMemoryContext(context.memory);
  }
};
```

### Day 5: Integration & Testing

Update API route to include memory:

```typescript
// In messages route POST handler

// Get userId from auth (implement this based on your auth system)
const userId = 'user-id-from-auth'; // TODO: Get from Clerk

const messages: AIMessage[] = await promptBuilder
  .withTemplate(baseSystemPrompt)
  .withTemplate(casualPersonality)
  .withTemplate(memoryContextTemplate)
  .withMemoryContext(userId, message)
  .withConversationHistory(history)
  .build();
```

**✅ Week 2 Success Criteria:**
- Memory context retrieved correctly
- LLM references past conversations
- No performance degradation
- Token usage reasonable

---

## 🔧 Week 3: Tool Preparation

### Create Tool Templates

Create `/app/features/prompts/templates/tools/lea-desktop.ts`:

```typescript
/**
 * LEA Desktop Tool Instructions
 * (For future desktop integration)
 */

import { PromptTemplate, PromptContext } from '../../types';

export const leaDesktopToolsTemplate: PromptTemplate = {
  id: 'lea-desktop',
  version: 'v1.0',
  category: 'tool',
  name: 'LEA Desktop Tools',
  
  render: async (context: PromptContext): Promise<string> => {
    if (!context.tools || context.tools.length === 0) {
      return '';
    }

    const availableTools = context.tools
      .filter(t => t.available)
      .map(t => `- **${t.name}**: ${t.capabilities.join(', ')}`)
      .join('\n');

    return `## Available Desktop Tools

You have access to the following tools for local operations:

${availableTools}

When users ask about local files, system information, or want to perform local operations, use these tools proactively.`;
  }
};
```

**✅ Week 3 Success Criteria:**
- Tool templates ready
- Conditional injection works
- Documentation complete

---

## 🎨 Week 4: User Customization

### Database Schema

Add to Prisma schema:

```prisma
model UserSettings {
  id                String   @id @default(cuid())
  userId            String   @unique
  personality       String   @default("friendly")
  responseLength    String   @default("balanced")
  expertiseLevel    String   @default("intermediate")
  customInstructions String?
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
  
  user              User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([userId])
}
```

Run migration:
```bash
npx prisma migrate dev --name add_user_settings
```

### API Endpoints

Create `/app/api/user/settings/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import prisma from '../../../lib/database/prisma';

export async function GET(req: NextRequest) {
  // Get userId from auth
  const userId = 'user-id'; // TODO: Get from Clerk
  
  const settings = await prisma.userSettings.findUnique({
    where: { userId }
  });

  return NextResponse.json({ settings });
}

export async function PUT(req: NextRequest) {
  const userId = 'user-id'; // TODO: Get from Clerk
  const updates = await req.json();

  const settings = await prisma.userSettings.upsert({
    where: { userId },
    update: updates,
    create: {
      userId,
      ...updates
    }
  });

  return NextResponse.json({ settings });
}
```

**✅ Week 4 Success Criteria:**
- User can customize AI behavior
- Preferences persist
- Changes reflect immediately

---

## ⚡ Week 5: Optimization

### Token Optimizer

Create `/app/features/prompts/services/prompt-optimizer.ts`:

```typescript
/**
 * Prompt Optimizer Service
 * Optimizes prompts for token efficiency
 */

export class PromptOptimizerService {
  /**
   * Rough token estimation (1 token ≈ 4 chars)
   */
  countTokens(content: string): number {
    return Math.ceil(content.length / 4);
  }

  /**
   * Optimize content to fit token budget
   */
  async optimize(content: string, maxTokens: number): Promise<string> {
    const estimatedTokens = this.countTokens(content);

    if (estimatedTokens <= maxTokens) {
      return content;
    }

    // Truncate to fit
    const targetLength = maxTokens * 4;
    return content.substring(0, targetLength - 3) + '...';
  }
}

export const promptOptimizer = new PromptOptimizerService();
```

**✅ Week 5 Success Criteria:**
- Token usage optimized
- Performance metrics tracked
- No regressions

---

## 🎯 Week 6: Polish & Deploy

1. Code review and refactoring
2. Documentation finalization
3. Performance optimization
4. Deploy to production

---

## 📊 Current vs Future Comparison

### Before (Current)
```typescript
// Hard-coded, inflexible
const messages = [
  {
    role: 'system',
    content: 'You are LEA, a helpful AI assistant...'
  },
  ...history,
  { role: 'user', content: userMessage }
];
```

### After (Week 1)
```typescript
// Modular, extensible
const messages = await promptBuilder
  .withTemplate(baseSystemPrompt)
  .withTemplate(casualPersonality)
  .withConversationHistory(history)
  .build();
```

### After (Week 2)
```typescript
// With memory integration
const messages = await promptBuilder
  .withTemplate(baseSystemPrompt)
  .withTemplate(casualPersonality)
  .withTemplate(memoryContextTemplate)
  .withMemoryContext(userId, query)
  .withConversationHistory(history)
  .build();
```

### After (Week 4)
```typescript
// User-customizable
const userSettings = await getUserSettings(userId);

const messages = await promptBuilder
  .withTemplate(baseSystemPrompt)
  .withTemplate(personalityTemplates[userSettings.personality])
  .withTemplate(memoryContextTemplate)
  .withMemoryContext(userId, query)
  .withConversationHistory(history)
  .withOptions({ 
    maxTokens: userSettings.responseLength === 'concise' ? 2000 : 4000 
  })
  .build();
```

---

## 🚀 Start Building Now!

```bash
# Navigate to project
cd /home/daniel/Desktop/Opera_LEA/lea-browser

# Create directory structure
mkdir -p app/features/prompts/{services,templates/system,templates/user-context,templates/tools,__tests__}

# Start with types.ts
# Then prompt-builder.ts
# Then base.ts template
# Then integrate with API route

# You've got this! 🎉
```

---

## 📞 Questions?

Refer to the main plan document: `PROMPT_SYSTEM_AUDIT_AND_PLAN.md`

**Remember**: Start small, test often, iterate quickly! 🚀

