/**
 * Tag-Based Query Cache System
 * FIX #3: Replaces regex-based cache invalidation with precise tag-based control
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
  createdAt: number;
  tags: string[]; // FIX: Add tags for smart invalidation
  hitCount: number;
  lastAccessed: number;
}

interface CacheStats {
  size: number;
  ttl: number;
  oldestEntry: number;
  hitRate: number;
  totalHits: number;
  totalMisses: number;
}

export class QueryCache {
  private cache = new Map<string, CacheEntry<any>>();
  private ttl = 5 * 60 * 1000; // 5 minutes default TTL
  private maxSize = 1000; // Maximum number of entries
  private totalHits = 0;
  private totalMisses = 0;

  /**
   * Get data from cache
   */
  async get<T>(key: string): Promise<T | null> {
    const entry = this.cache.get(key);
    
    if (!entry || Date.now() > entry.expiresAt) {
      this.totalMisses++;
      if (entry) {
        this.cache.delete(key);
      }
      return null;
    }
    
    // Update access statistics
    entry.hitCount++;
    entry.lastAccessed = Date.now();
    this.totalHits++;
    
    return entry.data as T;
  }
  
  /**
   * Set data in cache with tags
   * FIX: Add tags parameter for precise invalidation
   */
  set<T>(key: string, data: T, tags: string[] = [], customTtl?: number): void {
    // Check cache size limit
    if (this.cache.size >= this.maxSize) {
      this.evictOldestEntry();
    }
    
    const ttl = customTtl || this.ttl;
    this.cache.set(key, {
      data,
      expiresAt: Date.now() + ttl,
      createdAt: Date.now(),
      tags: [...new Set(tags)], // Remove duplicate tags
      hitCount: 0,
      lastAccessed: Date.now()
    });
  }
  
  /**
   * FIX: Tag-based invalidation instead of regex
   */
  invalidateByTag(tag: string): number {
    let invalidatedCount = 0;
    
    for (const [key, entry] of this.cache.entries()) {
      if (entry.tags.includes(tag)) {
        this.cache.delete(key);
        invalidatedCount++;
      }
    }
    
    console.log(`[Cache] Invalidated ${invalidatedCount} entries with tag: ${tag}`);
    return invalidatedCount;
  }
  
  /**
   * Invalidate multiple tags at once
   */
  invalidateByTags(tags: string[]): number {
    let totalInvalidated = 0;
    
    for (const tag of tags) {
      totalInvalidated += this.invalidateByTag(tag);
    }
    
    return totalInvalidated;
  }
  
  /**
   * Keep old method for compatibility but prefer tags
   */
  invalidate(pattern: string): number {
    const regex = new RegExp(pattern);
    let invalidatedCount = 0;
    
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key);
        invalidatedCount++;
      }
    }
    
    console.log(`[Cache] Invalidated ${invalidatedCount} entries matching pattern: ${pattern}`);
    return invalidatedCount;
  }
  
  /**
   * Clear all cache entries
   */
  clear(): void {
    this.cache.clear();
    console.log('[Cache] All entries cleared');
  }
  
  /**
   * Get cache statistics
   */
  getStats(): CacheStats {
    const entries = Array.from(this.cache.values());
    
    return {
      size: this.cache.size,
      ttl: this.ttl,
      oldestEntry: entries.length > 0 ? Math.min(...entries.map(e => e.createdAt)) : 0,
      hitRate: this.totalHits + this.totalMisses > 0 ? 
        this.totalHits / (this.totalHits + this.totalMisses) : 0,
      totalHits: this.totalHits,
      totalMisses: this.totalMisses
    };
  }
  
  /**
   * Get entries by tag
   */
  getEntriesByTag(tag: string): Array<{ key: string; entry: CacheEntry<any> }> {
    const results: Array<{ key: string; entry: CacheEntry<any> }> = [];
    
    for (const [key, entry] of this.cache.entries()) {
      if (entry.tags.includes(tag)) {
        results.push({ key, entry });
      }
    }
    
    return results;
  }
  
  /**
   * Evict the oldest entry (LRU eviction)
   */
  private evictOldestEntry(): void {
    let oldestKey = '';
    let oldestTime = Date.now();
    
    for (const [key, entry] of this.cache.entries()) {
      if (entry.lastAccessed < oldestTime) {
        oldestTime = entry.lastAccessed;
        oldestKey = key;
      }
    }
    
    if (oldestKey) {
      this.cache.delete(oldestKey);
      console.log(`[Cache] Evicted oldest entry: ${oldestKey}`);
    }
  }
  
  /**
   * Clean expired entries
   */
  cleanup(): number {
    const now = Date.now();
    let cleanedCount = 0;
    
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
        cleanedCount++;
      }
    }
    
    if (cleanedCount > 0) {
      console.log(`[Cache] Cleaned ${cleanedCount} expired entries`);
    }
    
    return cleanedCount;
  }
  
  /**
   * Set cache configuration
   */
  configure(options: {
    ttl?: number;
    maxSize?: number;
  }): void {
    if (options.ttl !== undefined) {
      this.ttl = options.ttl;
    }
    if (options.maxSize !== undefined) {
      this.maxSize = options.maxSize;
    }
  }
}

