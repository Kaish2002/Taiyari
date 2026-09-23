import crypto from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';

export interface SvixHeaders {
  'svix-id'?: string | null;
  'svix-timestamp'?: string | null;
  'svix-signature'?: string | null;
  [key: string]: string | null | undefined;
}

export interface ClerkEmailAddress {
  id: string;
  email_address: string;
  verification?: {
    status?: string | null;
    strategy?: string | null;
  } | null;
}

export interface ClerkUserEventData {
  id: string;
  email_addresses?: ClerkEmailAddress[];
  primary_email_address_id?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  image_url?: string | null;
  [key: string]: any;
}

export interface ClerkWebhookEvent {
  type: string;
  data: ClerkUserEventData;
  object?: string;
  timestamp?: number;
}

export interface WebhookProcessingResult {
  success: boolean;
  action: string;
  profile_id?: string;
}

/**
 * Verifies Svix signatures according to the standard Svix webhook protocol.
 * - Enforces svix-id, svix-timestamp, svix-signature presence
 * - Enforces timestamp tolerance (default 5 minutes / 300 seconds)
 * - Computes HMAC-SHA256 of `${id}.${timestamp}.${payload}`
 * - Compares with constant-time equality against provided signature(s)
 */
export function verifySvixSignature(
  secret: string,
  payload: string,
  headers: SvixHeaders,
  toleranceSeconds: number = 300
): ClerkWebhookEvent {
  const id = headers['svix-id'];
  const timestamp = headers['svix-timestamp'];
  const signature = headers['svix-signature'];

  if (!id || !timestamp || !signature) {
    throw new Error('Missing required svix headers');
  }

  const ts = parseInt(timestamp, 10);
  if (isNaN(ts)) {
    throw new Error('Invalid svix-timestamp header');
  }

  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - ts) > toleranceSeconds) {
    throw new Error('Webhook timestamp out of tolerance');
  }

  const cleanSecret = secret.startsWith('whsec_') ? secret.slice(6) : secret;
  const key = Buffer.from(cleanSecret, 'base64');
  const toSign = `${id}.${timestamp}.${payload}`;
  const computed = 'v1,' + crypto.createHmac('sha256', key).update(toSign).digest('base64');

  const passedSignatures = signature.split(' ');
  let matched = false;
  for (const passed of passedSignatures) {
    if (passed.startsWith('v1,')) {
      const a = Buffer.from(passed);
      const b = Buffer.from(computed);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        matched = true;
        break;
      }
    }
  }

  if (!matched) {
    throw new Error('No matching signature found');
  }

  return JSON.parse(payload) as ClerkWebhookEvent;
}

/**
 * Extracts primary email and verified status from Clerk user payload.
 */
export function extractPrimaryEmail(data: ClerkUserEventData): { email: string | null; isVerified: boolean } {
  const emailAddresses = data.email_addresses || [];
  const primaryId = data.primary_email_address_id;

  let primaryObj = emailAddresses.find((e) => e.id === primaryId);
  if (!primaryObj && emailAddresses.length > 0) {
    primaryObj = emailAddresses[0];
  }

  if (!primaryObj || !primaryObj.email_address) {
    return { email: null, isVerified: false };
  }

  const isVerified = primaryObj.verification?.status === 'verified';
  return { email: primaryObj.email_address.trim().toLowerCase(), isVerified };
}

/**
 * Extracts student display name with safe fallback.
 */
export function extractDisplayName(data: ClerkUserEventData): string {
  const parts = [data.first_name, data.last_name].filter(Boolean).map((s) => s!.trim());
  if (parts.length > 0) {
    return parts.join(' ');
  }
  return 'Student';
}

/**
 * Handles user.created events:
 * A. If profiles.clerk_user_id equals Clerk user ID -> update safe profile metadata only.
 * B. If verified primary email matches profile where clerk_user_id IS NULL -> link clerk_user_id.
 * C. If no matching profile -> create new student profile with role='user'.
 */
export async function handleUserCreated(
  supabase: SupabaseClient<any, any, any>,
  data: ClerkUserEventData
): Promise<WebhookProcessingResult> {
  const clerkUserId = data.id;
  if (!clerkUserId) {
    return { success: false, action: 'missing_user_id' };
  }

  const { email: primaryEmail, isVerified: isEmailVerified } = extractPrimaryEmail(data);
  const displayName = extractDisplayName(data);
  const avatarUrl = data.image_url || null;

  // A. Check if profile already exists for this clerk_user_id
  const { data: existingByClerkId } = await supabase
    .from('profiles')
    .select('id, clerk_user_id, email, name, role')
    .eq('clerk_user_id', clerkUserId)
    .maybeSingle();

  if (existingByClerkId) {
    const updateData: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };
    if (displayName && displayName !== 'Student') {
      updateData.name = displayName;
    }
    if (avatarUrl) {
      updateData.avatar_url = avatarUrl;
    }
    await supabase.from('profiles').update(updateData).eq('id', existingByClerkId.id);
    return { success: true, action: 'updated_existing_clerk_user', profile_id: existingByClerkId.id };
  }

  // B. Check if verified primary email matches an existing unlinked profile
  if (primaryEmail && isEmailVerified) {
    const { data: existingByEmail } = await supabase
      .from('profiles')
      .select('id, clerk_user_id, email, name, role')
      .eq('email', primaryEmail)
      .maybeSingle();

    if (existingByEmail) {
      if (existingByEmail.clerk_user_id) {
        // Email already belongs to a profile linked to another Clerk user
        console.warn(`[Clerk Webhook] Email conflict: ${primaryEmail} is already linked to another clerk_user_id`);
        return { success: true, action: 'conflict_email_already_linked' };
      }

      // Link legacy profile where clerk_user_id IS NULL
      const updateData: Record<string, any> = {
        clerk_user_id: clerkUserId,
        updated_at: new Date().toISOString(),
      };
      if (displayName && displayName !== 'Student') {
        updateData.name = displayName;
      }
      if (avatarUrl) {
        updateData.avatar_url = avatarUrl;
      }

      const { error: linkErr } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', existingByEmail.id);

      if (linkErr) throw linkErr;
      return { success: true, action: 'linked_legacy_profile', profile_id: existingByEmail.id };
    }
  } else if (primaryEmail && !isEmailVerified) {
    // Unverified email must NEVER claim an existing profile
    const { data: existingByEmail } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', primaryEmail)
      .maybeSingle();

    if (existingByEmail) {
      console.warn(`[Clerk Webhook] Unverified email ${primaryEmail} matches existing profile; linking refused`);
      return { success: true, action: 'unverified_email_conflict' };
    }
  }

  // C. Create new student profile
  const newId = crypto.randomUUID();
  const insertData = {
    id: newId,
    clerk_user_id: clerkUserId,
    email: primaryEmail || null,
    name: displayName,
    avatar_url: avatarUrl,
    role: 'user', // NEVER set from webhook metadata
    preferred_language: 'en',
    onboarding_completed: false,
    streak_count: 0,
    longest_streak: 0,
    target_exams: [],
    preparation_level: 'beginner',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { error: insertErr } = await supabase.from('profiles').insert(insertData);
  if (insertErr) {
    if (insertErr.code === '23505') {
      // Idempotent duplicate handled (concurrent webhook delivery or client resolution)
      return { success: true, action: 'idempotent_duplicate_handled' };
    }
    throw insertErr;
  }

  return { success: true, action: 'created_profile', profile_id: newId };
}

