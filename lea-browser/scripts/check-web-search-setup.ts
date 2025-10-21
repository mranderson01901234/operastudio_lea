/**
 * Check Web Search Setup
 * Validates that web search API keys are properly configured
 * Run with: npx tsx scripts/check-web-search-setup.ts
 */

import { config } from 'dotenv';
import { resolve } from 'path';

// Load environment variables
config({ path: resolve(__dirname, '../.env.local') });
config({ path: resolve(__dirname, '../.env') });

import { getSystemApiKey } from '../app/lib/services/system-api-keys';
import { searchWeb } from '../app/lib/services/web-search';

async function checkWebSearchSetup() {
  console.log('\n🔍 Web Search Configuration Check');
  console.log('=' .repeat(70));

  let hasErrors = false;

  // Check 1: Environment Variables
  console.log('\n1️⃣  Checking Environment Variables...');
  console.log('-'.repeat(70));
  
  const braveEnv = process.env.BRAVE_API_KEY;
  const serpEnv = process.env.SERP_API_KEY;
  
  if (braveEnv) {
    console.log('✅ BRAVE_API_KEY found in environment');
    console.log(`   Value: ${braveEnv.substring(0, 10)}...${braveEnv.substring(braveEnv.length - 4)}`);
  } else {
    console.log('⚠️  BRAVE_API_KEY not found in environment');
  }
  
  if (serpEnv) {
    console.log('✅ SERP_API_KEY found in environment');
    console.log(`   Value: ${serpEnv.substring(0, 10)}...${serpEnv.substring(serpEnv.length - 4)}`);
  } else {
    console.log('⚠️  SERP_API_KEY not found in environment');
  }

  if (!braveEnv && !serpEnv) {
    console.log('\n❌ No web search API keys found in environment variables!');
    console.log('   Please add BRAVE_API_KEY or SERP_API_KEY to your .env file');
    hasErrors = true;
  }

  // Check 2: Database API Keys
  console.log('\n2️⃣  Checking Database API Keys...');
  console.log('-'.repeat(70));

  try {
    const braveDb = await getSystemApiKey('brave');
    const serpDb = await getSystemApiKey('serp');

    if (braveDb) {
      console.log('✅ Brave API key found in database');
      console.log(`   Value: ${braveDb.substring(0, 10)}...${braveDb.substring(braveDb.length - 4)}`);
    } else {
      console.log('⚠️  Brave API key not found in database');
    }

    if (serpDb) {
      console.log('✅ SERP API key found in database');
      console.log(`   Value: ${serpDb.substring(0, 10)}...${serpDb.substring(serpDb.length - 4)}`);
    } else {
      console.log('⚠️  SERP API key not found in database');
    }

    if (!braveDb && !serpDb && !braveEnv && !serpEnv) {
      console.log('\n❌ No web search API keys configured anywhere!');
      console.log('   Options:');
      console.log('   1. Add keys to .env file (BRAVE_API_KEY, SERP_API_KEY)');
      console.log('   2. Add keys via admin panel (/admin/system-api-keys)');
      console.log('   3. Run: npm run add-api-keys');
      hasErrors = true;
    }
  } catch (error) {
    console.error('❌ Error checking database keys:', error instanceof Error ? error.message : error);
    console.log('   Make sure your database is running and properly configured');
    hasErrors = true;
  }

  // Check 3: Test Web Search
  if (!hasErrors) {
    console.log('\n3️⃣  Testing Web Search Functionality...');
    console.log('-'.repeat(70));

    const testQuery = 'latest technology news';
    console.log(`   Test query: "${testQuery}"`);

    try {
      const startTime = Date.now();
      const results = await searchWeb(testQuery, 3);
      const duration = Date.now() - startTime;

      console.log(`\n✅ Web search test PASSED!`);
      console.log(`   Duration: ${duration}ms`);
      console.log(`   Source: ${results.source}`);
      console.log(`   Results: ${results.results.length}`);

      if (results.results.length > 0) {
        console.log(`\n   Top result:`);
        console.log(`   - Title: ${results.results[0].title}`);
        console.log(`   - URL: ${results.results[0].url}`);
        console.log(`   - Snippet: ${results.results[0].snippet.substring(0, 100)}...`);
      }
    } catch (error) {
      console.error(`\n❌ Web search test FAILED!`);
      console.error(`   Error: ${error instanceof Error ? error.message : error}`);
      hasErrors = true;
    }
  } else {
    console.log('\n3️⃣  Skipping web search test (configuration issues detected)');
  }

  // Final Summary
  console.log('\n' + '='.repeat(70));
  if (hasErrors) {
    console.log('❌ Web Search Setup: INCOMPLETE');
    console.log('\n📋 Next Steps:');
    console.log('   1. Get API keys:');
    console.log('      - Brave Search: https://brave.com/search/api/');
    console.log('      - SERP API: https://serpapi.com/');
    console.log('   2. Add keys to .env file:');
    console.log('      BRAVE_API_KEY="your_brave_key_here"');
    console.log('      SERP_API_KEY="your_serp_key_here"');
    console.log('   3. Or add via admin panel: /admin/system-api-keys');
    console.log('   4. Restart your development server');
    process.exit(1);
  } else {
    console.log('✅ Web Search Setup: COMPLETE');
    console.log('   Your web search functionality is properly configured!');
    process.exit(0);
  }
}

// Run check
checkWebSearchSetup()
  .catch((error) => {
    console.error('\n💥 Check failed:', error);
    process.exit(1);
  });

