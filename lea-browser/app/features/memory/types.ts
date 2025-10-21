export interface Memory {
  id: string;
  userId: string;
  content: string;
  category: MemoryCategory;
  sourceConversationId?: string;
  relevanceScore: number;
  tags: string[];
  metadata: MemoryMetadata;
  createdAt: Date;
  updatedAt: Date;
}

export type MemoryCategory = 
  | 'topic'           // Key topics discussed
  | 'decision'        // Decisions made
  | 'preference'      // User preferences
  | 'file_reference'  // Files mentioned/accessed
  | 'skill'           // Skills learned or mentioned
  | 'goal'            // Goals or objectives
  | 'fact'            // Important facts or information
  | 'contact'         // People or contacts mentioned
  | 'project'         // Projects discussed
  | 'other';          // Miscellaneous

export interface MemoryMetadata {
  model?: string;           // Which AI model was used
  confidence?: number;      // Extraction confidence score
  sourceMessageIds?: string[]; // Message IDs that contributed to this memory
  keywords?: string[];      // Extracted keywords
  entities?: string[];      // Named entities
  sentiment?: 'positive' | 'negative' | 'neutral';
  importance?: 'low' | 'medium' | 'high';
}

export interface MemoryExtractionRequest {
  conversationId: string;
  messages: Array<{
    id: string;
    role: 'user' | 'assistant';
    content: string;
    createdAt: Date;
  }>;
  existingMemories?: Memory[];
}

export interface MemoryExtractionResult {
  memories: ExtractedMemory[];
  extractionMetadata: {
    model: string;
    confidence: number;
    processingTime: number;
    timestamp: Date;
  };
}

export interface ExtractedMemory {
  content: string;
  category: MemoryCategory;
  relevanceScore: number;
  tags: string[];
  metadata: Partial<MemoryMetadata>;
  sourceMessageIds?: string[];
}

export interface MemorySearchQuery {
  query: string;
  category?: MemoryCategory;
  tags?: string[];
  limit?: number;
  offset?: number;
  sortBy?: 'relevance' | 'date' | 'category';
  sortOrder?: 'asc' | 'desc';
}

export interface MemorySearchResult {
  memories: Memory[];
  total: number;
  query: string;
  filters: {
    category?: MemoryCategory;
    tags?: string[];
  };
}

export interface MemorySettings {
  autoExtraction: boolean;
  extractionFrequency: 'immediate' | 'daily' | 'weekly';
  categories: {
    [K in MemoryCategory]: {
      enabled: boolean;
      minRelevanceScore: number;
      description: string;
    };
  };
  retentionDays: number;
  maxMemoriesPerUser: number;
}

// Component Props
export interface MemoryCardProps {
  memory: Memory;
  onEdit?: (memory: Memory) => void;
  onDelete?: (memoryId: string) => void;
  onViewSource?: (conversationId: string) => void;
  compact?: boolean;
}

export interface MemoryListProps {
  memories: Memory[];
  onEdit?: (memory: Memory) => void;
  onDelete?: (memoryId: string) => void;
  onViewSource?: (conversationId: string) => void;
  loading?: boolean;
  error?: string | null;
  onLoadMore?: () => void;
  hasMore?: boolean;
}

export interface MemorySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: MemorySettings;
  onSettingsChange: (settings: MemorySettings) => void;
}

export interface MemoryEditorProps {
  memory?: Memory;
  isOpen: boolean;
  onClose: () => void;
  onSave: (memory: Partial<Memory>) => void;
  mode: 'create' | 'edit';
}

// Hook Return Types
export interface UseMemoryReturn {
  memories: Memory[];
  loading: boolean;
  error: string | null;
  createMemory: (memory: Omit<Memory, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Memory>;
  updateMemory: (id: string, updates: Partial<Memory>) => Promise<Memory>;
  deleteMemory: (id: string) => Promise<void>;
  searchMemories: (query: MemorySearchQuery) => Promise<MemorySearchResult>;
  refreshMemories: () => Promise<void>;
}

export interface UseMemoryExtractionReturn {
  isExtracting: boolean;
  extractMemories: (request: MemoryExtractionRequest) => Promise<MemoryExtractionResult>;
  extractFromConversation: (conversationId: string) => Promise<MemoryExtractionResult>;
}

export interface UseMemorySettingsReturn {
  settings: MemorySettings;
  updateSettings: (settings: Partial<MemorySettings>) => Promise<void>;
  resetToDefaults: () => Promise<void>;
}
