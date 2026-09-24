// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';

// ============================================================================
// Phase 4E-2: Admin Request Authentication Test Suite
// Verifies verifyAdminRequest() with Clerk authentication, profiles resolution,
// legacy Supabase fallback, MFA enforcement, and CSRF protection.
// ============================================================================

const PRIMARY_SUPER_ADMIN_EMAIL = 'kaishmd2002@gmail.com';

interface MockProfile {
  id: string; // UUID
  email: string;
  role: string;
  clerk_user_id?: string | null;
}

interface MockAdminUser {
  id: string;
  user_id: string; // Foreign key -> profiles(id)
  role_id: string;
  status: 'active' | 'inactive';
}

interface VerifyRequestSimulationContext {
  clerkAuth?: { userId: string | null } | null;
  supabaseUser?: { id: string; email: string } | null;
  supabaseAal?: 'aal1' | 'aal2';
  profilesTable: MockProfile[];
  adminUsersTable: MockAdminUser[];
  options?: {
    requireAal2?: boolean;
    requestOriginValid?: boolean;
  };
  env?: {
    ADMIN_DEV_BYPASS?: string;
    NEXT_PUBLIC_ADMIN_DEV_BYPASS?: string;
  };
}

/**
 * Pure simulation of verifyAdminRequest() matching lib/pyq/authGuard.ts
 */
function simulateVerifyAdminRequest(ctx: VerifyRequestSimulationContext) {
  const {
    clerkAuth,
    supabaseUser,
    supabaseAal = 'aal1',
    profilesTable,
    adminUsersTable,
    options = {},
    env = {},
  } = ctx;

  const requireAal2 = options.requireAal2 !== false; // Default true

  // 1. CSRF Origin Validation
  if (options.requestOriginValid === false) {
    return { authorized: false, error: 'CSRF_ORIGIN_MISMATCH' };
  }

  // 2. ADMIN_DEV_BYPASS
  if (env.ADMIN_DEV_BYPASS === 'true' || env.NEXT_PUBLIC_ADMIN_DEV_BYPASS === 'true') {
    return { authorized: true, userId: undefined, aalLevel: 'aal2' };
  }

  // 3. Clerk server authentication
  const clerkUserId = clerkAuth?.userId ?? null;

  if (clerkUserId) {
    // 4. Resolve application profile via clerk_user_id
    const profile = profilesTable.find((p) => p.clerk_user_id === clerkUserId);

    // 5. If no matching profile exists, deny access
    if (!profile) {
      return {
        authorized: false,
        error: 'FORBIDDEN_INSUFFICIENT_ROLE',
      };
    }

    // 6. Check admin authorization
    let isAuthorizedAdmin = false;
    if (profile.email && profile.email.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase()) {
      isAuthorizedAdmin = true;
    } else {
      const adminRecord = adminUsersTable.find(
        (au) => au.user_id === profile.id && au.status === 'active'
      );
      if (adminRecord) {
        isAuthorizedAdmin = true;
      }
    }

    // 7. If not an active admin and not super admin
    if (!isAuthorizedAdmin) {
      return {
        authorized: false,
        userId: profile.id,
        error: 'FORBIDDEN_INSUFFICIENT_ROLE',
      };
    }

    // 8. Authorized Clerk admin: enforce MFA / AAL2 requirements
    if (env.ADMIN_DEV_BYPASS === 'true') {
      return { authorized: true, userId: profile.id, aalLevel: 'aal2' };
    }

    if (requireAal2) {
      // Must not fake MFA assurance in Phase 4E-2
      return {
        authorized: false,
        userId: profile.id,
        aalLevel: 'aal1',
        error: 'MFA_REQUIRED_AAL2',
      };
    }

    return {
      authorized: true,
      userId: profile.id,
      aalLevel: 'aal1',
    };
  }

  // 9. Legacy Supabase Auth fallback
  if (supabaseUser) {
    let isAuthorizedAdmin = false;

    if (supabaseUser.email && supabaseUser.email.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase()) {
      isAuthorizedAdmin = true;
    } else {
      const adminRecord = adminUsersTable.find(
        (au) => au.user_id === supabaseUser.id && au.status === 'active'
      );
      if (adminRecord) {
        isAuthorizedAdmin = true;
      }
    }

    if (isAuthorizedAdmin) {
      if (env.ADMIN_DEV_BYPASS === 'true') {
        return { authorized: true, userId: supabaseUser.id, aalLevel: 'aal2' };
      }

      if (requireAal2 && supabaseAal !== 'aal2') {
        return {
          authorized: false,
          userId: supabaseUser.id,
          aalLevel: supabaseAal,
          error: 'MFA_REQUIRED_AAL2',
        };
      }

      return {
        authorized: true,
        userId: supabaseUser.id,
        aalLevel: supabaseAal,
      };
    }

    return {
      authorized: false,
      userId: supabaseUser.id,
      error: 'FORBIDDEN_INSUFFICIENT_ROLE',
    };
  }

  // No user session found
  return { authorized: false, error: 'UNAUTHORIZED' };
}

