/**
 * System API Keys Service
 * Manages encrypted API keys for external services
 */

import { prisma } from '../database/prisma';
import { encryptApiKey, decryptApiKey } from '../encryption';

export interface SystemApiKeyData {
  provider: string;
  apiKey: string;
  isActive?: boolean;
  dailyLimit?: number;
  monthlyLimit?: number;
}

export interface DecryptedApiKey {
  id: string;
  provider: string;
  apiKey: string;
  isActive: boolean;
  dailyLimit?: number | null;
  monthlyLimit?: number | null;
  lastUsed?: Date | null;
  usageCount: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Store a system API key (encrypted)
 */
export async function storeSystemApiKey(data: SystemApiKeyData): Promise<void> {
  try {
    const encryptedKey = encryptApiKey(data.apiKey);
    
    await prisma.systemApiKey.upsert({
      where: { provider: data.provider },
      create: {
        provider: data.provider,
        apiKey: encryptedKey,
        isActive: data.isActive ?? true,
        dailyLimit: data.dailyLimit,
        monthlyLimit: data.monthlyLimit,
      },
      update: {
        apiKey: encryptedKey,
        isActive: data.isActive ?? true,
        dailyLimit: data.dailyLimit,
        monthlyLimit: data.monthlyLimit,
      },
    });
    
    console.log(`[System API Keys] Stored key for provider: ${data.provider}`);
  } catch (error) {
    console.error(`[System API Keys] Error storing key for ${data.provider}:`, error);
    throw error;
  }
}

/**
 * Get a decrypted system API key by provider
 */
export async function getSystemApiKey(provider: string): Promise<string | null> {
  try {
    console.log(`[System API Keys] Retrieving key for provider: ${provider}`);
    
    const keyRecord = await prisma.systemApiKey.findFirst({
      where: {
        provider,
        isActive: true,
      },
    });
    
    if (!keyRecord) {
      console.warn(`[System API Keys] No active key found for provider: ${provider}`);
      
      // FALLBACK: Check environment variables
      const envKey = process.env[`${provider.toUpperCase()}_API_KEY`];
      if (envKey) {
        console.log(`[System API Keys] Using environment variable for ${provider}`);
        return envKey;
      }
      
      return null;
    }
    
    console.log(`[System API Keys] Found active key for ${provider}, decrypting...`);
    const decryptedKey = decryptApiKey(keyRecord.apiKey);
    
    // Update usage tracking
    await prisma.systemApiKey.update({
      where: { id: keyRecord.id },
      data: {
        lastUsed: new Date(),
        usageCount: { increment: 1 },
      },
    });
    
    console.log(`[System API Keys] Successfully retrieved key for ${provider}`);
    return decryptedKey;
  } catch (error) {
    console.error(`[System API Keys] Error retrieving key for ${provider}:`, error);
    
    // FALLBACK: Check environment variables
    const envKey = process.env[`${provider.toUpperCase()}_API_KEY`];
    if (envKey) {
      console.log(`[System API Keys] Using environment variable fallback for ${provider}`);
      return envKey;
    }
    
    return null;
  }
}

/**
 * Get all system API keys (decrypted) - for admin use only
 */
export async function getAllSystemApiKeys(): Promise<DecryptedApiKey[]> {
  try {
    const keys = await prisma.systemApiKey.findMany({
      orderBy: { provider: 'asc' },
    });
    
    return keys.map((key) => ({
      id: key.id,
      provider: key.provider,
      apiKey: decryptApiKey(key.apiKey),
      isActive: key.isActive,
      dailyLimit: key.dailyLimit,
      monthlyLimit: key.monthlyLimit,
      lastUsed: key.lastUsed,
      usageCount: key.usageCount,
      createdAt: key.createdAt,
      updatedAt: key.updatedAt,
    }));
  } catch (error) {
    console.error('[System API Keys] Error retrieving all keys:', error);
    throw error;
  }
}

/**
 * Get system API key info (without decryption) - for admin display
 */
export async function getSystemApiKeyInfo(provider: string) {
  try {
    const keyRecord = await prisma.systemApiKey.findUnique({
      where: { provider },
    });
    
    if (!keyRecord) {
      return null;
    }
    
    return {
      id: keyRecord.id,
      provider: keyRecord.provider,
      isActive: keyRecord.isActive,
      dailyLimit: keyRecord.dailyLimit,
      monthlyLimit: keyRecord.monthlyLimit,
      lastUsed: keyRecord.lastUsed,
      usageCount: keyRecord.usageCount,
      createdAt: keyRecord.createdAt,
      updatedAt: keyRecord.updatedAt,
    };
  } catch (error) {
    console.error(`[System API Keys] Error retrieving key info for ${provider}:`, error);
    throw error;
  }
}

/**
 * Delete a system API key
 */
export async function deleteSystemApiKey(provider: string): Promise<void> {
  try {
    await prisma.systemApiKey.delete({
      where: { provider },
    });
    
    console.log(`[System API Keys] Deleted key for provider: ${provider}`);
  } catch (error) {
    console.error(`[System API Keys] Error deleting key for ${provider}:`, error);
    throw error;
  }
}

/**
 * Update API key active status
 */
export async function updateApiKeyStatus(
  provider: string,
  isActive: boolean
): Promise<void> {
  try {
    await prisma.systemApiKey.update({
      where: { provider },
      data: { isActive },
    });
    
    console.log(`[System API Keys] Updated ${provider} status to ${isActive}`);
  } catch (error) {
    console.error(`[System API Keys] Error updating status for ${provider}:`, error);
    throw error;
  }
}

/**
 * Validate API key format based on provider
 */
export function validateApiKeyFormat(provider: string, apiKey: string): {
  valid: boolean;
  error?: string;
} {
  if (!apiKey || apiKey.trim().length === 0) {
    return { valid: false, error: 'API key cannot be empty' };
  }
  
  switch (provider) {
    case 'openai':
      if (!apiKey.startsWith('sk-')) {
        return { valid: false, error: 'OpenAI API key must start with "sk-"' };
      }
      break;
      
    case 'anthropic':
      if (!apiKey.startsWith('sk-ant-')) {
        return { valid: false, error: 'Anthropic API key must start with "sk-ant-"' };
      }
      break;
      
    case 'brave':
      if (!apiKey.startsWith('BSA')) {
        return { valid: false, error: 'Brave Search API key must start with "BSA"' };
      }
      break;
      
    case 'serp':
      // SERP API keys are typically 64 character hex strings
      if (apiKey.length < 32) {
        return { valid: false, error: 'SERP API key seems too short' };
      }
      break;
  }
  
  return { valid: true };
}

