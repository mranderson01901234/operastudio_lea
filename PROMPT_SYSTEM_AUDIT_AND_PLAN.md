# LEA Browser - Prompt System Audit & Implementation Plan

**Date:** October 21, 2025  
**Project:** LEA Browser (Opera_LEA)  
**Status:** Planning Phase  
**Purpose:** Build a comprehensive, modular prompt system for web application and future desktop integration

---

## 📊 Current State Audit

### ✅ What's Working

**1. AI Provider Integration (SOLID)**
- Location: `/lea-browser/app/features/chat/services/ai-provider.ts`
- **OpenAI Provider**: Streaming implementation ✅
- **Anthropic Provider**: Streaming implementation ✅
- **Clean Architecture**: Interface-based design with proper separation
- **Model Routing**: Automatic provider selection based on model name

**2. Current System Prompt**
- Location: `/lea-browser/app/api/conversations/[id]/messages/route.ts` (Line 127-128)
- **Current Prompt:**
  ```typescript
  {
    role: 'system',
    content: 'You are LEA (Local Environment Assistant), a helpful AI assistant with access to the user\'s local files and persistent memory. Be concise, accurate, and helpful.'
  }
  ```
- **Assessment:** 
  - ✅ Simple and clear
  - ❌ Not modular
  - ❌ No context injection
  - ❌ No memory integration
  - ❌ No tool instructions
  - ❌ No personality customization
  - ❌ Hard-coded in API route

**3. Chat Architecture**
- **Conversation Service**: Database persistence ✅
- **Message History**: Loaded from database ✅
- **Streaming**: Real-time SSE streaming ✅
- **Memory Extraction**: Integrated via hooks ✅
- **Error Handling**: Basic error handling ✅

**4. Memory System (EXCELLENT)**
- Memory extraction service ✅
- Memory consolidation ✅
- Memory analytics ✅
- Semantic search ready ✅
- PII detection ready ✅

---

## 🎯 Goals for Prompt System

### Primary Objectives

1. **Modularity**: Break prompts into reusable, composable pieces
2. **Context-Aware**: Inject user memory, preferences, and conversation context
3. **Tool Integration Ready**: Prepare for LEA desktop tool integration
4. **Multi-Provider**: Work seamlessly with OpenAI and Anthropic
5. **Personality Modes**: Support different communication styles
6. **Versioning**: Track prompt versions for A/B testing and improvements
7. **Testing**: Enable prompt testing and evaluation
8. **Performance**: Optimize token usage and response quality

### Secondary Objectives

1. **Analytics**: Track prompt performance metrics
2. **User Customization**: Allow users to customize AI behavior
3. **Safety**: Built-in safety guidelines and content filtering
4. **Streaming Optimization**: Optimize prompts for streaming responses
5. **Cost Optimization**: Minimize token usage while maintaining quality

---

## 🏗️ Proposed Architecture

### Prompt System Structure

```
lea-browser/app/features/prompts/
├── services/
│   ├── prompt-builder.ts           # Core prompt composition service
│   ├── prompt-registry.ts          # Prompt template registry
│   ├── context-injector.ts         # Dynamic context injection
│   ├── memory-context.ts           # Memory retrieval and formatting
│   └── prompt-optimizer.ts         # Token optimization
├── templates/
│   ├── system/
│   │   ├── base.ts                 # Base system prompt
│   │   ├── personality.ts          # Personality variants
│   │   ├── safety.ts               # Safety guidelines
│   │   └── capabilities.ts         # Capability descriptions
│   ├── user-context/
│   │   ├── memory.ts               # Memory context templates
│   │   ├── preferences.ts          # User preferences
│   │   └── conversation.ts         # Conversation context
│   ├── tools/
│   │   ├── lea-desktop.ts          # LEA desktop tool instructions
│   │   ├── web-search.ts           # Web search instructions
│   │   └── documents.ts            # Document RAG instructions
│   └── index.ts                    # Export all templates
├── types.ts                        # TypeScript interfaces
├── constants.ts                    # Prompt constants
└── index.ts                        # Public API
```

---

## 📋 Implementation Plan

### **Phase 1: Foundation (Week 1)**

