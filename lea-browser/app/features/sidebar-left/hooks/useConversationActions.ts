'use client';

import { useCallback } from 'react';
import { UseConversationActionsReturn } from '../types';

export function useConversationActions(): UseConversationActionsReturn {
  const renameConversation = useCallback(async (id: string, newTitle: string) => {
    try {
      const response = await fetch(`/api/conversations/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: newTitle }),
      });

      if (!response.ok) {
        throw new Error(`Failed to rename conversation: ${response.status}`);
      }

      return await response.json();
    } catch (err) {
      console.error('Error renaming conversation:', err);
      throw err;
    }
  }, []);

  const deleteConversation = useCallback(async (id: string) => {
    try {
      const response = await fetch(`/api/conversations/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error(`Failed to delete conversation: ${response.status}`);
      }

      return await response.json();
    } catch (err) {
      console.error('Error deleting conversation:', err);
      throw err;
    }
  }, []);

  const archiveConversation = useCallback(async (id: string) => {
    try {
      const response = await fetch(`/api/conversations/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ archived: true }),
      });

      if (!response.ok) {
        throw new Error(`Failed to archive conversation: ${response.status}`);
      }

      return await response.json();
    } catch (err) {
      console.error('Error archiving conversation:', err);
      throw err;
    }
  }, []);

  return {
    renameConversation,
    deleteConversation,
    archiveConversation,
  };
}
