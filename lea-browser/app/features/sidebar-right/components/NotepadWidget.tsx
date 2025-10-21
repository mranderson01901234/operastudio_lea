'use client';

import { useState, useRef, useEffect } from 'react';
import { NotepadWidgetProps } from '../types';

export function NotepadWidget({ content, onContentChange, onSave, isLoading = false }: NotepadWidgetProps) {
  const [localContent, setLocalContent] = useState(content);
  const [isEditing, setIsEditing] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout>();

  // Update local content when prop changes
  useEffect(() => {
    setLocalContent(content);
  }, [content]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [localContent]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setLocalContent(newContent);
    onContentChange(newContent);
    setIsEditing(true);

    // Clear existing timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    // Set new timeout for auto-save
    saveTimeoutRef.current = setTimeout(() => {
      handleSave();
    }, 2000);
  };

  const handleSave = async () => {
    if (localContent !== content) {
      await onSave();
      setIsEditing(false);
      setShowSaved(true);
      setTimeout(() => setShowSaved(false), 2000);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      textareaRef.current?.blur();
    }
  };

  const handleFocus = () => {
    setIsEditing(true);
  };

  const handleBlur = () => {
    handleSave();
  };

  return (
    <div className="p-4 border-b border-border">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-text-secondary text-sm font-medium">Quick Notes</h3>
        <div className="flex items-center gap-2">
          {isEditing && (
            <div className="text-text-secondary text-xs flex items-center gap-1">
              <div className="w-1 h-1 bg-text-secondary rounded-full animate-pulse"></div>
              Editing
            </div>
          )}
          {showSaved && (
            <div className="text-text-hover text-xs flex items-center gap-1">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" />
              </svg>
              Saved
            </div>
          )}
          {isLoading && (
            <div className="text-text-secondary text-xs flex items-center gap-1">
              <svg className="w-3 h-3 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Saving
            </div>
          )}
        </div>
      </div>

      <div className="relative">
        <textarea
          ref={textareaRef}
          value={localContent}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder="Jot down quick thoughts..."
          disabled={isLoading}
          className="w-full bg-surface border border-border-hover rounded-lg p-3 text-text-hover placeholder-text-muted text-sm resize-none focus:border-text-primary focus:border-opacity-20 focus:outline-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ minHeight: '80px', maxHeight: '200px' }}
        />
        
        {/* Character count */}
        {localContent.length > 0 && (
          <div className="absolute bottom-2 right-3 text-text-secondary text-xs">
            {localContent.length}
          </div>
        )}
      </div>

      {/* Footer info */}
      <div className="mt-2 text-text-muted text-xs">
        Auto-saved • Press <kbd className="px-1 py-0.5 bg-surface-hover border border-border-hover rounded text-text-secondary">Esc</kbd> to finish
      </div>
    </div>
  );
}