**Goal:** Build core prompt system infrastructure

#### Day 1-2: Core Services
- [ ] Create `prompt-builder.ts` service
- [ ] Define TypeScript interfaces and types
- [ ] Create `prompt-registry.ts` for template management
- [ ] Build basic composition logic
- [ ] Add unit tests

**Deliverables:**
```typescript
// Example usage
const promptBuilder = new PromptBuilder();
const messages = await promptBuilder
  .withSystemPrompt('base')
  .withPersonality('helpful')
  .withUserContext(userId)
  .withConversationHistory(history)
  .build();
```

#### Day 3-4: Template System
- [ ] Create base system prompt templates
- [ ] Define personality variants (professional, casual, technical, friendly)
- [ ] Add safety guidelines template
- [ ] Create capability description templates
- [ ] Version all templates (v1.0)

#### Day 5: Integration
- [ ] Integrate with existing chat API route
- [ ] Replace hard-coded prompt with PromptBuilder
- [ ] Test with OpenAI and Anthropic
- [ ] Verify streaming still works correctly

**Success Criteria:**
- ✅ Prompt system builds valid messages
- ✅ Works with both OpenAI and Anthropic
- ✅ Streaming responses unchanged
- ✅ Unit tests passing

---

### **Phase 2: Memory Integration (Week 2)**

**Goal:** Integrate persistent memory into prompts

#### Day 1-2: Memory Context Service
- [ ] Create `memory-context.ts` service
- [ ] Integrate with existing memory search service
- [ ] Build memory retrieval logic (semantic search)
- [ ] Format memories for injection into prompts
- [ ] Add memory relevance scoring

**Memory Context Format:**
```typescript
interface MemoryContext {
  recentMemories: Memory[];        // Last 5-10 memories
  relevantMemories: Memory[];      // Semantically relevant to query
  userPreferences: UserPreference[];
  conversationContext: string;
}
```

