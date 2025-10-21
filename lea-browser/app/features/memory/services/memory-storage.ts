/**
 * Memory Storage Service
 * Handles CRUD operations for memories using Prisma
 */

import prisma from '../../../lib/database/prisma';
import { queryCache } from '../../../lib/cache/query-cache';

export interface Memory {
  id: string;
  userId: string;
  content: string;
  category: string;
  relevanceScore: number;
  embedding?: number[];
  embeddingModel?: string;
  embeddingProvider?: string;
  version: number;
  previousVersionId?: string;
  isActive: boolean;
  extractionTrigger?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateMemoryInput {
  userId: string;
  content: string;
  category?: string;
  conversationId?: string;
  relevanceScore?: number;
  embedding?: number[];
  embeddingModel?: string;
  embeddingProvider?: string;
  extractionTrigger?: string;
}

export interface UpdateMemoryInput {
  content?: string;
  category?: string;
  relevanceScore?: number;
  isActive?: boolean;
}

export interface MemorySearchQuery {
  userId: string;
  query?: string;
  category?: string;
  limit?: number;
  offset?: number;
}

export interface MemorySearchResult {
  memories: Memory[];
  total: number;
  hasMore: boolean;
}

export class MemoryStorageService {
  /**
   * Create a new memory
   */
  async createMemory(input: CreateMemoryInput): Promise<Memory> {
    const memory = await prisma.memory.create({
      data: {
        userId: input.userId,
        content: input.content,
        category: input.category || 'other',
        conversationId: input.conversationId || null,
        relevanceScore: input.relevanceScore || 1.0,
        embedding: input.embedding || [],
        embeddingModel: input.embeddingModel || 'text-embedding-3-small',
        embeddingProvider: input.embeddingProvider || 'openai',
        extractionTrigger: input.extractionTrigger || 'manual',
        isActive: true
      }
    });

    // Invalidate user's memory cache
    queryCache.invalidateByTag(`user:${input.userId}`);

    return memory as Memory;
  }

  /**
   * Get memory by ID
   */
  async getMemory(memoryId: string): Promise<Memory | null> {
    const memory = await prisma.memory.findUnique({
      where: { id: memoryId }
    });

    return memory as Memory | null;
  }

  /**
   * Update memory
   */
  async updateMemory(memoryId: string, input: UpdateMemoryInput): Promise<Memory> {
    const memory = await prisma.memory.update({
      where: { id: memoryId },
      data: {
        ...input,
        updatedAt: new Date()
      }
    });

    // Invalidate cache
    queryCache.invalidateByTag(`user:${memory.userId}`);

    return memory as Memory;
  }

  /**
   * Delete memory (soft delete by setting isActive to false)
   */
  async deleteMemory(memoryId: string): Promise<void> {
    const memory = await prisma.memory.findUnique({
      where: { id: memoryId }
    });

    if (memory) {
      await prisma.memory.update({
        where: { id: memoryId },
        data: { isActive: false }
      });

      // Invalidate cache
      queryCache.invalidateByTag(`user:${memory.userId}`);
    }
  }

  /**
   * Search memories
   */
  async searchMemories(query: MemorySearchQuery): Promise<MemorySearchResult> {
    const limit = query.limit || 20;
    const offset = query.offset || 0;

    const whereClause: any = {
      userId: query.userId,
      isActive: true
    };

    if (query.category) {
      whereClause.category = query.category;
    }

    if (query.query) {
      whereClause.OR = [
        {
          content: {
            contains: query.query,
            mode: 'insensitive'
          }
        }
      ];
    }

    const [memories, total] = await Promise.all([
      prisma.memory.findMany({
        where: whereClause,
        orderBy: [
          { relevanceScore: 'desc' },
          { createdAt: 'desc' }
        ],
        take: limit,
        skip: offset
      }),
      prisma.memory.count({ where: whereClause })
    ]);

    return {
      memories: memories as Memory[],
      total,
      hasMore: offset + memories.length < total
    };
  }

  /**
   * Get memories by user
   */
  async getMemoriesByUser(userId: string, limit: number = 50): Promise<Memory[]> {
    const memories = await prisma.memory.findMany({
      where: {
        userId,
        isActive: true
      },
      orderBy: [
        { relevanceScore: 'desc' },
        { createdAt: 'desc' }
      ],
      take: limit
    });

    return memories as Memory[];
  }

  /**
   * Get memories by conversation
   */
  async getMemoriesByConversation(conversationId: string): Promise<Memory[]> {
    const memories = await prisma.memory.findMany({
      where: {
        conversationId,
        isActive: true
      },
      orderBy: { createdAt: 'desc' }
    });

    return memories as Memory[];
  }

  /**
   * Find similar memories
   */
  async findSimilarMemories(memory: Memory, threshold: number = 0.8): Promise<Memory[]> {
    // This would typically use vector similarity search
    // For now, we'll use a simple text similarity approach
    const allMemories = await prisma.memory.findMany({
      where: {
        userId: memory.userId,
        isActive: true,
        id: { not: memory.id }
      }
    });

    // Simple text similarity (would be replaced with vector similarity)
    const similarMemories = allMemories.filter(other => {
      const similarity = this.calculateTextSimilarity(memory.content, other.content);
      return similarity >= threshold;
    });

    return similarMemories as Memory[];
  }

  /**
   * Clean up old memories
   */
  async cleanupOldMemories(userId: string, retentionDays: number): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    const result = await prisma.memory.updateMany({
      where: {
        userId,
        isActive: true,
        createdAt: {
          lt: cutoffDate
        },
        relevanceScore: {
          lt: 0.3 // Low relevance memories
        }
      },
      data: {
        isActive: false
      }
    });

    // Invalidate cache
    queryCache.invalidateByTag(`user:${userId}`);

    return result.count;
  }

  /**
   * Get memory statistics
   */
  async getMemoryStats(userId: string): Promise<{
    total: number;
    active: number;
    inactive: number;
    categories: Record<string, number>;
    averageRelevance: number;
  }> {
    const [total, active, inactive, categories, avgRelevance] = await Promise.all([
      prisma.memory.count({ where: { userId } }),
      prisma.memory.count({ where: { userId, isActive: true } }),
      prisma.memory.count({ where: { userId, isActive: false } }),
      prisma.memory.groupBy({
        by: ['category'],
        where: { userId, isActive: true },
        _count: { category: true }
      }),
      prisma.memory.aggregate({
        where: { userId, isActive: true },
        _avg: { relevanceScore: true }
      })
    ]);

    const categoryStats: Record<string, number> = {};
    categories.forEach(cat => {
      categoryStats[cat.category] = cat._count.category;
    });

    return {
      total,
      active,
      inactive,
      categories: categoryStats,
      averageRelevance: avgRelevance._avg.relevanceScore || 0
    };
  }

  /**
   * Simple text similarity calculation
   */
  private calculateTextSimilarity(text1: string, text2: string): number {
    const words1 = new Set(text1.toLowerCase().split(/\s+/));
    const words2 = new Set(text2.toLowerCase().split(/\s+/));
    
    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const union = new Set([...words1, ...words2]);
    
    return union.size > 0 ? intersection.size / union.size : 0;
  }
}

// Export singleton instance
export const memoryStorageService = new MemoryStorageService();

// Export function for backward compatibility
export const getMemoryStorageService = () => memoryStorageService;