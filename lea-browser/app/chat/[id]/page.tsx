'use client';

import { useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { MessageList, MessageInput, ErrorBoundary, useChat } from '../../features/chat';
import { DesktopStatus } from '../../features/chat/components/DesktopStatus';
import { SidebarContainer as LeftSidebarContainer } from '../../features/sidebar-left';
import { SidebarContainer as RightSidebarContainer } from '../../features/sidebar-right';

interface ChatPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default function ChatPage({ params }: ChatPageProps) {
  const router = useRouter();
  
  // Use params.id for future conversation loading
  const resolvedParams = use(params);
  const conversationId = resolvedParams.id;
  
  // Handle conversation creation
  const handleConversationCreated = (newId: string) => {
    router.push(`/chat/${newId}`);
  };
  
  // Use the chat hook for all chat functionality
  const chat = useChat(conversationId, handleConversationCreated);
  
  // Handle conversation selection from sidebar
  const handleSelectConversation = (id: string) => {
    router.push(`/chat/${id}`);
  };

  return (
        <ErrorBoundary>
          <div className="flex h-screen bg-main-content text-text-primary">
        {/* Left Sidebar - Conversations & Models */}
        <LeftSidebarContainer
          currentConversationId={conversationId}
          onSelectConversation={handleSelectConversation}
        />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Desktop Connection Status */}
        <div className="px-6 py-3 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
          <DesktopStatus />
        </div>

        {/* Chat Messages */}
        <MessageList
          messages={chat.messages}
          isStreaming={chat.isStreaming}
          onLoadMore={chat.loadMoreMessages}
          isLoadingMore={chat.isLoading}
        />

        {/* Error Display */}
        {chat.error && (
          <div className="mx-6 mb-4 p-3 bg-surface-hover border border-text-secondary rounded">
            <div className="flex items-center justify-between">
              <span className="text-text-hover text-sm">{chat.error}</span>
              <button
                onClick={() => chat.retryLastMessage()}
                className="text-text-hover hover:text-text-primary text-sm underline"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Message Input with inline streaming indicator */}
        <MessageInput
          onSendMessage={chat.sendMessage}
          isStreaming={chat.isStreaming}
          disabled={chat.isLoading}
          onStop={chat.stopGeneration}
        />
      </div>

        {/* Right Sidebar - Memory & Profile */}
        <RightSidebarContainer />
      </div>
    </ErrorBoundary>
  );
}
