'use client';

import { useState } from 'react';
import { QuickSettingsProps, CommunicationStyle, ExpertiseLevel } from '../types';

const COMMUNICATION_STYLES: CommunicationStyle[] = [
  {
    id: 'professional',
    name: 'Professional',
    description: 'Formal, precise, and business-focused'
  },
  {
    id: 'casual',
    name: 'Casual',
    description: 'Friendly, relaxed, and conversational'
  },
  {
    id: 'technical',
    name: 'Technical',
    description: 'Detailed, precise, and developer-focused'
  },
  {
    id: 'friendly',
    name: 'Friendly',
    description: 'Warm, helpful, and approachable'
  }
];

const EXPERTISE_LEVELS: ExpertiseLevel[] = [
  {
    id: 'beginner',
    name: 'Beginner',
    description: 'Simple explanations, step-by-step guidance'
  },
  {
    id: 'intermediate',
    name: 'Intermediate',
    description: 'Balanced detail, assumes some knowledge'
  },
  {
    id: 'expert',
    name: 'Expert',
    description: 'Advanced concepts, minimal hand-holding'
  }
];

export function QuickSettings({ preferences, onPreferencesChange, onOpenFullSettings }: QuickSettingsProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleStyleChange = (styleId: CommunicationStyle['id']) => {
    onPreferencesChange({ communicationStyle: styleId });
  };

  const handleLevelChange = (levelId: ExpertiseLevel['id']) => {
    onPreferencesChange({ expertiseLevel: levelId });
  };

  const currentStyle = COMMUNICATION_STYLES.find(s => s.id === preferences.communicationStyle);
  const currentLevel = EXPERTISE_LEVELS.find(l => l.id === preferences.expertiseLevel);

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-text-secondary text-sm font-medium">Quick Settings</h3>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-text-secondary hover:text-text-hover transition-colors"
        >
          <svg 
            className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {/* Collapsed view */}
      {!isExpanded && (
        <div className="space-y-2">
          <div className="text-xs text-text-secondary">
            <span className="font-medium">Style:</span> {currentStyle?.name}
          </div>
          <div className="text-xs text-text-secondary">
            <span className="font-medium">Level:</span> {currentLevel?.name}
          </div>
        </div>
      )}

      {/* Expanded view */}
      {isExpanded && (
        <div className="space-y-4">
          {/* Communication Style */}
          <div>
            <label className="block text-xs text-text-secondary font-medium mb-2">
              Communication Style
            </label>
            <div className="space-y-1">
              {COMMUNICATION_STYLES.map((style) => (
                <button
                  key={style.id}
                  onClick={() => handleStyleChange(style.id)}
                  className={`w-full text-left p-2 rounded text-xs transition-colors ${
                    preferences.communicationStyle === style.id
                      ? 'bg-surface-hover border border-text-primary border-opacity-20 text-text-hover'
                      : 'bg-surface border border-border text-text-secondary hover:bg-surface-hover hover:text-text-hover'
                  }`}
                >
                  <div className="font-medium">{style.name}</div>
                  <div className="text-text-muted mt-0.5">{style.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Expertise Level */}
          <div>
            <label className="block text-xs text-text-secondary font-medium mb-2">
              Expertise Level
            </label>
            <div className="space-y-1">
              {EXPERTISE_LEVELS.map((level) => (
                <button
                  key={level.id}
                  onClick={() => handleLevelChange(level.id)}
                  className={`w-full text-left p-2 rounded text-xs transition-colors ${
                    preferences.expertiseLevel === level.id
                      ? 'bg-surface-hover border border-text-primary border-opacity-20 text-text-hover'
                      : 'bg-surface border border-border text-text-secondary hover:bg-surface-hover hover:text-text-hover'
                  }`}
                >
                  <div className="font-medium">{level.name}</div>
                  <div className="text-text-muted mt-0.5">{level.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Full Settings Button */}
          <div className="pt-2 border-t border-border">
            <button
              onClick={onOpenFullSettings}
              className="w-full bg-surface-hover border border-border-hover px-3 py-2 rounded text-text-hover text-xs hover:bg-border-hover transition-colors flex items-center justify-center gap-2"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Full Settings
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
