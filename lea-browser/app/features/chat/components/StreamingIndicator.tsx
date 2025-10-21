'use client';

import { StreamingIndicatorProps } from '../types';

export function StreamingIndicator({ isVisible, onStop }: StreamingIndicatorProps) {
  if (!isVisible) return null;

  return (
    <div className="flex items-center justify-between p-4 bg-surface border border-border rounded">
      <div className="flex items-center gap-3 text-text-secondary text-sm">
        <div className="flex items-center gap-1">
          <div className="w-1 h-1 bg-text-secondary rounded-full animate-pulse"></div>
          <div className="w-1 h-1 bg-text-secondary rounded-full animate-pulse delay-100"></div>
          <div className="w-1 h-1 bg-text-secondary rounded-full animate-pulse delay-200"></div>
        </div>
        <span className="font-medium">Processing</span>
      </div>
      
      {onStop && (
        <button
          onClick={onStop}
          className="bg-surface-hover border border-border-hover px-3 py-1.5 rounded text-text-hover text-xs hover:bg-border-hover transition-colors flex items-center gap-2"
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <rect x="6" y="6" width="12" height="12" strokeWidth={1.5} />
          </svg>
          Stop
        </button>
      )}
    </div>
  );
}