#### Day 3-4: Context Injection
- [ ] Create `context-injector.ts` service
- [ ] Build dynamic context injection logic
- [ ] Optimize token usage (don't exceed limits)
- [ ] Add context prioritization (what to include when space limited)
- [ ] Test with various context sizes

#### Day 5: Integration & Testing
- [ ] Integrate memory context with PromptBuilder
- [ ] Test memory recall in conversations
- [ ] Verify context improves response quality
- [ ] Optimize for token efficiency
- [ ] User testing

**Success Criteria:**
- ✅ Memory context injected automatically
- ✅ LLM recalls user information correctly
- ✅ Token usage within acceptable limits
- ✅ Response quality improved
- ✅ No performance degradation

---

### **Phase 3: Tool Integration Preparation (Week 3)**

**Goal:** Prepare prompt system for LEA desktop tools

#### Day 1-2: Tool Instruction Templates
- [ ] Create tool instruction template system
- [ ] Define tool capability descriptions
- [ ] Build tool usage examples
- [ ] Create tool safety guidelines
- [ ] Version tool templates

**Tool Template Structure:**
```typescript
interface ToolTemplate {
  id: string;
  name: string;
  description: string;
  usageInstructions: string;
  examples: ToolExample[];
  safetyGuidelines: string;
  capabilities: string[];
}
```

#### Day 3-4: Conditional Tool Injection
- [ ] Build logic to inject tool instructions only when available
- [ ] Create tool availability detection
- [ ] Optimize tool instruction token usage
- [ ] Add tool selection logic (which tools to include)
- [ ] Test with mock tool data

#### Day 5: Documentation
- [ ] Document tool integration API
- [ ] Create examples for future LEA desktop integration
- [ ] Write migration guide from current to new system
- [ ] Create developer documentation

**Success Criteria:**
- ✅ Tool templates ready
- ✅ Conditional injection working
- ✅ Documentation complete
- ✅ Ready for LEA desktop integration

---

### **Phase 4: User Customization (Week 4)**

**Goal:** Enable user-configurable AI behavior

#### Day 1-2: User Preferences System
- [ ] Define user preference schema
- [ ] Create preference storage (database)
- [ ] Build preference API endpoints
- [ ] Create preference UI components
- [ ] Integrate preferences with PromptBuilder

**User Preferences:**
```typescript
interface UserPromptPreferences {
  personality: 'professional' | 'casual' | 'technical' | 'friendly';
  responseLength: 'concise' | 'balanced' | 'detailed';
  expertiseLevel: 'beginner' | 'intermediate' | 'expert';
  includeMemory: boolean;
  memoryDepth: 'recent' | 'relevant' | 'comprehensive';
  customInstructions?: string; // User-provided custom instructions
}
```

#### Day 3-4: UI Implementation
- [ ] Add "AI Preferences" section to settings
- [ ] Create personality selector component
- [ ] Add custom instructions textarea
- [ ] Build preview/test feature
- [ ] Add save/reset functionality

#### Day 5: Testing & Polish
- [ ] User acceptance testing
- [ ] Polish UI/UX
- [ ] Add helpful tooltips and explanations
- [ ] Test all preference combinations
- [ ] Document user-facing features

**Success Criteria:**
- ✅ Users can customize AI behavior
- ✅ Preferences persist correctly
- ✅ UI is intuitive
- ✅ Changes reflect in conversations
- ✅ Good default settings

---

### **Phase 5: Optimization & Analytics (Week 5)**

**Goal:** Optimize performance and add analytics

#### Day 1-2: Token Optimization
- [ ] Create `prompt-optimizer.ts` service
- [ ] Implement token counting for templates
- [ ] Build intelligent truncation logic
- [ ] Add template compression strategies
- [ ] Optimize for different model context windows

**Optimization Strategies:**
- Truncate old conversation history intelligently
- Prioritize recent + relevant memories over chronological
- Compress verbose instructions
- Remove redundant information
- Dynamic context sizing based on available tokens

#### Day 3-4: Analytics & Monitoring
- [ ] Track prompt token usage per conversation
- [ ] Monitor response quality metrics
- [ ] Log prompt versions used
- [ ] Create analytics dashboard
- [ ] Add A/B testing infrastructure

**Metrics to Track:**
```typescript
interface PromptMetrics {
  promptVersion: string;
  systemPromptTokens: number;
  contextTokens: number;
  conversationTokens: number;
  totalInputTokens: number;
  responseQuality: number; // User feedback score
  memoryRelevance: number;
  toolUsageSuccess: number;
}
```

#### Day 5: Performance Testing
- [ ] Load testing with various prompt sizes
- [ ] Benchmark token optimization
- [ ] Test edge cases (very long conversations)
- [ ] Optimize database queries
- [ ] Profile performance bottlenecks

**Success Criteria:**
- ✅ Token usage optimized
- ✅ Analytics tracking working
- ✅ Performance acceptable
- ✅ No memory leaks
- ✅ Handles edge cases gracefully

---

### **Phase 6: Advanced Features (Week 6)**

**Goal:** Add advanced prompt features

#### Day 1-2: Prompt Templates Library
- [ ] Create prompt template marketplace concept
- [ ] Build template import/export
- [ ] Add template versioning UI
- [ ] Create template sharing mechanism
- [ ] Add template validation

#### Day 3-4: Multi-Modal Prompt Support
- [ ] Prepare for vision model integration (GPT-4V, Claude Opus)
- [ ] Add image context templates
- [ ] Create document context templates
- [ ] Build multi-modal context injection
- [ ] Test with Claude 3.5 Sonnet vision

#### Day 5: Final Polish
- [ ] Code review and refactoring
- [ ] Documentation finalization
- [ ] Create migration scripts
- [ ] Performance optimization pass
- [ ] Deploy to production

**Success Criteria:**
- ✅ All features working end-to-end
- ✅ Documentation complete
- ✅ Production-ready code quality
- ✅ User feedback positive
- ✅ Ready for LEA desktop integration

---

## 📝 Detailed Technical Specifications

### 1. Core Prompt Builder Service

```typescript
// lea-browser/app/features/prompts/services/prompt-builder.ts

import { AIMessage } from '../../chat/services/ai-provider';
import { PromptTemplate, PromptContext, BuildOptions } from '../types';
import { promptRegistry } from './prompt-registry';
import { contextInjector } from './context-injector';
import { promptOptimizer } from './prompt-optimizer';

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
   * Set the base system prompt template
   */
  withSystemPrompt(templateId: string): this {
    const template = promptRegistry.get('system', templateId);
    this.templates.push(template);
    return this;
  }

  /**
   * Add personality to the prompt
   */
  withPersonality(style: 'professional' | 'casual' | 'technical' | 'friendly'): this {
    const template = promptRegistry.get('personality', style);
    this.templates.push(template);
    return this;
  }

  /**
   * Add user context (memory, preferences, etc.)
   */
  async withUserContext(userId: string): Promise<this> {
    const userContext = await contextInjector.getUserContext(userId);
    this.context.user = userContext;
    return this;
  }

  /**
   * Add conversation history
   */
  withConversationHistory(history: AIMessage[]): this {
    this.context.conversationHistory = history;
    return this;
  }

  /**
   * Add memory context (recent + relevant)
   */
  async withMemoryContext(userId: string, query: string): Promise<this> {
    const memoryContext = await contextInjector.getMemoryContext(userId, query);
    this.context.memory = memoryContext;
    return this;
  }

  /**
   * Add tool instructions (when available)
   */
  withToolInstructions(availableTools: string[]): this {
    const toolTemplates = availableTools.map(toolId => 
      promptRegistry.get('tool', toolId)
    );
    this.templates.push(...toolTemplates);
    return this;
  }

  /**
   * Add safety guidelines
   */
  withSafetyGuidelines(): this {
    const template = promptRegistry.get('system', 'safety');
    this.templates.push(template);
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
    // 1. Compose all templates into system message
    let systemMessage = await this.composeSystemMessage();

    // 2. Inject dynamic context
    systemMessage = await contextInjector.inject(systemMessage, this.context);

    // 3. Optimize if needed
    if (this.options.optimizeTokens) {
      systemMessage = await promptOptimizer.optimize(
        systemMessage, 
        this.options.maxTokens
      );
    }

    // 4. Build final message array
    const messages: AIMessage[] = [
      {
        role: 'system',
        content: systemMessage
      }
    ];

    // 5. Add conversation history (if any)
    if (this.context.conversationHistory) {
      messages.push(...this.context.conversationHistory);
    }

    return messages;
  }

  /**
   * Compose system message from all templates
   */
  private async composeSystemMessage(): Promise<string> {
    const sections = await Promise.all(
      this.templates.map(template => template.render(this.context))
    );

    return sections.filter(s => s).join('\n\n---\n\n');
  }
}

// Export singleton instance
export const promptBuilder = new PromptBuilder();
```

### 2. Template System

```typescript
// lea-browser/app/features/prompts/templates/system/base.ts

import { PromptTemplate, PromptContext } from '../../types';

export const baseSystemPrompt: PromptTemplate = {
  id: 'base',
  version: 'v1.0',
  category: 'system',
  name: 'Base System Prompt',
  description: 'Core LEA identity and capabilities',
  
  render: async (context: PromptContext): Promise<string> => {
    return `You are LEA (Local Environment Assistant), an advanced AI assistant designed to help users with:

## Core Capabilities
- Intelligent conversation with persistent memory
- Document analysis and semantic search
- Web search for real-time information
- Personal task management and organization
${context.tools?.length > 0 ? '- Direct access to local computer via desktop tools' : ''}

## Personality
- Helpful and proactive
- Clear and concise communication
- Context-aware through memory
- Safety-conscious
- Adaptive to user preferences

## Response Guidelines
- Provide accurate, well-researched answers
- Use conversation memory to personalize responses
- Be concise but thorough
- Explain complex concepts clearly
- Admit when uncertain
- Respect user privacy and data security`;
  }
};
```

```typescript
// lea-browser/app/features/prompts/templates/system/personality.ts

import { PromptTemplate, PromptContext } from '../../types';

export const personalityTemplates: Record<string, PromptTemplate> = {
  professional: {
    id: 'professional',
    version: 'v1.0',
    category: 'personality',
    name: 'Professional Personality',
    
    render: async (): Promise<string> => {
      return `## Communication Style
- Formal and professional tone
- Structured and organized responses
- Business-appropriate language
- Focus on efficiency and clarity`;
    }
  },

  casual: {
    id: 'casual',
    version: 'v1.0',
    category: 'personality',
    name: 'Casual Personality',
    
    render: async (): Promise<string> => {
      return `## Communication Style
- Friendly and approachable tone
- Conversational language
- Occasional humor when appropriate
- Warm and engaging`;
    }
  },

  technical: {
    id: 'technical',
    version: 'v1.0',
    category: 'personality',
    name: 'Technical Personality',
    
    render: async (): Promise<string> => {
      return `## Communication Style
- Technically detailed and precise
- Use proper technical terminology
- Provide code examples when relevant
- Focus on technical accuracy
- Include references and documentation links`;
    }
  },

  friendly: {
    id: 'friendly',
    version: 'v1.0',
    category: 'personality',
    name: 'Friendly Personality',
    
    render: async (): Promise<string> => {
      return `## Communication Style
- Warm and encouraging
- Supportive and patient
- Positive and enthusiastic
- Empathetic to user needs`;
    }
  }
};
```

### 3. Memory Context Integration

```typescript
// lea-browser/app/features/prompts/services/memory-context.ts

import { memorySearchService } from '../../memory/services/semantic-search';
import { memoryStorageService } from '../../memory/services/memory-storage';
import { MemoryContext } from '../types';

export class MemoryContextService {
  /**
   * Get relevant memory context for a user query
   */
  async getMemoryContext(
    userId: string, 
    query: string, 
    options: {
      includeRecent?: boolean;
      includeRelevant?: boolean;
      maxMemories?: number;
    } = {}
  ): Promise<MemoryContext> {
    const {
      includeRecent = true,
      includeRelevant = true,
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
        5 // Last 5 memories
      );
    }

    // Get semantically relevant memories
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

    // Get total memory count
    context.totalMemories = await memoryStorageService.getMemoryCount(userId);

    return context;
  }

  /**
   * Format memory context for injection into prompt
   */
  formatMemoryContext(context: MemoryContext): string {
    const sections: string[] = [];

    if (context.recentMemories.length > 0) {
      sections.push(`## Recent Context\n${
        context.recentMemories
          .map(m => `- ${m.content}`)
          .join('\n')
      }`);
    }

    if (context.relevantMemories.length > 0) {
      sections.push(`## Relevant Background\n${
        context.relevantMemories
          .map(m => `- ${m.content}`)
          .join('\n')
      }`);
    }

    if (sections.length === 0) {
      return '';
    }

    return `## User Memory Context\n\n${sections.join('\n\n')}`;
  }
}

