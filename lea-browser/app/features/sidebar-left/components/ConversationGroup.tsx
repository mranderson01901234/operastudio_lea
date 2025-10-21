'use client';

import { ConversationGroupProps } from '../types';
import { ConversationItem } from './ConversationItem';

export function ConversationGroup({ 
  title, 
  conversations, 
  currentConversationId, 
  onSelectConversation, 
  onRenameConversation, 
  onDeleteConversation 
}: ConversationGroupProps) {
  if (conversations.length === 0) return null;

  return (
    <div className="mb-4">
      {/* Group Header */}
      <div className="px-3 py-2 text-[11px] font-medium text-text-secondary uppercase tracking-wider">
        {title}
      </div>
      
      {/* Conversations in this group */}
      <div className="space-y-1">
        {conversations.map(conversation => (
          <ConversationItem
            key={conversation.id}
            conversation={conversation}
            isActive={conversation.id === currentConversationId}
            onSelect={onSelectConversation}
            onRename={onRenameConversation}
            onDelete={onDeleteConversation}
          />
        ))}
      </div>
    </div>
  );
}
