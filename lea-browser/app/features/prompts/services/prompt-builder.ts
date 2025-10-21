/**
 * PromptBuilder Service
 * Core service for building AI prompts with modular templates
 */

import { AIMessage } from '../../chat/services/ai-provider';
import { PromptTemplate, PromptContext, BuildOptions } from '../types';
import { DEFAULT_BUILD_OPTIONS } from '../constants';

export class PromptBuilder {
  private templates: PromptTemplate[] = [];
  private context: PromptContext = {};
  private options: BuildOptions = { ...DEFAULT_BUILD_OPTIONS };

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
   * Set query context
   */
  withQuery(query: string): this {
    this.context.query = query;
    return this;
  }

  /**
   * Set web search context
   */
  withWebSearch(webSearch: PromptContext['webSearch']): this {
    this.context.webSearch = webSearch;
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
    // 1. Compose system message from templates
    const systemMessage = await this.composeSystemMessage();

    // 2. Build message array
    const messages: AIMessage[] = [
      {
        role: 'system',
        content: systemMessage
      }
    ];

    // 3. Add conversation history (if any)
    if (this.context.conversationHistory) {
      messages.push(...this.context.conversationHistory);
    }

    return messages;
  }

  /**
   * Compose system message from all templates
   */
  private async composeSystemMessage(): Promise<string> {
    if (this.templates.length === 0) {
      throw new Error('[PromptBuilder] No templates added');
    }

    // Render all templates
    const sections = await Promise.all(
      this.templates.map(template => {
        try {
          return template.render(this.context);
        } catch (error) {
          console.error(`[PromptBuilder] Failed to render template ${template.id}:`, error);
          return '';
        }
      })
    );

    // Filter out empty sections and join
    const validSections = sections.filter(s => s && s.trim().length > 0);

    if (validSections.length === 0) {
      throw new Error('[PromptBuilder] All templates rendered empty');
    }

    return validSections.join('\n\n---\n\n');
  }

  /**
   * Reset builder state (for reuse)
   */
  reset(): void {
    this.templates = [];
    this.context = {};
    this.options = { ...DEFAULT_BUILD_OPTIONS };
  }

  /**
   * Get current context (for debugging)
   */
  getContext(): PromptContext {
    return { ...this.context };
  }

  /**
   * Get current templates (for debugging)
   */
  getTemplates(): PromptTemplate[] {
    return [...this.templates];
  }
}

/**
 * Create a new PromptBuilder instance
 */
export function createPromptBuilder(): PromptBuilder {
  return new PromptBuilder();
}

