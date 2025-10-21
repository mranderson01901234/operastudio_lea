'use client';

import { NewChatButtonProps } from '../types';

export function NewChatButton({ onNewChat, className = '' }: NewChatButtonProps) {
  return (
    <div className={`px-3 ${className}`}>
      <button
        onClick={onNewChat}
        className="w-full h-11 bg-secondary border border-border rounded flex items-center gap-3 px-4 hover:bg-secondary/80 hover:border-border transition-colors"
      >
        <svg className="w-4 h-4 text-text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
        </svg>
        <span className="text-text-primary text-sm font-medium">New Chat</span>
      </button>
    </div>
  );
}