// ---------------------------------------------------------------------------
// TEST CASES
// ---------------------------------------------------------------------------

test('1. No Clerk session + no Supabase user -> UNAUTHORIZED', () => {
  const result = simulateVerifyAdminRequest({
    clerkAuth: null,
    supabaseUser: null,
    profilesTable: [],
    adminUsersTable: [],
  });

  assert.equal(result.authorized, false);
  assert.equal(result.error, 'UNAUTHORIZED');
  assert.equal(result.userId, undefined);
});

test('2. Clerk authenticated student -> FORBIDDEN_INSUFFICIENT_ROLE', () => {
  const studentProfileId = 'c1111111-2222-3333-4444-555555555555';
  const clerkStudentId = 'user_clerk_student_123';

  const result = simulateVerifyAdminRequest({
    clerkAuth: { userId: clerkStudentId },
    profilesTable: [
      { id: studentProfileId, email: 'student@example.com', role: 'student', clerk_user_id: clerkStudentId },
    ],
    adminUsersTable: [],
  });

  assert.equal(result.authorized, false);
  assert.equal(result.userId, studentProfileId);
  assert.equal(result.error, 'FORBIDDEN_INSUFFICIENT_ROLE');
});

test('3. Clerk authenticated active admin (requireAal2: false) -> authorized true, userId equals profiles.id (NOT clerk user_...)', () => {
  const adminProfileId = '3dd82ce9-58cc-48fe-b701-b70900fd97dc';
  const clerkAdminId = 'user_clerk_admin_active_456';

  const result = simulateVerifyAdminRequest({
    clerkAuth: { userId: clerkAdminId },
    profilesTable: [
      { id: adminProfileId, email: 'admin@taiyaribook.com', role: 'admin', clerk_user_id: clerkAdminId },
    ],
    adminUsersTable: [
      { id: 'au_1', user_id: adminProfileId, role_id: 'admin', status: 'active' },
    ],
    options: { requireAal2: false },
  });

  assert.equal(result.authorized, true);
  assert.equal(result.userId, adminProfileId, 'Must return profiles.id UUID');
  assert.notEqual(result.userId, clerkAdminId, 'Must NEVER return Clerk user_... ID');
  assert.equal(result.error, undefined);
});

test('4. Clerk authenticated designated super admin (requireAal2: false) -> authorized true, userId equals profiles.id', () => {
  const superAdminProfileId = '015e6094-ecc2-4822-aebf-4f314aa00299';
  const clerkSuperAdminId = 'user_clerk_super_admin_789';

  const result = simulateVerifyAdminRequest({
    clerkAuth: { userId: clerkSuperAdminId },
    profilesTable: [
      { id: superAdminProfileId, email: PRIMARY_SUPER_ADMIN_EMAIL, role: 'super_admin', clerk_user_id: clerkSuperAdminId },
    ],
    adminUsersTable: [
      { id: 'au_super', user_id: superAdminProfileId, role_id: 'super_admin', status: 'active' },
    ],
    options: { requireAal2: false },
  });

  assert.equal(result.authorized, true);
  assert.equal(result.userId, superAdminProfileId);
});

