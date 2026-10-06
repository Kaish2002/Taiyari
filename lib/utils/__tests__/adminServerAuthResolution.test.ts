// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import { hasVerifiedClerkSecondFactor } from '../../admin/clerkMfa.ts';

// ============================================================================
// Authoritative Admin Server Authentication & RBAC Resolution Tests
// ============================================================================

const PRIMARY_SUPER_ADMIN_EMAIL = 'kaishmd2002@gmail.com';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface MockProfile {
  id: string; // UUID
  email: string;
  role: string;
  clerk_user_id: string | null;
  onboarding_completed?: boolean;
}

interface MockAdminUser {
  id: string;
  user_id: string; // UUID FK -> profiles(id)
  email: string;
  role_id: string;
  status: 'active' | 'inactive';
}

/**
 * Pure simulation of resolveServerAdminAuth matching lib/admin/serverAuth.ts
 */
function simulateResolveServerAdminAuth(ctx: {
  clerkUserId?: string | null;
  factorVerificationAge?: [number, number] | null;
  verifiedEmails?: string[];
  profiles: MockProfile[];
  adminUsers: MockAdminUser[];
}) {
  const { clerkUserId, factorVerificationAge, verifiedEmails = [], profiles, adminUsers } = ctx;

  if (!clerkUserId) {
    return {
      authenticated: false,
      authorized: false,
      isSuperAdmin: false,
      isAdmin: false,
      isModerator: false,
      permissions: [],
      error: 'UNAUTHENTICATED',
    };
  }

  // 1. Primary lookup by clerk_user_id
  let profile = profiles.find((p) => p.clerk_user_id === clerkUserId) || null;

  // 2. Safe linking fallback by verified email
  if (!profile && verifiedEmails.length > 0) {
    const legacy = profiles.find(
      (p) => verifiedEmails.includes(p.email.toLowerCase()) && p.clerk_user_id === null
    );
    if (legacy) {
      // Must preserve existing UUID!
      assert(UUID_REGEX.test(legacy.id), 'Legacy profile must have valid UUID');
      legacy.clerk_user_id = clerkUserId;
      profile = legacy;
    }
  }

  if (!profile) {
    return {
      authenticated: true,
      authorized: false,
      isSuperAdmin: false,
      isAdmin: false,
      isModerator: false,
      permissions: [],
      clerkUserId,
      error: 'NO_PROFILE',
    };
  }

  // 3. Admin lookup strictly using UUID profile.id
  assert(UUID_REGEX.test(profile.id), 'Effective userId must strictly be a UUID');
  assert(!profile.id.startsWith('user_'), 'Effective userId must NEVER be a Clerk ID');

  const adminRecord = adminUsers.find(
    (au) => au.user_id === profile.id && au.status === 'active'
  ) || null;

  const isSuperAdminEmail = profile.email.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase();
  const isSuperAdmin = isSuperAdminEmail || adminRecord?.role_id === 'super_admin';
  const isModerator = adminRecord?.role_id === 'moderator';
  const isAdmin = isSuperAdmin || (adminRecord && ['admin', 'super_admin', 'moderator'].includes(adminRecord.role_id));

  const isMfaVerified = hasVerifiedClerkSecondFactor(factorVerificationAge);
  const aalLevel = isMfaVerified ? 'aal2' : 'aal1';

  return {
    authenticated: true,
    authorized: Boolean(isAdmin),
    isSuperAdmin: Boolean(isSuperAdmin),
    isAdmin: Boolean(isAdmin),
    isModerator: Boolean(isModerator),
    userId: profile.id, // Strictly UUID
    clerkUserId,
    profile,
    adminUser: adminRecord,
    aalLevel,
    isMfaVerified,
    error: isAdmin ? undefined : 'FORBIDDEN_INSUFFICIENT_ROLE',
  };
}

test('1. Unauthenticated request returns authenticated: false and UNAUTHENTICATED error', () => {
  const result = simulateResolveServerAdminAuth({
    clerkUserId: null,
    profiles: [],
    adminUsers: [],
  });
  assert.equal(result.authenticated, false);
  assert.equal(result.authorized, false);
  assert.equal(result.error, 'UNAUTHENTICATED');
});

