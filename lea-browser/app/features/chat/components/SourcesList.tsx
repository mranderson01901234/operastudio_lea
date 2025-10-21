'use client';

import { useState } from 'react';

export interface Source {
  title: string;
  url: string;
  domain: string;
  favicon?: string;
}

interface SourcesListProps {
  sources: Source[];
}

export function SourcesList({ sources }: SourcesListProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!sources || sources.length === 0) {
    return null;
  }

  return (
    <div className="mt-3 pt-3 border-t border-[hsl(var(--border-secondary))]">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 text-sm text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--text-primary))] transition-colors w-full text-left"
      >
        <svg 
          className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`} 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
        <span className="font-medium">
          {sources.length} {sources.length === 1 ? 'Source' : 'Sources'}
        </span>
      </button>

      {isExpanded && (
        <div className="mt-2 space-y-2">
          {sources.map((source, index) => (
            <a
              key={index}
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 p-2 rounded-lg hover:bg-[hsl(var(--bg-secondary))] transition-colors group"
            >
              {/* Favicon or number */}
              <div className="flex-shrink-0 mt-0.5">
                {source.favicon ? (
                  <img 
                    src={source.favicon} 
                    alt="" 
                    className="w-4 h-4"
                    onError={(e) => {
                      // Hide image if it fails to load
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <span className="text-xs font-medium text-[hsl(var(--text-tertiary))] bg-[hsl(var(--bg-tertiary))] w-5 h-5 rounded flex items-center justify-center">
                    {index + 1}
                  </span>
                )}
              </div>

              {/* Source info */}
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-[hsl(var(--text-primary))] group-hover:text-[hsl(var(--brand-primary))] transition-colors truncate">
                  {source.title}
                </div>
                <div className="text-xs text-[hsl(var(--text-tertiary))] truncate mt-0.5">
                  {source.domain}
                </div>
              </div>

              {/* External link icon */}
              <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                <svg className="w-4 h-4 text-[hsl(var(--text-tertiary))]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

