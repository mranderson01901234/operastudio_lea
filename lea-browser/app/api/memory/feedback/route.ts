import { NextRequest, NextResponse } from 'next/server';
import { memoryFeedbackService } from '../../../../features/memory/services/memory-feedback';

export async function POST(request: NextRequest) {
  try {
    const { memoryId, conversationId, wasHelpful, userFeedback } = await request.json();
    
    if (!memoryId || !conversationId || typeof wasHelpful !== 'boolean') {
      return NextResponse.json(
        { error: 'Missing required fields: memoryId, conversationId, wasHelpful' },
        { status: 400 }
      );
    }
    
    await memoryFeedbackService.recordFeedback({
      memoryId,
      conversationId,
      wasHelpful,
      userFeedback
    });
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Memory feedback failed:', error);
    return NextResponse.json(
      { error: 'Failed to record feedback' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const memoryId = searchParams.get('memoryId');
    const userId = searchParams.get('userId');
    
    if (!memoryId && !userId) {
      return NextResponse.json(
        { error: 'Either memoryId or userId is required' },
        { status: 400 }
      );
    }
    
    let stats;
    if (memoryId) {
      stats = await memoryFeedbackService.getMemoryFeedbackStats(memoryId);
    } else {
      stats = await memoryFeedbackService.getUserFeedbackStats(userId!);
    }
    
    return NextResponse.json({ stats });
  } catch (error) {
    console.error('Failed to get feedback stats:', error);
    return NextResponse.json(
      { error: 'Failed to get feedback statistics' },
      { status: 500 }
    );
  }
}
