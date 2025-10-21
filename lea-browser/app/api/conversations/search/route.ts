import { NextRequest, NextResponse } from 'next/server';
import { conversationService } from '../../../features/chat/services/conversation-service';

/**
 * GET /api/conversations/search
 * Search conversations by title
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q');
    const userId = searchParams.get('userId');
    const limit = parseInt(searchParams.get('limit') || '20');

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    if (!query || query.length < 2) {
      return NextResponse.json([]);
    }

    // Search conversations using service
    const results = await conversationService.searchConversations(
      userId,
      query,
      limit
    );

    console.log('[Conversations API] Search completed:', {
      userId,
      query,
      found: results.length
    });

    return NextResponse.json(results);
  } catch (error) {
    console.error('[Conversations API] Search failed:', error);
    return NextResponse.json(
      { error: 'Search failed' },
      { status: 500 }
    );
  }
}
