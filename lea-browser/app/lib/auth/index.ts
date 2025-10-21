/**
 * Authentication Service
 * 
 * This is the main export for authentication in the application.
 * All components and API routes should import from here, NOT directly from Clerk.
 * 
 * To switch auth providers:
 * 1. Create a new adapter (e.g., nextauth-adapter.ts)
 * 2. Change the export below
 * 3. That's it! The rest of the app doesn't need to change.
 */

import { clerkAuthService } from './clerk-adapter';
import type { AuthService } from './types';

/**
 * Current authentication service
 * 
 * To swap providers, just change this line:
 * export const authService = new NextAuthService();
 * export const authService = new CustomAuthService();
 */
export const authService: AuthService = clerkAuthService;

/**
 * Helper function to get current user ID
 * Most common use case for API routes
 */
export async function getCurrentUserId(): Promise<string | null> {
  return await authService.getUserId();
}

/**
 * Helper function to get current user
 * Use when you need full user details
 */
export async function getCurrentUser() {
  return await authService.getCurrentUser();
}

/**
 * Helper function to require authentication
 * Throws error if not authenticated
 */
export async function requireAuth(): Promise<string> {
  const userId = await authService.getUserId();
  
  if (!userId) {
    throw new Error('Authentication required');
  }
  
  return userId;
}

/**
 * Check if user is authenticated
 */
export async function isAuthenticated(): Promise<boolean> {
  return await authService.isAuthenticated();
}

// Re-export types
export type { AuthUser, AuthService, AuthSession } from './types';

