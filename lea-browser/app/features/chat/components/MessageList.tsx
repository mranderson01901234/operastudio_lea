'use client';

import { useEffect, useRef, useState } from 'react';
import { MessageBubble } from './MessageBubble';
import { Message } from '../types';

interface MessageListProps {
  messages: Message[];
  isStreaming?: boolean;
  onCopy?: (content: string) => void;
  onLoadMore?: () => void;
  isLoadingMore?: boolean;
}

export function MessageList({ 
  messages, 
  isStreaming = false, 
  onCopy, 
  onLoadMore,
  isLoadingMore = false
}: MessageListProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const [shouldAutoScroll, setShouldAutoScroll] = useState(true);

  // Auto-scroll to bottom when new messages arrive or during streaming
  useEffect(() => {
    if (shouldAutoScroll && messagesEndRef.current) {
      // Use instant scroll during streaming for smoother experience
      // Use smooth scroll when not streaming for better UX
      messagesEndRef.current.scrollIntoView({ 
        behavior: isStreaming ? 'instant' : 'smooth' 
      });
    }
  }, [messages, shouldAutoScroll, isStreaming]);

  // Handle scroll events to detect if user scrolled up
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    const isAtBottom = scrollTop + clientHeight >= scrollHeight - 100;
    setShouldAutoScroll(isAtBottom);
    
    // Load more messages when scrolling to top
    if (scrollTop === 0 && onLoadMore && !isLoadingMore) {
      onLoadMore();
    }
  };

  // Show welcome message for new conversations
  if (messages.length === 0 && !isStreaming) {
      return (
        <div className="flex-1 overflow-y-auto p-6 bg-main-content">
          <div className="max-w-4xl mx-auto">
            <div className="text-center py-12">
              <h1 className="text-2xl font-semibold text-text-primary mb-2">
                Welcome to LEA
              </h1>
              <p className="text-text-secondary">
                Your Local Environment Assistant with persistent memory and superior RAG capabilities
              </p>
            </div>
          </div>
        </div>
      );
  }

  return (
    <div 
      ref={messagesContainerRef}
      className="flex-1 overflow-y-auto p-6 bg-main-content relative"
      onScroll={handleScroll}
    >
      <div className="max-w-4xl mx-auto space-y-4">
        {/* Messages - always visible, no loading overlays */}
        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            onCopy={onCopy}
          />
        ))}

        {/* Scroll anchor */}
        <div ref={messagesEndRef} />
      </div>
    </div>
  );
}
