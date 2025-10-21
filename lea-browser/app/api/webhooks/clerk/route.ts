/**
 * Clerk Webhooks Handler
 * Syncs user data from Clerk to our database
 * 
 * Webhook events:
 * - user.created: New user signed up
 * - user.updated: User data changed
 * - user.deleted: User account deleted
 */

import { NextRequest, NextResponse } from 'next/server';
import { Webhook } from 'svix';
import { syncUserFromClerk, deleteUserFromDatabase } from '../../../lib/auth/middleware';

const webhookSecret = process.env.CLERK_WEBHOOK_SECRET || '';

export async function POST(req: NextRequest) {
  try {
    // Get headers for verification
    const svix_id = req.headers.get('svix-id');
    const svix_timestamp = req.headers.get('svix-timestamp');
    const svix_signature = req.headers.get('svix-signature');

    if (!svix_id || !svix_timestamp || !svix_signature) {
      console.error('[Clerk Webhook] Missing svix headers');
      return NextResponse.json(
        { error: 'Missing svix headers' },
        { status: 400 }
      );
    }

    // Get the body
    const payload = await req.json();
    const body = JSON.stringify(payload);

    // Verify webhook signature (if secret is configured)
    if (webhookSecret) {
      try {
        const wh = new Webhook(webhookSecret);
        wh.verify(body, {
          'svix-id': svix_id,
          'svix-timestamp': svix_timestamp,
          'svix-signature': svix_signature,
        });
      } catch (err) {
        console.error('[Clerk Webhook] Verification failed:', err);
        return NextResponse.json(
          { error: 'Invalid signature' },
          { status: 400 }
        );
      }
    } else {
      console.warn('[Clerk Webhook] No webhook secret configured - skipping verification');
    }

    // Handle different event types
    const { type, data } = payload;

    console.log('[Clerk Webhook] Received event:', type);

    switch (type) {
      case 'user.created':
      case 'user.updated':
        await syncUserFromClerk(data);
        console.log('[Clerk Webhook] User synced:', data.email_addresses?.[0]?.email_address);
        break;

      case 'user.deleted':
        await deleteUserFromDatabase(data.id);
        console.log('[Clerk Webhook] User deleted:', data.id);
        break;

      default:
        console.log('[Clerk Webhook] Unhandled event type:', type);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Clerk Webhook] Error processing webhook:', error);
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}

