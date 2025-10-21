'use client';

import { MemoryListProps } from '../types';
import { MemoryCard } from './MemoryCard';

export function MemoryList({ 
  memories, 
  onEdit, 
  onDelete, 
  onViewSource, 
  loading = false, 
  error = null,
  onLoadMore,
  hasMore = false
}: MemoryListProps) {
  if (loading && memories.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-text-secondary border-t-text-hover mx-auto mb-4" />
          <p className="text-text-secondary text-sm">Loading memories...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <svg className="w-8 h-8 text-red-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <p className="text-text-secondary text-sm mb-2">Failed to load memories</p>
          <p className="text-text-muted text-xs">{error}</p>
        </div>
      </div>
    );
  }

  if (memories.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <svg className="w-12 h-12 text-text-muted mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          <h3 className="text-text-hover text-lg font-medium mb-2">No memories yet</h3>
          <p className="text-text-secondary text-sm mb-4">
            Memories will appear here as you have conversations with LEA.
          </p>
          <p className="text-text-muted text-xs">
            LEA automatically extracts important information like decisions, preferences, and key topics from your chats.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Memories List */}
      {memories.map((memory) => (
        <MemoryCard
          key={memory.id}
          memory={memory}
          onEdit={onEdit}
          onDelete={onDelete}
          onViewSource={onViewSource}
        />
      ))}

      {/* Load More Button */}
      {hasMore && onLoadMore && (
        <div className="flex justify-center pt-4">
          <button
            onClick={onLoadMore}
            disabled={loading}
            className="px-4 py-2 bg-surface-hover border border-border-hover rounded text-text-hover text-sm hover:bg-border-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-text-secondary border-t-text-hover" />
                Loading more...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 9l-7 7-7-7" />
                </svg>
                Load more memories
              </>
            )}
          </button>
        </div>
      )}

      {/* Loading indicator for additional content */}
      {loading && memories.length > 0 && (
        <div className="flex justify-center py-4">
          <div className="flex items-center gap-2 text-text-secondary text-sm">
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-text-secondary border-t-text-hover" />
            <span>Loading...</span>
          </div>
        </div>
      )}
    </div>
  );
}
