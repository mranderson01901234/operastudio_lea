'use client';

import { useState } from 'react';
import { SearchBarProps } from '../types';
import { cn } from '@/app/shared/utils/cn';

export function SearchBar({ query, onQueryChange, placeholder = "Search conversations...", className = '' }: SearchBarProps) {
  const [isFocused, setIsFocused] = useState(false);
  
  return (
    <div className={cn("p-3 border-b border-[hsl(var(--border-secondary))]", className)}>
      <div className={cn(
        "relative rounded-lg",
        "bg-[hsl(var(--bg-secondary))]",
        "border border-[hsl(var(--border-primary))]",
        "transition-all duration-200",
        isFocused && [
          "border-[hsl(var(--border-active))]",
          "shadow-[0_0_0_3px_rgba(255,255,255,0.03)]"
        ]
      )}>
        {/* Search icon */}
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[hsl(var(--text-muted))]"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        
        {/* Input */}
        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          className={cn(
            "w-full pl-10 pr-3 py-2",
            "bg-transparent border-none outline-none",
            "text-13 text-[hsl(var(--text-primary))]",
            "placeholder:text-[hsl(var(--text-muted))]"
          )}
        />
        
        {/* Clear button */}
        {query && (
          <button
            onClick={() => onQueryChange('')}
            className={cn(
              "absolute right-3 top-1/2 -translate-y-1/2",
              "p-1 rounded hover:bg-[hsl(var(--interactive-hover))]",
              "transition-colors"
            )}
          >
            <svg className="w-3.5 h-3.5 text-[hsl(var(--text-tertiary))]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
