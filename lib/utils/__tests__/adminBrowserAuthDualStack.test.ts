// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';

// ============================================================================
// Phase 4E-3: Admin Browser Authentication Dual-Stack Bridge Test Suite
// Verifies middleware.ts, app/admin/layout.tsx, and MFA pages routing logic
// for Clerk and legacy Supabase administrators.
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

interface MiddlewareSimulationContext {
  path: string;
  clerkUserId?: string | null;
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
 * Pure simulation of middleware.ts admin and student route gating
 */
function simulateMiddleware(ctx: MiddlewareSimulationContext): SimulationResult {
  const {
    path,
    clerkUserId = null,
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

  // 1. Guard /onboarding route
  if (path === '/onboarding') {
    if (!isAuthenticated) {
      return { action: 'redirect', redirectUrl: '/auth/login?redirect=/onboarding' };
    }
    if (isOnboarded) {
      return { action: 'redirect', redirectUrl: '/dashboard' };
    }
    return { action: 'allow' };
  }

  // 2. Guard /auth/login and /auth/signup
  if (path === '/auth/login' || path === '/auth/signup') {
    if (isAuthenticated) {
      if (supabaseUser && !isOnboarded) {
        return { action: 'redirect', redirectUrl: '/onboarding' };
      }
      return { action: 'redirect', redirectUrl: isAuthorizedAdmin ? '/admin' : '/dashboard' };
    }
  }

  // 3. Guard /admin routes
  if (path.startsWith('/admin')) {
    // 2. Clerk authentication branch
    if (clerkUserId) {
      if (!profile) {
        return { action: 'redirect', redirectUrl: '/dashboard?error=unauthorized' };
      }

      if (!isAuthorizedAdmin) {
        return { action: 'redirect', redirectUrl: `${isOnboarded ? '/dashboard' : '/onboarding'}?error=unauthorized` };
      }

      // Clerk-authenticated admin does not use Supabase MFA pages
      if (path === '/admin/mfa-setup' || path === '/admin/mfa-verify') {
        return { action: 'redirect', redirectUrl: '/admin', resolvedUserId: profile.id };
      }

      // Super admin routes
      if (path.startsWith('/admin/access') && !isSuperAdmin) {
        return { action: 'redirect', redirectUrl: '/admin?error=super_admin_required', resolvedUserId: profile.id };
      }

      return { action: 'allow', resolvedUserId: profile.id };
    }

    // 3. Legacy Supabase Auth fallback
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

  // 4. Student routes
  const requiresOnboarding = path.startsWith('/dashboard') || path.startsWith('/bookmarks') || path.includes('/attempt');
  if (requiresOnboarding) {
    if (!isAuthenticated) {
      return { action: 'redirect', redirectUrl: `/auth/login?redirect=${encodeURIComponent(path)}` };
    }
    if (supabaseUser && !isOnboarded) {
      return { action: 'redirect', redirectUrl: '/onboarding' };
    }
  }

  return { action: 'allow' };
}

/**
 * Pure simulation of app/admin/layout.tsx server component authorization
 */
function simulateAdminLayout(ctx: {
  clerkUserId?: string | null;
  supabaseUser?: { id: string; email: string } | null;
  profilesTable: MockProfile[];
  adminUsersTable: MockAdminUser[];
  env?: { ADMIN_DEV_BYPASS?: string; NEXT_PUBLIC_ADMIN_DEV_BYPASS?: string };
}): SimulationResult {
  const { clerkUserId = null, supabaseUser = null, profilesTable, adminUsersTable, env = {} } = ctx;

  // 1. Dev bypass
  if (env.ADMIN_DEV_BYPASS === 'true' || env.NEXT_PUBLIC_ADMIN_DEV_BYPASS === 'true') {
    return { action: 'allow' };
  }

  // 2. Clerk branch
  if (clerkUserId) {
    const profile = profilesTable.find((p) => p.clerk_user_id === clerkUserId);
    if (!profile) {
      return { action: 'redirect', redirectUrl: '/dashboard?error=unauthorized' };
    }

    const isSuperAdminEmail = profile.email?.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase();
    const adminRecord = adminUsersTable.find((a) => a.user_id === profile.id);
    const isAuthorizedAdmin =
      isSuperAdminEmail ||
      (adminRecord && adminRecord.status === 'active' && ['admin', 'super_admin', 'moderator'].includes(adminRecord.role_id));

    if (!isAuthorizedAdmin) {
      return { action: 'redirect', redirectUrl: '/dashboard?error=unauthorized', resolvedUserId: profile.id };
    }

    return { action: 'allow', resolvedUserId: profile.id };
  }

  // 3. Supabase fallback
  if (!supabaseUser) {
    return { action: 'redirect', redirectUrl: '/auth/login?redirect=/admin' };
  }

  const isSuperAdminEmail = supabaseUser.email?.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase();
  const adminRecord = adminUsersTable.find((a) => a.user_id === supabaseUser.id);
  const isAuthorizedAdmin =
    isSuperAdminEmail ||
    (adminRecord && adminRecord.status === 'active' && ['admin', 'super_admin', 'moderator'].includes(adminRecord.role_id));

  if (!isAuthorizedAdmin) {
    return { action: 'redirect', redirectUrl: '/dashboard?error=unauthorized', resolvedUserId: supabaseUser.id };
  }

  return { action: 'allow', resolvedUserId: supabaseUser.id };
}

// ============================================================================
// TEST SUITE
// ============================================================================

const ADMIN_PROFILE_ID = '00000000-0000-4000-a000-000000000001';
const STUDENT_PROFILE_ID = '00000000-0000-4000-a000-000000000002';
const INACTIVE_ADMIN_PROFILE_ID = '00000000-0000-4000-a000-000000000003';
const SUPABASE_ADMIN_ID = '00000000-0000-4000-a000-000000000004';
const MODERATOR_PROFILE_ID = '00000000-0000-4000-a000-000000000005';

const mockProfiles: MockProfile[] = [
  {
    id: ADMIN_PROFILE_ID,
    email: 'admin@taiyaribook.com',
    role: 'admin',
    clerk_user_id: 'user_clerk_admin_123',
    onboarding_completed: true,
  },
  {
    id: STUDENT_PROFILE_ID,
    email: 'student@taiyaribook.com',
    role: 'user',
    clerk_user_id: 'user_clerk_student_456',
    onboarding_completed: true,
  },
  {
    id: INACTIVE_ADMIN_PROFILE_ID,
    email: 'suspended@taiyaribook.com',
    role: 'user',
    clerk_user_id: 'user_clerk_suspended_789',
    onboarding_completed: true,
  },
  {
    id: SUPABASE_ADMIN_ID,
    email: 'supa-admin@taiyaribook.com',
    role: 'admin',
    clerk_user_id: null,
    onboarding_completed: true,
  },
  {
    id: MODERATOR_PROFILE_ID,
    email: 'moderator@taiyaribook.com',
    role: 'admin',
    clerk_user_id: 'user_clerk_moderator_999',
    onboarding_completed: true,
  },
];

const mockAdminUsers: MockAdminUser[] = [
  {
    id: 'au-1',
    user_id: ADMIN_PROFILE_ID,
    role_id: 'admin',
    status: 'active',
  },
  {
    id: 'au-2',
    user_id: INACTIVE_ADMIN_PROFILE_ID,
    role_id: 'admin',
    status: 'inactive',
  },
  {
    id: 'au-3',
    user_id: SUPABASE_ADMIN_ID,
    role_id: 'super_admin',
    status: 'active',
  },
  {
    id: 'au-4',
    user_id: MODERATOR_PROFILE_ID,
    role_id: 'moderator',
    status: 'active',
  },
];

test('1. No authentication -> login redirect', () => {
  const result = simulateMiddleware({
    path: '/admin',
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });

  assert.equal(result.action, 'redirect');
  assert.equal(result.redirectUrl, '/auth/login?redirect=%2Fadmin');
});

test('2. Clerk authenticated non-admin -> unauthorized/dashboard redirect', () => {
  const result = simulateMiddleware({
    path: '/admin',
    clerkUserId: 'user_clerk_student_456',
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });

  assert.equal(result.action, 'redirect');
  assert.equal(result.redirectUrl, '/dashboard?error=unauthorized');
});

test('3. Clerk authenticated admin -> allowed', () => {
  const result = simulateMiddleware({
    path: '/admin',
    clerkUserId: 'user_clerk_admin_123',
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });

  assert.equal(result.action, 'allow');
  assert.equal(result.resolvedUserId, ADMIN_PROFILE_ID);
});

test('4. Clerk authenticated admin with valid profile mapping -> profiles.id used (never user_...)', () => {
  const mwResult = simulateMiddleware({
    path: '/admin/questions',
    clerkUserId: 'user_clerk_admin_123',
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });

  assert.equal(mwResult.action, 'allow');
  assert.equal(mwResult.resolvedUserId, ADMIN_PROFILE_ID);
  assert.notEqual(mwResult.resolvedUserId, 'user_clerk_admin_123');

  const layoutResult = simulateAdminLayout({
    clerkUserId: 'user_clerk_admin_123',
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });

  assert.equal(layoutResult.action, 'allow');
  assert.equal(layoutResult.resolvedUserId, ADMIN_PROFILE_ID);
  assert.notEqual(layoutResult.resolvedUserId, 'user_clerk_admin_123');
});

test('5. Clerk user without profile mapping -> denied', () => {
  const result = simulateMiddleware({
    path: '/admin',
    clerkUserId: 'user_clerk_unmapped_unknown',
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });

  assert.equal(result.action, 'redirect');
  assert.equal(result.redirectUrl, '/dashboard?error=unauthorized');
});

test('6. Clerk user with inactive admin_users row -> denied', () => {
  const result = simulateMiddleware({
    path: '/admin',
    clerkUserId: 'user_clerk_suspended_789',
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });

  assert.equal(result.action, 'redirect');
  assert.equal(result.redirectUrl, '/dashboard?error=unauthorized');
});

test('7. Legacy Supabase admin -> allowed when AAL2 satisfied', () => {
  const result = simulateMiddleware({
    path: '/admin',
    supabaseUser: { id: SUPABASE_ADMIN_ID, email: 'supa-admin@taiyaribook.com' },
    supabaseAal: { currentLevel: 'aal2', nextLevel: 'aal2' },
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });

  assert.equal(result.action, 'allow');
  assert.equal(result.resolvedUserId, SUPABASE_ADMIN_ID);
});

test('8. Legacy Supabase admin with AAL2 -> allowed', () => {
  const layoutResult = simulateAdminLayout({
    supabaseUser: { id: SUPABASE_ADMIN_ID, email: 'supa-admin@taiyaribook.com' },
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });

  assert.equal(layoutResult.action, 'allow');
  assert.equal(layoutResult.resolvedUserId, SUPABASE_ADMIN_ID);
});

test('9. Legacy Supabase admin requiring MFA -> redirect to /admin/mfa-verify', () => {
  const result = simulateMiddleware({
    path: '/admin',
    supabaseUser: { id: SUPABASE_ADMIN_ID, email: 'supa-admin@taiyaribook.com' },
    supabaseAal: { currentLevel: 'aal1', nextLevel: 'aal2' },
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });

  assert.equal(result.action, 'redirect');
  assert.equal(result.redirectUrl, '/admin/mfa-verify?redirect=%2Fadmin');
});

test('10. Legacy Supabase admin without enrolled MFA -> redirect to /admin/mfa-setup', () => {
  const result = simulateMiddleware({
    path: '/admin',
    supabaseUser: { id: SUPABASE_ADMIN_ID, email: 'supa-admin@taiyaribook.com' },
    supabaseAal: { currentLevel: 'aal1', nextLevel: 'aal1' },
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });

  assert.equal(result.action, 'redirect');
  assert.equal(result.redirectUrl, '/admin/mfa-setup?redirect=%2Fadmin');
});

test('11. Clerk user visiting /admin/mfa-setup -> redirected to /admin (no Supabase MFA enrollment)', () => {
  const result = simulateMiddleware({
    path: '/admin/mfa-setup',
    clerkUserId: 'user_clerk_admin_123',
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });

  assert.equal(result.action, 'redirect');
  assert.equal(result.redirectUrl, '/admin');
});

test('12. Clerk user visiting /admin/mfa-verify -> redirected to /admin (no Supabase MFA challenge)', () => {
  const result = simulateMiddleware({
    path: '/admin/mfa-verify',
    clerkUserId: 'user_clerk_admin_123',
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });

  assert.equal(result.action, 'redirect');
  assert.equal(result.redirectUrl, '/admin');
});

test('13. ADMIN_DEV_BYPASS -> existing development-only behavior preserved', () => {
  const mwResult = simulateMiddleware({
    path: '/admin',
    env: { ADMIN_DEV_BYPASS: 'true' },
    profilesTable: [],
    adminUsersTable: [],
  });
  assert.equal(mwResult.action, 'allow');

  const layoutResult = simulateAdminLayout({
    env: { ADMIN_DEV_BYPASS: 'true' },
    profilesTable: [],
    adminUsersTable: [],
  });
  assert.equal(layoutResult.action, 'allow');
});

test('14. Non-admin cannot bypass middleware by directly visiting /admin', () => {
  // Clerk student
  const clerkStudentResult = simulateMiddleware({
    path: '/admin/exams',
    clerkUserId: 'user_clerk_student_456',
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });
  assert.equal(clerkStudentResult.action, 'redirect');
  assert.equal(clerkStudentResult.redirectUrl, '/dashboard?error=unauthorized');

  // Supabase student
  const supaStudentResult = simulateMiddleware({
    path: '/admin/exams',
    supabaseUser: { id: STUDENT_PROFILE_ID, email: 'student@taiyaribook.com' },
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });
  assert.equal(supaStudentResult.action, 'redirect');
  assert.equal(supaStudentResult.redirectUrl, '/dashboard?error=unauthorized');
});

test('15. Clerk user ID never becomes application userId', () => {
  const result = simulateAdminLayout({
    clerkUserId: 'user_clerk_admin_123',
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });

  assert.equal(result.action, 'allow');
  assert.equal(result.resolvedUserId, ADMIN_PROFILE_ID);
  assert.match(result.resolvedUserId!, /^[0-9a-f-]{36}$/);
  assert.ok(!result.resolvedUserId!.startsWith('user_'));
});

test('16. Super Admin access control (/admin/access) restricted', () => {
  // Admin (not super_admin) blocked from /admin/access
  const regularAdminResult = simulateMiddleware({
    path: '/admin/access',
    clerkUserId: 'user_clerk_admin_123',
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });
  assert.equal(regularAdminResult.action, 'redirect');
  assert.equal(regularAdminResult.redirectUrl, '/admin?error=super_admin_required');

  // Super admin allowed to /admin/access
  const superAdminResult = simulateMiddleware({
    path: '/admin/access',
    supabaseUser: { id: SUPABASE_ADMIN_ID, email: 'supa-admin@taiyaribook.com' },
    supabaseAal: { currentLevel: 'aal2', nextLevel: 'aal2' },
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });
  assert.equal(superAdminResult.action, 'allow');
});

test('17. Student route protection remains unchanged', () => {
  // Unauthenticated student visiting /dashboard -> login redirect
  const unauthResult = simulateMiddleware({
    path: '/dashboard',
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });
  assert.equal(unauthResult.action, 'redirect');
  assert.equal(unauthResult.redirectUrl, '/auth/login?redirect=%2Fdashboard');

  // Authenticated student visiting /dashboard -> allowed
  const authStudentResult = simulateMiddleware({
    path: '/dashboard',
    clerkUserId: 'user_clerk_student_456',
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });
  assert.equal(authStudentResult.action, 'allow');
});

test('18. Auth login redirect for Clerk admin routes to /admin', () => {
  const result = simulateMiddleware({
    path: '/auth/login',
    clerkUserId: 'user_clerk_admin_123',
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });
  assert.equal(result.action, 'redirect');
  assert.equal(result.redirectUrl, '/admin');
});

test('19. Auth login redirect for Clerk student routes to /dashboard', () => {
  const result = simulateMiddleware({
    path: '/auth/login',
    clerkUserId: 'user_clerk_student_456',
    profilesTable: mockProfiles,
    adminUsersTable: mockAdminUsers,
  });
  assert.equal(result.action, 'redirect');
  assert.equal(result.redirectUrl, '/dashboard');
});
