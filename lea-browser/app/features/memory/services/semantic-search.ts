/**
 * Semantic Search Service
 * FIX #5: Always use OpenAI embeddings regardless of user's LLM provider
 */

import prisma from '../../../lib/database/prisma';
import { queryCache } from '../../../lib/cache/query-cache';

// FIX #5: Always use OpenAI for embeddings regardless of user's LLM provider
// This prevents embedding inconsistency when users switch providers
const EMBEDDING_PROVIDER = 'openai';
const EMBEDDING_MODEL = 'text-embedding-3-small';

interface Memory {
  id: string;
  userId: string;
  content: string;
  category: string;
  relevanceScore: number;
  embedding?: number[];
  createdAt: Date;
}

interface SearchResult {
  memory: Memory;
  similarity: number;
  relevanceScore: number;
  combinedScore: number;
}

/**
 * Generate OpenAI embedding for text
 */
async function getOpenAIEmbedding(text: string): Promise<number[]> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OpenAI API key not configured');
  }

  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: EMBEDDING_MODEL,
      input: text.trim(),
      encoding_format: 'float'
    })
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.statusText}`);
  }

  const data = await response.json();
  return data.data[0].embedding;
}

/**
 * Calculate cosine similarity between two vectors
 */
function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) {
    throw new Error('Vector dimensions must match');
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const magnitude = Math.sqrt(normA) * Math.sqrt(normB);
  return magnitude === 0 ? 0 : dotProduct / magnitude;
}

/**
 * Create memory with embedding
 * FIX #5: Always use OpenAI for embeddings
 */
export async function createMemoryWithEmbedding(
  userId: string,
  content: string,
  conversationId?: string,
  category: string = 'other'
): Promise<Memory> {
  // FIX #5: Always use OpenAI (not user's LLM provider)
  const embedding = await getOpenAIEmbedding(content);
  
  const memory = await prisma.memory.create({
    data: {
      userId,
      conversationId: conversationId || null,
      content,
      category,
      embedding,
      embeddingModel: EMBEDDING_MODEL,
      embeddingProvider: EMBEDDING_PROVIDER, // Always 'openai'
      relevanceScore: 1.0,
      isActive: true
    }
  });

  // Invalidate user's memory cache
  queryCache.invalidateByTag(`user:${userId}`);

  return memory as Memory;
}

/**
 * Hybrid search combining keyword pre-filtering with semantic ranking
 */
export async function hybridSearch(
  userId: string,
  query: string,
  limit: number = 5
): Promise<SearchResult[]> {
  // Try cache first
  const cacheKey = `hybrid-search:${userId}:${query.slice(0, 50)}`;
  const cached = await queryCache.get<SearchResult[]>(cacheKey);
  
  if (cached) {
    return cached;
  }

  try {
    // Step 1: Fast keyword pre-filter using GIN index
    const candidates = await prisma.$queryRaw<Memory[]>`
      SELECT 
        m.id, m.user_id as "userId", m.content, m.category, 
        m.relevance_score as "relevanceScore", m.embedding, 
        m.created_at as "createdAt"
      FROM memories m
      WHERE m.user_id = ${userId}
      AND m.is_active = true
      AND (
        to_tsvector('english', m.content) @@ plainto_tsquery('english', ${query})
        OR m.content ILIKE ${'%' + query + '%'}
      )
      ORDER BY ts_rank_cd(to_tsvector('english', m.content), plainto_tsquery('english', ${query})) DESC
      LIMIT 20
    `;
    
    // If no keyword matches, get recent memories as fallback
    let searchCandidates = candidates;
    if (candidates.length === 0) {
      searchCandidates = await prisma.memory.findMany({
        where: { 
          userId, 
          isActive: true,
          embedding: {
          isEmpty: false
        }
        },
        take: 20,
        orderBy: { createdAt: 'desc' }
      }) as Memory[];
    }
    
    if (searchCandidates.length === 0) {
      return [];
    }
    
    // Step 2: Semantic ranking with STORED embeddings (no API call!)
    // FIX #5: Always use OpenAI for query embedding too
    const queryEmbedding = await getOpenAIEmbedding(query);
    
    const scoredMemories: SearchResult[] = searchCandidates
      .filter(memory => memory.embedding && memory.embedding.length > 0)
      .map(memory => {
        const similarity = cosineSimilarity(queryEmbedding, memory.embedding!);
        // Combine semantic similarity with relevance score
        const combinedScore = (similarity * 0.7) + (memory.relevanceScore * 0.3);
        
        return {
          memory,
          similarity,
          relevanceScore: memory.relevanceScore,
          combinedScore
        };
      })
      .sort((a, b) => b.combinedScore - a.combinedScore)
      .slice(0, limit);
    
    // Cache results for 5 minutes
    queryCache.set(cacheKey, scoredMemories, [`user:${userId}`, 'memory'], 5 * 60 * 1000);
    
    return scoredMemories;
  } catch (error) {
    console.error('[Memory] Hybrid search failed:', error);
    return [];
  }
}

/**
 * Semantic search using only embeddings (no keyword filtering)
 */
export async function semanticSearch(
  userId: string,
  query: string,
  limit: number = 5
): Promise<SearchResult[]> {
  try {
    const queryEmbedding = await getOpenAIEmbedding(query);
    
    // Get all memories with embeddings
    const memories = await prisma.memory.findMany({
      where: {
        userId,
        isActive: true,
        embedding: {
          isEmpty: false
        }
      },
      take: 100, // Limit to prevent performance issues
      orderBy: { createdAt: 'desc' }
    }) as Memory[];
    
    if (memories.length === 0) {
      return [];
    }
    
    // Calculate similarities
    const scoredMemories: SearchResult[] = memories
      .filter(memory => memory.embedding && memory.embedding.length > 0)
      .map(memory => {
        const similarity = cosineSimilarity(queryEmbedding, memory.embedding!);
        const combinedScore = (similarity * 0.8) + (memory.relevanceScore * 0.2);
        
        return {
          memory,
          similarity,
          relevanceScore: memory.relevanceScore,
          combinedScore
        };
      })
      .sort((a, b) => b.combinedScore - a.combinedScore)
      .slice(0, limit);
    
    return scoredMemories;
  } catch (error) {
    console.error('[Memory] Semantic search failed:', error);
    return [];
  }
}

/**
 * Find similar memories to a given memory
 */
export async function findSimilarMemories(
  userId: string,
  memoryId: string,
  threshold: number = 0.8,
  limit: number = 5
): Promise<SearchResult[]> {
  try {
    const sourceMemory = await prisma.memory.findFirst({
      where: {
        id: memoryId,
        userId,
        isActive: true
      }
    });
    
    if (!sourceMemory || !sourceMemory.embedding) {
      return [];
    }
    
    const memories = await prisma.memory.findMany({
      where: {
        userId,
        isActive: true,
        id: { not: memoryId },
        embedding: {
          isEmpty: false
        }
      },
      take: 50
    }) as Memory[];
    
    const similarMemories: SearchResult[] = memories
      .filter(memory => memory.embedding && memory.embedding.length > 0)
      .map(memory => {
        const similarity = cosineSimilarity(sourceMemory.embedding!, memory.embedding!);
        const combinedScore = (similarity * 0.7) + (memory.relevanceScore * 0.3);
        
        return {
          memory,
          similarity,
          relevanceScore: memory.relevanceScore,
          combinedScore
        };
      })
      .filter(result => result.similarity >= threshold)
      .sort((a, b) => b.combinedScore - a.combinedScore)
      .slice(0, limit);
    
    return similarMemories;
  } catch (error) {
    console.error('[Memory] Find similar memories failed:', error);
    return [];
  }
}

/**
 * Update memory embedding (useful when switching embedding models)
 */
export async function updateMemoryEmbedding(memoryId: string): Promise<void> {
  try {
    const memory = await prisma.memory.findUnique({
      where: { id: memoryId }
    });
    
    if (!memory) {
      throw new Error('Memory not found');
    }
    
    const newEmbedding = await getOpenAIEmbedding(memory.content);
    
    await prisma.memory.update({
      where: { id: memoryId },
      data: {
        embedding: newEmbedding,
        embeddingModel: EMBEDDING_MODEL,
        embeddingProvider: EMBEDDING_PROVIDER
      }
    });
    
    // Invalidate cache
    queryCache.invalidateByTag(`user:${memory.userId}`);
    
    console.log(`[Memory] Updated embedding for memory ${memoryId}`);
  } catch (error) {
    console.error(`[Memory] Failed to update embedding for ${memoryId}:`, error);
  }
}

/**
 * Batch update embeddings for all memories without embeddings
 */
export async function batchUpdateEmbeddings(userId?: string): Promise<{
  updated: number;
  failed: number;
}> {
  let updated = 0;
  let failed = 0;
  
  try {
    const whereClause = userId 
      ? { userId, embedding: { isEmpty: true }, isActive: true }
      : { embedding: { isEmpty: true }, isActive: true };
    
    const memories = await prisma.memory.findMany({
      where: whereClause,
      take: 100 // Process in batches
    });
    
    console.log(`[Memory] Updating embeddings for ${memories.length} memories`);
    
    for (const memory of memories) {
      try {
        const embedding = await getOpenAIEmbedding(memory.content);
        
        await prisma.memory.update({
          where: { id: memory.id },
          data: {
            embedding,
            embeddingModel: EMBEDDING_MODEL,
            embeddingProvider: EMBEDDING_PROVIDER
          }
        });
        
        updated++;
        
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`[Memory] Failed to update embedding for ${memory.id}:`, error);
        failed++;
      }
    }
    
    console.log(`[Memory] Batch update completed: ${updated} updated, ${failed} failed`);
    
    return { updated, failed };
  } catch (error) {
    console.error('[Memory] Batch update failed:', error);
    return { updated, failed };
  }
}
