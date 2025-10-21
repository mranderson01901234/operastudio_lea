'use client';

import { useState } from 'react';
import { MarkdownRenderer } from './MarkdownRenderer';
import { MessageBubbleProps } from '../types';
import { SourcesList } from './SourcesList';
import { cn } from '@/app/shared/utils/cn';

export function MessageBubble({ message, isStreaming = false, onCopy }: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';
  const isTyping = message.metadata?.isTyping || (message.content === '' && message.role === 'assistant');

  const handleCopy = async () => {
    if (!onCopy) return;
    
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      onCopy(message.content);
    } catch (err) {
      console.error('Failed to copy message:', err);
    }
  };

  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const messageDate = new Date(date);
    const diffInHours = (now.getTime() - messageDate.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return messageDate.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    } else if (diffInHours < 48) {
      return `Yesterday ${messageDate.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      })}`;
    } else {
      return messageDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    }
  };

  return (
    <div className={cn(
      "flex mb-4 animate-fade-in-up",
      isUser ? 'justify-end' : 'justify-start'
    )}>
      <div className={cn(
        "group relative",
        isUser ? 'max-w-[70%]' : 'max-w-[80%]'
      )}>
        {/* Message Content */}
        <div className={cn(
          "px-4 py-3 rounded-2xl transition-all duration-200",
          isUser ? [
            "user-bubble-glass",
            "text-[hsl(var(--text-primary))]"
          ] : [
            "bg-[hsl(var(--bg-chat-bubble))]",
            "border border-[hsl(var(--border-secondary))]",
            "shadow-premium-md",
            "text-[hsl(var(--text-primary))]"
          ],
          isStreaming && "opacity-70"
        )}>
          {isUser ? (
            <div className="whitespace-pre-wrap leading-relaxed">
              {message.content}
            </div>
          ) : isTyping ? (
            <div className="flex items-center gap-2 py-2">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-[hsl(var(--text-tertiary))] rounded-full animate-pulse"></div>
                <div className="w-2 h-2 bg-[hsl(var(--text-tertiary))] rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                <div className="w-2 h-2 bg-[hsl(var(--text-tertiary))] rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
              </div>
            </div>
          ) : (
            <>
              <MarkdownRenderer content={message.content} />
              
              {/* Web Search Sources */}
              {message.metadata?.webSearch?.sources && (
                <SourcesList sources={message.metadata.webSearch.sources} />
              )}
            </>
          )}
        </div>

        {/* Timestamp */}
        <div className="text-11 text-[hsl(var(--text-muted))] mt-1.5 px-1">
          {formatTimestamp(message.createdAt)}
        </div>

        {/* Copy Button (User messages only) */}
        {isUser && onCopy && (
          <button
            onClick={handleCopy}
            className={cn(
              "absolute -top-2 -right-2",
              "opacity-0 group-hover:opacity-100",
              "transition-all duration-200",
              "bg-[hsl(var(--bg-secondary))] backdrop-blur-sm",
              "border border-[hsl(var(--border-primary))]",
              "rounded-md p-1.5",
              "hover:bg-[hsl(var(--bg-tertiary))]",
              "shadow-premium-sm"
            )}
            title={copied ? 'Copied!' : 'Copy message'}
          >
            {copied ? (
              <svg
                className="w-3.5 h-3.5 text-[hsl(var(--accent-success))]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            ) : (
              <svg
                className="w-3.5 h-3.5 text-[hsl(var(--text-tertiary))]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            )}
          </button>
        )}

        {/* Streaming indicator */}
        {isStreaming && !isUser && (
          <div className="absolute -bottom-1 -right-1">
            <div className="w-2 h-2 bg-[hsl(var(--accent-primary))] rounded-full animate-pulse shadow-glow-subtle" />
          </div>
        )}
      </div>
    </div>
  );
}
