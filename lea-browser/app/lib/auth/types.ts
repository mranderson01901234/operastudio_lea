/**
 * Authentication Types
 * Defines the core auth interfaces that are provider-agnostic
 */

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  avatarUrl?: string;
  clerkUserId?: string; // Optional: only when using Clerk
}

export interface SignInCredentials {
  email: string;
  password: string;
}

export interface SignUpData {
  email: string;
  password: string;
  name?: string;
}

export interface AuthSession {
  userId: string;
  sessionId?: string;
  expiresAt?: Date;
}

export interface AuthError {
  code: string;
  message: string;
}

/**
 * Abstract authentication service interface
 * Implement this interface for any auth provider (Clerk, NextAuth, Custom, etc.)
 */
export interface AuthService {
  /**
   * Get the current authenticated user
   * Returns null if not authenticated
   */
  getCurrentUser(): Promise<AuthUser | null>;

  /**
   * Get just the user ID (faster than getCurrentUser)
   * Returns null if not authenticated
   */
  getUserId(): Promise<string | null>;

  /**
   * Sign out the current user
   */
  signOut(): Promise<void>;

  /**
   * Get the current session
   * Returns null if not authenticated
   */
  getSession(): Promise<AuthSession | null>;

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): Promise<boolean>;
}

/**
 * Client-side auth hooks interface
 * For use in React components
 */
export interface AuthHooks {
  useUser: () => {
    user: AuthUser | null;
    isLoaded: boolean;
    isSignedIn: boolean;
  };

  useAuth: () => {
    userId: string | null;
    isLoaded: boolean;
    isSignedIn: boolean;
    signOut: () => Promise<void>;
  };
}

