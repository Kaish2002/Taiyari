import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { verifySvixSignature, processClerkWebhookEvent } from '@/lib/supabase/clerkWebhook';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error('[Clerk Webhook] CLERK_WEBHOOK_SECRET is not configured');
    return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 });
  }

  const svixId = req.headers.get('svix-id');
  const svixTimestamp = req.headers.get('svix-timestamp');
  const svixSignature = req.headers.get('svix-signature');

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json({ error: 'Missing required svix headers' }, { status: 400 });
  }

  let payloadText: string;
  try {
    payloadText = await req.text();
  } catch {
    return NextResponse.json({ error: 'Failed to read request body' }, { status: 400 });
  }

  let event: any;
  try {
    event = verifySvixSignature(webhookSecret, payloadText, {
      'svix-id': svixId,
      'svix-timestamp': svixTimestamp,
      'svix-signature': svixSignature,
    });
  } catch (err: any) {
    console.warn('[Clerk Webhook] Signature verification failed:', err?.message || 'invalid signature');
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('[Clerk Webhook] Missing Supabase service role configuration');
    return NextResponse.json({ error: 'Database service unavailable' }, { status: 500 });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  try {
    const result = await processClerkWebhookEvent(supabase, event);
    return NextResponse.json({ success: true, action: result.action }, { status: 200 });
  } catch (err: any) {
    console.error('[Clerk Webhook] Event processing error:', err?.message || 'unknown error');
    return NextResponse.json({ error: 'Internal processing error' }, { status: 500 });
  }
}
