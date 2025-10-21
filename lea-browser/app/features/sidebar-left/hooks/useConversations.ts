'use client';

import { useState, useCallback, useEffect } from 'react';
import { UseConversationsReturn, Conversation } from '../types';
import { useAuth } from '../../../lib/auth/hooks';

export function useConversations(): UseConversationsReturn {
  // Always start with empty array to ensure consistent server/client rendering
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const { userId: authUserId, isLoaded, isSignedIn } = useAuth();
  
  // Development fallback: use placeholder userId if Clerk is not configured
  const userId = authUserId || 'dev-user-001';

  // Load cached conversations from localStorage after hydration
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('lea_conversations_cache');
        if (cached) {
          const parsedConversations = JSON.parse(cached);
          if (parsedConversations.length > 0) {
            setConversations(parsedConversations);
          }
        }
      } catch (error) {
        console.warn('Failed to load cached conversations:', error);
      }
    }
  }, []); // Run only once after mount

  // Cache conversations to localStorage whenever they change
  useEffect(() => {
    if (conversations.length > 0 && typeof window !== 'undefined') {
      try {
        localStorage.setItem('lea_conversations_cache', JSON.stringify(conversations));
      } catch (error) {
        console.warn('Failed to cache conversations:', error);
      }
    }
  }, [conversations]);

  // Initialize conversations on mount
  useEffect(() => {
    // Wait for auth to load and user to be signed in
    const isDevelopment = process.env.NODE_ENV === 'development';
    const canProceed = (isLoaded && isSignedIn) || (isDevelopment && !authUserId);
    
    if (!isInitialized && canProceed) {
      setIsInitialized(true);
      
      // Load initial conversations
      const loadInitial = async () => {
        // Check if we have cached data after hydration
        const hasCachedData = conversations.length > 0;
        
        try {
          if (!hasCachedData) {
            setIsLoading(true);
          }
          setError(null);
          setHasMore(true);

          const response = await fetch(`/api/conversations?limit=20`);

          if (!response.ok) {
            throw new Error(`Failed to load conversations: ${response.status}`);
          }

          const result = await response.json();
          
          // Deduplicate conversations by ID (in case of race conditions with localStorage)
          const fetchedConversations = result.conversations || [];
          const uniqueConversations = Array.from(
            new Map(fetchedConversations.map((conv: Conversation) => [conv.id, conv])).values()
          );
          
          setConversations(uniqueConversations);
          setHasMore(result.hasMore || false);
          setIsInitialLoad(false);
        } catch (err) {
          const errorMessage = err instanceof Error ? err.message : 'Failed to load conversations';
          setError(errorMessage);
          console.error('Error loading conversations:', err);
          setIsInitialLoad(false);
        } finally {
          if (!hasCachedData) {
            setIsLoading(false);
          }
        }
      };
      
      loadInitial();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInitialized, isLoaded, isSignedIn, authUserId]);

  const loadMore = useCallback(async () => {
    if (isLoading || !hasMore) return;

    try {
      setIsLoading(true);
      setError(null);

      const lastConversation = conversations[conversations.length - 1];
      const cursor = lastConversation?.updatedAt;

      const response = await fetch(
        `/api/conversations?limit=20${cursor ? `&before=${typeof cursor === 'string' ? cursor : cursor.toISOString()}` : ''}`
      );

      if (!response.ok) {
        throw new Error(`Failed to load conversations: ${response.status}`);
      }

      const result = await response.json();
      
      setHasMore(result.hasMore || false);
      
      // Deduplicate conversations by ID before merging
      setConversations(prev => {
        const existingIds = new Set(prev.map(c => c.id));
        const newConversations = (result.conversations || []).filter(
          (conv: Conversation) => !existingIds.has(conv.id)
        );
        return [...prev, ...newConversations];
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load conversations';
      setError(errorMessage);
      console.error('Error loading conversations:', err);
    } finally {
      setIsLoading(false);
    }
  }, [conversations, isLoading, hasMore]);

  const refresh = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      setHasMore(true);

      const response = await fetch(`/api/conversations?limit=20`);

      if (!response.ok) {
        throw new Error(`Failed to refresh conversations: ${response.status}`);
      }

      const result = await response.json();
      
      // Deduplicate conversations by ID
      const fetchedConversations = result.conversations || [];
      const uniqueConversations = Array.from(
        new Map(fetchedConversations.map((conv: Conversation) => [conv.id, conv])).values()
      );
      
      setConversations(uniqueConversations);
      setHasMore(result.hasMore || false);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to refresh conversations';
      setError(errorMessage);
      console.error('Error refreshing conversations:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createConversation = useCallback(async (title = 'New Chat', model = 'opera-auto'): Promise<Conversation> => {
    try {
      setError(null);

      const response = await fetch('/api/conversations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title, model }),
      });

      if (!response.ok) {
        throw new Error(`Failed to create conversation: ${response.status}`);
      }

      const newConversation = await response.json();
      
      // Add new conversation only if it doesn't already exist (prevent duplicates from race conditions)
      setConversations(prev => {
        const exists = prev.some(conv => conv.id === newConversation.id);
        if (exists) {
          // Update the existing conversation instead
          return prev.map(conv => conv.id === newConversation.id ? newConversation : conv);
        }
        return [newConversation, ...prev];
      });
      
      return newConversation;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create conversation';
      setError(errorMessage);
      throw err;
    }
  }, []);

  const updateConversation = useCallback(async (id: string, updates: Partial<Conversation>) => {
    try {
      setError(null);

      const response = await fetch(`/api/conversations/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      });

      if (!response.ok) {
        throw new Error(`Failed to update conversation: ${response.status}`);
      }

      const updatedConversation = await response.json();
      setConversations(prev => 
        prev.map(conv => conv.id === id ? updatedConversation : conv)
      );
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update conversation';
      setError(errorMessage);
      throw err;
    }
  }, []);

  const deleteConversation = useCallback(async (id: string) => {
    try {
      setError(null);

      const response = await fetch(`/api/conversations/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error(`Failed to delete conversation: ${response.status}`);
      }

      setConversations(prev => prev.filter(conv => conv.id !== id));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete conversation';
      setError(errorMessage);
      throw err;
    }
  }, []);

  return {
    conversations,
    isLoading,
    hasMore,
    error,
    loadMore,
    refresh,
    createConversation,
    updateConversation,
    deleteConversation,
  };
}
