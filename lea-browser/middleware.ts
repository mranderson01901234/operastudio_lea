/**
 * Next.js Middleware
 * Handles authentication and route protection
 * 
 * Based on OperaV2's pattern but simplified for LEA
 */

import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

// Routes that require authentication
const isProtectedRoute = createRouteMatcher([
  '/api/memory(.*)',
  '/api/conversations(.*)',
  '/api/settings(.*)',
  '/api/profile(.*)',
  '/api/documents(.*)',
  '/api/collections(.*)',
]);

// Routes that are publicly accessible
const isPublicRoute = createRouteMatcher([
  '/',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/api/health',
  '/_next(.*)',
  '/favicon.ico',
]);

export default clerkMiddleware(async (auth, req) => {
  const { pathname } = req.nextUrl;

  console.log('[Middleware] Request:', pathname);

  // Allow public routes
  if (isPublicRoute(req)) {
    console.log('[Middleware] Public route, allowing');
    return NextResponse.next();
  }

  // Protect specific routes
  if (isProtectedRoute(req)) {
    console.log('[Middleware] Protected route, checking auth');

    // For API routes, let them handle their own authentication
    // This allows the API routes to use ensureAuthenticatedUser middleware
    if (pathname.startsWith('/api/')) {
      console.log('[Middleware] API route - delegating to route handler');
      return NextResponse.next();
    } else {
      // For non-API routes, use Clerk's default redirect
      await auth.protect();
      console.log('[Middleware] Non-API route - auth passed');
      return NextResponse.next();
    }
  }

  // Allow all other routes
  console.log('[Middleware] Allowing request');
  return NextResponse.next();
});

export const config = {
  matcher: [
    // Skip Next.js internals and static files
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};

