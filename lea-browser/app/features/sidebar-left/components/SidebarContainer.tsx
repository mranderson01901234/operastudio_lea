'use client';

import { useState, useEffect } from 'react';
import { SidebarContainerProps } from '../types';
import { NewChatButton } from './NewChatButton';
import { SearchBar } from './SearchBar';
import { ConversationList } from './ConversationList';
import { ModelSelector } from './ModelSelector';
import { CollapseToggle } from './CollapseToggle';
import { useConversations } from '../hooks/useConversations';
import { useModelSelection } from '../hooks/useModelSelection';

export function SidebarContainer({ 
  currentConversationId, 
  onSelectConversation, 
  className = '' 
}: SidebarContainerProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Use the actual hooks
  const conversationsHook = useConversations();
  const modelSelection = useModelSelection();

  // Load collapsed state from localStorage after hydration
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('lea_sidebar_left_collapsed');
      if (saved !== null) {
        setIsCollapsed(JSON.parse(saved));
      }
    }
  }, []);

  // Save collapsed state to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('lea_sidebar_left_collapsed', JSON.stringify(isCollapsed));
    }
  }, [isCollapsed]);

  const handleNewChat = async () => {
    try {
      const newConversation = await conversationsHook.createConversation('New Chat', modelSelection.selectedModel);
      onSelectConversation(newConversation.id);
    } catch (error) {
      console.error('Failed to create new conversation:', error);
    }
  };

  const handleRenameConversation = async (id: string, newTitle: string) => {
    try {
      await conversationsHook.updateConversation(id, { title: newTitle });
    } catch (error) {
      console.error('Failed to rename conversation:', error);
    }
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      await conversationsHook.deleteConversation(id);
      // If we're deleting the current conversation, navigate to a new one
      if (currentConversationId === id) {
        onSelectConversation('new');
      }
    } catch (error) {
      console.error('Failed to delete conversation:', error);
    }
  };

  const handleSelectModel = (modelId: string) => {
    modelSelection.selectModel(modelId);
  };

  // Filter conversations based on search query
  const filteredConversations = conversationsHook.conversations.filter(conv =>
    conv.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isCollapsed) {
        return (
          <aside className={`flex flex-col h-full w-15 bg-surface border-r border-border transition-all duration-300 ease-in-out ${className}`}>
        {/* Collapsed Header */}
        <div className="flex-shrink-0 p-3 relative">
          <button
            onClick={handleNewChat}
            className="w-full h-11 bg-secondary border border-border rounded flex items-center justify-center hover:bg-secondary/80 transition-colors"
            title="New Chat"
          >
            <svg className="w-4 h-4 text-text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
            </svg>
          </button>
          <CollapseToggle isCollapsed={isCollapsed} onToggle={() => setIsCollapsed(false)} />
        </div>

        {/* Collapsed Conversations Count */}
            <div className="flex-1 flex items-center justify-center">
              <div className="text-text-secondary text-xs font-medium">
                {conversationsHook.conversations.length}
              </div>
            </div>

        {/* Collapsed Model Selector */}
        <div className="flex-shrink-0 p-3">
          <div className="w-full h-11 bg-card border border-border rounded flex items-center justify-center">
            <svg className="w-4 h-4 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
        </div>
      </aside>
    );
  }

      return (
          <aside className={`flex flex-col h-full w-64 bg-surface border-r border-border transition-all duration-300 ease-in-out ${className}`}>
      {/* Top Section - Fixed */}
      <div className="flex-shrink-0 relative">
        <NewChatButton onNewChat={handleNewChat} className="pt-3" />
        <SearchBar 
          query={searchQuery} 
          onQueryChange={setSearchQuery}
          className="border-b border-border"
        />
        <CollapseToggle isCollapsed={isCollapsed} onToggle={() => setIsCollapsed(true)} />
      </div>
      
      {/* Middle Section - Scrollable */}
      <ConversationList
        conversations={filteredConversations}
        currentConversationId={currentConversationId}
        onSelectConversation={onSelectConversation}
        onRenameConversation={handleRenameConversation}
        onDeleteConversation={handleDeleteConversation}
        isLoading={conversationsHook.isLoading}
        hasMore={conversationsHook.hasMore}
        onLoadMore={conversationsHook.loadMore}
      />
      
      {/* Bottom Section - Fixed */}
      <ModelSelector 
        selectedModel={modelSelection.selectedModel}
        onSelectModel={handleSelectModel}
      />
    </aside>
  );
}
