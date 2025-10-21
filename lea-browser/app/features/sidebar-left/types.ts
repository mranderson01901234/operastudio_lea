export interface Conversation {
  id: string;
  title: string;
  model: string;
  createdAt: Date;
  updatedAt: Date;
  messageCount: number;
  userId: string;
  archived?: boolean;
}

export interface ConversationGroupData {
  title: string;
  conversations: Conversation[];
}

export interface Model {
  id: string;
  name: string;
  icon: string;
  subtitle: string;
  description: string;
}

export interface SidebarContainerProps {
  currentConversationId: string | null;
  onSelectConversation: (id: string) => void;
  className?: string;
}

export interface ConversationListProps {
  conversations: Conversation[];
  currentConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onRenameConversation: (id: string, newTitle: string) => Promise<void>;
  onDeleteConversation: (id: string) => Promise<void>;
  isLoading?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
}

export interface ConversationItemProps {
  conversation: Conversation;
  isActive: boolean;
  onSelect: (id: string) => void;
  onRename: (id: string, newTitle: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export interface ConversationGroupProps {
  title: string;
  conversations: Conversation[];
  currentConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onRenameConversation: (id: string, newTitle: string) => Promise<void>;
  onDeleteConversation: (id: string) => Promise<void>;
}

export interface ModelSelectorProps {
  selectedModel: string;
  onSelectModel: (modelId: string) => void;
  className?: string;
}

export interface NewChatButtonProps {
  onNewChat: () => void;
  className?: string;
}

export interface SearchBarProps {
  query: string;
  onQueryChange: (query: string) => void;
  placeholder?: string;
  className?: string;
}

export interface CollapseToggleProps {
  isCollapsed: boolean;
  onToggle: () => void;
  className?: string;
}

export interface UseConversationsReturn {
  conversations: Conversation[];
  isLoading: boolean;
  hasMore: boolean;
  error: string | null;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
  createConversation: (title?: string, model?: string) => Promise<Conversation>;
  updateConversation: (id: string, updates: Partial<Conversation>) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
}

export interface UseModelSelectionReturn {
  selectedModel: string;
  selectModel: (modelId: string) => void;
  models: Model[];
}

export interface UseConversationActionsReturn {
  renameConversation: (id: string, newTitle: string) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
  archiveConversation: (id: string) => Promise<void>;
}