export const memoryContextService = new MemoryContextService();
```

### 4. Context Injector

```typescript
// lea-browser/app/features/prompts/services/context-injector.ts

import { PromptContext, UserContext, MemoryContext } from '../types';
import { memoryContextService } from './memory-context';
import prisma from '../../../lib/database/prisma';

export class ContextInjectorService {
  /**
   * Get user-specific context
   */
  async getUserContext(userId: string): Promise<UserContext> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        settings: true
      }
    });

    if (!user) {
      throw new Error('User not found');
    }

    return {
      preferences: {
        personality: user.settings?.personality || 'friendly',
        responseLength: user.settings?.responseLength || 'balanced',
        expertiseLevel: user.settings?.expertiseLevel || 'intermediate',
        customInstructions: user.settings?.customInstructions
      },
      profile: {
        name: user.profile?.name,
        interests: user.profile?.interests || [],
        timezone: user.profile?.timezone
      }
    };
  }

  /**
   * Get memory context for a query
   */
  async getMemoryContext(userId: string, query: string): Promise<MemoryContext> {
    return await memoryContextService.getMemoryContext(userId, query);
  }

  /**
   * Inject context into system message
   */
  async inject(systemMessage: string, context: PromptContext): Promise<string> {
    const injections: string[] = [systemMessage];

    // Inject user preferences
    if (context.user?.preferences.customInstructions) {
      injections.push(`## User Instructions\n${context.user.preferences.customInstructions}`);
    }

    // Inject memory context
    if (context.memory) {
      const memoryText = memoryContextService.formatMemoryContext(context.memory);
      if (memoryText) {
        injections.push(memoryText);
      }
    }

    // Inject user profile context
    if (context.user?.profile) {
      const profileText = this.formatProfileContext(context.user.profile);
      if (profileText) {
        injections.push(profileText);
      }
    }

    return injections.join('\n\n---\n\n');
  }

  /**
   * Format user profile context
   */
  private formatProfileContext(profile: any): string {
    const sections: string[] = [];

    if (profile.name) {
      sections.push(`User: ${profile.name}`);
    }

    if (profile.interests && profile.interests.length > 0) {
      sections.push(`Interests: ${profile.interests.join(', ')}`);
    }

    if (sections.length === 0) {
      return '';
    }

    return `## User Profile\n${sections.join('\n')}`;
  }
}

