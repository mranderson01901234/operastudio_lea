-- LEA Browser - Initial Memory System Migration
-- Phase 0: Foundation & Schema with Critical Fixes

-- Enable pg_trgm extension for similarity searches
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ============================================
-- USER & AUTHENTICATION TABLES
-- ============================================

CREATE TABLE users (
    id VARCHAR(50) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255),
    avatar_url VARCHAR(500),
    clerk_user_id VARCHAR(255) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_settings (
    id VARCHAR(50) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id VARCHAR(50) UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    
    -- Communication preferences
    communication_style VARCHAR(20) DEFAULT 'professional',
    expertise_level VARCHAR(20) DEFAULT 'intermediate',
    
    -- Memory settings (WITH FIXES)
    memory_enabled BOOLEAN DEFAULT true,
    memory_auto_extract BOOLEAN DEFAULT true,
    memory_extraction_frequency VARCHAR(10) DEFAULT 'medium',
    memory_show_in_context BOOLEAN DEFAULT true,
    memory_store_topics BOOLEAN DEFAULT true,
    memory_store_decisions BOOLEAN DEFAULT true,
    memory_store_preferences BOOLEAN DEFAULT true,
    memory_store_file_references BOOLEAN DEFAULT true,
    memory_retention_days INTEGER DEFAULT 365,
    
    -- Provider preferences
    preferred_provider VARCHAR(20) DEFAULT 'openai',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- CONVERSATIONS & MESSAGES
-- ============================================

CREATE TABLE conversations (
    id VARCHAR(50) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    model VARCHAR(50) DEFAULT 'gpt-4',
    archived BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE messages (
    id VARCHAR(50) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    conversation_id VARCHAR(50) REFERENCES conversations(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- MEMORY SYSTEM (WITH ALL OPTIMIZATIONS)
-- ============================================

CREATE TABLE memories (
    id VARCHAR(50) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
    conversation_id VARCHAR(50) REFERENCES conversations(id) ON DELETE SET NULL,
    content TEXT NOT NULL,
    category VARCHAR(50) DEFAULT 'other',
    relevance_score FLOAT DEFAULT 1.0,
    
    -- FIX #5: Embedding storage (99% cost savings)
    embedding FLOAT[],
    embedding_model VARCHAR(50) DEFAULT 'text-embedding-3-small',
    embedding_provider VARCHAR(20) DEFAULT 'openai',
    
    -- Versioning & consolidation support
    version INTEGER DEFAULT 1,
    previous_version_id VARCHAR(50),
    is_active BOOLEAN DEFAULT true,
    extraction_trigger VARCHAR(20),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE memory_usage (
    id VARCHAR(50) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    memory_id VARCHAR(50) REFERENCES memories(id) ON DELETE CASCADE,
    conversation_id VARCHAR(50) REFERENCES conversations(id) ON DELETE CASCADE,
    used_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    was_helpful BOOLEAN,
    user_feedback TEXT
);

-- ============================================
-- DOCUMENTS & COLLECTIONS
-- ============================================

CREATE TABLE collections (
    id VARCHAR(50) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE documents (
    id VARCHAR(50) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
    collection_id VARCHAR(50) REFERENCES collections(id) ON DELETE SET NULL,
    title VARCHAR(500) NOT NULL,
    file_type VARCHAR(20) NOT NULL,
    file_size INTEGER NOT NULL,
    file_url VARCHAR(1000) NOT NULL,
    processed BOOLEAN DEFAULT false,
    chunk_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE document_chunks (
    id VARCHAR(50) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    document_id VARCHAR(50) REFERENCES documents(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    embedding FLOAT[] NOT NULL,
    chunk_index INTEGER NOT NULL,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- NOTEPAD
-- ============================================

CREATE TABLE notepads (
    id VARCHAR(50) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id VARCHAR(50) UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    content TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- CRITICAL INDEXES FOR PERFORMANCE
-- ============================================

-- Conversation indexes
CREATE INDEX idx_conversations_user_updated ON conversations(user_id, updated_at DESC);
CREATE INDEX idx_messages_conversation_created ON messages(conversation_id, created_at DESC);

-- Memory indexes
CREATE INDEX idx_memories_user_created ON memories(user_id, created_at DESC);
CREATE INDEX idx_memories_relevance ON memories(user_id, relevance_score DESC);
CREATE INDEX idx_memories_active ON memories(user_id, is_active) WHERE is_active = true;

-- FIX #1: GIN index for full-text search (CRITICAL for 10k+ memories)
-- This makes keyword pre-filtering 100x faster
CREATE INDEX idx_memories_content_fts ON memories USING gin(to_tsvector('english', content));

-- Memory usage indexes
CREATE INDEX idx_memory_usage_memory ON memory_usage(memory_id);
CREATE INDEX idx_memory_usage_conversation ON memory_usage(conversation_id);

-- FIX #2: Prevent feedback gaming - only one feedback per memory per conversation
CREATE UNIQUE INDEX idx_memory_usage_unique ON memory_usage(memory_id, conversation_id);

-- Document indexes
CREATE INDEX idx_documents_user ON documents(user_id);
CREATE INDEX idx_document_chunks_document ON document_chunks(document_id);

-- ============================================
-- TRIGGERS FOR UPDATED_AT
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_settings_updated_at BEFORE UPDATE ON user_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_conversations_updated_at BEFORE UPDATE ON conversations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_memories_updated_at BEFORE UPDATE ON memories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_collections_updated_at BEFORE UPDATE ON collections
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notepads_updated_at BEFORE UPDATE ON notepads
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
