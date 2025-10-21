'use client';

import { useState, useCallback } from 'react';
import { Message, ChatHistory } from '../types';

export function useChatHistory(): ChatHistory {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);

  const loadMessages = useCallback(async (conversationId: string) => {
    // Don't try to load messages for new conversations
    if (!conversationId || conversationId === 'new') {
      // Only clear if we're actually switching to new, not just initializing
      if (currentConversationId !== null && currentConversationId !== 'new') {
        // Keep previous messages visible during transition - no loading state
        setTimeout(() => {
          setMessages([]);
        }, 150);
      } else {
        setMessages([]);
      }
      setCurrentConversationId('new');
      return;
    }

    // If switching to the same conversation, don't reload
    if (currentConversationId === conversationId) {
      return;
    }

    try {
      // Keep previous messages visible - no loading state to prevent UI clearing
      setError(null);
      setCurrentConversationId(conversationId);

      const response = await fetch(`/api/conversations/${conversationId}/messages`);
      
      // Handle 404 gracefully - conversation might not exist yet
      if (response.status === 404) {
        setMessages([]);
        return;
      }
      
      if (!response.ok) {
        throw new Error(`Failed to load messages: ${response.status}`);
      }

      const data = await response.json();
      const loadedMessages = data.messages.map((msg: any) => ({
        ...msg,
        createdAt: new Date(msg.createdAt),
      }));
      
      // Update messages only after successful load - smooth replacement
      setMessages(loadedMessages);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load messages';
      setError(errorMessage);
      console.error('Error loading messages:', err);
      // Don't clear messages on error - keep previous conversation visible
    }
  }, [currentConversationId]);

  const addMessage = useCallback(async (message: Message): Promise<string> => {
    try {
      setError(null);
      
      // Optimistically add message to UI
      setMessages(prev => [...prev, message]);
      
      let actualConversationId = message.conversationId;
      
      // If this is a new conversation, create it first
      if (message.conversationId === 'new') {
        const createResponse = await fetch('/api/conversations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: 'New Chat',
            model: 'opera-auto'
          }),
        });
        
        if (!createResponse.ok) {
          throw new Error(`Failed to create conversation: ${createResponse.status}`);
        }
        
        const newConversation = await createResponse.json();
        actualConversationId = newConversation.id;
        
        // Update the message with the real conversation ID
        message.conversationId = actualConversationId;
        
        // Update the message in the UI with the real conversation ID
        setMessages(prev => 
          prev.map(msg => 
            msg.id === message.id 
              ? { ...msg, conversationId: actualConversationId }
              : msg
          )
        );
      }
      
      // NOTE: We don't save messages to the database here anymore
      // The streaming endpoint in useStreamingResponse handles saving both 
      // the user message and assistant response to the database
      // This function is now just for optimistic UI updates
      
      return actualConversationId;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to add message';
      setError(errorMessage);
      
      // Remove failed message from UI
      setMessages(prev => prev.filter(msg => msg.id !== message.id));
      
      console.error('Error adding message:', err);
      throw err;
    }
  }, []);

  const updateMessage = useCallback(async (messageId: string, updates: Partial<Message>) => {
    try {
      setError(null);
      
      const response = await fetch(`/api/messages/${messageId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      });

      if (!response.ok) {
        throw new Error(`Failed to update message: ${response.status}`);
      }

      const updatedMessage = await response.json();
      
      setMessages(prev => 
        prev.map(msg => 
          msg.id === messageId 
            ? { ...msg, ...updatedMessage, createdAt: new Date(updatedMessage.createdAt) }
            : msg
        )
      );
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update message';
      setError(errorMessage);
      console.error('Error updating message:', err);
    }
  }, []);

  const loadMoreMessages = useCallback(async (conversationId: string, before?: string) => {
    try {
      setIsLoading(true);
      setError(null);

      const url = new URL(`/api/conversations/${conversationId}/messages`, window.location.origin);
      url.searchParams.set('limit', '50');
      if (before) {
        url.searchParams.set('before', before);
      }

      const response = await fetch(url.toString());
      
      if (!response.ok) {
        throw new Error(`Failed to load more messages: ${response.status}`);
      }

      const data = await response.json();
      const loadedMessages = data.messages.map((msg: any) => ({
        ...msg,
        createdAt: new Date(msg.createdAt),
      }));
      
      setMessages(prev => [...loadedMessages, ...prev]);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load more messages';
      setError(errorMessage);
      console.error('Error loading more messages:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // UI-only methods (don't persist to database)
  const addMessageToUI = useCallback((message: Message) => {
    setMessages(prev => [...prev, message]);
  }, []);

  const removeMessageFromUI = useCallback((messageId: string) => {
    setMessages(prev => prev.filter(msg => msg.id !== messageId));
  }, []);

  return {
    messages,
    loadMessages,
    addMessage,
    updateMessage,
    loadMoreMessages,
    addMessageToUI,
    removeMessageFromUI,
    isLoading,
    error,
  };
}