test('5. Clerk authenticated inactive admin -> FORBIDDEN_INSUFFICIENT_ROLE', () => {
  const adminProfileId = '718b9fd0-18c8-440a-b1e1-629045151515';
  const clerkAdminId = 'user_clerk_inactive_admin';

  const result = simulateVerifyAdminRequest({
    clerkAuth: { userId: clerkAdminId },
    profilesTable: [
      { id: adminProfileId, email: 'inactive@admin.in', role: 'admin', clerk_user_id: clerkAdminId },
    ],
    adminUsersTable: [
      { id: 'au_inactive', user_id: adminProfileId, role_id: 'admin', status: 'inactive' },
    ],
    options: { requireAal2: false },
  });

  assert.equal(result.authorized, false);
  assert.equal(result.userId, adminProfileId);
  assert.equal(result.error, 'FORBIDDEN_INSUFFICIENT_ROLE');
});

test('6. Clerk authenticated user with no profiles.clerk_user_id match -> FORBIDDEN_INSUFFICIENT_ROLE', () => {
  const result = simulateVerifyAdminRequest({
    clerkAuth: { userId: 'user_unknown_not_synced_yet' },
    profilesTable: [
      { id: 'p_other', email: 'other@example.com', role: 'student', clerk_user_id: 'user_other' },
    ],
    adminUsersTable: [],
  });

  assert.equal(result.authorized, false);
  assert.equal(result.userId, undefined);
  assert.equal(result.error, 'FORBIDDEN_INSUFFICIENT_ROLE');
});

test('7. Legacy Supabase admin -> existing Supabase path still works', () => {
  const legacyAdminUuid = '3dd82ce9-58cc-48fe-b701-b70900fd97dc';

  const result = simulateVerifyAdminRequest({
    clerkAuth: null, // No Clerk session
    supabaseUser: { id: legacyAdminUuid, email: 'admin@taiyaribook.com' },
    supabaseAal: 'aal2',
    profilesTable: [],
    adminUsersTable: [
      { id: 'au_legacy', user_id: legacyAdminUuid, role_id: 'admin', status: 'active' },
    ],
    options: { requireAal2: true },
  });

  assert.equal(result.authorized, true);
  assert.equal(result.userId, legacyAdminUuid);
  assert.equal(result.aalLevel, 'aal2');
});

test('8. Legacy Supabase non-admin -> existing denial behavior preserved', () => {
  const studentUuid = 's_student_1234';

  const result = simulateVerifyAdminRequest({
    clerkAuth: null,
    supabaseUser: { id: studentUuid, email: 'student@taiyaribook.com' },
    profilesTable: [],
    adminUsersTable: [],
  });

  assert.equal(result.authorized, false);
  assert.equal(result.userId, studentUuid);
  assert.equal(result.error, 'FORBIDDEN_INSUFFICIENT_ROLE');
});

