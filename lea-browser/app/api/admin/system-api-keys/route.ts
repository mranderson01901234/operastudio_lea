import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import {
  storeSystemApiKey,
  getAllSystemApiKeys,
  deleteSystemApiKey,
  updateApiKeyStatus,
  validateApiKeyFormat,
} from '@/app/lib/services/system-api-keys';
import { maskApiKey } from '@/app/lib/encryption';
import { prisma } from '@/app/lib/database/prisma';

/**
 * GET /api/admin/system-api-keys
 * Get all system API keys (with masked keys for display)
 */
export async function GET() {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Check if user is admin (you can add proper admin check here)
    const user = await prisma.user.findUnique({
      where: { clerkUserId: userId },
    });
    
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    
    // Get all API keys
    const keys = await getAllSystemApiKeys();
    
    // Mask the API keys for display
    const maskedKeys = keys.map((key) => ({
      ...key,
      apiKey: maskApiKey(key.apiKey),
    }));
    
    return NextResponse.json({ keys: maskedKeys });
  } catch (error) {
    console.error('[Admin API Keys] Error getting keys:', error);
    return NextResponse.json(
      { error: 'Failed to get API keys' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/system-api-keys
 * Add or update a system API key
 */
export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Check if user is admin
    const user = await prisma.user.findUnique({
      where: { clerkUserId: userId },
    });
    
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    
    const body = await req.json();
    const { provider, apiKey, isActive, dailyLimit, monthlyLimit } = body;
    
    // Validate required fields
    if (!provider || !apiKey) {
      return NextResponse.json(
        { error: 'Provider and API key are required' },
        { status: 400 }
      );
    }
    
    // Validate API key format
    const validation = validateApiKeyFormat(provider, apiKey);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      );
    }
    
    // Store the API key
    await storeSystemApiKey({
      provider,
      apiKey,
      isActive: isActive ?? true,
      dailyLimit,
      monthlyLimit,
    });
    
    return NextResponse.json({
      success: true,
      message: `API key for ${provider} saved successfully`,
    });
  } catch (error) {
    console.error('[Admin API Keys] Error storing key:', error);
    return NextResponse.json(
      { error: 'Failed to store API key' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/system-api-keys
 * Update API key status
 */
export async function PATCH(req: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const body = await req.json();
    const { provider, isActive } = body;
    
    if (!provider || typeof isActive !== 'boolean') {
      return NextResponse.json(
        { error: 'Provider and isActive are required' },
        { status: 400 }
      );
    }
    
    await updateApiKeyStatus(provider, isActive);
    
    return NextResponse.json({
      success: true,
      message: `API key for ${provider} ${isActive ? 'activated' : 'deactivated'}`,
    });
  } catch (error) {
    console.error('[Admin API Keys] Error updating status:', error);
    return NextResponse.json(
      { error: 'Failed to update API key status' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/system-api-keys
 * Delete a system API key
 */
export async function DELETE(req: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const { searchParams } = new URL(req.url);
    const provider = searchParams.get('provider');
    
    if (!provider) {
      return NextResponse.json(
        { error: 'Provider is required' },
        { status: 400 }
      );
    }
    
    await deleteSystemApiKey(provider);
    
    return NextResponse.json({
      success: true,
      message: `API key for ${provider} deleted successfully`,
    });
  } catch (error) {
    console.error('[Admin API Keys] Error deleting key:', error);
    return NextResponse.json(
      { error: 'Failed to delete API key' },
      { status: 500 }
    );
  }
}

