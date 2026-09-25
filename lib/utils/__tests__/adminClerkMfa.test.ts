// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import { hasVerifiedClerkSecondFactor } from '../../admin/clerkMfa.ts';

// ============================================================================
// Phase 4E-4: Clerk MFA Migration Test Suite
// Verifies hasVerifiedClerkSecondFactor helper, verifyAdminRequest() AAL2 enforcement,
// and middleware routing for Clerk and legacy Supabase administrators.
// ============================================================================

const PRIMARY_SUPER_ADMIN_EMAIL = 'kaishmd2002@gmail.com';

interface MockProfile {
  id: string; // UUID
  email: string;
  role: string;
  clerk_user_id?: string | null;
  onboarding_completed?: boolean;
}

interface MockAdminUser {
  id: string;
  user_id: string; // Foreign key -> profiles(id)
  role_id: string;
  status: 'active' | 'inactive';
}

interface VerifyRequestSimulationContext {
  clerkAuth?: {
    userId: string | null;
    factorVerificationAge?: [number, number] | null;
  } | null;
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
 * Pure simulation of verifyAdminRequest() matching lib/pyq/authGuard.ts in Phase 4E-4
 */
function simulateVerifyAdminRequestWithClerkMfa(ctx: VerifyRequestSimulationContext) {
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

    // 8. Authorized Clerk admin: enforce MFA / AAL2 via hasVerifiedClerkSecondFactor
    if (env.ADMIN_DEV_BYPASS === 'true') {
      return { authorized: true, userId: profile.id, aalLevel: 'aal2' };
    }

    const isMfaVerified = hasVerifiedClerkSecondFactor(clerkAuth?.factorVerificationAge);

    if (requireAal2) {
      if (!isMfaVerified) {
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
        aalLevel: 'aal2',
      };
    }

    return {
      authorized: true,
      userId: profile.id,
      aalLevel: isMfaVerified ? 'aal2' : 'aal1',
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

interface MiddlewareSimulationContext {
  path: string;
  clerkUserId?: string | null;
  clerkFactorVerificationAge?: [number, number] | null | undefined;
  supabaseUser?: { id: string; email: string } | null;
  supabaseAal?: { currentLevel: 'aal1' | 'aal2'; nextLevel: 'aal1' | 'aal2' };
  profilesTable: MockProfile[];
  adminUsersTable: MockAdminUser[];
  env?: {
    ADMIN_DEV_BYPASS?: string;
    NEXT_PUBLIC_ADMIN_DEV_BYPASS?: string;
  };
}

interface SimulationResult {
  action: 'allow' | 'redirect';
  redirectUrl?: string;
  resolvedUserId?: string;
  error?: string;
}

/**
 * Pure simulation of middleware.ts admin route gating with Clerk MFA logic
 */
function simulateMiddlewareWithMfa(ctx: MiddlewareSimulationContext): SimulationResult {
  const {
    path,
    clerkUserId = null,
    clerkFactorVerificationAge = undefined,
    supabaseUser = null,
    supabaseAal = { currentLevel: 'aal1', nextLevel: 'aal1' },
    profilesTable,
    adminUsersTable,
    env = {},
  } = ctx;

  const isAuthenticated = !!supabaseUser || !!clerkUserId;

  // 1. Dev bypass for /admin
  if (path.startsWith('/admin') && (env.ADMIN_DEV_BYPASS === 'true' || env.NEXT_PUBLIC_ADMIN_DEV_BYPASS === 'true')) {
    return { action: 'allow' };
  }

  // Identity resolution
  let profile: MockProfile | null = null;
  let adminRecord: MockAdminUser | null = null;

  if (clerkUserId) {
    profile = profilesTable.find((p) => p.clerk_user_id === clerkUserId) || null;
    if (profile) {
      adminRecord = adminUsersTable.find((a) => a.user_id === profile.id) || null;
    }
  } else if (supabaseUser) {
    profile = profilesTable.find((p) => p.id === supabaseUser.id) || null;
    adminRecord = adminUsersTable.find((a) => a.user_id === supabaseUser.id) || null;
  }

  const activeEmail = (supabaseUser?.email || profile?.email || '')?.toLowerCase();
  const isSuperAdminEmail = activeEmail === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase();
  const isSuperAdmin = isSuperAdminEmail || (adminRecord && adminRecord.status === 'active' && adminRecord.role_id === 'super_admin');
  const isAuthorizedAdmin = isSuperAdmin || (adminRecord && adminRecord.status === 'active' && ['admin', 'super_admin', 'moderator'].includes(adminRecord.role_id));
  const isOnboarded = profile?.onboarding_completed === true;

  // Guard /admin routes
  if (path.startsWith('/admin')) {
    // Clerk authentication branch
    if (clerkUserId) {
      if (!profile) {
        return { action: 'redirect', redirectUrl: '/dashboard?error=unauthorized' };
      }

      if (!isAuthorizedAdmin) {
        return { action: 'redirect', redirectUrl: `${isOnboarded ? '/dashboard' : '/onboarding'}?error=unauthorized` };
      }

      const isMfaVerified = hasVerifiedClerkSecondFactor(clerkFactorVerificationAge);

      // MFA Setup Route: Only unenrolled or unverified authorized admins can access; verified admins are bounced to /admin
      if (path === '/admin/mfa-setup') {
        if (isMfaVerified) {
          return { action: 'redirect', redirectUrl: '/admin', resolvedUserId: profile.id };
        }
        return { action: 'allow', resolvedUserId: profile.id };
      }

      // MFA Verify Route: If already verified, bounce to /admin. Otherwise direct to /admin/mfa-setup
      if (path === '/admin/mfa-verify') {
        if (isMfaVerified) {
          return { action: 'redirect', redirectUrl: '/admin', resolvedUserId: profile.id };
        }
        return { action: 'redirect', redirectUrl: '/admin/mfa-setup', resolvedUserId: profile.id };
      }

      // Require verified MFA before accessing any other /admin routes
      if (!isMfaVerified) {
        return { action: 'redirect', redirectUrl: `/admin/mfa-setup?redirect=${encodeURIComponent(path)}`, resolvedUserId: profile.id };
      }

      // Access control routes (/admin/access) restricted to super_admin only
      if (path.startsWith('/admin/access') && !isSuperAdmin) {
        return { action: 'redirect', redirectUrl: '/admin?error=super_admin_required', resolvedUserId: profile.id };
      }

      return { action: 'allow', resolvedUserId: profile.id };
    }

    // Legacy Supabase Auth fallback
    if (!supabaseUser) {
      return { action: 'redirect', redirectUrl: `/auth/login?redirect=${encodeURIComponent(path)}` };
    }

    if (!isAuthorizedAdmin) {
      return { action: 'redirect', redirectUrl: `${isOnboarded ? '/dashboard' : '/onboarding'}?error=unauthorized` };
    }

    const { currentLevel, nextLevel } = supabaseAal;

    if (path === '/admin/mfa-setup') {
      if (currentLevel === 'aal2' || nextLevel === 'aal2') {
        return { action: 'redirect', redirectUrl: '/admin', resolvedUserId: supabaseUser.id };
      }
      return { action: 'allow', resolvedUserId: supabaseUser.id };
    }

    if (path === '/admin/mfa-verify') {
      if (currentLevel === 'aal2') {
        return { action: 'redirect', redirectUrl: '/admin', resolvedUserId: supabaseUser.id };
      }
      if (nextLevel !== 'aal2') {
        return { action: 'redirect', redirectUrl: '/admin/mfa-setup', resolvedUserId: supabaseUser.id };
      }
      return { action: 'allow', resolvedUserId: supabaseUser.id };
    }

    if (currentLevel !== 'aal2') {
      if (nextLevel === 'aal2') {
        return { action: 'redirect', redirectUrl: `/admin/mfa-verify?redirect=${encodeURIComponent(path)}`, resolvedUserId: supabaseUser.id };
      } else {
        return { action: 'redirect', redirectUrl: `/admin/mfa-setup?redirect=${encodeURIComponent(path)}`, resolvedUserId: supabaseUser.id };
      }
    }

    if (path.startsWith('/admin/access') && !isSuperAdmin) {
      return { action: 'redirect', redirectUrl: '/admin?error=super_admin_required', resolvedUserId: supabaseUser.id };
    }

    return { action: 'allow', resolvedUserId: supabaseUser.id };
  }

  return { action: 'allow' };
}

// ============================================================================
// Helper Unit Tests: hasVerifiedClerkSecondFactor
// ============================================================================

test('CLERK-MFA-HELPER: correctly identifies verified and unverified second factor', () => {
  // Verified cases
  assert.equal(hasVerifiedClerkSecondFactor([0, 0]), true);
  assert.equal(hasVerifiedClerkSecondFactor([0, 45]), true);
  assert.equal(hasVerifiedClerkSecondFactor([100, 3600]), true);
  assert.equal(hasVerifiedClerkSecondFactor({ factorVerificationAge: [0, 10] }), true);

  // Unverified cases (factor2Age is -1)
  assert.equal(hasVerifiedClerkSecondFactor([0, -1]), false);
  assert.equal(hasVerifiedClerkSecondFactor([-1, -1]), false);
  assert.equal(hasVerifiedClerkSecondFactor({ factorVerificationAge: [0, -1] }), false);

  // Null, undefined, malformed, or NaN cases (must fail closed)
  assert.equal(hasVerifiedClerkSecondFactor(null), false);
  assert.equal(hasVerifiedClerkSecondFactor(undefined), false);
  assert.equal(hasVerifiedClerkSecondFactor([0, NaN]), false);
  assert.equal(hasVerifiedClerkSecondFactor([0]), false);
  assert.equal(hasVerifiedClerkSecondFactor([]), false);
  assert.equal(hasVerifiedClerkSecondFactor({}), false);
  assert.equal(hasVerifiedClerkSecondFactor({ factorVerificationAge: null }), false);
  assert.equal(hasVerifiedClerkSecondFactor({ factorVerificationAge: undefined }), false);
  assert.equal(hasVerifiedClerkSecondFactor({ factorVerificationAge: [0, NaN] }), false);
});

// ============================================================================
// Scenarios A through K: verifyAdminRequest() simulation
// ============================================================================

test('Scenario A: Clerk admin with valid factorVerificationAge [0, 45] -> authorized, aalLevel=aal2', () => {
  const profileId = 'c1111111-1111-4111-a111-111111111111';
  const profilesTable: MockProfile[] = [
    { id: profileId, email: 'clerkadmin@taiyaribook.in', role: 'admin', clerk_user_id: 'user_clerk_admin_1' },
  ];
  const adminUsersTable: MockAdminUser[] = [
    { id: 'adm_1', user_id: profileId, role_id: 'admin', status: 'active' },
  ];

  const result = simulateVerifyAdminRequestWithClerkMfa({
    clerkAuth: {
      userId: 'user_clerk_admin_1',
      factorVerificationAge: [0, 45],
    },
    profilesTable,
    adminUsersTable,
    options: { requireAal2: true },
  });

  assert.equal(result.authorized, true);
  assert.equal(result.userId, profileId);
  assert.equal(result.aalLevel, 'aal2');
});

test('Scenario B: Clerk admin with unverified factorVerificationAge [0, -1] on requireAal2=true -> denied MFA_REQUIRED_AAL2', () => {
  const profileId = 'c1111111-1111-4111-a111-111111111111';
  const profilesTable: MockProfile[] = [
    { id: profileId, email: 'clerkadmin@taiyaribook.in', role: 'admin', clerk_user_id: 'user_clerk_admin_1' },
  ];
  const adminUsersTable: MockAdminUser[] = [
    { id: 'adm_1', user_id: profileId, role_id: 'admin', status: 'active' },
  ];

  const result = simulateVerifyAdminRequestWithClerkMfa({
    clerkAuth: {
      userId: 'user_clerk_admin_1',
      factorVerificationAge: [0, -1],
    },
    profilesTable,
    adminUsersTable,
    options: { requireAal2: true },
  });

  assert.equal(result.authorized, false);
  assert.equal(result.userId, profileId);
  assert.equal(result.aalLevel, 'aal1');
  assert.equal(result.error, 'MFA_REQUIRED_AAL2');
});

test('Scenario C: Clerk admin with factorVerificationAge=null on requireAal2=true -> denied MFA_REQUIRED_AAL2', () => {
  const profileId = 'c1111111-1111-4111-a111-111111111111';
  const profilesTable: MockProfile[] = [
    { id: profileId, email: 'clerkadmin@taiyaribook.in', role: 'admin', clerk_user_id: 'user_clerk_admin_1' },
  ];
  const adminUsersTable: MockAdminUser[] = [
    { id: 'adm_1', user_id: profileId, role_id: 'admin', status: 'active' },
  ];

  const result = simulateVerifyAdminRequestWithClerkMfa({
    clerkAuth: {
      userId: 'user_clerk_admin_1',
      factorVerificationAge: null,
    },
    profilesTable,
    adminUsersTable,
    options: { requireAal2: true },
  });

  assert.equal(result.authorized, false);
  assert.equal(result.userId, profileId);
  assert.equal(result.aalLevel, 'aal1');
  assert.equal(result.error, 'MFA_REQUIRED_AAL2');
});

test('Scenario D: Clerk admin with factorVerificationAge=undefined on requireAal2=true -> denied MFA_REQUIRED_AAL2', () => {
  const profileId = 'c1111111-1111-4111-a111-111111111111';
  const profilesTable: MockProfile[] = [
    { id: profileId, email: 'clerkadmin@taiyaribook.in', role: 'admin', clerk_user_id: 'user_clerk_admin_1' },
  ];
  const adminUsersTable: MockAdminUser[] = [
    { id: 'adm_1', user_id: profileId, role_id: 'admin', status: 'active' },
  ];

  const result = simulateVerifyAdminRequestWithClerkMfa({
    clerkAuth: {
      userId: 'user_clerk_admin_1',
    },
    profilesTable,
    adminUsersTable,
    options: { requireAal2: true },
  });

  assert.equal(result.authorized, false);
  assert.equal(result.userId, profileId);
  assert.equal(result.aalLevel, 'aal1');
  assert.equal(result.error, 'MFA_REQUIRED_AAL2');
});

test('Scenario E: Clerk admin with factorVerificationAge=[0, NaN] on requireAal2=true -> denied MFA_REQUIRED_AAL2', () => {
  const profileId = 'c1111111-1111-4111-a111-111111111111';
  const profilesTable: MockProfile[] = [
    { id: profileId, email: 'clerkadmin@taiyaribook.in', role: 'admin', clerk_user_id: 'user_clerk_admin_1' },
  ];
  const adminUsersTable: MockAdminUser[] = [
    { id: 'adm_1', user_id: profileId, role_id: 'admin', status: 'active' },
  ];

  const result = simulateVerifyAdminRequestWithClerkMfa({
    clerkAuth: {
      userId: 'user_clerk_admin_1',
      factorVerificationAge: [0, NaN],
    },
    profilesTable,
    adminUsersTable,
    options: { requireAal2: true },
  });

  assert.equal(result.authorized, false);
  assert.equal(result.userId, profileId);
  assert.equal(result.aalLevel, 'aal1');
  assert.equal(result.error, 'MFA_REQUIRED_AAL2');
});

test('Scenario F: Clerk admin with requireAal2=false and unverified second factor -> authorized: true, aalLevel=aal1', () => {
  const profileId = 'c1111111-1111-4111-a111-111111111111';
  const profilesTable: MockProfile[] = [
    { id: profileId, email: 'clerkadmin@taiyaribook.in', role: 'admin', clerk_user_id: 'user_clerk_admin_1' },
  ];
  const adminUsersTable: MockAdminUser[] = [
    { id: 'adm_1', user_id: profileId, role_id: 'admin', status: 'active' },
  ];

  const result = simulateVerifyAdminRequestWithClerkMfa({
    clerkAuth: {
      userId: 'user_clerk_admin_1',
      factorVerificationAge: [0, -1],
    },
    profilesTable,
    adminUsersTable,
    options: { requireAal2: false },
  });

  assert.equal(result.authorized, true);
  assert.equal(result.userId, profileId);
  assert.equal(result.aalLevel, 'aal1');
});

test('Scenario G: Clerk admin with requireAal2=false and verified second factor -> authorized: true, aalLevel=aal2', () => {
  const profileId = 'c1111111-1111-4111-a111-111111111111';
  const profilesTable: MockProfile[] = [
    { id: profileId, email: 'clerkadmin@taiyaribook.in', role: 'admin', clerk_user_id: 'user_clerk_admin_1' },
  ];
  const adminUsersTable: MockAdminUser[] = [
    { id: 'adm_1', user_id: profileId, role_id: 'admin', status: 'active' },
  ];

  const result = simulateVerifyAdminRequestWithClerkMfa({
    clerkAuth: {
      userId: 'user_clerk_admin_1',
      factorVerificationAge: [0, 120],
    },
    profilesTable,
    adminUsersTable,
    options: { requireAal2: false },
  });

  assert.equal(result.authorized, true);
  assert.equal(result.userId, profileId);
  assert.equal(result.aalLevel, 'aal2');
});

test('Scenario H: Clerk non-admin (student) with verified MFA attempting admin endpoint -> denied FORBIDDEN_INSUFFICIENT_ROLE', () => {
  const studentProfileId = 'c2222222-2222-4222-a222-222222222222';
  const profilesTable: MockProfile[] = [
    { id: studentProfileId, email: 'student@example.com', role: 'user', clerk_user_id: 'user_clerk_student_1' },
  ];
  const adminUsersTable: MockAdminUser[] = [];

  const result = simulateVerifyAdminRequestWithClerkMfa({
    clerkAuth: {
      userId: 'user_clerk_student_1',
      factorVerificationAge: [0, 10], // student completed MFA
    },
    profilesTable,
    adminUsersTable,
    options: { requireAal2: true },
  });

  assert.equal(result.authorized, false);
  assert.equal(result.userId, studentProfileId);
  assert.equal(result.error, 'FORBIDDEN_INSUFFICIENT_ROLE');
});

test('Scenario I: Clerk admin with ADMIN_DEV_BYPASS=true -> authorized: true, aalLevel=aal2 regardless of MFA', () => {
  const profileId = 'c1111111-1111-4111-a111-111111111111';
  const profilesTable: MockProfile[] = [
    { id: profileId, email: 'clerkadmin@taiyaribook.in', role: 'admin', clerk_user_id: 'user_clerk_admin_1' },
  ];
  const adminUsersTable: MockAdminUser[] = [
    { id: 'adm_1', user_id: profileId, role_id: 'admin', status: 'active' },
  ];

  const result = simulateVerifyAdminRequestWithClerkMfa({
    clerkAuth: {
      userId: 'user_clerk_admin_1',
      factorVerificationAge: [0, -1], // unverified MFA
    },
    profilesTable,
    adminUsersTable,
    options: { requireAal2: true },
    env: { ADMIN_DEV_BYPASS: 'true' },
  });

  assert.equal(result.authorized, true);
  assert.equal(result.aalLevel, 'aal2');
});

test('Scenario J: Legacy Supabase admin with AAL2 -> authorized: true, aalLevel=aal2', () => {
  const legacyAdminId = 's1111111-1111-4111-a111-111111111111';
  const profilesTable: MockProfile[] = [
    { id: legacyAdminId, email: 'legacyadmin@taiyaribook.in', role: 'admin' },
  ];
  const adminUsersTable: MockAdminUser[] = [
    { id: 'adm_leg_1', user_id: legacyAdminId, role_id: 'admin', status: 'active' },
  ];

  const result = simulateVerifyAdminRequestWithClerkMfa({
    clerkAuth: null,
    supabaseUser: { id: legacyAdminId, email: 'legacyadmin@taiyaribook.in' },
    supabaseAal: 'aal2',
    profilesTable,
    adminUsersTable,
    options: { requireAal2: true },
  });

  assert.equal(result.authorized, true);
  assert.equal(result.userId, legacyAdminId);
  assert.equal(result.aalLevel, 'aal2');
});

test('Scenario K: Legacy Supabase admin without AAL2 on requireAal2=true -> denied MFA_REQUIRED_AAL2', () => {
  const legacyAdminId = 's1111111-1111-4111-a111-111111111111';
  const profilesTable: MockProfile[] = [
    { id: legacyAdminId, email: 'legacyadmin@taiyaribook.in', role: 'admin' },
  ];
  const adminUsersTable: MockAdminUser[] = [
    { id: 'adm_leg_1', user_id: legacyAdminId, role_id: 'admin', status: 'active' },
  ];

  const result = simulateVerifyAdminRequestWithClerkMfa({
    clerkAuth: null,
    supabaseUser: { id: legacyAdminId, email: 'legacyadmin@taiyaribook.in' },
    supabaseAal: 'aal1',
    profilesTable,
    adminUsersTable,
    options: { requireAal2: true },
  });

  assert.equal(result.authorized, false);
  assert.equal(result.userId, legacyAdminId);
  assert.equal(result.aalLevel, 'aal1');
  assert.equal(result.error, 'MFA_REQUIRED_AAL2');
});

// ============================================================================
// Scenarios L through P: Middleware Simulation with Clerk MFA
// ============================================================================

test('Scenario L: Clerk admin unverified navigating to /admin -> redirected to /admin/mfa-setup?redirect=/admin', () => {
  const profileId = 'c1111111-1111-4111-a111-111111111111';
  const profilesTable: MockProfile[] = [
    { id: profileId, email: 'clerkadmin@taiyaribook.in', role: 'admin', clerk_user_id: 'user_clerk_admin_1' },
  ];
  const adminUsersTable: MockAdminUser[] = [
    { id: 'adm_1', user_id: profileId, role_id: 'admin', status: 'active' },
  ];

  const result = simulateMiddlewareWithMfa({
    path: '/admin',
    clerkUserId: 'user_clerk_admin_1',
    clerkFactorVerificationAge: [0, -1], // unverified MFA
    profilesTable,
    adminUsersTable,
  });

  assert.equal(result.action, 'redirect');
  assert.equal(result.redirectUrl, '/admin/mfa-setup?redirect=%2Fadmin');
  assert.equal(result.resolvedUserId, profileId);
});

test('Scenario M: Clerk admin unverified navigating to /admin/mfa-setup -> allowed through', () => {
  const profileId = 'c1111111-1111-4111-a111-111111111111';
  const profilesTable: MockProfile[] = [
    { id: profileId, email: 'clerkadmin@taiyaribook.in', role: 'admin', clerk_user_id: 'user_clerk_admin_1' },
  ];
  const adminUsersTable: MockAdminUser[] = [
    { id: 'adm_1', user_id: profileId, role_id: 'admin', status: 'active' },
  ];

  const result = simulateMiddlewareWithMfa({
    path: '/admin/mfa-setup',
    clerkUserId: 'user_clerk_admin_1',
    clerkFactorVerificationAge: [0, -1],
    profilesTable,
    adminUsersTable,
  });

  assert.equal(result.action, 'allow');
  assert.equal(result.resolvedUserId, profileId);
});

test('Scenario N: Clerk admin verified navigating to /admin/mfa-setup -> bounced to /admin', () => {
  const profileId = 'c1111111-1111-4111-a111-111111111111';
  const profilesTable: MockProfile[] = [
    { id: profileId, email: 'clerkadmin@taiyaribook.in', role: 'admin', clerk_user_id: 'user_clerk_admin_1' },
  ];
  const adminUsersTable: MockAdminUser[] = [
    { id: 'adm_1', user_id: profileId, role_id: 'admin', status: 'active' },
  ];

  const result = simulateMiddlewareWithMfa({
    path: '/admin/mfa-setup',
    clerkUserId: 'user_clerk_admin_1',
    clerkFactorVerificationAge: [0, 45], // verified MFA
    profilesTable,
    adminUsersTable,
  });

  assert.equal(result.action, 'redirect');
  assert.equal(result.redirectUrl, '/admin');
  assert.equal(result.resolvedUserId, profileId);
});

test('Scenario O: Clerk admin verified navigating to /admin -> allowed through', () => {
  const profileId = 'c1111111-1111-4111-a111-111111111111';
  const profilesTable: MockProfile[] = [
    { id: profileId, email: 'clerkadmin@taiyaribook.in', role: 'admin', clerk_user_id: 'user_clerk_admin_1' },
  ];
  const adminUsersTable: MockAdminUser[] = [
    { id: 'adm_1', user_id: profileId, role_id: 'admin', status: 'active' },
  ];

  const result = simulateMiddlewareWithMfa({
    path: '/admin',
    clerkUserId: 'user_clerk_admin_1',
    clerkFactorVerificationAge: [0, 45], // verified MFA
    profilesTable,
    adminUsersTable,
  });

  assert.equal(result.action, 'allow');
  assert.equal(result.resolvedUserId, profileId);
});

test('Scenario P: Clerk admin unverified navigating to /admin/mfa-verify -> redirected to /admin/mfa-setup', () => {
  const profileId = 'c1111111-1111-4111-a111-111111111111';
  const profilesTable: MockProfile[] = [
    { id: profileId, email: 'clerkadmin@taiyaribook.in', role: 'admin', clerk_user_id: 'user_clerk_admin_1' },
  ];
  const adminUsersTable: MockAdminUser[] = [
    { id: 'adm_1', user_id: profileId, role_id: 'admin', status: 'active' },
  ];

  const result = simulateMiddlewareWithMfa({
    path: '/admin/mfa-verify',
    clerkUserId: 'user_clerk_admin_1',
    clerkFactorVerificationAge: [0, -1], // unverified MFA
    profilesTable,
    adminUsersTable,
  });

  assert.equal(result.action, 'redirect');
  assert.equal(result.redirectUrl, '/admin/mfa-setup');
  assert.equal(result.resolvedUserId, profileId);
});
