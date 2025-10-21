/**
 * Verify Environment Variables for Web Search
 * Run with: npx tsx scripts/verify-env-keys.ts
 */

import { config } from 'dotenv';
import { resolve } from 'path';

// Load environment variables from .env.local, .env, etc.
config({ path: resolve(__dirname, '../.env.local') });
config({ path: resolve(__dirname, '../.env') });

console.log('\n🔍 Verifying Environment Variables');
console.log('='.repeat(70));

// Check Brave API Key
const braveKey = process.env.BRAVE_API_KEY;
console.log('\n1️⃣  BRAVE_API_KEY:');
if (braveKey) {
  console.log('   ✅ Found');
  console.log(`   Length: ${braveKey.length} characters`);
  console.log(`   Starts with: ${braveKey.substring(0, 3)}`);
  console.log(`   Preview: ${braveKey.substring(0, 10)}...${braveKey.substring(braveKey.length - 4)}`);
  
  // Validate format
  if (braveKey.startsWith('BSA')) {
    console.log('   ✅ Valid format (starts with BSA)');
  } else {
    console.log('   ⚠️  Warning: Brave keys typically start with "BSA"');
  }
} else {
  console.log('   ❌ NOT FOUND');
  console.log('   Looking for: BRAVE_API_KEY');
}

// Check SERP API Key
const serpKey = process.env.SERP_API_KEY;
console.log('\n2️⃣  SERP_API_KEY:');
if (serpKey) {
  console.log('   ✅ Found');
  console.log(`   Length: ${serpKey.length} characters`);
  console.log(`   Preview: ${serpKey.substring(0, 10)}...${serpKey.substring(serpKey.length - 4)}`);
  
  // Validate format
  if (serpKey.length >= 32) {
    console.log('   ✅ Valid format (sufficient length)');
  } else {
    console.log('   ⚠️  Warning: SERP keys are typically 32+ characters');
  }
} else {
  console.log('   ❌ NOT FOUND');
  console.log('   Looking for: SERP_API_KEY');
}

// Summary
console.log('\n' + '='.repeat(70));
if (braveKey || serpKey) {
  console.log('✅ At least one API key found in environment');
  console.log('\n📋 Next steps:');
  console.log('   1. Restart your development server: npm run dev');
  console.log('   2. Run full check: npm run check:websearch');
  console.log('   3. Try a search query and watch console logs');
} else {
  console.log('❌ No API keys found in environment variables');
  console.log('\n📋 To fix:');
  console.log('   1. Make sure .env.local contains:');
  console.log('      BRAVE_API_KEY="your_key_here"');
  console.log('      SERP_API_KEY="your_key_here"');
  console.log('   2. Restart your development server');
  console.log('   3. Run this script again to verify');
}

console.log('');

