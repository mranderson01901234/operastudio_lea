/**
 * Memory Analytics Service
 * Stub - Will be implemented in Week 2
 */

export class MemoryAnalyticsService {
  async getMemoryStats(userId: string) {
    return {
      totalMemories: 0,
      activeMemories: 0,
      recentMemories: 0,
    };
  }
}

export const memoryAnalyticsService = new MemoryAnalyticsService();
