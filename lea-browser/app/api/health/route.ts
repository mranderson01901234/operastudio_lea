import { NextRequest, NextResponse } from 'next/server';
import prisma from '../../lib/database/prisma';
import { queryCache } from '../../lib/cache/query-cache';

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    // Check database connection
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const dbLatency = Date.now() - dbStart;
    
    // Check cache status
    const cacheStats = queryCache.getStats();
    
    // Check environment variables
    const envCheck = {
      database: !!process.env.DATABASE_URL,
      openai: !!process.env.OPENAI_API_KEY,
      anthropic: !!process.env.ANTHROPIC_API_KEY,
    };
    
    // Check memory usage
    const memoryUsage = process.memoryUsage();
    
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      checks: {
        database: {
          status: 'healthy',
          latency: `${dbLatency}ms`,
          connection: 'active'
        },
        cache: {
          status: cacheStats.size < 1000 ? 'healthy' : 'warning',
          size: cacheStats.size,
          hitRate: `${(cacheStats.hitRate * 100).toFixed(1)}%`,
          oldestEntry: cacheStats.oldestEntry ? new Date(cacheStats.oldestEntry).toISOString() : null
        },
        environment: {
          status: Object.values(envCheck).every(Boolean) ? 'healthy' : 'warning',
          variables: envCheck
        },
        memory: {
          status: memoryUsage.heapUsed < 100 * 1024 * 1024 ? 'healthy' : 'warning', // 100MB threshold
          heapUsed: `${Math.round(memoryUsage.heapUsed / 1024 / 1024)}MB`,
          heapTotal: `${Math.round(memoryUsage.heapTotal / 1024 / 1024)}MB`,
          external: `${Math.round(memoryUsage.external / 1024 / 1024)}MB`
        }
      },
      responseTime: `${Date.now() - startTime}ms`
    };
    
    // Determine overall status
    const overallStatus = Object.values(health.checks).every(check => check.status === 'healthy') ? 'healthy' : 'warning';
    health.status = overallStatus;
    
    const statusCode = overallStatus === 'healthy' ? 200 : 503;
    
    return NextResponse.json(health, { status: statusCode });
  } catch (error) {
    const health = {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error',
      responseTime: `${Date.now() - startTime}ms`
    };
    
    return NextResponse.json(health, { status: 503 });
  }
}
