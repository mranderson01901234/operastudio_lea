'use client';

import { useRef, useEffect } from 'react';
import { ConversationListProps, ConversationGroupData } from '../types';
import { ConversationGroup as ConversationGroupComponent } from './ConversationGroup';

export function ConversationList({
  conversations,
  currentConversationId,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
  isLoading = false,
  hasMore = false,
  onLoadMore
}: ConversationListProps) {
  const observerRef = useRef<HTMLDivElement>(null);

  // Intersection observer for infinite scroll
  useEffect(() => {
    if (!onLoadMore || !hasMore) return;

    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting) {
          onLoadMore();
        }
      },
      { threshold: 1.0 }
    );

    if (observerRef.current) {
      observer.observe(observerRef.current);
    }

    return () => observer.disconnect();
  }, [onLoadMore, hasMore]);

  // Group conversations by date
  const groupConversationsByDate = (conversations: any[]): ConversationGroupData[] => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const lastWeek = new Date(today);
    lastWeek.setDate(lastWeek.getDate() - 7);
    const lastMonth = new Date(today);
    lastMonth.setDate(lastMonth.getDate() - 30);

    const groups: ConversationGroupData[] = [];

    // Today
    const todayConversations = conversations.filter(c => 
      new Date(c.updatedAt) >= today
    );
    if (todayConversations.length > 0) {
      groups.push({ title: 'Today', conversations: todayConversations });
    }

    // Yesterday
    const yesterdayConversations = conversations.filter(c => {
      const date = new Date(c.updatedAt);
      return date >= yesterday && date < today;
    });
    if (yesterdayConversations.length > 0) {
      groups.push({ title: 'Yesterday', conversations: yesterdayConversations });
    }

    // Last 7 Days
    const lastWeekConversations = conversations.filter(c => {
      const date = new Date(c.updatedAt);
      return date >= lastWeek && date < yesterday;
    });
    if (lastWeekConversations.length > 0) {
      groups.push({ title: 'Last 7 Days', conversations: lastWeekConversations });
    }

    // Last 30 Days
    const lastMonthConversations = conversations.filter(c => {
      const date = new Date(c.updatedAt);
      return date >= lastMonth && date < lastWeek;
    });
    if (lastMonthConversations.length > 0) {
      groups.push({ title: 'Last 30 Days', conversations: lastMonthConversations });
    }

    // Older (grouped by month)
    const olderConversations = conversations.filter(c => 
      new Date(c.updatedAt) < lastMonth
    );
    if (olderConversations.length > 0) {
      // Group by month
      const monthGroups = olderConversations.reduce((acc, conv) => {
        const date = new Date(conv.updatedAt);
        const monthKey = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        
        if (!acc[monthKey]) {
          acc[monthKey] = [];
        }
        acc[monthKey].push(conv);
        return acc;
      }, {} as Record<string, any[]>);

      Object.entries(monthGroups).forEach(([month, convs]) => {
        groups.push({ title: month, conversations: convs });
      });
    }

    return groups;
  };

  const conversationGroups = groupConversationsByDate(conversations);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="py-3">
        {conversations.length === 0 && !isLoading ? (
          <div className="flex items-center justify-center p-6">
            <div className="text-center">
              <svg className="w-12 h-12 text-text-tertiary mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              <p className="text-text-secondary text-sm">No conversations yet</p>
              <p className="text-text-tertiary text-xs mt-1">Start a new chat to begin</p>
            </div>
          </div>
        ) : (
          conversationGroups.map((group) => (
            <ConversationGroupComponent
              key={`group-${group.title}-${group.conversations.length}`} // Use title + conversation count for uniqueness
              title={group.title}
              conversations={group.conversations}
              currentConversationId={currentConversationId}
              onSelectConversation={onSelectConversation}
              onRenameConversation={onRenameConversation}
              onDeleteConversation={onDeleteConversation}
            />
          ))
        )}
      </div>

      {/* Loading indicator - only show when loading MORE conversations (pagination) */}
      {isLoading && conversations.length > 0 && (
        <div className="flex justify-center py-4">
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-text-secondary border-t-text-hover" />
        </div>
      )}

      {/* Sentinel element for intersection observer */}
      {hasMore && <div ref={observerRef} className="h-4" />}
    </div>
  );
}
