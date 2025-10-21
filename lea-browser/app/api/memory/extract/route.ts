import { NextRequest, NextResponse } from 'next/server';
import { triggerMemoryExtraction } from '../../../features/memory/services/memory-extraction';

export async function POST(request: NextRequest) {
  try {
    const { conversationId } = await request.json();
    
    if (!conversationId) {
      return NextResponse.json(
        { error: 'Conversation ID is required' },
        { status: 400 }
      );
    }
    
    // Trigger memory extraction
    await triggerMemoryExtraction(conversationId);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Memory extraction failed:', error);
    return NextResponse.json(
      { error: 'Memory extraction failed' },
      { status: 500 }
    );
  }
}