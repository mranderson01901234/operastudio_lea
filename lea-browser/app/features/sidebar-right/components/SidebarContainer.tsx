'use client';

import { useState, useEffect } from 'react';
import { SidebarRightProps } from '../types';
import { ProfileCard } from './ProfileCard';
import { MemoryPreview } from './MemoryPreview';
import { NotepadWidget } from './NotepadWidget';
import { QuickSettings } from './QuickSettings';
import { useSidebarRight } from '../hooks/useSidebarRight';
import { useAuth } from '../../../lib/auth/hooks';

export function SidebarContainer({ className = '' }: SidebarRightProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { signOut } = useAuth();
  const {
    user,
    memories,
    notepadContent,
    preferences,
    isLoading,
    error,
    updateNotepadContent,
    saveNotepad,
    updatePreferences,
    refreshMemories,
    refreshUser
  } = useSidebarRight();

  // Load collapsed state from localStorage after hydration
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('lea_sidebar_right_collapsed');
      if (saved !== null) {
        setIsCollapsed(JSON.parse(saved));
      }
    }
  }, []);

  // Save collapsed state to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('lea_sidebar_right_collapsed', JSON.stringify(isCollapsed));
    }
  }, [isCollapsed]);

  const handleEditProfile = () => {
    // TODO: Open profile settings modal
    console.log('Edit profile clicked');
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      // Clerk will handle the redirect to sign-in page
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  };

  const handleViewAllMemories = () => {
    // TODO: Open memories modal/page
    console.log('View all memories clicked');
  };

  const handleViewMemory = (memoryId: string) => {
    // TODO: Open memory details
    console.log('View memory:', memoryId);
  };

  const handleOpenFullSettings = () => {
    // TODO: Open full settings modal
    console.log('Open full settings clicked');
  };

  if (isCollapsed) {
    return (
      <aside className={`flex flex-col h-full w-16 bg-background border-l border-border-subtle transition-all duration-300 ease-in-out ${className}`}>
        {/* Collapse Toggle */}
        <div className="p-4 border-b border-border">
          <button
            onClick={() => setIsCollapsed(false)}
            className="p-2 rounded-md hover:bg-secondary transition-colors"
            aria-label="Expand sidebar"
          >
            <svg
              className="w-5 h-5 text-text-secondary"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>
        </div>

        {/* Collapsed Content */}
        <div className="flex-1 flex flex-col items-center justify-center space-y-4">
          {/* Profile Icon */}
          <div className="w-8 h-8 bg-surface-hover border border-border-hover rounded flex items-center justify-center">
            {user?.avatarUrl ? (
              <img 
                src={user.avatarUrl} 
                alt={user.name}
                className="w-6 h-6 rounded object-cover"
              />
            ) : (
              <svg className="w-4 h-4 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            )}
          </div>

          {/* Memory Count */}
          <div className="text-text-secondary text-xs font-medium">
            {memories.length}
          </div>

          {/* Settings Icon */}
          <div className="w-8 h-8 bg-surface-hover border border-border-hover rounded flex items-center justify-center">
            <svg className="w-4 h-4 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
        </div>
      </aside>
    );
  }

  if (error) {
    return (
        <aside className={`flex flex-col h-full w-80 bg-background border-l border-border transition-all duration-300 ease-in-out ${className}`}>
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="text-center">
            <svg className="w-8 h-8 text-text-secondary mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <p className="text-text-secondary text-sm">Failed to load sidebar</p>
            <button
              onClick={() => {
                refreshUser();
                refreshMemories();
              }}
              className="text-text-hover text-xs underline mt-2 hover:text-text-primary transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      </aside>
    );
  }

  return (
        <aside className={`flex flex-col h-full w-80 bg-background border-l border-border transition-all duration-300 ease-in-out ${className}`}>
      {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <h2 className="text-text-primary text-sm font-medium">Tools & Settings</h2>
        <button
          onClick={() => setIsCollapsed(true)}
          className="p-2 rounded-md hover:bg-secondary transition-colors"
          aria-label="Collapse sidebar"
        >
          <svg
            className="w-5 h-5 text-text-secondary"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 5l7 7-7 7"
            />
          </svg>
        </button>
      </div>

      {/* Content - always visible, no loading overlays */}
      <div className="flex-1 overflow-y-auto">
        {/* Profile Card */}
        {user && (
          <ProfileCard
            user={user}
            onEditProfile={handleEditProfile}
            onSignOut={handleSignOut}
          />
        )}

        {/* Memory Preview */}
        <MemoryPreview
          memories={memories}
          onViewAllMemories={handleViewAllMemories}
          onViewMemory={handleViewMemory}
        />

        {/* Notepad Widget */}
        <NotepadWidget
          content={notepadContent}
          onContentChange={updateNotepadContent}
          onSave={saveNotepad}
          isLoading={isLoading}
        />

        {/* Quick Settings */}
        <QuickSettings
          preferences={preferences}
          onPreferencesChange={updatePreferences}
          onOpenFullSettings={handleOpenFullSettings}
        />
      </div>
    </aside>
  );
}
