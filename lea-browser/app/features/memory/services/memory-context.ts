/**
 * Memory Context Service
 * FIX #4: Token limit checking to prevent context overflow
 */

import prisma from '../../../lib/database/prisma';
import { queryCache } from '../../../lib/cache/query-cache';

// FIX #4: Token limits to prevent context overflow
const MAX_MEMORY_CONTEXT_TOKENS = 2000;
const MAX_MEMORIES_TO_INCLUDE = 5;
const MIN_RELEVANCE_THRESHOLD = 0.3;

interface Memory {
  id: string;
  content: string;
  category: string;
  relevanceScore: number;
  createdAt: Date;
}

interface MemoryContextResult {
  context: string;
  memoriesUsed: Memory[];
  tokenCount: number;
  truncated: boolean;
}

/**
 * Estimate token count for text (rough approximation)
 */
function estimateTokens(text: string): number {
  // Rough estimate: 1 token ≈ 4 characters for English text
  // This is more accurate than word count for token estimation
  return Math.ceil(text.length / 4);
}

/**
 * Track memory usage for analytics
 */
async function trackMemoryUsage(memories: Memory[], conversationId: string): Promise<void> {
  try {
    const usageRecords = memories.map(memory => ({
      memoryId: memory.id,
      conversationId,
      usedAt: new Date(),
      wasHelpful: null, // Will be updated based on user feedback
      userFeedback: null
    }));

    await prisma.memoryUsage.createMany({
      data: usageRecords,
      skipDuplicates: true // FIX #2: Prevent duplicate usage records
    });
  } catch (error) {
    console.error('[Memory] Failed to track memory usage:', error);
  }
}

/**
 * Get relevant memories for a query
 */
async function getRelevantMemories(
  userId: string,
  currentMessage: string,
  limit: number = MAX_MEMORIES_TO_INCLUDE
): Promise<Memory[]> {
  // Try cache first
  const cacheKey = `relevant-memories:${userId}:${currentMessage.slice(0, 50)}`;
  const cached = await queryCache.get<Memory[]>(cacheKey);
  
  if (cached) {
    return cached;
  }

  try {
    // Use hybrid search (keyword pre-filter + semantic ranking)
    // This will be implemented in the semantic search service
    const memories = await prisma.$queryRaw<Memory[]>`
      SELECT m.id, m.content, m.category, m.relevance_score as "relevanceScore", m.created_at as "createdAt"
      FROM memories m
      WHERE m.user_id = ${userId}
      AND m.is_active = true
      AND m.relevance_score >= ${MIN_RELEVANCE_THRESHOLD}
      AND (
        to_tsvector('english', m.content) @@ plainto_tsquery('english', ${currentMessage})
        OR m.content ILIKE ${'%' + currentMessage + '%'}
      )
      ORDER BY m.relevance_score DESC, m.created_at DESC
      LIMIT ${limit * 2}
    `;

    // Cache the results for 2 minutes
    queryCache.set(cacheKey, memories, [`user:${userId}`, 'memory'], 2 * 60 * 1000);
    
    return memories;
  } catch (error) {
    console.error('[Memory] Failed to get relevant memories:', error);
    return [];
  }
}

/**
 * Build memory context with token limit checking
 * FIX #4: Prevents context overflow by truncating when necessary
 */
export async function buildMemoryContext(
  userId: string,
  currentMessage: string,
  conversationId: string,
  _showInUI: boolean = true
): Promise<MemoryContextResult> {
  const relevantMemories = await getRelevantMemories(userId, currentMessage);
  
  if (relevantMemories.length === 0) {
    return {
      context: '',
      memoriesUsed: [],
      tokenCount: 0,
      truncated: false
    };
  }
  
  // FIX #4: Truncate if too long to prevent context overflow
  let totalTokens = 0;
  const trimmedMemories: Memory[] = [];
  
  for (const memory of relevantMemories) {
    const tokens = estimateTokens(memory.content);
    
    // Check if adding this memory would exceed the limit
    if (totalTokens + tokens > MAX_MEMORY_CONTEXT_TOKENS) {
      console.warn(`[Memory] Context truncated at ${trimmedMemories.length} memories (${totalTokens} tokens)`);
      break;
    }
    
    trimmedMemories.push(memory);
    totalTokens += tokens;
  }
  
  // Track usage for analytics
  await trackMemoryUsage(trimmedMemories, conversationId);
  
  // Build context string
  const context = trimmedMemories.length > 0 ? `
## Relevant Context from Previous Conversations

${trimmedMemories.map((m, i) => `${i + 1}. ${m.content}`).join('\n')}

Use this context to provide more personalized and informed responses.
` : '';
  
  const truncated = trimmedMemories.length < relevantMemories.length;
  
  return {
    context,
    memoriesUsed: trimmedMemories,
    tokenCount: totalTokens,
    truncated
  };
}

