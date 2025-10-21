#!/usr/bin/env tsx

import { PrismaClient } from '../app/generated/prisma';
import { performance } from 'perf_hooks';

const prisma = new PrismaClient();

async function testDatabaseConnection() {
  console.log('🔍 Testing database connection...');
  
  try {
    await prisma.$connect();
    console.log('✅ Database connection successful');
    
    // Test basic query
    const start = performance.now();
    await prisma.$queryRaw`SELECT 1 as test`;
    const end = performance.now();
    
    console.log(`⚡ Query response time: ${(end - start).toFixed(2)}ms`);
    
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    process.exit(1);
  }
}

async function testIndexes() {
  console.log('\n🔍 Testing database indexes...');
  
  try {
    // Test if tables exist
    const tables = await prisma.$queryRaw`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('memories', 'memory_usage', 'conversations', 'users')
    `;
    
    console.log('✅ Tables found:', (tables as any[]).map(t => t.table_name));
    
    // Test if GIN index exists
    const indexes = await prisma.$queryRaw`
      SELECT indexname, indexdef 
      FROM pg_indexes 
      WHERE tablename = 'memories' 
      AND indexname = 'idx_memories_content_fts'
    `;
    
    if ((indexes as any[]).length > 0) {
      console.log('✅ GIN index for full-text search found');
    } else {
      console.log('⚠️  GIN index not found - migration may not have run');
    }
    
  } catch (error) {
    console.error('❌ Index test failed:', error);
  }
}

async function benchmarkQuery() {
  console.log('\n🔍 Benchmarking query performance...');
  
  try {
    // Create test data
    const testUser = await prisma.user.create({
      data: {
        email: `test-${Date.now()}@example.com`,
        clerkUserId: `test-clerk-${Date.now()}`,
        name: 'Test User'
      }
    });
    
    // Create test memories
    const memories = [];
    for (let i = 0; i < 10; i++) {
      memories.push({
        userId: testUser.id,
        content: `Test memory ${i} with some technical content about programming and APIs`,
        category: 'topic',
        embedding: Array.from({ length: 1536 }, () => Math.random()), // Mock embedding
        relevanceScore: Math.random()
      });
    }
    
    await prisma.memory.createMany({ data: memories });
    
    // Benchmark full-text search
    const start = performance.now();
    const results = await prisma.$queryRaw`
      SELECT * FROM memories
      WHERE user_id = ${testUser.id}
      AND to_tsvector('english', content) @@ plainto_tsquery('english', 'programming')
      ORDER BY ts_rank_cd(to_tsvector('english', content), plainto_tsquery('english', 'programming')) DESC
      LIMIT 5
    `;
    const end = performance.now();
    
    console.log(`⚡ Full-text search: ${(end - start).toFixed(2)}ms`);
    console.log(`📊 Results found: ${(results as any[]).length}`);
    
    // Cleanup
    await prisma.user.delete({ where: { id: testUser.id } });
    
  } catch (error) {
    console.error('❌ Benchmark failed:', error);
  }
}

async function main() {
  console.log('🚀 LEA Browser Database Test Suite\n');
  
  await testDatabaseConnection();
  await testIndexes();
  await benchmarkQuery();
  
  console.log('\n✅ All tests completed');
  
  await prisma.$disconnect();
}

main().catch(console.error);
