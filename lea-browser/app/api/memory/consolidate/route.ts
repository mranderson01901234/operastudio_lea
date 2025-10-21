import { NextRequest, NextResponse } from 'next/server';
import { memoryConsolidationService } from '../../../../features/memory/services/memory-consolidation';

export async function POST(request: NextRequest) {
  try {
    const { userId, timeWindow = 'monthly' } = await request.json();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }
    
    const result = await memoryConsolidationService.consolidateSimilarMemories(
      userId,
      timeWindow as 'daily' | 'weekly' | 'monthly'
    );
    
    return NextResponse.json({ 
      success: true,
      result
    });
  } catch (error) {
    console.error('Memory consolidation failed:', error);
    return NextResponse.json(
      { error: 'Memory consolidation failed' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }
    
    const stats = await memoryConsolidationService.getConsolidationStats(userId);
    
    return NextResponse.json({ stats });
  } catch (error) {
    console.error('Failed to get consolidation stats:', error);
    return NextResponse.json(
      { error: 'Failed to get consolidation statistics' },
      { status: 500 }
    );
  }
}
