import { NextRequest, NextResponse } from 'next/server';
import { memoryStorageService } from '../../features/memory/services/memory-storage';
import { ensureAuthenticatedUser } from '../../lib/auth/middleware';

/**
 * GET /api/memory
 * Get memories for a user with optional filtering
 */
export async function GET(request: NextRequest) {
  try {
    // Ensure user is authenticated
    const { userId, response } = await ensureAuthenticatedUser(request);
    if (response) return response;

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const query = searchParams.get('query');
    const limit = searchParams.get('limit');
    const offset = searchParams.get('offset');
    
    // If search parameters provided, use search
    if (query || category || limit || offset) {
      const searchResult = await memoryStorageService.searchMemories({
        userId,
        query: query || undefined,
        category: category || undefined,
        limit: limit ? parseInt(limit) : undefined,
        offset: offset ? parseInt(offset) : undefined
      });
      
      return NextResponse.json(searchResult);
    }
    
    // Otherwise, get all memories for user
    const memories = await memoryStorageService.getMemoriesByUser(userId);
    
    return NextResponse.json({
      memories,
      total: memories.length,
      hasMore: false
    });
  } catch (error) {
    console.error('[Memory API] Failed to get memories:', error);
    return NextResponse.json(
      { error: 'Failed to get memories' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/memory
 * Create a new memory
 */
export async function POST(request: NextRequest) {
  try {
    // Ensure user is authenticated
    const { userId, response } = await ensureAuthenticatedUser(request);
    if (response) return response;

    const data = await request.json();
    
    // Validate required fields
    if (!data.content) {
      return NextResponse.json(
        { error: 'Content is required' },
        { status: 400 }
      );
    }
    
    // Create memory using service
    const newMemory = await memoryStorageService.createMemory({
      userId: userId,
      content: data.content,
      category: data.category,
      conversationId: data.conversationId,
      relevanceScore: data.relevanceScore,
      embedding: data.embedding,
      embeddingModel: data.embeddingModel,
      embeddingProvider: data.embeddingProvider,
      extractionTrigger: data.extractionTrigger
    });
    
    console.log('[Memory API] Created memory:', newMemory.id);
    
    return NextResponse.json(newMemory, { status: 201 });
  } catch (error) {
    console.error('[Memory API] Failed to create memory:', error);
    return NextResponse.json(
      { error: 'Failed to create memory' },
      { status: 500 }
    );
  }
}