/**
 * PromptBuilder Tests
 * Basic tests to verify prompt system works
 */

import { describe, it, expect } from '@jest/globals';
import { PromptBuilder } from '../services/prompt-builder';
import { baseSystemPrompt } from '../templates/system/base';
import { casualPersonality } from '../templates/system/personality';

describe('PromptBuilder', () => {
  it('should create a builder instance', () => {
    const builder = new PromptBuilder();
    expect(builder).toBeDefined();
  });

  it('should build basic system prompt', async () => {
    const builder = new PromptBuilder();
    const messages = await builder
      .withTemplate(baseSystemPrompt)
      .build();

    expect(messages).toHaveLength(1);
    expect(messages[0].role).toBe('system');
    expect(messages[0].content).toContain('LEA');
    expect(messages[0].content).toContain('Local Environment Assistant');
  });

  it('should include personality template', async () => {
    const builder = new PromptBuilder();
    const messages = await builder
      .withTemplate(baseSystemPrompt)
      .withTemplate(casualPersonality)
      .build();

    expect(messages[0].content).toContain('Communication Style');
    expect(messages[0].content).toContain('casual');
  });

  it('should include conversation history', async () => {
    const builder = new PromptBuilder();
    
    const history = [
      { role: 'user' as const, content: 'Hello!' },
      { role: 'assistant' as const, content: 'Hi there!' },
    ];

    const messages = await builder
      .withTemplate(baseSystemPrompt)
      .withConversationHistory(history)
      .build();

    expect(messages).toHaveLength(3); // system + 2 history
    expect(messages[1].content).toBe('Hello!');
    expect(messages[2].content).toBe('Hi there!');
  });

  it('should reset builder state', async () => {
    const builder = new PromptBuilder();
    
    await builder
      .withTemplate(baseSystemPrompt)
      .build();

    builder.reset();

    const templates = builder.getTemplates();
    const context = builder.getContext();

    expect(templates).toHaveLength(0);
    expect(context).toEqual({});
  });

  it('should throw error if no templates added', async () => {
    const builder = new PromptBuilder();
    
    await expect(builder.build()).rejects.toThrow('No templates added');
  });

  it('should separate templates with dividers', async () => {
    const builder = new PromptBuilder();
    
    const messages = await builder
      .withTemplate(baseSystemPrompt)
      .withTemplate(casualPersonality)
      .build();

    expect(messages[0].content).toContain('---');
  });
});

