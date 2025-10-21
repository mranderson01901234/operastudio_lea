import { NextRequest, NextResponse } from 'next/server';
import { memoryAnalyticsService } from '../../../../features/memory/services/memory-analytics';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const days = parseInt(searchParams.get('days') || '30');
    const format = searchParams.get('format') as 'json' | 'csv' || 'json';
    
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }
    
    const analytics = await memoryAnalyticsService.getAnalyticsForPeriod(userId, days);
    
    if (format === 'csv') {
      const csv = await memoryAnalyticsService.exportAnalytics(userId, 'csv');
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="memory-analytics-${userId}-${days}days.csv"`
        }
      });
    }
    
    return NextResponse.json({ analytics });
  } catch (error) {
    console.error('Failed to get memory analytics:', error);
    return NextResponse.json(
      { error: 'Failed to get analytics data' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId, timeRange, exportFormat } = await request.json();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }
    
    let analytics;
    if (timeRange) {
      analytics = await memoryAnalyticsService.getMemoryAnalytics(userId, timeRange);
    } else {
      analytics = await memoryAnalyticsService.getMemoryAnalytics(userId);
    }
    
    if (exportFormat === 'csv') {
      const csv = await memoryAnalyticsService.exportAnalytics(userId, 'csv');
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="memory-analytics-${userId}.csv"`
        }
      });
    }
    
    return NextResponse.json({ analytics });
  } catch (error) {
    console.error('Failed to get memory analytics:', error);
    return NextResponse.json(
      { error: 'Failed to get analytics data' },
      { status: 500 }
    );
  }
}
