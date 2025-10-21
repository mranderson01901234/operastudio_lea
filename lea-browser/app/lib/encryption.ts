/**
 * Encryption utilities for API keys
 * Uses AES-256-GCM for secure encryption
 */

import crypto from 'crypto';

// Get encryption key from environment or generate one
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || generateDefaultKey();
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const SALT_LENGTH = 64;
const TAG_LENGTH = 16;
const KEY_LENGTH = 32;

/**
 * Generate a default encryption key if none is provided
 * WARNING: In production, always set ENCRYPTION_KEY in environment variables
 */
function generateDefaultKey(): string {
  console.warn('[Encryption] No ENCRYPTION_KEY found in environment. Using generated key.');
  console.warn('[Encryption] THIS IS INSECURE FOR PRODUCTION. Set ENCRYPTION_KEY in .env.local');
  
  // For development, generate a consistent key based on a secret phrase
  const secret = 'opera-lea-encryption-key-2024';
  return crypto.createHash('sha256').update(secret).digest('hex');
}

/**
 * Derive a key from the master key and salt
 */
function deriveKey(salt: Buffer): Buffer {
  return crypto.pbkdf2Sync(
    Buffer.from(ENCRYPTION_KEY, 'hex'),
    salt,
    100000,
    KEY_LENGTH,
    'sha256'
  );
}

/**
 * Encrypt an API key
 */
export function encryptApiKey(apiKey: string): string {
  try {
    // Generate random salt and IV
    const salt = crypto.randomBytes(SALT_LENGTH);
    const iv = crypto.randomBytes(IV_LENGTH);
    
    // Derive key from master key and salt
    const key = deriveKey(salt);
    
    // Create cipher and encrypt
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    
    let encrypted = cipher.update(apiKey, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    // Get authentication tag
    const authTag = cipher.getAuthTag();
    
    // Combine salt + iv + authTag + encrypted data
    const combined = Buffer.concat([
      salt,
      iv,
      authTag,
      Buffer.from(encrypted, 'hex')
    ]);
    
    // Return base64 encoded string
    return combined.toString('base64');
  } catch (error) {
    console.error('[Encryption] Error encrypting API key:', error);
    throw new Error('Failed to encrypt API key');
  }
}

/**
 * Decrypt an API key
 */
export function decryptApiKey(encryptedKey: string): string {
  try {
    // Decode from base64
    const combined = Buffer.from(encryptedKey, 'base64');
    
    // Extract components
    const salt = combined.subarray(0, SALT_LENGTH);
    const iv = combined.subarray(SALT_LENGTH, SALT_LENGTH + IV_LENGTH);
    const authTag = combined.subarray(
      SALT_LENGTH + IV_LENGTH,
      SALT_LENGTH + IV_LENGTH + TAG_LENGTH
    );
    const encrypted = combined.subarray(SALT_LENGTH + IV_LENGTH + TAG_LENGTH);
    
    // Derive key from master key and salt
    const key = deriveKey(salt);
    
    // Create decipher and decrypt
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted.toString('hex'), 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    console.error('[Encryption] Error decrypting API key:', error);
    throw new Error('Failed to decrypt API key');
  }
}

/**
 * Mask an API key for display (show first and last few characters)
 */
export function maskApiKey(apiKey: string): string {
  if (apiKey.length <= 8) {
    return '***';
  }
  
  const visibleChars = 4;
  const start = apiKey.slice(0, visibleChars);
  const end = apiKey.slice(-visibleChars);
  const masked = '*'.repeat(Math.min(apiKey.length - (visibleChars * 2), 12));
  
  return `${start}${masked}${end}`;
}

/**
 * Generate a secure random encryption key for .env.local
 * Run this once and add the output to your .env.local file
 */
export function generateEncryptionKey(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Validate that encryption is working correctly
 */
export function validateEncryption(): boolean {
  try {
    const testString = 'test-api-key-12345';
    const encrypted = encryptApiKey(testString);
    const decrypted = decryptApiKey(encrypted);
    
    return testString === decrypted;
  } catch (error) {
    console.error('[Encryption] Validation failed:', error);
    return false;
  }
}

