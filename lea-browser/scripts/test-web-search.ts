/**
 * Test web search functionality
 * Run with: npx tsx scripts/test-web-search.ts
 */

import { config } from 'dotenv';
import { resolve } from 'path';

// Load environment variables
config({ path: resolve(__dirname, '../.env.local') });
config({ path: resolve(__dirname, '../.env') });

import { searchWeb } from '../app/lib/services/web-search';
import { classifyQuery } from '../app/lib/services/query-classifier';

async function testWebSearch() {
  console.log('🧪 Testing Web Search Functionality\n');
  console.log('=' .repeat(70));

  // Test queries
  const testQueries = [
    'What is the latest news about AI in 2025?',
    'Hello, how are you?',
    'Tell me about the weather today',
    'What are the best restaurants near me?',
    'Search for TypeScript tutorials',
  ];

  for (const query of testQueries) {
    console.log(`\n📝 Query: "${query}"`);
    console.log('-'.repeat(70));

    // Test classification
    const classification = classifyQuery(query);
    console.log(`\n🔍 Classification:`);
    console.log(`   Use Web Search: ${classification.useWebSearch}`);
    console.log(`   Query Type: ${classification.queryType}`);
    console.log(`   Confidence: ${(classification.confidence * 100).toFixed(0)}%`);
    console.log(`   Reasoning: ${classification.reasoning}`);

    // Perform web search if recommended
    if (classification.useWebSearch) {
      try {
        console.log(`\n🌐 Performing web search...`);
        const startTime = Date.now();
        const results = await searchWeb(query, 3);
        const duration = Date.now() - startTime;

        console.log(`\n✅ Search completed in ${duration}ms`);
        console.log(`   Source: ${results.source}`);
        console.log(`   Results found: ${results.results.length}`);

        if (results.results.length > 0) {
          console.log(`\n📄 Top Result:`);
          const topResult = results.results[0];
          console.log(`   Title: ${topResult.title}`);
          console.log(`   URL: ${topResult.url}`);
          console.log(`   Snippet: ${topResult.snippet.substring(0, 100)}...`);
        }
      } catch (error) {
        console.error(`\n❌ Search failed:`, error instanceof Error ? error.message : error);
      }
    } else {
      console.log(`\n⏭️  Skipping web search (not needed)`);
    }

    console.log('');
  }

  console.log('=' .repeat(70));
  console.log('\n✨ Testing complete!');
}

// Run tests
testWebSearch()
  .then(() => {
    console.log('\n🎉 All tests completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Test failed:', error);
    process.exit(1);
  });

