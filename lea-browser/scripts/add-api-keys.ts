/**
 * Script to add API keys to the database
 * Run with: npx tsx scripts/add-api-keys.ts
 */

import { storeSystemApiKey } from '../app/lib/services/system-api-keys';

async function addApiKeys() {
  console.log('🔑 Adding API keys to database...\n');

  try {
    // Add Brave Search API key
    console.log('Adding Brave Search API key...');
    await storeSystemApiKey({
      provider: 'brave',
      apiKey: 'BSAOnEzlL2p5jLszNxA99jUnik6LaOS',
      isActive: true,
    });
    console.log('✅ Brave Search API key added\n');

    // Add SERP API key
    console.log('Adding SERP API key...');
    await storeSystemApiKey({
      provider: 'serp',
      apiKey: '95301ddfddd4de22185133b76e6910b8c3a5a18c700613e69c50d81e98ba195c',
      isActive: true,
    });
    console.log('✅ SERP API key added\n');

    console.log('🎉 All API keys added successfully!');
    console.log('\nYou can now use web search functionality in the chat.');
    console.log('Visit /admin/system-api-keys to manage your API keys.');
  } catch (error) {
    console.error('❌ Error adding API keys:', error);
    process.exit(1);
  }
}

// Run the script
addApiKeys()
  .then(() => {
    console.log('\n✨ Script completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Script failed:', error);
    process.exit(1);
  });

