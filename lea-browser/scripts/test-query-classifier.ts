/**
 * Test Query Classifier
 * Run with: npx tsx scripts/test-query-classifier.ts
 */

import { config } from 'dotenv';
import { resolve } from 'path';

// Load environment variables
config({ path: resolve(__dirname, '../.env.local') });
config({ path: resolve(__dirname, '../.env') });

import { classifyQuery } from '../app/lib/services/query-classifier';

const testQueries = [
  'hello',
  'What is the latest news?',
  'Tell me about quantum computing',
  'Search for restaurants near me',
  'Who won the election in 2024?',
  'Explain machine learning',
  'What are the current gas prices?',
  'Can you help me with something?',
];

console.log('\n🧪 Testing Query Classifier\n');
console.log('='.repeat(80));

for (const query of testQueries) {
  console.log(`\n📝 Query: "${query}"`);
  console.log('-'.repeat(80));
  
  const classification = classifyQuery(query);
  
  console.log(`   Use Web Search: ${classification.useWebSearch ? '✅ YES' : '❌ NO'}`);
  console.log(`   Query Type: ${classification.queryType}`);
  console.log(`   Confidence: ${(classification.confidence * 100).toFixed(0)}%`);
  console.log(`   Reasoning: ${classification.reasoning}`);
}

console.log('\n' + '='.repeat(80));
console.log('✅ Classification test complete!\n');

