/**
 * Authentication Middleware
 * 
 * Ensures authenticated users exist in our database
 * This is the pattern from OperaV2 that actually works well!
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import prisma from '../database/prisma';
import type { AuthUser } from './types';

/**
 * Ensure authenticated user exists in database
 * Auto-creates user if they don't exist (like OperaV2)
 * 
 * Usage in API routes:
 * const { userId, user, response } = await ensureAuthenticatedUser(req);
 * if (response) return response; // Not authenticated
 * // Otherwise, userId and user are guaranteed to exist
 */
export async function ensureAuthenticatedUser(
  req: NextRequest
): Promise<{
  userId: string;
  user: any;
  response?: NextResponse;
}> {
  try {
    // Get Clerk user ID
    const { userId: clerkUserId } = await auth();

    if (!clerkUserId) {
      return {
        userId: '',
        user: null,
        response: NextResponse.json(
          { error: 'Unauthorized', message: 'Authentication required' },
          { status: 401 }
        )
      };
    }

    // Try to find existing user in database
    let user = await prisma.user.findUnique({
      where: { clerkUserId },
      include: {
        settings: true
      }
    });

    // If user doesn't exist, create it automatically
    if (!user) {
      try {
        const clerkUser = await currentUser();
        
        if (!clerkUser) {
          console.error('[Auth Middleware] Clerk user not found for userId:', clerkUserId);
          return {
            userId: '',
            user: null,
            response: NextResponse.json(
              { error: 'User data not available' },
              { status: 401 }
            )
          };
        }

        // Create user with default settings
        user = await prisma.user.create({
          data: {
            clerkUserId: clerkUserId,
            email: clerkUser.emailAddresses[0]?.emailAddress || '',
            name: `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || null,
            avatarUrl: clerkUser.imageUrl || null
          },
          include: {
            settings: true
          }
        });

        console.log('[Auth Middleware] Auto-created user:', user.email);

        // Create default settings for new user
        await prisma.userSettings.create({
          data: {
            userId: user.id,
            communicationStyle: 'professional',
            expertiseLevel: 'intermediate',
            memoryEnabled: true,
            memoryAutoExtract: true
          }
        });

        console.log('[Auth Middleware] Created default settings for:', user.email);
      } catch (createError) {
        console.error('[Auth Middleware] Failed to create user:', createError);
        return {
          userId: '',
          user: null,
          response: NextResponse.json(
            { error: 'Failed to create user account' },
            { status: 500 }
          )
        };
      }
    }

    // Return user data
    return {
      userId: user.id,
      user
    };
  } catch (error) {
    console.error('[Auth Middleware] Authentication error:', error);
    return {
      userId: '',
      user: null,
      response: NextResponse.json(
        { error: 'Authentication failed' },
        { status: 500 }
      )
    };
  }
}

/**
 * Sync Clerk user data to database
 * Called by webhooks when user data changes
 */
export async function syncUserFromClerk(clerkUser: any): Promise<void> {
  try {
    await prisma.user.upsert({
      where: { clerkUserId: clerkUser.id },
      update: {
        email: clerkUser.emailAddresses[0]?.emailAddress || '',
        name: `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || null,
        avatarUrl: clerkUser.imageUrl || null,
        updatedAt: new Date()
      },
      create: {
        clerkUserId: clerkUser.id,
        email: clerkUser.emailAddresses[0]?.emailAddress || '',
        name: `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || null,
        avatarUrl: clerkUser.imageUrl || null
      }
    });

    console.log('[Auth Sync] User synced:', clerkUser.emailAddresses[0]?.emailAddress);
  } catch (error) {
    console.error('[Auth Sync] Failed to sync user:', error);
    throw error;
  }
}

/**
 * Delete user from database
 * Called by webhooks when user is deleted from Clerk
 */
export async function deleteUserFromDatabase(clerkUserId: string): Promise<void> {
  try {
    await prisma.user.delete({
      where: { clerkUserId }
    });

    console.log('[Auth Sync] User deleted:', clerkUserId);
  } catch (error) {
    console.error('[Auth Sync] Failed to delete user:', error);
    throw error;
  }
}