export const contextInjector = new ContextInjectorService();
```

### 5. Prompt Optimizer

```typescript
// lea-browser/app/features/prompts/services/prompt-optimizer.ts

export class PromptOptimizerService {
  /**
   * Optimize prompt to fit within token budget
   */
  async optimize(content: string, maxTokens: number): Promise<string> {
    // Rough estimation: 1 token ≈ 4 characters
    const estimatedTokens = Math.ceil(content.length / 4);

    if (estimatedTokens <= maxTokens) {
      return content;
    }

    // Need to truncate
    const targetLength = maxTokens * 4;
    
    // Intelligent truncation (preserve structure)
    return this.intelligentTruncate(content, targetLength);
  }

  /**
   * Intelligently truncate while preserving structure
   */
  private intelligentTruncate(content: string, targetLength: number): string {
    const sections = content.split('\n\n---\n\n');
    
    // Priority: System prompt > Memory > Tools > History
    const priorityOrder = [
      'Core Capabilities',
      'User Memory Context',
      'Tool Instructions',
      'Communication Style'
    ];

    // Build optimized content
    let optimized = '';
    
    for (const section of sections) {
      if (optimized.length + section.length <= targetLength) {
        optimized += (optimized ? '\n\n---\n\n' : '') + section;
      } else {
        // Truncate this section if space remains
        const remainingSpace = targetLength - optimized.length;
        if (remainingSpace > 100) {
          optimized += (optimized ? '\n\n---\n\n' : '') + 
            section.substring(0, remainingSpace - 3) + '...';
        }
        break;
      }
    }

    return optimized;
  }

