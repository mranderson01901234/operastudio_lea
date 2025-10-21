/**
 * Generate a secure encryption key for production
 * Run with: npx tsx scripts/generate-encryption-key.ts
 */

import { generateEncryptionKey } from '../app/lib/encryption';

console.log('\n🔐 Generating Encryption Key for Production\n');
console.log('Add this to your .env.local file:\n');
console.log('─'.repeat(70));
console.log(`ENCRYPTION_KEY=${generateEncryptionKey()}`);
console.log('─'.repeat(70));
console.log('\n⚠️  IMPORTANT: Keep this key secure and never commit it to git!');
console.log('✅ This key will be used to encrypt/decrypt API keys in the database.\n');

