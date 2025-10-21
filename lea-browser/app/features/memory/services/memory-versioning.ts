/**
 * Memory Versioning Service
 * Handles memory versioning, history, and rollback functionality
 */

import prisma from '../../../lib/database/prisma';
import { queryCache } from '../../../lib/cache/query-cache';

interface MemoryVersion {
  id: string;
  memoryId: string;
  version: number;
  content: string;
  category: string;
  relevanceScore: number;
  createdAt: Date;
  isActive: boolean;
}

interface VersionHistory {
  memory: MemoryVersion;
  changes: string[];
  previousVersion?: MemoryVersion;
}

export class MemoryVersioningService {
  /**
   * Create a new version of a memory
   */
  async createMemoryVersion(
    memoryId: string,
    updates: {
      content?: string;
      category?: string;
      relevanceScore?: number;
    },
    reason: string = 'manual_update'
  ): Promise<MemoryVersion> {
    try {
      const currentMemory = await prisma.memory.findUnique({
        where: { id: memoryId }
      });
      
      if (!currentMemory) {
        throw new Error('Memory not found');
      }
      
      // Increment version number
      const newVersion = currentMemory.version + 1;
      
      // Mark current version as inactive
      await prisma.memory.update({
        where: { id: memoryId },
        data: { 
          isActive: false,
          previousVersionId: currentMemory.id
        }
      });
      
      // Create new version
      const newMemory = await prisma.memory.create({
        data: {
          userId: currentMemory.userId,
          conversationId: currentMemory.conversationId,
          content: updates.content || currentMemory.content,
          category: updates.category || currentMemory.category,
          relevanceScore: updates.relevanceScore || currentMemory.relevanceScore,
          embedding: currentMemory.embedding,
          embeddingModel: currentMemory.embeddingModel,
          embeddingProvider: currentMemory.embeddingProvider,
          version: newVersion,
          previousVersionId: memoryId,
          isActive: true,
          extractionTrigger: reason
        }
      });
      
      // Invalidate cache
      queryCache.invalidateByTag(`user:${currentMemory.userId}`);
      
      console.log(`[Memory] Created version ${newVersion} for memory ${memoryId}`);
      
      return newMemory as MemoryVersion;
    } catch (error) {
      console.error(`[Memory] Failed to create version for ${memoryId}:`, error);
      throw error;
    }
  }
  
  /**
   * Get version history for a memory
   */
  async getMemoryVersionHistory(memoryId: string): Promise<VersionHistory[]> {
    try {
      // Find the original memory (lowest version)
      const originalMemory = await prisma.memory.findFirst({
        where: { 
          id: memoryId,
          version: 1
        }
      });
      
      if (!originalMemory) {
        return [];
      }
      
      // Get all versions of this memory (by following the chain)
      const versions: MemoryVersion[] = [];
      let currentMemory = originalMemory;
      
      while (currentMemory) {
        versions.push(currentMemory as MemoryVersion);
        
        // Find next version
        const nextVersion = await prisma.memory.findFirst({
          where: {
            previousVersionId: currentMemory.id,
            userId: currentMemory.userId
          }
        });
        
        currentMemory = nextVersion;
      }
      
      // Sort by version number
      versions.sort((a, b) => a.version - b.version);
      
      // Create version history with change descriptions
      const history: VersionHistory[] = [];
      
      for (let i = 0; i < versions.length; i++) {
        const version = versions[i];
        const previousVersion = i > 0 ? versions[i - 1] : undefined;
        
        const changes = this.describeChanges(previousVersion, version);
        
        history.push({
          memory: version,
          changes,
          previousVersion
        });
      }
      
      return history;
    } catch (error) {
      console.error(`[Memory] Failed to get version history for ${memoryId}:`, error);
      return [];
    }
  }
  
  /**
   * Rollback to a previous version
   */
  async rollbackToVersion(
    memoryId: string,
    targetVersion: number,
    reason: string = 'rollback'
  ): Promise<MemoryVersion> {
    try {
      // Find the target version
      const targetMemory = await prisma.memory.findFirst({
        where: {
          id: memoryId,
          version: targetVersion
        }
      });
      
      if (!targetMemory) {
        throw new Error(`Version ${targetVersion} not found`);
      }
      
      // Create a new version based on the target version
      const rollbackMemory = await this.createMemoryVersion(
        memoryId,
        {
          content: targetMemory.content,
          category: targetMemory.category,
          relevanceScore: targetMemory.relevanceScore
        },
        `rollback_to_v${targetVersion}_${reason}`
      );
      
      console.log(`[Memory] Rolled back memory ${memoryId} to version ${targetVersion}`);
      
      return rollbackMemory;
    } catch (error) {
      console.error(`[Memory] Failed to rollback memory ${memoryId}:`, error);
      throw error;
    }
  }
  
