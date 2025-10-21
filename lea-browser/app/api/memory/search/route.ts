import { NextRequest, NextResponse } from 'next/server';
import { memoryStorageService } from '../../../features/memory/services/memory-storage';

/**
 * POST /api/memory/search
 * Search memories with advanced filtering
 */
export async function POST(request: NextRequest) {
  try {
    const searchQuery = await request.json();
    
    // Validate required fields
    if (!searchQuery.userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }
    
    // Perform search using service
    const searchResult = await memoryStorageService.searchMemories({
      userId: searchQuery.userId,
      query: searchQuery.query,
      category: searchQuery.category,
      limit: searchQuery.limit || 20,
      offset: searchQuery.offset || 0
    });
    
    console.log('[Memory API] Search completed:', {
      userId: searchQuery.userId,
      query: searchQuery.query,
      found: searchResult.memories.length
    });
    
    return NextResponse.json({
      ...searchResult,
      page: Math.floor((searchQuery.offset || 0) / (searchQuery.limit || 20)) + 1,
      limit: searchQuery.limit || 20
    });
  } catch (error) {
    console.error('[Memory API] Memory search failed:', error);
    return NextResponse.json(
      { error: 'Memory search failed' },
      { status: 500 }
    );
  }
}