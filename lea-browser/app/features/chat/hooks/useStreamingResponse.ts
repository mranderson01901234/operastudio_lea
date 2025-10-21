'use client';

import { useState, useCallback, useRef } from 'react';
import { StreamingState } from '../types';

export function useStreamingResponse() {
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentMessage, setCurrentMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const stopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    setCurrentMessage('');
  }, []);

  const startStreaming = useCallback(async (
    conversationId: string,
    message: string,
    onToken?: (token: string) => void,
    onComplete?: (fullMessage: string) => void,
    onError?: (error: string) => void
  ) => {
    try {
      setIsStreaming(true);
      setError(null);
      setCurrentMessage('');
      
      // Create abort controller for cancellation
      abortControllerRef.current = new AbortController();
      
      const response = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      if (!response.body) {
        throw new Error('No response body');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullMessage = '';
      let buffer = ''; // Buffer for incomplete lines

      try {
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) break;
          
          // Decode chunk and add to buffer
          const chunk = decoder.decode(value, { stream: true });
          buffer += chunk;
          
          // Split by newlines but keep the last incomplete line in buffer
          const lines = buffer.split('\n');
          buffer = lines.pop() || ''; // Keep last incomplete line in buffer
          
          for (const line of lines) {
            const trimmedLine = line.trim();
            
            if (!trimmedLine) continue; // Skip empty lines
            
            if (trimmedLine.startsWith('data: ')) {
              const data = trimmedLine.slice(6).trim();
              
              if (data === '[DONE]') {
                setIsStreaming(false);
                onComplete?.(fullMessage);
                return;
              }
              
              if (!data) continue; // Skip empty data
              
              // Skip empty objects explicitly before parsing
              const trimmedData = data.trim();
              if (trimmedData === '{}' || trimmedData === '') {
                continue; // Skip empty objects and empty strings
              }
              
              try {
                const parsed = JSON.parse(data);
                
                // Handle token from server
                if (parsed.token) {
                  const token = parsed.token;
                  fullMessage += token;
                  setCurrentMessage(fullMessage);
                  onToken?.(token);
                } else if (parsed.error) {
                  throw new Error(parsed.error);
                } else if (Object.keys(parsed).length === 0) {
                  // Empty object - likely a heartbeat or non-text event, skip silently
                  continue;
                } else {
                  // Unknown format but not an error - log for debugging but continue
                  console.debug('[SSE Parser] Received non-token event:', parsed);
                }
              } catch (parseError) {
                // Log parsing errors for debugging (but don't break the stream)
                console.warn('[SSE Parser] Skipping unparseable chunk:', {
                  data: data.substring(0, 50),
                  error: parseError instanceof Error ? parseError.message : 'Unknown error'
                });
                // Don't throw - continue processing other chunks
              }
            }
          }
        }
        
        // Stream ended without [DONE] signal
        setIsStreaming(false);
        if (fullMessage) {
          onComplete?.(fullMessage);
        }
      } finally {
        reader.releaseLock();
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        // Stream was cancelled, don't treat as error
        return;
      }
      
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      setIsStreaming(false);
      onError?.(errorMessage);
    } finally {
      abortControllerRef.current = null;
    }
  }, []);

  return {
    isStreaming,
    currentMessage,
    error,
    stopStreaming,
    startStreaming,
    setIsStreaming, // Expose for desktop tool execution
  };
}
