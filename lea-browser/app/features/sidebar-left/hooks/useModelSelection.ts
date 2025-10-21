'use client';

import { useState, useEffect, useCallback } from 'react';
import { UseModelSelectionReturn, Model } from '../types';
import { usePathname } from 'next/navigation';

const models: Model[] = [
  {
    id: 'gpt-4-turbo',
    name: 'GPT-4 Turbo',
    icon: 'computer',
    subtitle: 'OpenAI • Most Capable',
    description: 'OpenAI GPT-4 Turbo - Most capable, great for complex tasks'
  },
  {
    id: 'gpt-3.5-turbo',
    name: 'GPT-3.5 Turbo',
    icon: 'lightning',
    subtitle: 'OpenAI • Fast & Cheap',
    description: 'OpenAI GPT-3.5 Turbo - Fast and affordable for most tasks'
  },
  {
    id: 'anthropic',
    name: 'Claude 3.5 Sonnet',
    icon: 'lightbulb',
    subtitle: 'Anthropic • Balanced',
    description: 'Anthropic Claude 3.5 Sonnet - Excellent for analysis and reasoning'
  },
  {
    id: 'claude-haiku',
    name: 'Claude 3 Haiku',
    icon: 'lightning',
    subtitle: 'Anthropic • Fast & Cheap',
    description: 'Anthropic Claude 3 Haiku - Fastest and most affordable'
  }
];

export function useModelSelection(): UseModelSelectionReturn {
  const [selectedModel, setSelectedModel] = useState<string>('gpt-3.5-turbo');
  const pathname = usePathname();

  // Extract conversation ID from pathname
  const conversationId = pathname?.includes('/chat/') 
    ? pathname.split('/chat/')[1]?.split('?')[0]
    : null;

  // Load selected model from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('lea_selected_model');
      if (saved && models.some(model => model.id === saved)) {
        setSelectedModel(saved);
      }
    }
  }, []);

  // Save selected model to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('lea_selected_model', selectedModel);
    }
  }, [selectedModel]);

  const selectModel = useCallback(async (modelId: string) => {
    setSelectedModel(modelId);
    
    // If we're in a conversation, update the conversation's model too
    if (conversationId && conversationId !== 'new') {
      try {
        const response = await fetch(`/api/conversations/${conversationId}/model`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ model: modelId }),
        });

        if (response.ok) {
          console.log(`[Model Selection] Updated conversation ${conversationId} to use ${modelId}`);
        } else {
          console.error('[Model Selection] Failed to update conversation model');
        }
      } catch (error) {
        console.error('[Model Selection] Error updating conversation model:', error);
      }
    }
  }, [conversationId]);

  return {
    selectedModel,
    selectModel,
    models
  };
}
