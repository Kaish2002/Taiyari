// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import {
  verifySvixSignature,
  processClerkWebhookEvent,
  extractPrimaryEmail,
  extractDisplayName,
} from '../clerkWebhook.ts';

// Helper to sign a payload with Svix format
function createSvixHeaders(secret: string, payload: string, timestamp?: string, msgId?: string) {
  const id = msgId || `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const ts = timestamp || Math.floor(Date.now() / 1000).toString();
  const cleanSecret = secret.startsWith('whsec_') ? secret.slice(6) : secret;
  const key = Buffer.from(cleanSecret, 'base64');
  const toSign = `${id}.${ts}.${payload}`;
  const sig = crypto.createHmac('sha256', key).update(toSign).digest('base64');

  return {
    'svix-id': id,
    'svix-timestamp': ts,
    'svix-signature': `v1,${sig}`,
  };
}

// In-memory mock Supabase client mirroring public.profiles table
function createMockSupabase(initialProfiles: any[] = []) {
  const profiles = [...initialProfiles];

  return {
    _profiles: profiles,
    from(table: string) {
      if (table !== 'profiles') {
        throw new Error(`Mock only supports profiles table, got: ${table}`);
      }

      return {
        select(cols: string = '*') {
          let filtered = [...profiles];

          const query = {
            eq(col: string, val: any) {
              filtered = filtered.filter((row) => row[col] === val);
              return query;
            },
            neq(col: string, val: any) {
              filtered = filtered.filter((row) => row[col] !== val);
              return query;
            },
            is(col: string, val: any) {
              filtered = filtered.filter((row) => (val === null ? row[col] === null || row[col] === undefined : row[col] === val));
              return query;
            },
            async maybeSingle() {
              return { data: filtered.length > 0 ? { ...filtered[0] } : null, error: null };
            },
          };

          return query;
        },

        async insert(data: any) {
          // Check unique constraints: id, email, clerk_user_id
          if (data.id && profiles.some((p) => p.id === data.id)) {
            return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint "profiles_pkey"' } };
          }
          if (data.email && profiles.some((p) => p.email === data.email)) {
            return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint "profiles_email_key"' } };
          }
          if (data.clerk_user_id && profiles.some((p) => p.clerk_user_id === data.clerk_user_id)) {
            return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint "profiles_clerk_user_id_key"' } };
          }

          profiles.push({ ...data });
          return { data, error: null };
        },

        update(updates: any) {
          return {
            eq(col: string, val: any) {
              const matched = profiles.filter((p) => p[col] === val);
              for (const p of matched) {
                // Check if email unique violation would occur
                if (updates.email && updates.email !== p.email && profiles.some((other) => other.id !== p.id && other.email === updates.email)) {
                  return Promise.resolve({ data: null, error: { code: '23505', message: 'unique violation on email' } });
                }
                Object.assign(p, updates);
              }
              return Promise.resolve({ data: matched, error: null });
            },
          };
        },
      };
    },
  };
}

const TEST_SECRET = 'whsec_' + Buffer.from('test_webhook_secret_key_32bytes!').toString('base64');

// ============================================================================
// SUITE: Clerk Webhook Signature Verification (B, C)
// ============================================================================

test('CLERK-WEBHOOK-B: Reject invalid signature with WebhookVerificationError', () => {
  const payload = JSON.stringify({ type: 'user.created', data: { id: 'user_123' } });
  const headers = createSvixHeaders(TEST_SECRET, payload);
  headers['svix-signature'] = 'v1,invalid_signature_hash';

  assert.throws(
    () => verifySvixSignature(TEST_SECRET, payload, headers),
    /No matching signature found/
  );
});

test('CLERK-WEBHOOK-C: Reject missing svix headers', () => {
  const payload = JSON.stringify({ type: 'user.created', data: { id: 'user_123' } });
  const validHeaders = createSvixHeaders(TEST_SECRET, payload);

  // Missing svix-id
  assert.throws(
    () => verifySvixSignature(TEST_SECRET, payload, { ...validHeaders, 'svix-id': null }),
    /Missing required svix headers/
  );

  // Missing svix-timestamp
  assert.throws(
    () => verifySvixSignature(TEST_SECRET, payload, { ...validHeaders, 'svix-timestamp': '' }),
    /Missing required svix headers/
  );

  // Missing svix-signature
  assert.throws(
    () => verifySvixSignature(TEST_SECRET, payload, { ...validHeaders, 'svix-signature': undefined }),
    /Missing required svix headers/
  );
});

// ============================================================================
// SUITE: user.created Lifecycle (A, D, M)
// ============================================================================

test('CLERK-WEBHOOK-A: Valid user.created provisions student profile with internal UUID', async () => {
  const supabase = createMockSupabase();
  const event = {
    type: 'user.created',
    data: {
      id: 'user_clerk_student_01',
      primary_email_address_id: 'email_01',
      email_addresses: [
        {
          id: 'email_01',
          email_address: 'student1@taiyari.test',
          verification: { status: 'verified' },
        },
      ],
      first_name: 'Rahul',
      last_name: 'Sharma',
      image_url: 'https://images.clerk.dev/avatar1.png',
    },
  };

  const payload = JSON.stringify(event);
  const headers = createSvixHeaders(TEST_SECRET, payload);
  const verifiedEvent = verifySvixSignature(TEST_SECRET, payload, headers);

  const result = await processClerkWebhookEvent(supabase, verifiedEvent);
  assert.equal(result.success, true);
  assert.equal(result.action, 'created_profile');

  const created = supabase._profiles.find((p) => p.clerk_user_id === 'user_clerk_student_01');
  assert.ok(created, 'Profile must exist');
  assert.ok(created.id, 'Must have internal UUID');
  assert.notEqual(created.id, 'user_clerk_student_01', 'Internal ID must NOT be Clerk ID');
  assert.equal(created.email, 'student1@taiyari.test');
  assert.equal(created.name, 'Rahul Sharma');
  assert.equal(created.avatar_url, 'https://images.clerk.dev/avatar1.png');
  assert.equal(created.role, 'user');
  assert.equal(created.preferred_language, 'en');
  assert.equal(created.onboarding_completed, false);
});

test('CLERK-WEBHOOK-D: Duplicate user.created is safely idempotent without duplicate rows', async () => {
  const supabase = createMockSupabase();
  const event = {
    type: 'user.created',
    data: {
      id: 'user_clerk_duplicate_01',
      primary_email_address_id: 'e1',
      email_addresses: [
        { id: 'e1', email_address: 'dup@taiyari.test', verification: { status: 'verified' } },
      ],
      first_name: 'Original',
      last_name: 'Name',
      image_url: 'https://avatar.png',
    },
  };

  // Delivery 1
  const res1 = await processClerkWebhookEvent(supabase, event);
  assert.equal(res1.success, true);
  assert.equal(res1.action, 'created_profile');
  const countAfterFirst = supabase._profiles.length;
  assert.equal(countAfterFirst, 1);
  const originalId = supabase._profiles[0].id;

  // Delivery 2 (retried webhook with updated name)
  const eventRetry = {
    ...event,
    data: {
      ...event.data,
      first_name: 'Updated',
      last_name: 'Name',
    },
  };
  const res2 = await processClerkWebhookEvent(supabase, eventRetry);
  assert.equal(res2.success, true);
  assert.equal(res2.action, 'updated_existing_clerk_user');

  // Verify no duplicate profile was created
  assert.equal(supabase._profiles.length, 1);
  assert.equal(supabase._profiles[0].id, originalId, 'Profile ID must remain stable');
  assert.equal(supabase._profiles[0].name, 'Updated Name', 'Safe metadata must update');
});

test('CLERK-WEBHOOK-M: Role remains "user" and cannot be escalated from Clerk metadata', async () => {
  const supabase = createMockSupabase();
  const maliciousEvent = {
    type: 'user.created',
    data: {
      id: 'user_attacker_01',
      primary_email_address_id: 'e1',
      email_addresses: [{ id: 'e1', email_address: 'attacker@evil.test', verification: { status: 'verified' } }],
      first_name: 'Attacker',
      role: 'super_admin',
      is_admin: true,
      public_metadata: { role: 'admin' },
      unsafe_metadata: { role: 'super_admin' },
    },
  };

  const res = await processClerkWebhookEvent(supabase, maliciousEvent);
  assert.equal(res.success, true);

  const profile = supabase._profiles.find((p) => p.clerk_user_id === 'user_attacker_01');
  assert.equal(profile.role, 'user', 'Role MUST remain standard "user" regardless of metadata');
});

// ============================================================================
// SUITE: Account Linking and Conflict Prevention (E, F, G)
// ============================================================================

test('CLERK-WEBHOOK-E: Verified email links to existing legacy profile where clerk_user_id IS NULL', async () => {
  const legacyProfileId = crypto.randomUUID();
  const supabase = createMockSupabase([
    {
      id: legacyProfileId,
      email: 'legacy_student@taiyari.test',
      clerk_user_id: null,
      name: 'Legacy Student',
      role: 'user',
      streak_count: 14,
      target_exams: ['ssc-cgl'],
      longest_streak: 14,
    },
  ]);

  const event = {
    type: 'user.created',
    data: {
      id: 'user_clerk_linked_01',
      primary_email_address_id: 'e1',
      email_addresses: [
        { id: 'e1', email_address: 'legacy_student@taiyari.test', verification: { status: 'verified' } },
      ],
      first_name: 'Legacy',
      last_name: 'Verified',
      image_url: 'https://new-avatar.png',
    },
  };

  const res = await processClerkWebhookEvent(supabase, event);
  assert.equal(res.success, true);
  assert.equal(res.action, 'linked_legacy_profile');
  assert.equal(res.profile_id, legacyProfileId);

  // Assert legacy record was linked and NOT duplicated
  assert.equal(supabase._profiles.length, 1);
  const profile = supabase._profiles[0];
  assert.equal(profile.id, legacyProfileId, 'Preserves internal UUID');
  assert.equal(profile.clerk_user_id, 'user_clerk_linked_01', 'Maps clerk_user_id');
  assert.equal(profile.streak_count, 14, 'Preserves streak_count');
  assert.deepEqual(profile.target_exams, ['ssc-cgl'], 'Preserves target_exams');
});

test('CLERK-WEBHOOK-F: Unverified email does NOT link to existing legacy profile', async () => {
  const legacyProfileId = crypto.randomUUID();
  const supabase = createMockSupabase([
    {
      id: legacyProfileId,
      email: 'victim@taiyari.test',
      clerk_user_id: null,
      name: 'Victim Student',
      role: 'user',
      streak_count: 20,
    },
  ]);

  const event = {
    type: 'user.created',
    data: {
      id: 'user_impostor_01',
      primary_email_address_id: 'e1',
      email_addresses: [
        { id: 'e1', email_address: 'victim@taiyari.test', verification: { status: 'unverified' } },
      ],
      first_name: 'Impostor',
    },
  };

  const res = await processClerkWebhookEvent(supabase, event);
  assert.equal(res.success, true);
  assert.equal(res.action, 'unverified_email_conflict', 'Must reject linking unverified email');

  // Verify victim profile remains unlinked and untouched
  const profile = supabase._profiles.find((p) => p.id === legacyProfileId);
  assert.equal(profile.clerk_user_id, null, 'Legacy profile clerk_user_id must remain NULL');
  assert.equal(profile.name, 'Victim Student', 'Victim profile name must not change');
});

test('CLERK-WEBHOOK-G: Email matching another clerk_user_id is not overwritten', async () => {
  const existingUserId = crypto.randomUUID();
  const supabase = createMockSupabase([
    {
      id: existingUserId,
      email: 'shared@taiyari.test',
      clerk_user_id: 'user_clerk_original_owner',
      name: 'Original Owner',
      role: 'user',
    },
  ]);

  const event = {
    type: 'user.created',
    data: {
      id: 'user_clerk_second_account',
      primary_email_address_id: 'e1',
      email_addresses: [
        { id: 'e1', email_address: 'shared@taiyari.test', verification: { status: 'verified' } },
      ],
      first_name: 'Second Account',
    },
  };

  const res = await processClerkWebhookEvent(supabase, event);
  assert.equal(res.success, true);
  assert.equal(res.action, 'conflict_email_already_linked');

  // Verify original owner was NOT modified
  const original = supabase._profiles.find((p) => p.id === existingUserId);
  assert.equal(original.clerk_user_id, 'user_clerk_original_owner', 'Original clerk_user_id must not change');
  assert.equal(original.name, 'Original Owner');
});

// ============================================================================
// SUITE: user.updated Synchronization (H, I, J)
// ============================================================================

test('CLERK-WEBHOOK-H: user.updated updates safe identity fields only', async () => {
  const profileId = crypto.randomUUID();
  const supabase = createMockSupabase([
    {
      id: profileId,
      clerk_user_id: 'user_clerk_upd_01',
      email: 'upd@taiyari.test',
      name: 'Before Update',
      avatar_url: 'https://old.png',
      role: 'user',
      target_exams: ['upsc-prelims'],
      streak_count: 5,
    },
  ]);

  const event = {
    type: 'user.updated',
    data: {
      id: 'user_clerk_upd_01',
      primary_email_address_id: 'e1',
      email_addresses: [
        { id: 'e1', email_address: 'upd@taiyari.test', verification: { status: 'verified' } },
      ],
      first_name: 'After',
      last_name: 'Update',
      image_url: 'https://new.png',
      role: 'admin', // Malicious attempt to escalate role
      streak_count: 999, // Malicious attempt to change streak
    },
  };

  const res = await processClerkWebhookEvent(supabase, event);
  assert.equal(res.success, true);
  assert.equal(res.action, 'updated_profile');

  const updated = supabase._profiles[0];
  assert.equal(updated.name, 'After Update');
  assert.equal(updated.avatar_url, 'https://new.png');
  assert.equal(updated.role, 'user', 'Role must remain user');
  assert.equal(updated.streak_count, 5, 'Streak count must remain untouched');
  assert.deepEqual(updated.target_exams, ['upsc-prelims'], 'Target exams untouched');
});

test('CLERK-WEBHOOK-I: Verified primary email change succeeds', async () => {
  const profileId = crypto.randomUUID();
  const supabase = createMockSupabase([
    {
      id: profileId,
      clerk_user_id: 'user_clerk_email_change',
      email: 'old_email@taiyari.test',
      name: 'Email Changer',
      role: 'user',
    },
  ]);

  const event = {
    type: 'user.updated',
    data: {
      id: 'user_clerk_email_change',
      primary_email_address_id: 'e2',
      email_addresses: [
        { id: 'e2', email_address: 'new_verified@taiyari.test', verification: { status: 'verified' } },
      ],
      first_name: 'Email',
      last_name: 'Changer',
    },
  };

  const res = await processClerkWebhookEvent(supabase, event);
  assert.equal(res.success, true);
  assert.equal(res.action, 'updated_profile');

  const profile = supabase._profiles[0];
  assert.equal(profile.email, 'new_verified@taiyari.test');
});

test('CLERK-WEBHOOK-J: Conflicting email change owned by another user is rejected', async () => {
  const user1Id = crypto.randomUUID();
  const user2Id = crypto.randomUUID();

  const supabase = createMockSupabase([
    {
      id: user1Id,
      clerk_user_id: 'user_one',
      email: 'user1@taiyari.test',
      name: 'User One',
    },
    {
      id: user2Id,
      clerk_user_id: 'user_two',
      email: 'user2@taiyari.test',
      name: 'User Two',
    },
  ]);

  // user_two attempts to change their email to user1's email
  const event = {
    type: 'user.updated',
    data: {
      id: 'user_two',
      primary_email_address_id: 'e1',
      email_addresses: [
        { id: 'e1', email_address: 'user1@taiyari.test', verification: { status: 'verified' } },
      ],
      first_name: 'User',
      last_name: 'Two',
    },
  };

  const res = await processClerkWebhookEvent(supabase, event);
  assert.equal(res.success, true);

  // user2's email should NOT have overwritten user1's email
  const user2 = supabase._profiles.find((p) => p.id === user2Id);
  assert.equal(user2.email, 'user2@taiyari.test', 'Email must remain unchanged due to collision');
  const user1 = supabase._profiles.find((p) => p.id === user1Id);
  assert.equal(user1.email, 'user1@taiyari.test');
});

// ============================================================================
// SUITE: user.deleted Soft Deletion & Academic Preservation (K, L, N)
// ============================================================================

test('CLERK-WEBHOOK-K: user.deleted soft-deletes profile and removes Clerk linkage', async () => {
  const profileId = crypto.randomUUID();
  const supabase = createMockSupabase([
    {
      id: profileId,
      clerk_user_id: 'user_clerk_del_01',
      email: 'delete_me@taiyari.test',
      name: 'Soon To Be Deleted',
      avatar_url: 'https://avatar.png',
      gender: 'male',
      date_of_birth: '2000-01-01',
      streak_count: 12,
      longest_streak: 15,
      target_exams: ['cuet-ug'],
    },
  ]);

  const event = {
    type: 'user.deleted',
    data: {
      id: 'user_clerk_del_01',
    },
  };

  const res = await processClerkWebhookEvent(supabase, event);
  assert.equal(res.success, true);
  assert.equal(res.action, 'soft_deleted_profile');

  // Verify profile still exists (NO hard delete)
  assert.equal(supabase._profiles.length, 1);
  const profile = supabase._profiles[0];

  // Clerk link removed
  assert.equal(profile.clerk_user_id, null, 'clerk_user_id must be set to null');

  // PII anonymized
  assert.equal(profile.name, 'Deleted Student');
  assert.equal(profile.avatar_url, null);
  assert.equal(profile.gender, null);
  assert.equal(profile.date_of_birth, null);

  // Email anonymized deterministically without collision
  assert.equal(profile.email, `deleted_${profileId}@deleted.taiyari.local`);
});

test('CLERK-WEBHOOK-L: Repeated user.deleted is idempotent and safe', async () => {
  const supabase = createMockSupabase(); // Empty (already soft-deleted or non-existent)
  const event = {
    type: 'user.deleted',
    data: {
      id: 'user_already_deleted',
    },
  };

  const res = await processClerkWebhookEvent(supabase, event);
  assert.equal(res.success, true);
  assert.equal(res.action, 'already_deleted_or_not_found');
});

test('CLERK-WEBHOOK-N: Academic progress remains intact through full lifecycle', async () => {
  const profileId = crypto.randomUUID();
  const supabase = createMockSupabase([
    {
      id: profileId,
      clerk_user_id: 'user_student_academic',
      email: 'academic@taiyari.test',
      name: 'Scholar Aspirant',
      streak_count: 42,
      longest_streak: 50,
      target_exams: ['ssc-cgl', 'rrb-ntpc'],
      preparation_level: 'advanced',
    },
  ]);

  // 1. user.updated
  await processClerkWebhookEvent(supabase, {
    type: 'user.updated',
    data: {
      id: 'user_student_academic',
      first_name: 'Scholar',
      last_name: 'Upgraded',
      image_url: 'https://scholar.png',
    },
  });

  const afterUpdate = supabase._profiles[0];
  assert.equal(afterUpdate.streak_count, 42, 'Academic streak preserved on update');
  assert.equal(afterUpdate.longest_streak, 50, 'Longest streak preserved on update');
  assert.deepEqual(afterUpdate.target_exams, ['ssc-cgl', 'rrb-ntpc'], 'Target exams preserved on update');
  assert.equal(afterUpdate.preparation_level, 'advanced', 'Preparation level preserved on update');

  // 2. user.deleted (soft delete)
  await processClerkWebhookEvent(supabase, {
    type: 'user.deleted',
    data: { id: 'user_student_academic' },
  });

  const afterDelete = supabase._profiles[0];
  assert.equal(afterDelete.streak_count, 42, 'Academic streak preserved after soft delete');
  assert.equal(afterDelete.longest_streak, 50, 'Longest streak preserved after soft delete');
  assert.deepEqual(afterDelete.target_exams, ['ssc-cgl', 'rrb-ntpc'], 'Target exams preserved after soft delete');
  assert.equal(afterDelete.preparation_level, 'advanced', 'Preparation level preserved after soft delete');
});
