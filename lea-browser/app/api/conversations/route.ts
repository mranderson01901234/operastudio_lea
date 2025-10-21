import { NextRequest, NextResponse } from 'next/server';
import { conversationService } from '../../features/chat/services/conversation-service';
import { ensureAuthenticatedUser } from '../../lib/auth/middleware';

/**
 * GET /api/conversations
 * Get conversations for a user with pagination
 */
export async function GET(req: NextRequest) {
  try {
    // Ensure user is authenticated
    const { userId, response } = await ensureAuthenticatedUser(req);
    if (response) return response;

    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get('limit') || '20');
    const before = searchParams.get('before');

    // Get conversations from database
    const result = await conversationService.getConversationsByUser(
      userId,
      limit,
      before ? new Date(before) : undefined
    );

    console.log('[Conversations API] Retrieved conversations:', {
      userId,
      count: result.conversations.length,
      total: result.total
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('[Conversations API] Failed to get conversations:', error);
    return NextResponse.json(
      { error: 'Failed to get conversations' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/conversations
 * Create a new conversation
 */
export async function POST(req: NextRequest) {
  try {
    // Ensure user is authenticated
    const { userId, response } = await ensureAuthenticatedUser(req);
    if (response) return response;

    const { title, model } = await req.json();

    // Create new conversation
    const newConversation = await conversationService.createConversation({
      userId,
      title: title || 'New Chat',
      model: model || 'opera-auto'
    });

    console.log('[Conversations API] Created conversation:', newConversation.id);

    return NextResponse.json(newConversation, { status: 201 });
  } catch (error) {
    console.error('[Conversations API] Failed to create conversation:', error);
    return NextResponse.json(
      { error: 'Failed to create conversation' },
      { status: 500 }
    );
  }
}
