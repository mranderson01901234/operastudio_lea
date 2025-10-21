'use client';

import { useState } from 'react';
import { ConversationItemProps } from '../types';
import { cn } from '@/app/shared/utils/cn';

export function ConversationItem({ conversation, isActive, onSelect, onRename, onDelete }: ConversationItemProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [newTitle, setNewTitle] = useState(conversation.title);
  const [showActions, setShowActions] = useState(false);

  const formatTimeAgo = (date: Date | string) => {
    const now = new Date();
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const diffInMinutes = Math.floor((now.getTime() - dateObj.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    if (diffInMinutes < 2880) return 'Yesterday';
    if (diffInMinutes < 10080) return `${Math.floor(diffInMinutes / 1440)}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const handleRename = async () => {
    if (newTitle.trim() && newTitle !== conversation.title) {
      try {
        await onRename(conversation.id, newTitle.trim());
      } catch (error) {
        console.error('Failed to rename conversation:', error);
        setNewTitle(conversation.title); // Reset on error
      }
    }
    setIsRenaming(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleRename();
    } else if (e.key === 'Escape') {
      setNewTitle(conversation.title);
      setIsRenaming(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Delete this conversation? This cannot be undone.')) {
      try {
        await onDelete(conversation.id);
      } catch (error) {
        console.error('Failed to delete conversation:', error);
      }
    }
  };

  return (
    <div
      className={cn(
        // Base styling
        "group relative px-3 py-2.5 rounded-lg cursor-pointer",
        "transition-all duration-200 ease-out",
        
        // Default state
        "bg-transparent border border-transparent",
        
        // Hover state - premium lift
        "hover:bg-[hsl(var(--interactive-hover))]",
        "hover:border-[hsl(var(--border-primary))]",
        "hover:shadow-premium-sm",
        
        // Active/Selected state - elegant highlight
        isActive && [
          "bg-[hsl(var(--interactive-selected))]",
          "border-l-2 border-l-[hsl(var(--border-active))] pl-2.5",
          "shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
        ]
      )}
      onClick={() => !isRenaming && onSelect(conversation.id)}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {isRenaming ? (
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onBlur={handleRename}
          onKeyDown={handleKeyDown}
          className="w-full bg-transparent text-[hsl(var(--text-primary))] text-sm font-normal border-none outline-none focus:outline-none"
          autoFocus
        />
      ) : (
        <>
          {/* Title */}
          <div className="text-[hsl(var(--text-primary))] text-sm font-normal mb-1.5 truncate tracking-tight">
            {conversation.title}
          </div>
          
          {/* Metadata */}
          <div className="flex items-center justify-between text-11">
            <span className="text-[hsl(var(--text-tertiary))]">{conversation.messageCount} messages</span>
            <span className="text-[hsl(var(--text-muted))]">{formatTimeAgo(conversation.updatedAt)}</span>
          </div>
          
          {/* Action buttons with premium blur backdrop */}
          {showActions && (
            <div className={cn(
              "absolute top-2 right-2 flex gap-1.5 p-1 rounded-md",
              "opacity-0 group-hover:opacity-100 transition-opacity",
              "bg-[hsl(var(--bg-secondary))] backdrop-blur-sm",
              "border border-[hsl(var(--border-primary))]",
              "shadow-premium-sm"
            )}>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsRenaming(true);
                }}
                className="p-1 rounded text-[hsl(var(--text-tertiary))] hover:text-[hsl(var(--text-primary))] hover:bg-[hsl(var(--interactive-hover))] transition-all duration-200"
                title="Rename"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete();
                }}
                className="p-1 rounded text-[hsl(var(--text-tertiary))] hover:text-[hsl(var(--accent-error))] hover:bg-[rgba(255,68,68,0.1)] transition-all duration-200"
                title="Delete"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