  /**
   * Get the latest version of a memory
   */
  async getLatestVersion(memoryId: string): Promise<MemoryVersion | null> {
    try {
      // Find the active version
      const latestMemory = await prisma.memory.findFirst({
        where: {
          id: memoryId,
          isActive: true
        }
      });
      
      return latestMemory as MemoryVersion | null;
    } catch (error) {
      console.error(`[Memory] Failed to get latest version for ${memoryId}:`, error);
      return null;
    }
  }
  
  /**
   * Compare two versions of a memory
   */
  async compareVersions(
    memoryId: string,
    version1: number,
    version2: number
  ): Promise<{
    version1: MemoryVersion;
    version2: MemoryVersion;
    differences: {
      content: boolean;
      category: boolean;
      relevanceScore: boolean;
      changes: string[];
    };
  }> {
    try {
      const [v1, v2] = await Promise.all([
        prisma.memory.findFirst({
          where: { id: memoryId, version: version1 }
        }),
        prisma.memory.findFirst({
          where: { id: memoryId, version: version2 }
        })
      ]);
      
      if (!v1 || !v2) {
        throw new Error('One or both versions not found');
      }
      
      const differences = {
        content: v1.content !== v2.content,
        category: v1.category !== v2.category,
        relevanceScore: v1.relevanceScore !== v2.relevanceScore,
        changes: this.describeChanges(v1, v2)
      };
      
      return {
        version1: v1 as MemoryVersion,
        version2: v2 as MemoryVersion,
        differences
      };
    } catch (error) {
      console.error(`[Memory] Failed to compare versions for ${memoryId}:`, error);
      throw error;
    }
  }
  
  /**
   * Clean up old versions (keep only last N versions)
   */
  async cleanupOldVersions(
    memoryId: string,
    keepVersions: number = 10
  ): Promise<{ deleted: number }> {
    try {
      const versions = await prisma.memory.findMany({
        where: { id: memoryId },
        orderBy: { version: 'desc' }
      });
      
      if (versions.length <= keepVersions) {
        return { deleted: 0 };
      }
      
      const versionsToDelete = versions.slice(keepVersions);
      const versionIds = versionsToDelete.map(v => v.id);
      
      await prisma.memory.deleteMany({
        where: {
          id: { in: versionIds }
        }
      });
      
      console.log(`[Memory] Cleaned up ${versionsToDelete.length} old versions for memory ${memoryId}`);
      
      return { deleted: versionsToDelete.length };
    } catch (error) {
      console.error(`[Memory] Failed to cleanup old versions for ${memoryId}:`, error);
      return { deleted: 0 };
    }
  }
  
  /**
   * Describe changes between two versions
   */
  private describeChanges(
    previousVersion: any,
    currentVersion: MemoryVersion
  ): string[] {
    if (!previousVersion) {
      return ['Initial version'];
    }
    
    const changes: string[] = [];
    
    if (previousVersion.content !== currentVersion.content) {
      changes.push('Content updated');
    }
    
    if (previousVersion.category !== currentVersion.category) {
      changes.push(`Category changed from "${previousVersion.category}" to "${currentVersion.category}"`);
    }
    
    if (Math.abs(previousVersion.relevanceScore - currentVersion.relevanceScore) > 0.01) {
      const change = currentVersion.relevanceScore > previousVersion.relevanceScore ? 'increased' : 'decreased';
      changes.push(`Relevance score ${change} from ${previousVersion.relevanceScore.toFixed(2)} to ${currentVersion.relevanceScore.toFixed(2)}`);
    }
    
    if (changes.length === 0) {
      changes.push('No significant changes detected');
    }
    
    return changes;
  }
  
  /**
   * Get versioning statistics for a user
   */
  async getVersioningStats(userId: string): Promise<{
    totalMemories: number;
    totalVersions: number;
    averageVersionsPerMemory: number;
    memoriesWithMultipleVersions: number;
  }> {
    try {
      const [totalMemories, totalVersions, memoriesWithMultipleVersions] = await Promise.all([
        prisma.memory.count({
          where: { userId, isActive: true }
        }),
        prisma.memory.count({
          where: { userId }
        }),
        prisma.memory.count({
          where: {
            userId,
            version: { gt: 1 }
          }
        })
      ]);
      
      const averageVersionsPerMemory = totalMemories > 0 ? totalVersions / totalMemories : 0;
      
      return {
        totalMemories,
        totalVersions,
        averageVersionsPerMemory,
        memoriesWithMultipleVersions
      };
    } catch (error) {
      console.error(`[Memory] Failed to get versioning stats for ${userId}:`, error);
      return {
        totalMemories: 0,
        totalVersions: 0,
        averageVersionsPerMemory: 0,
        memoriesWithMultipleVersions: 0
      };
    }
  }
}

// Export singleton instance
export const memoryVersioningService = new MemoryVersioningService();
