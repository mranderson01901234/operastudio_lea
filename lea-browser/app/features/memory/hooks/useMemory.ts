'use client';

import { useState, useCallback, useEffect } from 'react';
import { Memory, MemorySearchQuery, MemorySearchResult, UseMemoryReturn } from '../types';
import { useAuth } from '../../../lib/auth/hooks';

export function useMemory(): UseMemoryReturn {
  // Always start with empty array to ensure consistent server/client rendering
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { userId: authUserId, isLoaded, isSignedIn } = useAuth();
  
  // Development fallback: use placeholder userId if Clerk is not configured
  const userId = authUserId || 'dev-user-001';

  // Load cached memories from localStorage after hydration
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('lea_memories_cache');
        if (cached) {
          const parsedMemories = JSON.parse(cached);
          if (parsedMemories.length > 0) {
            setMemories(parsedMemories);
          }
        }
      } catch (error) {
        console.warn('Failed to load cached memories:', error);
      }
    }
  }, []); // Run only once after mount

  // Cache memories to localStorage whenever they change
  useEffect(() => {
    if (memories.length > 0 && typeof window !== 'undefined') {
      try {
        localStorage.setItem('lea_memories_cache', JSON.stringify(memories));
      } catch (error) {
        console.warn('Failed to cache memories:', error);
      }
    }
  }, [memories]);

  // Load memories on mount
  useEffect(() => {
    // Wait for auth to load and user to be signed in
    const isDevelopment = process.env.NODE_ENV === 'development';
    const canProceed = (isLoaded && isSignedIn) || (isDevelopment && !authUserId);
    
    if (!canProceed) return;

    const loadMemories = async () => {
      // Don't show loading spinner if we have cached memories
      // This prevents the spinner from showing on remounts (route changes)
      const hasCachedData = memories.length > 0;
      
      try {
        if (!hasCachedData) {
          setLoading(true);
        }
        setError(null);
        const response = await fetch(`/api/memory`);
        
        // Handle 404 gracefully - user might not have any memories yet
        if (response.status === 404) {
          setMemories([]);
          return;
        }
        
        if (!response.ok) {
          // Don't throw errors for auth issues in development
          if (response.status === 401 && isDevelopment) {
            console.warn('[Memory] Auth not configured, skipping memory load');
            setMemories([]);
            return;
          }
          throw new Error(`Failed to fetch memories: ${response.statusText}`);
        }
        const result = await response.json();
        // API returns { memories, total, hasMore }
        setMemories(result.memories || []);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to load memories';
        setError(errorMessage);
        console.warn('Error loading memories:', err);
      } finally {
        if (!hasCachedData) {
          setLoading(false);
        }
      }
    };

    loadMemories();
  }, [userId, isLoaded, isSignedIn, authUserId]);

  const createMemory = useCallback(async (
    memoryData: Omit<Memory, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Memory> => {
    try {
      setError(null);
      const response = await fetch('/api/memory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...memoryData,
        })
      });
      if (!response.ok) {
        throw new Error(`Failed to create memory: ${response.statusText}`);
      }
      const newMemory = await response.json();
      setMemories(prev => [newMemory, ...prev]);
      return newMemory;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create memory';
      setError(errorMessage);
      console.error('Error creating memory:', err);
      throw new Error(errorMessage);
    }
  }, [userId]);

  const updateMemory = useCallback(async (
    id: string, 
    updates: Partial<Memory>
  ): Promise<Memory> => {
    try {
      setError(null);
      const response = await fetch(`/api/memory/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      if (!response.ok) {
        throw new Error(`Failed to update memory: ${response.statusText}`);
      }
      const updatedMemory = await response.json();
      if (!updatedMemory) {
        throw new Error('Memory not found');
      }
      setMemories(prev => 
        prev.map(m => m.id === id ? updatedMemory : m)
      );
      return updatedMemory;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update memory';
      setError(errorMessage);
      console.error('Error updating memory:', err);
      throw new Error(errorMessage);
    }
  }, []);

  const deleteMemory = useCallback(async (id: string): Promise<void> => {
    try {
      setError(null);
      const response = await fetch(`/api/memory/${id}`, {
        method: 'DELETE'
      });
      if (!response.ok) {
        throw new Error(`Failed to delete memory: ${response.statusText}`);
      }
      await response.json();
      setMemories(prev => prev.filter(m => m.id !== id));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete memory';
      setError(errorMessage);
      console.error('Error deleting memory:', err);
      throw new Error(errorMessage);
    }
  }, []);

  const searchMemories = useCallback(async (query: MemorySearchQuery): Promise<MemorySearchResult> => {
    try {
      setError(null);
      const response = await fetch('/api/memory/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(query)
      });
      if (!response.ok) {
        throw new Error(`Failed to search memories: ${response.statusText}`);
      }
      return await response.json();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to search memories';
      setError(errorMessage);
      console.error('Error searching memories:', err);
      throw new Error(errorMessage);
    }
  }, []);

  const loadMemories = useCallback(async () => {
    if (!userId || !isSignedIn) return;
    
    // Don't show loading spinner if we have cached memories
    const hasCachedData = memories.length > 0;
    
    try {
      if (!hasCachedData) {
        setLoading(true);
      }
      setError(null);
      const response = await fetch(`/api/memory`);
      
      // Handle 404 gracefully
      if (response.status === 404) {
        setMemories([]);
        return;
      }
      
      if (!response.ok) {
        throw new Error(`Failed to fetch memories: ${response.statusText}`);
      }
      const result = await response.json();
      setMemories(result.memories || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load memories';
      setError(errorMessage);
      console.warn('Error loading memories:', err);
    } finally {
      if (!hasCachedData) {
        setLoading(false);
      }
    }
  }, [userId, isSignedIn, memories.length]);

  const refreshMemories = useCallback(async (): Promise<void> => {
    await loadMemories();
  }, [loadMemories]);

  return {
    memories,
    loading,
    error,
    createMemory,
    updateMemory,
    deleteMemory,
    searchMemories,
    refreshMemories,
  };
}