import { useEffect, useRef, useCallback, useState } from 'react';

interface UseMemoryExtractionOptions {
  conversationId: string;
  messageCount: number;
  enabled?: boolean;
  extractionFrequency?: 'low' | 'medium' | 'high';
  debounceMs?: number;
}

interface UseMemoryExtractionReturn {
  triggerExtraction: () => Promise<void>;
  isExtracting: boolean;
  lastExtractionTime: number | null;
}

/**
 * Hook for managing memory extraction with debouncing and race condition prevention
 * 
 * Features:
 * - Debounced extraction to prevent excessive API calls
 * - Message count threshold before triggering
 * - Configurable extraction frequency
 * - Race condition prevention via service-level locks
 */
export function useMemoryExtraction({
  conversationId,
  messageCount,
  enabled = true,
  extractionFrequency = 'medium',
  debounceMs = 5000
}: UseMemoryExtractionOptions): UseMemoryExtractionReturn {
  const isExtractingRef = useRef(false);
  const lastExtractionTimeRef = useRef<number | null>(null);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const messageCountRef = useRef(messageCount);

  // Determine extraction thresholds based on frequency
  const getExtractionThreshold = useCallback((frequency: string): number => {
    switch (frequency) {
      case 'low':
        return 10; // Extract every 10 messages
      case 'high':
        return 4;  // Extract every 4 messages
      case 'medium':
      default:
        return 6;  // Extract every 6 messages
    }
  }, []);

  // Check if enough time has passed since last extraction
  const shouldExtractByTime = useCallback((frequency: string): boolean => {
    if (!lastExtractionTimeRef.current) return true;
    
    const timeSinceLastExtraction = Date.now() - lastExtractionTimeRef.current;
    const minIntervalMs = frequency === 'high' ? 60000 :  // 1 minute
                         frequency === 'low' ? 300000 :   // 5 minutes
                         120000; // 2 minutes (medium)
    
    return timeSinceLastExtraction >= minIntervalMs;
  }, []);

  // Trigger extraction with debouncing
  const triggerExtraction = useCallback(async (): Promise<void> => {
    if (!enabled || !conversationId) {
      return;
    }

    // Clear existing debounce timeout
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    // Set new debounce timeout
    debounceTimeoutRef.current = setTimeout(async () => {
      try {
        isExtractingRef.current = true;
        
        // Call API endpoint instead of service directly
        const response = await fetch('/api/memory/extract', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ conversationId }),
        });
        
        if (!response.ok) {
          throw new Error(`Memory extraction failed: ${response.status}`);
        }
        
        lastExtractionTimeRef.current = Date.now();
        console.log(`[Memory] Extraction completed for conversation ${conversationId}`);
      } catch (error) {
        console.error(`[Memory] Extraction failed for conversation ${conversationId}:`, error);
      } finally {
        isExtractingRef.current = false;
      }
    }, debounceMs);
  }, [conversationId, enabled, debounceMs]);

  // Auto-trigger extraction based on message count and time
  useEffect(() => {
    if (!enabled || !conversationId) {
      return;
    }

    const threshold = getExtractionThreshold(extractionFrequency);
    const shouldExtractByCount = messageCount >= threshold && 
                                messageCount > messageCountRef.current;
    const shouldExtractByTimeCheck = shouldExtractByTime(extractionFrequency);

    if (shouldExtractByCount && shouldExtractByTimeCheck) {
      console.log(`[Memory] Auto-triggering extraction for conversation ${conversationId}`, {
        messageCount,
        threshold,
        timeSinceLastExtraction: lastExtractionTimeRef.current ? 
          Date.now() - lastExtractionTimeRef.current : null
      });
      
      triggerExtraction();
      messageCountRef.current = messageCount;
    }
  }, [
    messageCount,
    enabled,
    conversationId,
    extractionFrequency,
    getExtractionThreshold,
    shouldExtractByTime,
    triggerExtraction
  ]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, []);

  return {
    triggerExtraction,
    isExtracting: isExtractingRef.current,
    lastExtractionTime: lastExtractionTimeRef.current
  };
}

/**
 * Hook for manual memory extraction with loading state
 */
export function useManualMemoryExtraction(conversationId: string) {
  const isExtractingRef = useRef(false);

  const extractMemories = useCallback(async (): Promise<{ success: boolean; error?: string }> => {
    if (isExtractingRef.current) {
      return { success: false, error: 'Extraction already in progress' };
    }

    try {
      isExtractingRef.current = true;
      
      // Call API endpoint instead of service directly
      const response = await fetch('/api/memory/extract', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ conversationId }),
      });
      
      if (!response.ok) {
        throw new Error(`Memory extraction failed: ${response.status}`);
      }
      
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    } finally {
      isExtractingRef.current = false;
    }
  }, [conversationId]);

  return {
    extractMemories,
    isExtracting: isExtractingRef.current
  };
}

/**
 * Hook for monitoring memory extraction status
 */
export function useMemoryExtractionStatus(conversationId: string) {
  const [status, setStatus] = useState<'idle' | 'extracting' | 'completed' | 'error'>('idle');
  const [lastExtractionTime, setLastExtractionTime] = useState<number | null>(null);
  const [extractionCount, setExtractionCount] = useState(0);

  useEffect(() => {
    // This would typically connect to a WebSocket or polling mechanism
    // to get real-time extraction status updates
    // For now, we'll use a simple polling approach
    
    const pollStatus = async () => {
      try {
        // In a real implementation, this would check the database
        // for extraction status or use a real-time update mechanism
        // For now, we'll simulate status updates
        
        // Check if extraction is currently running
        const response = await fetch(`/api/memory/extraction-status/${conversationId}`);
        if (response.ok) {
          const data = await response.json();
          setStatus(data.status);
          if (data.lastExtractionTime) {
            setLastExtractionTime(data.lastExtractionTime);
          }
          if (data.extractionCount) {
            setExtractionCount(data.extractionCount);
          }
        }
      } catch (error) {
        console.error('Failed to poll extraction status:', error);
      }
    };

    // Poll every 5 seconds
    const interval = setInterval(pollStatus, 5000);
    
    // Initial poll
    pollStatus();

    return () => clearInterval(interval);
  }, [conversationId]);

  return {
    status,
    lastExtractionTime,
    extractionCount,
    isExtracting: status === 'extracting'
  };
}