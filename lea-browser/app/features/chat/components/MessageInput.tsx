'use client';

import { useState, useRef, useEffect } from 'react';
import { MessageInputProps } from '../types';
import { cn } from '@/app/shared/utils/cn';

export function MessageInput({ onSendMessage, isStreaming, disabled = false, onStop }: MessageInputProps) {
  const [message, setMessage] = useState('');
  const [isComposing, setIsComposing] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const maxLength = 4000;

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = '52px';
      const scrollHeight = textarea.scrollHeight;
      const newHeight = Math.min(scrollHeight, 200);
      textarea.style.height = `${newHeight}px`;
    }
  }, [message]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!message.trim() || isStreaming || disabled) return;
    
    const messageToSend = message.trim();
    setMessage('');
    
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = '52px';
    }
    
    try {
      await onSendMessage(messageToSend);
    } catch (error) {
      console.error('Failed to send message:', error);
      // Restore message on error
      setMessage(messageToSend);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !isComposing) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleAttachmentClick = () => {
    // Placeholder for future file upload functionality
    alert('File attachments coming soon!');
  };

  const isNearLimit = message.length > maxLength * 0.8;
  const canSend = message.trim().length > 0 && !isStreaming && !disabled;

  return (
    <div className="sticky bottom-0 border-t border-[hsl(var(--border-secondary))] p-4 bg-gradient-fade-up">
      <div className="max-w-3xl mx-auto">
        <form onSubmit={handleSubmit}>
          <div className={cn(
            "relative rounded-2xl",
            "bg-[hsl(var(--bg-secondary))]",
            "border border-[hsl(var(--border-primary))]",
            "shadow-premium",
            "transition-all duration-200",
            isFocused && [
              "border-[hsl(var(--border-active))]",
              "shadow-[0_4px_32px_rgba(0,0,0,0.6),0_0_0_4px_rgba(255,255,255,0.03)]"
            ]
          )}>
            {/* Textarea */}
            <textarea
              ref={textareaRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              onKeyDown={handleKeyDown}
              onCompositionStart={() => setIsComposing(true)}
              onCompositionEnd={() => setIsComposing(false)}
              placeholder="Message LEA..."
              disabled={disabled}
              maxLength={maxLength}
              className="w-full px-4 py-3.5 bg-transparent border-none outline-none resize-none text-sm text-[hsl(var(--text-primary))] leading-relaxed placeholder:text-[hsl(var(--text-muted))] max-h-[200px] overflow-y-auto disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ minHeight: '52px' }}
            />
            
            {/* Bottom bar */}
            <div className="flex items-center justify-between px-4 py-2.5 border-t border-[hsl(var(--border-secondary))]">
              {/* Left controls */}
              <div className="flex items-center gap-2">
                <button 
                  type="button"
                  onClick={handleAttachmentClick}
                  className={cn(
                    "p-1.5 rounded-lg transition-all duration-200",
                    "text-[hsl(var(--text-tertiary))]",
                    "hover:text-[hsl(var(--text-primary))]",
                    "hover:bg-[hsl(var(--interactive-hover))]"
                  )}
                  title="Attach file (coming soon)"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                  </svg>
                </button>
                
                {/* Character counter */}
                {isNearLimit && (
                  <span className="text-11 text-[hsl(var(--text-muted))]">
                    {message.length} / {maxLength}
                  </span>
                )}
              </div>
              
              {/* Send button */}
              <button
                type="submit"
                disabled={!canSend}
                className={cn(
                  "px-4 py-2 rounded-lg text-12 font-medium transition-all duration-200",
                  "flex items-center gap-2",
                  canSend ? [
                    "bg-[hsl(var(--accent-primary))] text-[hsl(var(--bg-primary))]",
                    "hover:bg-[hsl(var(--accent-secondary))]",
                    "shadow-[0_2px_12px_rgba(255,255,255,0.15)]",
                    "hover:shadow-[0_4px_16px_rgba(255,255,255,0.25)]"
                  ] : [
                    "bg-[hsl(var(--bg-tertiary))] text-[hsl(var(--text-disabled))]",
                    "cursor-not-allowed"
                  ]
                )}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
                {isStreaming ? 'Sending...' : 'Send'}
              </button>
            </div>
          </div>
        </form>
        
        {/* Hint text */}
        <p className="mt-2 text-center text-11 text-[hsl(var(--text-muted))]">
          Press <kbd className="px-1.5 py-0.5 rounded bg-[hsl(var(--bg-tertiary))] border border-[hsl(var(--border-primary))] text-[hsl(var(--text-tertiary))]">Enter</kbd> to send, 
          <kbd className="ml-1 px-1.5 py-0.5 rounded bg-[hsl(var(--bg-tertiary))] border border-[hsl(var(--border-primary))] text-[hsl(var(--text-tertiary))]">Shift+Enter</kbd> for new line
        </p>
      </div>
    </div>
  );
}
