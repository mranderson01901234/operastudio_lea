'use client';

import { useState, useEffect, useCallback } from 'react';
import { UseSidebarRightReturn, User, Memory, UserPreferences } from '../types';
import { useMemory } from '../../memory/hooks/useMemory';
import { useUser } from '../../../lib/auth/hooks';

export function useSidebarRight(): UseSidebarRightReturn {
  const [user, setUser] = useState<User | null>(null);
  const [notepadContent, setNotepadContent] = useState<string>('');
  const [preferences, setPreferences] = useState<UserPreferences>({
    communicationStyle: 'professional',
    expertiseLevel: 'intermediate',
    areasOfInterest: []
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Use the new memory hook
  const memoryHook = useMemory();
  
  // Get user data from Clerk
  const { user: clerkUser, isLoaded: clerkLoaded, isSignedIn } = useUser();

  // Load user data from API (for subscription info, etc.)
  const refreshUser = useCallback(async () => {
    if (!isSignedIn || !clerkUser) {
      setUser(null);
      return;
    }

    try {
      setError(null);
      
      // First, set user data from Clerk immediately (fast)
      setUser({
        id: clerkUser.id,
        name: clerkUser.name || clerkUser.email.split('@')[0],
        email: clerkUser.email,
        avatarUrl: clerkUser.avatarUrl,
        subscriptionTier: 'free', // Default until we fetch from API
        trialEndsAt: undefined
      });

      // Then fetch additional data from API (subscription tier, etc.)
      const response = await fetch('/api/user');
      if (response.ok) {
        const userData = await response.json();
        setUser({
          id: userData.id,
          name: userData.name || clerkUser.name || clerkUser.email.split('@')[0],
          email: userData.email,
          avatarUrl: userData.avatarUrl || clerkUser.avatarUrl,
          subscriptionTier: userData.subscriptionTier || 'free',
          trialEndsAt: userData.trialEndsAt
        });
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load user data';
      setError(errorMessage);
      console.error('Error loading user:', err);
    }
  }, [clerkUser, isSignedIn]);

  // Load memories - now using the memory hook
  const refreshMemories = useCallback(async () => {
    try {
      await memoryHook.refreshMemories();
    } catch (err) {
      console.error('Error refreshing memories:', err);
    }
  }, [memoryHook]);

  // Load notepad content
  const loadNotepadContent = useCallback(async () => {
    try {
      // TODO: Replace with real API call
      // For now, load from localStorage
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('lea_notepad_content');
        if (saved) {
          setNotepadContent(saved);
        }
      }
    } catch (err) {
      console.error('Error loading notepad content:', err);
    }
  }, []);

  // Load user preferences
  const loadPreferences = useCallback(async () => {
    try {
      // TODO: Replace with real API call
      // For now, load from localStorage
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('lea_user_preferences');
        if (saved) {
          const parsedPreferences = JSON.parse(saved);
          setPreferences(parsedPreferences);
        }
      }
    } catch (err) {
      console.error('Error loading preferences:', err);
    }
  }, []);

  // Update notepad content
  const updateNotepadContent = useCallback((content: string) => {
    setNotepadContent(content);
  }, []);

  // Save notepad content
  const saveNotepad = useCallback(async () => {
    try {
      // TODO: Replace with real API call
      // For now, save to localStorage
      if (typeof window !== 'undefined') {
        localStorage.setItem('lea_notepad_content', notepadContent);
      }
    } catch (err) {
      console.error('Error saving notepad content:', err);
    }
  }, [notepadContent]);

  // Update preferences
  const updatePreferences = useCallback((newPreferences: Partial<UserPreferences>) => {
    const updatedPreferences = { ...preferences, ...newPreferences };
    setPreferences(updatedPreferences);
    
    // Save to localStorage
    if (typeof window !== 'undefined') {
      localStorage.setItem('lea_user_preferences', JSON.stringify(updatedPreferences));
    }
  }, [preferences]);

  // Initialize data on mount only
  useEffect(() => {
    const initializeData = async () => {
      setIsLoading(true);
      try {
        await Promise.all([
          loadNotepadContent(),
          loadPreferences()
        ]);
        // Don't call refreshMemories here - let the memory hook handle its own loading
      } catch (err) {
        console.error('Error initializing sidebar data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initializeData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount

  // Refresh user data when Clerk user is loaded and signed in
  useEffect(() => {
    if (clerkLoaded && isSignedIn && clerkUser) {
      refreshUser();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clerkLoaded, isSignedIn, clerkUser?.id]);

  return {
    user,
    memories: memoryHook.memories,
    notepadContent,
    preferences,
    isLoading: isLoading || memoryHook.loading,
    error: error || memoryHook.error,
    updateNotepadContent,
    saveNotepad,
    updatePreferences,
    refreshMemories,
    refreshUser
  };
}