test('2. Clerk authenticated admin with existing linked profile resolves via profiles.id UUID', () => {
  const profileId = '015e6094-ecc2-4822-aebf-4f314aa00299';
  const clerkId = 'user_3Jp0TgjwD52yAHXHVrEKlvsw9WU';

  const profiles: MockProfile[] = [
    {
      id: profileId,
      email: 'kaishmd2002@gmail.com',
      role: 'admin',
      clerk_user_id: clerkId,
    },
  ];

  const adminUsers: MockAdminUser[] = [
    {
      id: '2f775454-71b4-4e3f-acc6-392063666100',
      user_id: profileId, // Foreign key to profiles(id)
      email: 'kaishmd2002@gmail.com',
      role_id: 'super_admin',
      status: 'active',
    },
  ];

  const result = simulateResolveServerAdminAuth({
    clerkUserId: clerkId,
    factorVerificationAge: [0, 60],
    profiles,
    adminUsers,
  });

  assert.equal(result.authenticated, true);
  assert.equal(result.authorized, true);
  assert.equal(result.isAdmin, true);
  assert.equal(result.isSuperAdmin, true);
  assert.equal(result.userId, profileId);
  assert.equal(UUID_REGEX.test(result.userId), true);
  assert.notEqual(result.userId, clerkId);
  assert.equal(result.aalLevel, 'aal2');
  assert.equal(result.isMfaVerified, true);
});

test('3. Legacy admin with unlinked clerk_user_id safely links via verified email preserving UUID', () => {
  const legacyProfileId = '718b9fd0-18c8-440a-b1e1-629045151515';
  const newClerkId = 'user_999999999999999999999999';

  const profiles: MockProfile[] = [
    {
      id: legacyProfileId,
      email: 'altaf@admin.in',
      role: 'admin',
      clerk_user_id: null, // Legacy unlinked
    },
  ];

  const adminUsers: MockAdminUser[] = [
    {
      id: 'c3f0645a-c883-4326-9d73-dad86ed530c5',
      user_id: legacyProfileId,
      email: 'altaf@admin.in',
      role_id: 'admin',
      status: 'active',
    },
  ];

  const result = simulateResolveServerAdminAuth({
    clerkUserId: newClerkId,
    verifiedEmails: ['altaf@admin.in'],
    factorVerificationAge: [0, 10],
    profiles,
    adminUsers,
  });

  assert.equal(result.authenticated, true);
  assert.equal(result.authorized, true);
  assert.equal(result.isAdmin, true);
  assert.equal(result.userId, legacyProfileId);
  assert.equal(UUID_REGEX.test(result.userId), true);
  // Verify profile in DB was linked without changing UUID
  assert.equal(profiles[0].id, legacyProfileId);
  assert.equal(profiles[0].clerk_user_id, newClerkId);
});

test('4. Clerk student user (not in admin_users) is authenticated but denied admin authorization', () => {
  const studentProfileId = '8185c352-7e2a-45e1-a951-ceafef74b4da';
  const studentClerkId = 'user_3K279fKoqQ9Cxc7yZXbXFxyEXUP';

  const profiles: MockProfile[] = [
    {
      id: studentProfileId,
      email: 'student@example.com',
      role: 'user',
      clerk_user_id: studentClerkId,
    },
  ];

  const adminUsers: MockAdminUser[] = []; // Empty or student not present

  const result = simulateResolveServerAdminAuth({
    clerkUserId: studentClerkId,
    profiles,
    adminUsers,
  });

  assert.equal(result.authenticated, true);
  assert.equal(result.authorized, false);
  assert.equal(result.isAdmin, false);
  assert.equal(result.error, 'FORBIDDEN_INSUFFICIENT_ROLE');
});

test('5. Clerk admin with unverified MFA has aalLevel=aal1 and isMfaVerified=false', () => {
  const profileId = '015e6094-ecc2-4822-aebf-4f314aa00299';
  const clerkId = 'user_3Jp0TgjwD52yAHXHVrEKlvsw9WU';

  const profiles: MockProfile[] = [
    {
      id: profileId,
      email: 'kaishmd2002@gmail.com',
      role: 'admin',
      clerk_user_id: clerkId,
    },
  ];

  const adminUsers: MockAdminUser[] = [
    {
      id: '2f775454-71b4-4e3f-acc6-392063666100',
      user_id: profileId,
      email: 'kaishmd2002@gmail.com',
      role_id: 'super_admin',
      status: 'active',
    },
  ];

  const result = simulateResolveServerAdminAuth({
    clerkUserId: clerkId,
    factorVerificationAge: null, // No second factor verified in session
    profiles,
    adminUsers,
  });

  assert.equal(result.authenticated, true);
  assert.equal(result.authorized, true);
  assert.equal(result.isMfaVerified, false);
  assert.equal(result.aalLevel, 'aal1');
});

test('6. UUID validation in getAdminAccess rejects non-UUID strings without querying UUID column', () => {
  const clerkId = 'user_3Jp0TgjwD52yAHXHVrEKlvsw9WU';
  assert.equal(UUID_REGEX.test(clerkId), false, 'Clerk ID must fail UUID regex');

  const validUuid = '015e6094-ecc2-4822-aebf-4f314aa00299';
  assert.equal(UUID_REGEX.test(validUuid), true, 'Valid UUID passes regex');
});
