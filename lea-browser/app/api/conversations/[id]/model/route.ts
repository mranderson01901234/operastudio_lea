import { NextRequest, NextResponse } from 'next/server';
import { conversationService } from '../../../../features/chat/services/conversation-service';

/**
 * PATCH /api/conversations/[id]/model
 * Update the model for a conversation
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: conversationId } = await params;
    const { model } = await req.json();

    if (!model || typeof model !== 'string') {
      return NextResponse.json(
        { error: 'Model is required' },
        { status: 400 }
      );
    }

    // Check if conversation exists
    const conversation = await conversationService.getConversation(conversationId);
    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    // Update conversation model
    await conversationService.updateConversation(conversationId, { model });

    console.log(`[Conversation API] Updated model to ${model} for conversation ${conversationId}`);

    return NextResponse.json({
      success: true,
      model,
    });
  } catch (error) {
    console.error('[Conversation API] Error updating model:', error);
    return NextResponse.json(
      { error: 'Failed to update model' },
      { status: 500 }
    );
  }
}

