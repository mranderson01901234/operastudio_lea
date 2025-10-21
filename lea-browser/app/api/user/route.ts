import { NextRequest, NextResponse } from 'next/server';
import { ensureAuthenticatedUser } from '../../lib/auth/middleware';

/**
 * GET /api/user
 * Get current authenticated user data
 */
export async function GET(request: NextRequest) {
  try {
    // Ensure user is authenticated
    const { userId, user, response } = await ensureAuthenticatedUser(request);
    if (response) return response;

    // Return user data
    return NextResponse.json({
      id: user.id,
      clerkUserId: user.clerkUserId,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      subscriptionTier: 'free', // TODO: Add subscription tier logic
      trialEndsAt: undefined, // TODO: Add trial logic
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    });
  } catch (error) {
    console.error('[User API] Failed to get user:', error);
    return NextResponse.json(
      { error: 'Failed to get user' },
      { status: 500 }
    );
  }
}

