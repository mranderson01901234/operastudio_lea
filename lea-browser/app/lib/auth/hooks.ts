/**
 * Client-side Authentication Hooks
 * 
 * These hooks abstract away the auth provider for client components.
 * All React components should use these hooks instead of provider-specific hooks.
 */

'use client';

import { useUser as useClerkUser, useAuth as useClerkAuth } from '@clerk/nextjs';
import type { AuthUser } from './types';

/**
 * Hook to get current user
 * 
 * Usage:
 * const { user, isLoaded, isSignedIn } = useUser();
 */
export function useUser() {
  const { user: clerkUser, isLoaded } = useClerkUser();

  const user: AuthUser | null = clerkUser ? {
    id: clerkUser.id,
    email: clerkUser.emailAddresses[0]?.emailAddress || '',
    name: `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || undefined,
    avatarUrl: clerkUser.imageUrl || undefined,
    clerkUserId: clerkUser.id
  } : null;

  return {
    user,
    isLoaded,
    isSignedIn: !!user
  };
}

/**
 * Hook to get current user ID
 * 
 * Usage:
 * const { userId, isLoaded, isSignedIn, signOut } = useAuth();
 */
export function useAuth() {
  const { userId, isLoaded, isSignedIn, signOut: clerkSignOut } = useClerkAuth();

  const signOut = async () => {
    await clerkSignOut();
  };

  return {
    userId,
    isLoaded,
    isSignedIn,
    signOut
  };
}

/**
 * Hook to require authentication
 * Throws error if not authenticated (use in protected components)
 * 
 * Usage:
 * const userId = useRequireAuth();
 */
export function useRequireAuth(): string {
  const { userId, isLoaded } = useAuth();

  if (!isLoaded) {
    throw new Error('Authentication not loaded');
  }

  if (!userId) {
    throw new Error('Authentication required');
  }

  return userId;
}