/**
 * Handles user.updated events:
 * Finds profile by clerk_user_id, synchronizes safe identity fields (name, avatar_url, verified email).
 * If profile is not found, falls back to handleUserCreated verified-email linking.
 */
export async function handleUserUpdated(
  supabase: SupabaseClient<any, any, any>,
  data: ClerkUserEventData
): Promise<WebhookProcessingResult> {
  const clerkUserId = data.id;
  if (!clerkUserId) {
    return { success: false, action: 'missing_user_id' };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, clerk_user_id, email, name, role')
    .eq('clerk_user_id', clerkUserId)
    .maybeSingle();

  if (!profile) {
    return handleUserCreated(supabase, data);
  }

  const { email: primaryEmail, isVerified: isEmailVerified } = extractPrimaryEmail(data);
  const displayName = extractDisplayName(data);
  const avatarUrl = data.image_url;

  const updateData: Record<string, any> = {
    updated_at: new Date().toISOString(),
  };

  if (displayName && displayName !== 'Student') {
    updateData.name = displayName;
  }
  if (avatarUrl !== undefined) {
    updateData.avatar_url = avatarUrl || null;
  }

  // Email update verification:
  // Must be verified and not belong to another profile
  if (primaryEmail && primaryEmail !== profile.email) {
    if (isEmailVerified) {
      const { data: otherProfile } = await supabase
        .from('profiles')
        .select('id, clerk_user_id')
        .eq('email', primaryEmail)
        .neq('id', profile.id)
        .maybeSingle();

      if (otherProfile) {
        console.warn(`[Clerk Webhook] Email change rejected: ${primaryEmail} owned by another profile`);
      } else {
        updateData.email = primaryEmail;
      }
    } else {
      console.warn(`[Clerk Webhook] Email change ignored: new email ${primaryEmail} is not verified`);
    }
  }

  // NEVER modify: id, role, permissions, target_exams, streak_count, onboarding_completed
  const { error: updateErr } = await supabase
    .from('profiles')
    .update(updateData)
    .eq('id', profile.id);

  if (updateErr) throw updateErr;
  return { success: true, action: 'updated_profile', profile_id: profile.id };
}

/**
 * Handles user.deleted events:
 * Performs soft-deletion by clearing clerk_user_id, anonymizing email deterministically,
 * setting name to 'Deleted Student', and clearing PII while preserving academic history.
 */
export async function handleUserDeleted(
  supabase: SupabaseClient<any, any, any>,
  data: ClerkUserEventData
): Promise<WebhookProcessingResult> {
  const clerkUserId = data.id;
  if (!clerkUserId) {
    return { success: false, action: 'missing_user_id' };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email')
    .eq('clerk_user_id', clerkUserId)
    .maybeSingle();

  if (!profile) {
    // Already deleted or never existed -> idempotent return
    return { success: true, action: 'already_deleted_or_not_found' };
  }

  const anonymizedEmail = `deleted_${profile.id}@deleted.taiyari.local`;
  const updateData = {
    clerk_user_id: null,
    email: anonymizedEmail,
    name: 'Deleted Student',
    avatar_url: null,
    gender: null,
    date_of_birth: null,
    updated_at: new Date().toISOString(),
  };

  const { error: delErr } = await supabase
    .from('profiles')
    .update(updateData)
    .eq('id', profile.id);

  if (delErr) throw delErr;
  return { success: true, action: 'soft_deleted_profile', profile_id: profile.id };
}

/**
 * Main webhook event dispatcher.
 */
export async function processClerkWebhookEvent(
  supabase: SupabaseClient<any, any, any>,
  event: ClerkWebhookEvent
): Promise<WebhookProcessingResult> {
  switch (event.type) {
    case 'user.created':
      return handleUserCreated(supabase, event.data);
    case 'user.updated':
      return handleUserUpdated(supabase, event.data);
    case 'user.deleted':
      return handleUserDeleted(supabase, event.data);
    default:
      return { success: true, action: `ignored_unsupported_event_${event.type}` };
  }
}
