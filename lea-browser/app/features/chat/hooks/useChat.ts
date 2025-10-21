'use client';

import { useState, useCallback, useEffect } from 'react';
import { useChatHistory } from './useChatHistory';
import { useStreamingResponse } from './useStreamingResponse';
import { ChatState, Message } from '../types';
import { useMemoryExtraction } from '../../memory/hooks/useMemoryExtraction';
import { desktopConnection } from '../../../lib/services/desktop-connection';
import { detectToolIntent } from '../../../lib/services/desktop-tool-detector';

export function useChat(conversationId: string, onConversationCreated?: (id: string) => void): ChatState {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const chatHistory = useChatHistory();
  const streaming = useStreamingResponse();
  const [actualConversationId, setActualConversationId] = useState<string>(conversationId);
  
  const memoryExtraction = useMemoryExtraction({
    conversationId: actualConversationId,
    messageCount: chatHistory.messages.length,
    enabled: true,
    extractionFrequency: 'medium'
  });

  // Initialize desktop connection
  useEffect(() => {
    desktopConnection.autoConnect().catch(err => {
      console.log('[useChat] Desktop auto-connect failed:', err);
    });
  }, []);

  // Update actualConversationId when prop changes (e.g., navigating to a different conversation)
  useEffect(() => {
    setActualConversationId(conversationId);
  }, [conversationId]);

  // Load messages when conversation changes
  useEffect(() => {
    if (conversationId && conversationId !== 'new') {
      chatHistory.loadMessages(conversationId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  const sendMessage = useCallback(async (content: string) => {
    try {
      setError(null);
      setIsLoading(true);

      // Create user message
      const userMessage: Message = {
        id: `temp-${Math.random().toString(36).substr(2, 9)}`,
        conversationId,
        role: 'user',
        content,
        createdAt: new Date(),
      };

      // Add user message immediately (optimistic UI)
      // This returns the actual conversation ID (creates conversation if needed)
      const newConversationId = await chatHistory.addMessage(userMessage);

      // If a new conversation was created, update local state and notify parent
      if (conversationId === 'new' && newConversationId !== 'new') {
        setActualConversationId(newConversationId);
        onConversationCreated?.(newConversationId);
      }

      // Check if this message should use desktop tools
      const toolIntent = detectToolIntent(content);
      const desktopStatus = desktopConnection.getStatus();

      // If desktop tool is needed AND desktop is connected, route to desktop
      if (toolIntent.usesDesktop && desktopStatus.ready) {
        console.log('[useChat] Routing to desktop tool:', toolIntent.tool);
        
        // Show streaming indicator (dots) while desktop processes
        streaming.setIsStreaming(true);
        
        try {
          // Execute via desktop with message (let desktop's LLM parse it)
          const result = await desktopConnection.executeWithIntent(content);
          
          // Format the result nicely
          let responseText = '';
          if (result.success && result.data) {
            if (result.data.message) {
              responseText = result.data.message;
            } else if (result.data.items) {
              // Directory listing - format like terminal output
              responseText = `\`\`\`\n$ ls -la\n`;
              result.data.items.forEach((item: any) => {
                const type = item.type === 'directory' ? 'd' : '-';
                const permissions = 'rwxr-xr-x'; // Default permissions
                const links = '1';
                const owner = 'daniel';
                const group = 'daniel';
                const size = item.size || '0';
                const date = new Date(item.modified).toLocaleDateString('en-US', { 
                  month: 'short', 
                  day: '2-digit', 
                  hour: '2-digit', 
                  minute: '2-digit' 
                }).replace(',', '');
                const name = item.name || '';
                responseText += `${type}${permissions} ${links} ${owner} ${group} ${size} ${date} ${name}\n`;
              });
              responseText += '```';
            } else if (result.data.content) {
              // File read
              responseText = `File: ${result.data.path}\n\nSize: ${result.data.size} bytes\n\n\`\`\`\n${result.data.content.slice(0, 1000)}\n\`\`\``;
              if (result.data.content.length > 1000) {
                responseText += `\n\n... (showing first 1000 characters)`;
              }
            } else if (result.data.command && result.data.stdout !== undefined) {
              // Command execution result - format like terminal output
              const workingDir = result.data.workingDirectory || '~/Desktop/Opera_LEA/lea-desktop';
              const shortDir = workingDir.replace('/home/daniel', '~');
              responseText = `<div class="terminal-output"><pre class="font-mono text-sm whitespace-pre-wrap">daniel@daniel-HP-Pavilion-Gaming-Laptop-15-ec0xxx:${shortDir}$ ${result.data.command}\n`;
              
              if (result.data.exitCode === 0) {
                if (result.data.stdout) {
                  responseText += result.data.stdout;
                } else {
                  responseText += '';
                }
              } else {
                if (result.data.stderr) {
                  responseText += result.data.stderr;
                }
                if (result.data.stdout) {
                  responseText += result.data.stdout;
                }
              }
              responseText += '</pre></div>';
            } else if (result.data.platform) {
              // System info
              responseText = `**System Information**\n\n`;
              responseText += `**Platform:** ${result.data.platform} ${result.data.arch}\n`;
              responseText += `**OS:** ${result.data.os?.distro || result.data.os?.platform || 'Unknown'}\n`;
              if (result.data.cpu) {
                responseText += `**CPU:** ${result.data.cpu.manufacturer} ${result.data.cpu.model} (${result.data.cpu.cores} cores)\n`;
                responseText += `**Speed:** ${result.data.cpu.speed}GHz\n`;
              }
              if (result.data.memory) {
                const totalGB = (result.data.memory.total / 1024 / 1024 / 1024).toFixed(1);
                const freeGB = (result.data.memory.free / 1024 / 1024 / 1024).toFixed(1);
                const usedGB = ((result.data.memory.total - result.data.memory.free) / 1024 / 1024 / 1024).toFixed(1);
                responseText += `**Memory:** ${usedGB}GB used / ${totalGB}GB total (${freeGB}GB free)\n`;
              }
            } else if (result.data.results && Array.isArray(result.data.results)) {
              // File search results (search_files or grep_files)
              if (result.data.pattern) {
                // Check if it's grep results (has 'content' and 'line' fields)
                const isGrepResults = result.data.results.length > 0 && result.data.results[0].line !== undefined;
                
                if (isGrepResults) {
                  // Grep results
                  responseText = `<div class="terminal-output"><pre class="font-mono text-sm whitespace-pre-wrap">`;
                  responseText += `Searching for "${result.data.pattern}" in ${result.data.directory || '.'}\n`;
                  responseText += `Found ${result.data.count} match${result.data.count !== 1 ? 'es' : ''}\n\n`;
                  
                  if (result.data.count === 0) {
                    responseText += `No matches found.`;
                  } else {
                    let currentFile = '';
                    result.data.results.forEach((match: any) => {
                      if (match.file !== currentFile) {
                        if (currentFile) responseText += '\n';
                        responseText += `${match.file}:\n`;
                        currentFile = match.file;
                      }
                      responseText += `  ${match.line}: ${match.content}\n`;
                    });
                    
                    if (result.data.truncated) {
                      responseText += `\n... (showing first ${result.data.count} results)`;
                    }
                  }
                  responseText += `</pre></div>`;
                } else {
                  // File search results
                  responseText = `<div class="terminal-output"><pre class="font-mono text-sm whitespace-pre-wrap">`;
                  responseText += `Searching for files matching "${result.data.pattern}" in ${result.data.directory || '.'}\n`;
                  responseText += `Found ${result.data.count} file${result.data.count !== 1 ? 's' : ''}\n\n`;
                  
                  if (result.data.count === 0) {
                    responseText += `No files found matching "${result.data.pattern}".`;
                  } else {
                    result.data.results.forEach((file: any) => {
                      const type = file.type === 'directory' ? 'd' : 'f';
                      const size = file.size ? `${(file.size / 1024).toFixed(1)}KB` : '';
                      const date = new Date(file.modified).toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: '2-digit'
                      });
                      responseText += `[${type}] ${file.path} ${size ? `(${size})` : ''} - ${date}\n`;
                    });
                  }
                  responseText += `</pre></div>`;
                }
              } else {
                responseText = JSON.stringify(result.data, null, 2);
              }
            } else {
              responseText = JSON.stringify(result.data, null, 2);
            }
            
            // No footer - keep it clean like a terminal
          } else {
            responseText = `Desktop tool execution failed: ${result.error || 'Unknown error'}`;
          }

          // Create assistant message with desktop result
          const assistantMessage: Message = {
            id: `temp-assistant-${Math.random().toString(36).substr(2, 9)}`,
            conversationId: newConversationId,
            role: 'assistant',
            content: responseText,
            createdAt: new Date(),
          };

          await chatHistory.addMessage(assistantMessage);
          
          // Stop streaming indicator
          streaming.setIsStreaming(false);
        } catch (desktopError) {
          console.error('[useChat] Desktop execution failed:', desktopError);
          
          // Stop streaming indicator
          streaming.setIsStreaming(false);
          
          // Fall back to streaming API
          throw desktopError;
        }
      } else {
        // Normal flow: use streaming API (GPT/Claude)
        if (toolIntent.usesDesktop && !desktopStatus.ready) {
          console.log('[useChat] Desktop tool needed but not connected, using GPT instead');
        }
        
        await streaming.startStreaming(
          newConversationId,
          content,
          undefined, // onToken - we don't need individual tokens
          async (fullMessage) => {
            // Create assistant message when streaming completes
            const assistantMessage: Message = {
              id: `temp-assistant-${Math.random().toString(36).substr(2, 9)}`,
              conversationId: newConversationId,
              role: 'assistant',
              content: fullMessage,
              createdAt: new Date(),
            };

            await chatHistory.addMessage(assistantMessage);

            // Trigger memory extraction after conversation completes
            try {
              if (newConversationId !== 'new') {
                await memoryExtraction.triggerExtraction();
              }
            } catch (memoryError) {
              console.warn('Memory extraction failed:', memoryError);
              // Don't throw - memory extraction failure shouldn't break chat
            }
          },
          (error) => {
            setError(error);
          }
        );
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to send message';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  const stopGeneration = useCallback(() => {
    streaming.stopStreaming();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadMoreMessages = useCallback(async () => {
    if (chatHistory.messages.length === 0) return;
    
    const oldestMessage = chatHistory.messages[0];
    if (!oldestMessage) return;
    
    await chatHistory.loadMoreMessages(conversationId, oldestMessage.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  const retryLastMessage = useCallback(async () => {
    const lastUserMessage = chatHistory.messages
      .slice()
      .reverse()
      .find(msg => msg.role === 'user');
    
    if (lastUserMessage) {
      // Remove the last assistant message if it exists
      const lastAssistantIndex = chatHistory.messages.findIndex(
        (msg, index) => index > chatHistory.messages.indexOf(lastUserMessage) && msg.role === 'assistant'
      );
      
      if (lastAssistantIndex !== -1) {
        // Note: This would require adding a setMessages method to useChatHistory
        // For now, we'll just retry without removing the assistant message
        console.warn('Retry functionality requires setMessages method in useChatHistory');
      }
      
      // Retry sending the message
      await sendMessage(lastUserMessage.content);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sendMessage]);

  // Combine streaming message with regular messages
  const allMessages = streaming.isStreaming
    ? [
        ...chatHistory.messages,
        {
          id: 'streaming',
          conversationId,
          role: 'assistant' as const,
          content: streaming.currentMessage, // Empty string shows typing indicator
          createdAt: new Date(),
          metadata: { isTyping: !streaming.currentMessage } // Typing if no content yet
        }
      ]
    : chatHistory.messages;

  return {
    conversationId,
    messages: allMessages,
    isStreaming: streaming.isStreaming,
    isLoading: isLoading || chatHistory.isLoading,
    error: error || chatHistory.error || streaming.error,
    sendMessage,
    stopGeneration,
    loadMoreMessages,
    retryLastMessage,
  };
}
