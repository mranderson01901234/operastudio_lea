'use client';

import { useState, useCallback, useEffect } from 'react';
import { MemorySettings, UseMemorySettingsReturn } from '../types';
import { getMemoryStorageService } from '../services/memory-storage';

export function useMemorySettings(): UseMemorySettingsReturn {
  const [settings, setSettings] = useState<MemorySettings>({
    autoExtraction: true,
    extractionFrequency: 'immediate',
    categories: {
      topic: { enabled: true, minRelevanceScore: 0.6, description: 'Key topics discussed' },
      decision: { enabled: true, minRelevanceScore: 0.8, description: 'Important decisions made' },
      preference: { enabled: true, minRelevanceScore: 0.7, description: 'User preferences and likes' },
      file_reference: { enabled: true, minRelevanceScore: 0.5, description: 'Files and resources mentioned' },
      skill: { enabled: true, minRelevanceScore: 0.6, description: 'Skills being learned or developed' },
      goal: { enabled: true, minRelevanceScore: 0.8, description: 'Goals and objectives' },
      fact: { enabled: true, minRelevanceScore: 0.5, description: 'Important facts and information' },
      contact: { enabled: true, minRelevanceScore: 0.7, description: 'People and contacts mentioned' },
      project: { enabled: true, minRelevanceScore: 0.7, description: 'Projects and work discussed' },
      other: { enabled: true, minRelevanceScore: 0.4, description: 'Other miscellaneous information' },
    },
    retentionDays: 365,
    maxMemoriesPerUser: 1000,
  });

  const storage = getMemoryStorageService();

  // Load settings on mount
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const savedSettings = await storage.getSettings();
      setSettings(savedSettings);
    } catch (error) {
      console.error('Failed to load memory settings:', error);
    }
  }, [storage]);

  const updateSettings = useCallback(async (updates: Partial<MemorySettings>): Promise<void> => {
    try {
      const newSettings = { ...settings, ...updates };
      await storage.updateSettings(newSettings);
      setSettings(newSettings);
    } catch (error) {
      console.error('Failed to update memory settings:', error);
      throw error;
    }
  }, [settings, storage]);

  const resetToDefaults = useCallback(async (): Promise<void> => {
    try {
      const defaultSettings = {
        autoExtraction: true,
        extractionFrequency: 'immediate' as const,
        categories: {
          topic: { enabled: true, minRelevanceScore: 0.6, description: 'Key topics discussed' },
          decision: { enabled: true, minRelevanceScore: 0.8, description: 'Important decisions made' },
          preference: { enabled: true, minRelevanceScore: 0.7, description: 'User preferences and likes' },
          file_reference: { enabled: true, minRelevanceScore: 0.5, description: 'Files and resources mentioned' },
          skill: { enabled: true, minRelevanceScore: 0.6, description: 'Skills being learned or developed' },
          goal: { enabled: true, minRelevanceScore: 0.8, description: 'Goals and objectives' },
          fact: { enabled: true, minRelevanceScore: 0.5, description: 'Important facts and information' },
          contact: { enabled: true, minRelevanceScore: 0.7, description: 'People and contacts mentioned' },
          project: { enabled: true, minRelevanceScore: 0.7, description: 'Projects and work discussed' },
          other: { enabled: true, minRelevanceScore: 0.4, description: 'Other miscellaneous information' },
        },
        retentionDays: 365,
        maxMemoriesPerUser: 1000,
      };

      await storage.updateSettings(defaultSettings);
      setSettings(defaultSettings);
    } catch (error) {
      console.error('Failed to reset memory settings:', error);
      throw error;
    }
  }, [storage]);

  return {
    settings,
    updateSettings,
    resetToDefaults,
  };
}