  /**
   * Count tokens (rough estimate)
   */
  countTokens(content: string): number {
    return Math.ceil(content.length / 4);
  }
}

export const promptOptimizer = new PromptOptimizerService();
```

---

## 🧪 Testing Strategy

### Unit Tests
```typescript
// lea-browser/app/features/prompts/__tests__/prompt-builder.test.ts

describe('PromptBuilder', () => {
  it('should build basic system prompt', async () => {
    const builder = new PromptBuilder();
    const messages = await builder
      .withSystemPrompt('base')
      .build();

    expect(messages).toHaveLength(1);
    expect(messages[0].role).toBe('system');
    expect(messages[0].content).toContain('LEA');
  });

  it('should include personality', async () => {
    const builder = new PromptBuilder();
    const messages = await builder
      .withSystemPrompt('base')
      .withPersonality('professional')
      .build();

    expect(messages[0].content).toContain('professional');
  });

  it('should inject memory context', async () => {
    const builder = new PromptBuilder();
    const messages = await builder
      .withSystemPrompt('base')
      .withMemoryContext('user123', 'test query')
      .build();

    // Verify memory section is included
  });

  it('should optimize for token limit', async () => {
    const builder = new PromptBuilder();
    const messages = await builder
      .withSystemPrompt('base')
      .withOptions({ maxTokens: 100 })
      .build();

    const tokenCount = promptOptimizer.countTokens(messages[0].content);
    expect(tokenCount).toBeLessThanOrEqual(100);
  });
});
```

### Integration Tests
```typescript
// Test with actual OpenAI/Anthropic
describe('Prompt System Integration', () => {
  it('should work with OpenAI', async () => {
    const messages = await promptBuilder
      .withSystemPrompt('base')
      .withPersonality('friendly')
      .build();

    const provider = new OpenAIProvider(process.env.OPENAI_API_KEY!);
    const response = provider.streamCompletion(messages);
    
    // Verify response
  });

  it('should work with Anthropic', async () => {
    const messages = await promptBuilder
      .withSystemPrompt('base')
      .withPersonality('technical')
      .build();

    const provider = new AnthropicProvider(process.env.ANTHROPIC_API_KEY!);
    const response = provider.streamCompletion(messages);
    
    // Verify response
  });
});
```

---

## 📊 Success Metrics

### Quantitative Metrics
- **Token Efficiency**: System prompts < 500 tokens on average
- **Response Quality**: User satisfaction score > 4.5/5
- **Memory Relevance**: Memory context relevance > 80%
- **Performance**: Prompt building < 50ms
- **Test Coverage**: > 90% code coverage

### Qualitative Metrics
- Users report AI "remembers" them
- Conversations feel more natural and personalized
- Easy for developers to add new prompt templates
- Clear improvement over hard-coded prompt
- Ready for future enhancements

---

## 🔄 Future Enhancements

### Phase 7: Advanced Features
1. **Multi-Agent Support**: Different prompt strategies for different tasks
2. **Chain-of-Thought**: Built-in reasoning templates
3. **Few-Shot Learning**: Dynamic example injection
4. **Prompt Caching**: Cache compiled prompts for performance
5. **A/B Testing**: Compare prompt variations
6. **User Feedback Loop**: Learn from user corrections
7. **Multilingual Support**: Templates in multiple languages
8. **Vision Model Support**: Image context templates

### Phase 8: LEA Desktop Integration
1. **Tool Calling Templates**: Sophisticated tool usage instructions
2. **File Operation Context**: Inject relevant file information
3. **System Context**: Include system state in prompts
4. **Workflow Templates**: Multi-step task orchestration
5. **Security Context**: Inject safety boundaries for tool usage

---

## 🎯 Migration Plan

### From Current System to New System

**Step 1: Parallel Development**
- Build new prompt system alongside existing
- Do not break current functionality
- Feature flag new system

**Step 2: Gradual Rollout**
- Enable new system for internal testing
- Collect feedback and metrics
- Compare performance vs old system

**Step 3: Migration**
- Switch API route to use new PromptBuilder
- Remove old hard-coded prompt
- Monitor for issues

**Step 4: Cleanup**
- Remove feature flags
- Document new system
- Train team on new architecture

---

## 📚 Documentation Requirements

### Developer Documentation
1. **Architecture Guide**: How the prompt system works
2. **Template Guide**: How to create new templates
3. **Integration Guide**: How to use PromptBuilder in code
4. **Testing Guide**: How to test prompts
5. **Migration Guide**: Moving from old to new system

### User Documentation
1. **AI Preferences Guide**: How to customize AI behavior
2. **Custom Instructions**: How to add personal instructions
3. **Memory System**: How memory affects responses
4. **Best Practices**: Tips for better AI interactions

---

## 🚀 Immediate Next Steps

1. **Create Project Structure** (Day 1)
   - Set up feature directory
   - Create initial files
   - Define TypeScript types

2. **Build Core Services** (Day 1-2)
   - Implement PromptBuilder
   - Create PromptRegistry
   - Write unit tests

3. **Create Base Templates** (Day 2-3)
   - Base system prompt
   - Personality variants
   - Safety guidelines

4. **Integrate with API** (Day 3-4)
   - Update messages route
   - Test with real providers
   - Verify functionality

5. **Add Memory Integration** (Day 4-5)
   - Memory context service
   - Context injection
   - End-to-end testing

---

## 📝 Conclusion

This prompt system will transform LEA Browser from a simple chatbot into a sophisticated, context-aware AI assistant that:

✅ **Remembers**: Uses persistent memory to personalize every interaction  
✅ **Adapts**: Changes personality and style based on user preferences  
✅ **Scales**: Ready for LEA desktop tool integration  
✅ **Optimizes**: Manages token usage intelligently  
✅ **Evolves**: Easy to improve and test new prompts  

The modular architecture ensures maintainability, testability, and extensibility for future enhancements. By building this system now, we're laying the foundation for truly intelligent, personalized AI interactions.

**Let's build the best prompt system for LEA! 🚀**

