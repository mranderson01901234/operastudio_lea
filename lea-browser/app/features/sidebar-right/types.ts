export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  subscriptionTier: 'free' | 'pro' | 'enterprise';
  trialEndsAt?: Date;
}

export interface Memory {
  id: string;
  content: string;
  category: 'topic' | 'decision' | 'preference' | 'file_reference';
  sourceConversationId?: string;
  relevanceScore: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotepadContent {
  id: string;
  content: string;
  updatedAt: Date;
}

export interface CommunicationStyle {
  id: 'professional' | 'casual' | 'technical' | 'friendly';
  name: string;
  description: string;
}

export interface ExpertiseLevel {
  id: 'beginner' | 'intermediate' | 'expert';
  name: string;
  description: string;
}

export interface UserPreferences {
  communicationStyle: CommunicationStyle['id'];
  expertiseLevel: ExpertiseLevel['id'];
  areasOfInterest: string[];
}

export interface SidebarRightProps {
  className?: string;
}

export interface ProfileCardProps {
  user: User;
  onEditProfile: () => void;
  onSignOut: () => void;
}

export interface MemoryPreviewProps {
  memories: Memory[];
  onViewAllMemories: () => void;
  onViewMemory: (memoryId: string) => void;
}

export interface NotepadWidgetProps {
  content: string;
  onContentChange: (content: string) => void;
  onSave: () => void;
  isLoading?: boolean;
}

export interface QuickSettingsProps {
  preferences: UserPreferences;
  onPreferencesChange: (preferences: Partial<UserPreferences>) => void;
  onOpenFullSettings: () => void;
}

export interface UseSidebarRightReturn {
  user: User | null;
  memories: Memory[];
  notepadContent: string;
  preferences: UserPreferences;
  isLoading: boolean;
  error: string | null;
  // Actions
  updateNotepadContent: (content: string) => void;
  saveNotepad: () => Promise<void>;
  updatePreferences: (preferences: Partial<UserPreferences>) => void;
  refreshMemories: () => Promise<void>;
  refreshUser: () => Promise<void>;
}
