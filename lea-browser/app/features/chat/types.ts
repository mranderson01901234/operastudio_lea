export interface Message {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: Date;
  metadata?: {
    model?: string;
    tokenCount?: number;
    toolCalls?: any[];
    isTyping?: boolean;
  };
}

export interface Conversation {
  id: string;
  title: string;
  model: string;
  createdAt: Date;
  updatedAt: Date;
  messageCount: number;
}

export interface StreamingState {
  isStreaming: boolean;
  currentMessage: string;
  error: string | null;
  stopStreaming: () => void;
}

export interface ChatHistory {
  messages: Message[];
  loadMessages: (conversationId: string) => Promise<void>;
  addMessage: (message: Message) => Promise<string>; // Returns the actual conversation ID
  updateMessage: (messageId: string, updates: Partial<Message>) => Promise<void>;
  loadMoreMessages: (conversationId: string, before?: string) => Promise<void>;
  addMessageToUI: (message: Message) => void; // UI-only, no database
  removeMessageFromUI: (messageId: string) => void; // UI-only, no database
  isLoading: boolean;
  error: string | null;
}

export interface ChatState {
  conversationId: string;
  messages: Message[];
  isStreaming: boolean;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  sendMessage: (content: string) => Promise<void>;
  stopGeneration: () => void;
  loadMoreMessages: () => Promise<void>;
  retryLastMessage: () => Promise<void>;
}

export interface MessageInputProps {
  onSendMessage: (content: string) => Promise<void>;
  isStreaming: boolean;
  disabled?: boolean;
  onStop?: () => void;
}

export interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
  onCopy?: (content: string) => void;
}

export interface StreamingIndicatorProps {
  isVisible: boolean;
  onStop?: () => void;
}

export interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
}

export interface MarkdownRendererProps {
  content: string;
  className?: string;
}
