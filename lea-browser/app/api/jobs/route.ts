import { NextRequest, NextResponse } from 'next/server';
import { backgroundJobsService } from '../../../features/memory/services/background-jobs';

export async function GET(request: NextRequest) {
  try {
    const status = backgroundJobsService.getJobStatus();
    
    return NextResponse.json({ 
      jobs: status,
      schedulerRunning: process.env.NODE_ENV === 'production'
    });
  } catch (error) {
    console.error('Failed to get job status:', error);
    return NextResponse.json(
      { error: 'Failed to get job status' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { action, jobName, enabled } = await request.json();
    
    switch (action) {
      case 'run':
        if (!jobName) {
          return NextResponse.json(
            { error: 'Job name is required' },
            { status: 400 }
          );
        }
        
        const result = await backgroundJobsService.runJob(jobName);
        return NextResponse.json({ result });
        
      case 'runAll':
        const results = await backgroundJobsService.runAllJobs();
        return NextResponse.json({ results });
        
      case 'enable':
      case 'disable':
        if (!jobName) {
          return NextResponse.json(
            { error: 'Job name is required' },
            { status: 400 }
          );
        }
        
        backgroundJobsService.setJobEnabled(jobName, action === 'enable');
        return NextResponse.json({ success: true });
        
      case 'setEnabled':
        if (!jobName || typeof enabled !== 'boolean') {
          return NextResponse.json(
            { error: 'Job name and enabled status are required' },
            { status: 400 }
          );
        }
        
        backgroundJobsService.setJobEnabled(jobName, enabled);
        return NextResponse.json({ success: true });
        
      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Job operation failed:', error);
    return NextResponse.json(
      { error: 'Job operation failed' },
      { status: 500 }
    );
  }
}
