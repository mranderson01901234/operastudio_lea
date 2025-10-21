import { NextRequest, NextResponse } from 'next/server';
import { conversationService } from '../../../features/chat/services/conversation-service';

/**
 * GET /api/conversations/[id]
 * Get a specific conversation with message count
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Get conversation with stats
    const conversation = await conversationService.getConversationWithStats(id);
    
    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(conversation);
  } catch (error) {
    console.error('[Conversations API] Failed to get conversation:', error);
    return NextResponse.json(
      { error: 'Failed to get conversation' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/conversations/[id]
 * Update a conversation
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const updates = await req.json();

    // Check if conversation exists
    const existingConversation = await conversationService.getConversation(id);
    if (!existingConversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    // Update conversation
    const updatedConversation = await conversationService.updateConversation(id, {
      title: updates.title,
      model: updates.model,
      archived: updates.archived
    });

    console.log('[Conversations API] Updated conversation:', id);

    return NextResponse.json(updatedConversation);
  } catch (error) {
    console.error('[Conversations API] Failed to update conversation:', error);
    return NextResponse.json(
      { error: 'Failed to update conversation' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/conversations/[id]
 * Delete a conversation
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Check if conversation exists
    const existingConversation = await conversationService.getConversation(id);
    if (!existingConversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    // Delete conversation (hard delete - removes all messages too via cascade)
    await conversationService.deleteConversation(id);

    console.log('[Conversations API] Deleted conversation:', id);

    return NextResponse.json({ 
      success: true, 
      message: 'Conversation deleted successfully' 
    });
  } catch (error) {
    console.error('[Conversations API] Failed to delete conversation:', error);
    return NextResponse.json(
      { error: 'Failed to delete conversation' },
      { status: 500 }
    );
  }
}
