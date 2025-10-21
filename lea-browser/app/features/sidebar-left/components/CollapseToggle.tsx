'use client';

import { CollapseToggleProps } from '../types';

export function CollapseToggle({ isCollapsed, onToggle, className = '' }: CollapseToggleProps) {
  return (
    <button
      onClick={onToggle}
      className={`absolute top-3 right-3 w-8 h-8 flex items-center justify-center text-text-secondary hover:text-text-hover hover:bg-text-primary hover:bg-opacity-5 rounded transition-colors ${className}`}
      title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
    >
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d={isCollapsed ? "M9 5l7 7-7 7" : "M15 19l-7-7 7-7"}
        />
      </svg>
    </button>
  );
}
