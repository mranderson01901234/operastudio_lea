'use client';

import { useState, useEffect } from 'react';
import { ModelSelectorProps, Model } from '../types';
import { cn } from '@/app/shared/utils/cn';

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

const getModelIcon = (iconType: string) => {
  switch (iconType) {
    case 'computer':
      return (
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      );
    case 'lightbulb':
      return (
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
        </svg>
      );
    case 'lightning':
      return (
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      );
    default:
      return null;
  }
};

export function ModelSelector({ selectedModel, onSelectModel, className = '' }: ModelSelectorProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const selectedModelData = models.find(m => m.id === selectedModel);

  // Load collapsed state from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('lea_model_selector_expanded');
      setIsExpanded(saved === 'true');
    }
  }, []);

  // Save collapsed state to localStorage
  const toggleExpanded = () => {
    const newState = !isExpanded;
    setIsExpanded(newState);
    if (typeof window !== 'undefined') {
      localStorage.setItem('lea_model_selector_expanded', newState.toString());
    }
  };

  return (
    <div className={cn("sticky bottom-0 p-3 border-t border-[hsl(var(--border-secondary))] bg-gradient-fade-up relative", className)}>
      {/* Expanded Model List - Appears ABOVE */}
      {isExpanded && (
        <div className="absolute bottom-full left-0 right-0 mb-2 p-3 bg-[hsl(var(--bg-primary))] border border-[hsl(var(--border-secondary))] rounded-lg shadow-premium-lg space-y-1.5 animate-slide-up">
          {models.map((model) => {
            const isSelected = selectedModel === model.id;
            return (
              <button
                key={model.id}
                onClick={() => {
                  onSelectModel(model.id);
                  setIsExpanded(false);
                  if (typeof window !== 'undefined') {
                    localStorage.setItem('lea_model_selector_expanded', 'false');
                  }
                }}
                className={cn(
                  // Base styling - smaller, more compact
                  "w-full p-2 rounded-lg",
                  "border transition-all duration-200",
                  "flex items-center gap-2",
                  
                  // Default state
                  !isSelected && [
                    "bg-[hsl(var(--bg-secondary))]",
                    "border-[hsl(var(--border-primary))]",
                    "hover:bg-[hsl(var(--bg-tertiary))]",
                    "hover:border-[hsl(var(--border-hover))]",
                  ],
                  
                  // Selected state
                  isSelected && [
                    "bg-[hsl(var(--interactive-selected))]",
                    "border-[hsl(var(--border-active))]",
                    "shadow-[0_0_12px_rgba(255,255,255,0.03)]"
                  ]
                )}
                title={model.description}
              >
                {/* Icon - smaller */}
                <div className={cn(
                  "text-[hsl(var(--text-tertiary))]",
                  isSelected && "text-[hsl(var(--text-primary))]"
                )}>
                  {getModelIcon(model.icon)}
                </div>
                
                {/* Text content - compact */}
                <div className="flex-1 text-left">
                  <div className="text-xs font-medium text-[hsl(var(--text-primary))]">
                    {model.name}
                  </div>
                </div>
                
                {/* Selected indicator - smaller */}
                {isSelected && (
                  <div className="w-1.5 h-1.5 rounded-full bg-[hsl(var(--accent-primary))] shadow-glow-subtle" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Current Selection - Always visible at bottom */}
      <button
        onClick={toggleExpanded}
        className={cn(
          "w-full p-2 rounded-lg border transition-all duration-200",
          "bg-[hsl(var(--interactive-selected))]",
          "border-[hsl(var(--border-active))]",
          "hover:border-[hsl(var(--border-hover))]",
          "flex items-center gap-2"
        )}
        title={selectedModelData?.description || "Select model"}
      >
        <div className="text-[hsl(var(--text-primary))]">
          {selectedModelData && getModelIcon(selectedModelData.icon)}
        </div>
        <div className="flex-1 text-left">
          <div className="text-xs font-medium text-[hsl(var(--text-primary))]">
            {selectedModelData?.name || 'Select Model'}
          </div>
        </div>
        <svg
          className={cn(
            "w-3.5 h-3.5 text-[hsl(var(--text-tertiary))] transition-transform duration-200",
            !isExpanded && "rotate-180"
          )}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
    </div>
  );
}
