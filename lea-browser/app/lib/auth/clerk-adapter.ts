/**
 * Clerk Authentication Adapter
 * Implements AuthService interface using Clerk
 * 
 * This adapter allows us to swap Clerk for another provider later
 * by just changing this file, not the entire codebase.
 */

import { auth, currentUser } from '@clerk/nextjs/server';
import type { AuthService, AuthUser, AuthSession } from './types';

export class ClerkAuthService implements AuthService {
  /**
   * Get the current authenticated user
   */
  async getCurrentUser(): Promise<AuthUser | null> {
    try {
      const user = await currentUser();
      
      if (!user) {
        return null;
      }

      return {
        id: user.id,
        email: user.emailAddresses[0]?.emailAddress || '',
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || undefined,
        avatarUrl: user.imageUrl || undefined,
        clerkUserId: user.id
      };
    } catch (error) {
      console.error('[Auth] Failed to get current user:', error);
      return null;
    }
  }

  /**
   * Get just the user ID (faster than getCurrentUser)
   */
  async getUserId(): Promise<string | null> {
    try {
      const { userId } = await auth();
      return userId;
    } catch (error) {
      console.error('[Auth] Failed to get user ID:', error);
      return null;
    }
  }

  /**
   * Sign out (handled by Clerk UI components)
   * This method is here for interface compliance
   */
  async signOut(): Promise<void> {
    // Clerk handles sign-out via their components
    // This is mainly for server-side operations
    console.log('[Auth] Sign out called (handled by Clerk UI)');
  }

  /**
   * Get the current session
   */
  async getSession(): Promise<AuthSession | null> {
    try {
      const { userId, sessionId } = await auth();
      
      if (!userId) {
        return null;
      }

      return {
        userId,
        sessionId: sessionId || undefined
      };
    } catch (error) {
      console.error('[Auth] Failed to get session:', error);
      return null;
    }
  }

  /**
   * Check if user is authenticated
   */
  async isAuthenticated(): Promise<boolean> {
    try {
      const { userId } = await auth();
      return !!userId;
    } catch (error) {
      console.error('[Auth] Failed to check authentication:', error);
      return false;
    }
  }
}

// Export singleton instance
export const clerkAuthService = new ClerkAuthService();