// Global cache instance
export const queryCache = new QueryCache();

// Convenience functions for common cache operations
export const cacheHelpers = {
  /**
   * Cache user-specific data
   */
  setUserData: <T>(userId: string, key: string, data: T, customTtl?: number) => {
    queryCache.set(`user:${userId}:${key}`, data, [`user:${userId}`, 'user-data'], customTtl);
  },
  
  /**
   * Get user-specific data
   */
  getUserData: <T>(userId: string, key: string): Promise<T | null> => {
    return queryCache.get(`user:${userId}:${key}`);
  },
  
  /**
   * Invalidate all user data
   */
  invalidateUserData: (userId: string) => {
    return queryCache.invalidateByTag(`user:${userId}`);
  },
  
  /**
   * Cache conversation-specific data
   */
  setConversationData: <T>(conversationId: string, key: string, data: T, customTtl?: number) => {
    queryCache.set(`conversation:${conversationId}:${key}`, data, [`conversation:${conversationId}`, 'conversation-data'], customTtl);
  },
  
  /**
   * Get conversation-specific data
   */
  getConversationData: <T>(conversationId: string, key: string): Promise<T | null> => {
    return queryCache.get(`conversation:${conversationId}:${key}`);
  },
  
  /**
   * Invalidate all conversation data
   */
  invalidateConversationData: (conversationId: string) => {
    return queryCache.invalidateByTag(`conversation:${conversationId}`);
  },
  
  /**
   * Cache memory data
   */
  setMemoryData: <T>(userId: string, key: string, data: T, customTtl?: number) => {
    queryCache.set(`memory:${userId}:${key}`, data, [`user:${userId}`, 'memory'], customTtl);
  },
  
  /**
   * Get memory data
   */
  getMemoryData: <T>(userId: string, key: string): Promise<T | null> => {
    return queryCache.get(`memory:${userId}:${key}`);
  },
  
  /**
   * Invalidate all memory data for a user
   */
  invalidateMemoryData: (userId: string) => {
    return queryCache.invalidateByTags([`user:${userId}`, 'memory']);
  }
};

// Auto-cleanup expired entries every 5 minutes
setInterval(() => {
  queryCache.cleanup();
}, 5 * 60 * 1000);

// Usage examples:
// queryCache.set('memories:user123', memories, ['user:123', 'memories']);
// queryCache.set('conversation:conv456', conversation, ['conversation:conv456', 'conversation-data']);
// 
// // On memory update:
// queryCache.invalidateByTag('user:123');
// 
// // On conversation update:
// queryCache.invalidateByTag('conversation:conv456');