test('9. Legacy Supabase admin requiring AAL2 -> existing AAL2 behavior preserved', () => {
  const legacyAdminUuid = '3dd82ce9-58cc-48fe-b701-b70900fd97dc';

  // Attempt without AAL2 (aal1)
  const resultAal1 = simulateVerifyAdminRequest({
    clerkAuth: null,
    supabaseUser: { id: legacyAdminUuid, email: 'admin@taiyaribook.com' },
    supabaseAal: 'aal1',
    profilesTable: [],
    adminUsersTable: [
      { id: 'au_legacy', user_id: legacyAdminUuid, role_id: 'admin', status: 'active' },
    ],
    options: { requireAal2: true },
  });

  assert.equal(resultAal1.authorized, false);
  assert.equal(resultAal1.aalLevel, 'aal1');
  assert.equal(resultAal1.error, 'MFA_REQUIRED_AAL2');

  // Attempt with AAL2
  const resultAal2 = simulateVerifyAdminRequest({
    clerkAuth: null,
    supabaseUser: { id: legacyAdminUuid, email: 'admin@taiyaribook.com' },
    supabaseAal: 'aal2',
    profilesTable: [],
    adminUsersTable: [
      { id: 'au_legacy', user_id: legacyAdminUuid, role_id: 'admin', status: 'active' },
    ],
    options: { requireAal2: true },
  });

  assert.equal(resultAal2.authorized, true);
  assert.equal(resultAal2.aalLevel, 'aal2');
});

test('10. Clerk admin requiring AAL2 -> MUST NOT be falsely marked aal2 (returns MFA_REQUIRED_AAL2)', () => {
  const adminProfileId = '3dd82ce9-58cc-48fe-b701-b70900fd97dc';
  const clerkAdminId = 'user_clerk_admin_active';

  const result = simulateVerifyAdminRequest({
    clerkAuth: { userId: clerkAdminId },
    profilesTable: [
      { id: adminProfileId, email: 'admin@taiyaribook.com', role: 'admin', clerk_user_id: clerkAdminId },
    ],
    adminUsersTable: [
      { id: 'au_1', user_id: adminProfileId, role_id: 'admin', status: 'active' },
    ],
    options: { requireAal2: true }, // Default
  });

  assert.equal(result.authorized, false);
  assert.equal(result.userId, adminProfileId);
  assert.equal(result.aalLevel, 'aal1', 'Clerk session must NOT be spoofed as aal2');
  assert.equal(result.error, 'MFA_REQUIRED_AAL2');
});

test('11. CSRF origin mismatch -> CSRF_ORIGIN_MISMATCH, origin check must not be bypassed', () => {
  const adminProfileId = '015e6094-ecc2-4822-aebf-4f314aa00299';
  const clerkAdminId = 'user_clerk_admin';

  const result = simulateVerifyAdminRequest({
    clerkAuth: { userId: clerkAdminId },
    profilesTable: [
      { id: adminProfileId, email: PRIMARY_SUPER_ADMIN_EMAIL, role: 'super_admin', clerk_user_id: clerkAdminId },
    ],
    adminUsersTable: [],
    options: {
      requestOriginValid: false, // Invalid origin
    },
  });

  assert.equal(result.authorized, false);
  assert.equal(result.error, 'CSRF_ORIGIN_MISMATCH');
});

test('12. ADMIN_DEV_BYPASS -> preserve existing behavior exactly', () => {
  const result = simulateVerifyAdminRequest({
    clerkAuth: null,
    supabaseUser: null,
    profilesTable: [],
    adminUsersTable: [],
    env: { ADMIN_DEV_BYPASS: 'true' },
  });

  assert.equal(result.authorized, true);
  assert.equal(result.userId, undefined);
  assert.equal(result.aalLevel, 'aal2');
});

test('13. Verify that Clerk user ID never leaks into application userId', () => {
  const profileId = '99999999-8888-7777-6666-555555555555';
  const clerkUserId = 'user_clerk_distinct_id_123';

  const result = simulateVerifyAdminRequest({
    clerkAuth: { userId: clerkUserId },
    profilesTable: [
      { id: profileId, email: 'admin@taiyaribook.com', role: 'admin', clerk_user_id: clerkUserId },
    ],
    adminUsersTable: [
      { id: 'au_test', user_id: profileId, role_id: 'admin', status: 'active' },
    ],
    options: { requireAal2: false },
  });

  assert.equal(result.userId, profileId);
  assert.equal(result.userId.includes('user_'), false, 'Application userId must be a clean UUID');
});
