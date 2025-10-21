/**
 * AI Provider Service
 * Handles streaming responses from OpenAI and Anthropic
 */

export interface AIMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface StreamingOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
}

export interface AIProvider {
  streamCompletion(
    messages: AIMessage[],
    options?: StreamingOptions
  ): AsyncGenerator<string>;
}

/**
 * OpenAI Provider
 */
export class OpenAIProvider implements AIProvider {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async *streamCompletion(
    messages: AIMessage[],
    options: StreamingOptions = {}
  ): AsyncGenerator<string> {
    const {
      model = 'gpt-4-turbo-preview',
      temperature = 0.7,
      maxTokens = 4096,
      signal
    } = options;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens: maxTokens,
        stream: true,
      }),
      signal,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`OpenAI API error: ${response.status} - ${error}`);
    }

    if (!response.body) {
      throw new Error('No response body from OpenAI');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;

          const data = trimmed.slice(6);
          if (data === '[DONE]') return;

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              yield content;
            }
          } catch (e) {
            console.warn('Failed to parse OpenAI chunk:', e);
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }
}

/**
 * Anthropic Provider
 */
export class AnthropicProvider implements AIProvider {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async *streamCompletion(
    messages: AIMessage[],
    options: StreamingOptions = {}
  ): AsyncGenerator<string> {
    const {
      model = 'claude-3-5-sonnet-20241022',
      temperature = 0.7,
      maxTokens = 4096,
      signal
    } = options;

    // Convert messages to Anthropic format
    const systemMessage = messages.find(m => m.role === 'system')?.content;
    const conversationMessages = messages
      .filter(m => m.role !== 'system')
      .map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content
      }));

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: conversationMessages,
        system: systemMessage,
        temperature,
        max_tokens: maxTokens,
        stream: true,
      }),
      signal,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Anthropic API error: ${response.status} - ${error}`);
    }

    if (!response.body) {
      throw new Error('No response body from Anthropic');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;

          const data = trimmed.slice(6);
          if (data === '[DONE]') return;

          try {
            const parsed = JSON.parse(data);
            
            // Handle different Anthropic event types
            // Only yield text from content_block_delta events
            if (parsed.type === 'content_block_delta' && 
                parsed.delta?.type === 'text_delta' && 
                parsed.delta?.text) {
              const text = parsed.delta.text;
              // Only yield non-empty strings
              if (text.length > 0) {
                yield text;
              }
            }
            // Silently ignore other event types (message_start, content_block_start, etc.)
          } catch (e) {
            console.warn('Failed to parse Anthropic chunk:', e);
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }
}

/**
 * Get AI provider based on model
 */
export function getAIProvider(model: string): AIProvider {
  const openaiKey = process.env.OPENAI_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;

  // Check for Anthropic models
  if (model === 'anthropic' || model === 'claude-haiku' || model.startsWith('claude-')) {
    if (!anthropicKey) {
      throw new Error('ANTHROPIC_API_KEY is not configured');
    }
    return new AnthropicProvider(anthropicKey);
  }

  // Check for OpenAI models
  if (model === 'openai' || model === 'gpt-4-turbo' || model === 'gpt-3.5-turbo' || 
      model.startsWith('gpt-') || model.startsWith('o1-') || model === 'opera-auto') {
    if (!openaiKey) {
      throw new Error('OPENAI_API_KEY is not configured');
    }
    return new OpenAIProvider(openaiKey);
  }

  // Default to OpenAI
  if (!openaiKey) {
    throw new Error('OPENAI_API_KEY is not configured');
  }
  return new OpenAIProvider(openaiKey);
}

/**
 * Normalize model name to actual API model
 */
export function normalizeModelName(model: string): string {
  // Map UI model selections to real API models
  if (model === 'opera-auto' || model === 'openai') {
    return 'gpt-4-turbo-preview';
  }
  if (model === 'gpt-4-turbo') {
    return 'gpt-4-turbo-preview';
  }
  if (model === 'gpt-3.5-turbo') {
    return 'gpt-3.5-turbo';
  }
  if (model === 'anthropic') {
    return 'claude-3-5-sonnet-20241022';
  }
  if (model === 'claude-haiku') {
    return 'claude-3-haiku-20240307';
  }
  return model;
}

/**
 * Get conversation history from messages
 */
export async function getConversationHistory(
  conversationId: string,
  conversationService: any
): Promise<AIMessage[]> {
  const messages = await conversationService.getMessages(conversationId, 50);
  
  return messages.map((msg: any) => ({
    role: msg.role,
    content: msg.content
  }));
}