/**
 * Build memory context for specific categories
 */
export async function buildMemoryContextByCategory(
  userId: string,
  categories: string[],
  conversationId: string,
  maxTokens: number = MAX_MEMORY_CONTEXT_TOKENS
): Promise<MemoryContextResult> {
  try {
    const memories = await prisma.$queryRaw<Memory[]>`
      SELECT m.id, m.content, m.category, m.relevance_score as "relevanceScore", m.created_at as "createdAt"
      FROM memories m
      WHERE m.user_id = ${userId}
      AND m.is_active = true
      AND m.category = ANY(${categories})
      ORDER BY m.relevance_score DESC, m.created_at DESC
      LIMIT 20
    `;

    if (memories.length === 0) {
      return {
        context: '',
        memoriesUsed: [],
        tokenCount: 0,
        truncated: false
      };
    }

    // Apply token limits
    let totalTokens = 0;
    const trimmedMemories: Memory[] = [];
    
    for (const memory of memories) {
      const tokens = estimateTokens(memory.content);
      
      if (totalTokens + tokens > maxTokens) {
        break;
      }
      
      trimmedMemories.push(memory);
      totalTokens += tokens;
    }

    // Track usage
    await trackMemoryUsage(trimmedMemories, conversationId);

    const context = trimmedMemories.length > 0 ? `
## Context from ${categories.join(', ')} Memories

${trimmedMemories.map((m, i) => `${i + 1}. ${m.content}`).join('\n')}
` : '';

    return {
      context,
      memoriesUsed: trimmedMemories,
      tokenCount: totalTokens,
      truncated: trimmedMemories.length < memories.length
    };
  } catch (error) {
    console.error('[Memory] Failed to build category context:', error);
    return {
      context: '',
      memoriesUsed: [],
      tokenCount: 0,
      truncated: false
    };
  }
}

/**
 * Get memory statistics for a user
 */
export async function getMemoryStats(userId: string): Promise<{
  totalMemories: number;
  activeMemories: number;
  categories: Record<string, number>;
  averageRelevance: number;
  lastExtractionTime: Date | null;
}> {
  try {
    const stats = await prisma.$queryRaw<Array<{
      total_memories: number;
      active_memories: number;
      average_relevance: number;
      last_extraction: Date | null;
    }>>`
      SELECT 
        COUNT(*) as total_memories,
        COUNT(*) FILTER (WHERE is_active = true) as active_memories,
        AVG(relevance_score) as average_relevance,
        MAX(created_at) as last_extraction
      FROM memories
      WHERE user_id = ${userId}
    `;

    const categoryStats = await prisma.$queryRaw<Array<{
      category: string;
      count: number;
    }>>`
      SELECT category, COUNT(*) as count
      FROM memories
      WHERE user_id = ${userId} AND is_active = true
      GROUP BY category
      ORDER BY count DESC
    `;

    const categories: Record<string, number> = {};
    categoryStats.forEach(stat => {
      categories[stat.category] = Number(stat.count);
    });

    const baseStats = stats[0] || {
      total_memories: 0,
      active_memories: 0,
      average_relevance: 0,
      last_extraction: null
    };

    return {
      totalMemories: Number(baseStats.total_memories),
      activeMemories: Number(baseStats.active_memories),
      categories,
      averageRelevance: Number(baseStats.average_relevance) || 0,
      lastExtractionTime: baseStats.last_extraction
    };
  } catch (error) {
    console.error('[Memory] Failed to get memory stats:', error);
    return {
      totalMemories: 0,
      activeMemories: 0,
      categories: {},
      averageRelevance: 0,
      lastExtractionTime: null
    };
  }
}

/**
 * Clear memory context cache for a user
 */
export function clearMemoryCache(userId: string): void {
  queryCache.invalidateByTag(`user:${userId}`);
  console.log(`[Memory] Cleared cache for user ${userId}`);
}
