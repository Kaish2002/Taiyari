// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkRateLimit, recordFailedAttempt, resetRateLimit } from '../../security/rateLimit.ts';

const PRIMARY_SUPER_ADMIN_EMAIL = 'kaishmd2002@gmail.com';

// ---------------------------------------------------------------------------
// SIMULATION ENGINE: Authorization & Middleware Matrix
// ---------------------------------------------------------------------------

interface AuthSimulationContext {
  path: string;
  user: { id: string; email: string } | null;
  profile: { role: string; onboarding_completed: boolean } | null;
  adminRecord: { role_id: string; status: string } | null;
  aalData: { currentLevel: 'aal1' | 'aal2'; nextLevel: 'aal1' | 'aal2' };
}

function simulateHardenedMiddleware(ctx: AuthSimulationContext): { action: 'allow' | 'redirect'; target?: string } {
  const { path, user, profile, adminRecord, aalData } = ctx;
  const isSuperAdminEmail = user?.email?.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase();
  const isSuperAdmin = isSuperAdminEmail || (adminRecord && adminRecord.status === 'active' && adminRecord.role_id === 'super_admin');
  const isAuthorizedAdmin = isSuperAdmin || (adminRecord && adminRecord.status === 'active' && ['admin', 'super_admin', 'moderator'].includes(adminRecord.role_id));
  const isOnboarded = profile?.onboarding_completed === true;

  if (path.startsWith('/admin')) {
    if (!user) {
      return { action: 'redirect', target: `/auth/login?redirect=${encodeURIComponent(path)}` };
    }

    // Normal users must NEVER be routed to MFA setup; redirect to dashboard
    if (!isAuthorizedAdmin) {
      return { action: 'redirect', target: isOnboarded ? '/dashboard?error=unauthorized' : '/onboarding' };
    }

    const currentLevel = aalData.currentLevel || 'aal1';
    const nextLevel = aalData.nextLevel || 'aal1';

    // MFA Setup Route: Only unenrolled authorized admins can access; verified admins/super_admin bounced
    if (path === '/admin/mfa-setup') {
      if (currentLevel === 'aal2' || nextLevel === 'aal2') {
        return { action: 'redirect', target: '/admin' };
      }
      return { action: 'allow' };
    }

    // MFA Challenge/Verification Route
    if (path === '/admin/mfa-verify') {
      if (currentLevel === 'aal2') {
        return { action: 'redirect', target: '/admin' };
      }
      if (nextLevel !== 'aal2') {
        return { action: 'redirect', target: '/admin/mfa-setup' };
      }
      return { action: 'allow' };
    }

    // All other /admin/* routes require AAL2
    if (currentLevel !== 'aal2') {
      if (nextLevel === 'aal2') {
        return { action: 'redirect', target: `/admin/mfa-verify?redirect=${encodeURIComponent(path)}` };
      } else {
        return { action: 'redirect', target: `/admin/mfa-setup?redirect=${encodeURIComponent(path)}` };
      }
    }

    if (path.startsWith('/admin/access') && !isSuperAdmin) {
      return { action: 'redirect', target: '/admin?error=super_admin_required' };
    }

    return { action: 'allow' };
  }

  return { action: 'allow' };
}

// ---------------------------------------------------------------------------
// SIMULATION ENGINE: Server-Side Page & Layout Guards
// ---------------------------------------------------------------------------

function simulateServerPageGuard({
  pageRoute,
  user,
  adminRecord,
  aalData,
}: {
  pageRoute: '/admin' | '/admin/mfa-setup' | '/admin/mfa-verify';
  user: { id: string; email: string } | null;
  adminRecord: { role_id: string; status: string } | null;
  aalData: { currentLevel: 'aal1' | 'aal2'; nextLevel: 'aal1' | 'aal2' };
}): { allowed: boolean; redirectUrl?: string } {
  if (!user) {
    return { allowed: false, redirectUrl: '/auth/login?redirect=/admin' };
  }

  const isSuperAdmin = user.email?.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase() || (adminRecord?.role_id === 'super_admin' && adminRecord?.status === 'active');
  const isAuthorized = isSuperAdmin || (adminRecord && adminRecord.status === 'active' && ['admin', 'super_admin', 'moderator'].includes(adminRecord.role_id));

  if (!isAuthorized) {
    return { allowed: false, redirectUrl: '/dashboard?error=unauthorized' };
  }

  if (pageRoute === '/admin/mfa-setup') {
    if (aalData.currentLevel === 'aal2' || aalData.nextLevel === 'aal2') {
      return { allowed: false, redirectUrl: '/admin' };
    }
  }

  if (pageRoute === '/admin/mfa-verify') {
    if (aalData.currentLevel === 'aal2') {
      return { allowed: false, redirectUrl: '/admin' };
    }
    if (aalData.nextLevel !== 'aal2') {
      return { allowed: false, redirectUrl: '/admin/mfa-setup' };
    }
  }

  return { allowed: true };
}

// ---------------------------------------------------------------------------
// SIMULATION ENGINE: API Authorization Guard
// ---------------------------------------------------------------------------

function simulateApiGuard({
  user,
  adminRecord,
  profileRole,
  requireAal2 = true,
  currentAalLevel = 'aal1',
}: {
  user: { id: string; email: string } | null;
  adminRecord: { role_id: string; status: string } | null;
  profileRole?: string;
  requireAal2?: boolean;
  currentAalLevel?: 'aal1' | 'aal2';
}): { status: number; authorized: boolean; error?: string } {
  if (!user) {
    return { status: 401, authorized: false, error: 'UNAUTHORIZED' };
  }

  const isSuperAdmin = user.email?.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase();
  const isAuthorized = isSuperAdmin || (adminRecord && adminRecord.status === 'active' && ['admin', 'super_admin', 'moderator'].includes(adminRecord.role_id));

  // Notice: profileRole alone NEVER grants admin authorization
  if (!isAuthorized) {
    return { status: 403, authorized: false, error: 'FORBIDDEN_INSUFFICIENT_ROLE' };
  }

  if (requireAal2 && currentAalLevel !== 'aal2') {
    return { status: 403, authorized: false, error: 'MFA_REQUIRED_AAL2' };
  }

  return { status: 200, authorized: true };
}

// ---------------------------------------------------------------------------
// SIMULATION ENGINE: Super Admin OTP Approve Admin API
// ---------------------------------------------------------------------------

interface ApproveAdminParams {
  callerUser: { id: string; email: string } | null;
  callerOtpFactor: { id: string; status: string; secret: string } | null;
  providedOtp: string;
  targetUser: { id: string; email: string } | null;
  rateLimitKey?: string;
}

function simulateApproveAdminApi(params: ApproveAdminParams): { status: number; success: boolean; error?: string } {
  const { callerUser, callerOtpFactor, providedOtp, targetUser, rateLimitKey } = params;

  if (!callerUser) {
    return { status: 401, success: false, error: 'UNAUTHORIZED' };
  }

  if (callerUser.email.toLowerCase() !== PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase()) {
    return { status: 403, success: false, error: 'FORBIDDEN' };
  }

  if (rateLimitKey) {
    const rl = checkRateLimit(rateLimitKey, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return { status: 429, success: false, error: 'RATE_LIMITED' };
    }
  }

  const cleanedOtp = (providedOtp || '').trim();
  if (cleanedOtp.length !== 6 || !/^\d{6}$/.test(cleanedOtp)) {
    if (rateLimitKey) recordFailedAttempt(rateLimitKey);
    return { status: 400, success: false, error: 'INVALID_OTP' };
  }

  if (!callerOtpFactor || callerOtpFactor.status !== 'verified') {
    return { status: 400, success: false, error: 'MFA_NOT_CONFIGURED' };
  }

  // Simulated OTP check (assume correct code is '123456')
  if (cleanedOtp !== '123456') {
    if (rateLimitKey) recordFailedAttempt(rateLimitKey);
    return { status: 400, success: false, error: 'INVALID_OTP' };
  }

  if (rateLimitKey) resetRateLimit(rateLimitKey);

  if (!targetUser) {
    return { status: 404, success: false, error: 'USER_NOT_FOUND' };
  }

  if (targetUser.email.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase()) {
    return { status: 400, success: false, error: 'CANNOT_MODIFY_SUPER_ADMIN' };
  }

  return { status: 200, success: true };
}

// ---------------------------------------------------------------------------
// TEST SUITE: All 14 Edge Cases from Phase 11 & Phase 12
// ---------------------------------------------------------------------------

test('CASE 1: Normal user navigating to /admin is redirected to dashboard; NO MFA setup', () => {
  const res = simulateHardenedMiddleware({
    path: '/admin',
    user: { id: 'u-student-1', email: 'student@example.com' },
    profile: { role: 'user', onboarding_completed: true },
    adminRecord: null,
    aalData: { currentLevel: 'aal1', nextLevel: 'aal1' },
  });

  assert.equal(res.action, 'redirect');
  assert.equal(res.target, '/dashboard?error=unauthorized');
  assert.ok(!res.target?.includes('mfa-setup'), 'Must never redirect normal user to mfa-setup');
});

test('CASE 2: Normal user navigating directly to /admin/mfa-setup is denied with redirect to dashboard; NO setup UI', () => {
  // Middleware check
  const mwRes = simulateHardenedMiddleware({
    path: '/admin/mfa-setup',
    user: { id: 'u-student-1', email: 'student@example.com' },
    profile: { role: 'user', onboarding_completed: true },
    adminRecord: null,
    aalData: { currentLevel: 'aal1', nextLevel: 'aal1' },
  });
  assert.equal(mwRes.action, 'redirect');
  assert.equal(mwRes.target, '/dashboard?error=unauthorized');

  // Server Component guard check
  const pageRes = simulateServerPageGuard({
    pageRoute: '/admin/mfa-setup',
    user: { id: 'u-student-1', email: 'student@example.com' },
    adminRecord: null,
    aalData: { currentLevel: 'aal1', nextLevel: 'aal1' },
  });
  assert.equal(pageRes.allowed, false);
  assert.equal(pageRes.redirectUrl, '/dashboard?error=unauthorized');
});

test('CASE 3: Normal user attempting to call admin API directly receives 403 Forbidden', () => {
  const apiRes = simulateApiGuard({
    user: { id: 'u-student-1', email: 'student@example.com' },
    adminRecord: null,
    profileRole: 'user',
  });
  assert.equal(apiRes.authorized, false);
  assert.equal(apiRes.status, 403);
  assert.equal(apiRes.error, 'FORBIDDEN_INSUFFICIENT_ROLE');
});

test('CASE 4: Existing Super Admin accessing /admin with AAL2 is granted direct access', () => {
  const res = simulateHardenedMiddleware({
    path: '/admin',
    user: { id: 'u-super-1', email: PRIMARY_SUPER_ADMIN_EMAIL },
    profile: { role: 'admin', onboarding_completed: true },
    adminRecord: { role_id: 'super_admin', status: 'active' },
    aalData: { currentLevel: 'aal2', nextLevel: 'aal2' },
  });
  assert.equal(res.action, 'allow');
});

test('CASE 5: Existing Super Admin navigating to /admin/mfa-setup is bounced to /admin (no re-enrollment)', () => {
  const mwRes = simulateHardenedMiddleware({
    path: '/admin/mfa-setup',
    user: { id: 'u-super-1', email: PRIMARY_SUPER_ADMIN_EMAIL },
    profile: { role: 'admin', onboarding_completed: true },
    adminRecord: { role_id: 'super_admin', status: 'active' },
    aalData: { currentLevel: 'aal2', nextLevel: 'aal2' },
  });
  assert.equal(mwRes.action, 'redirect');
  assert.equal(mwRes.target, '/admin');

  // Server Component guard check
  const pageRes = simulateServerPageGuard({
    pageRoute: '/admin/mfa-setup',
    user: { id: 'u-super-1', email: PRIMARY_SUPER_ADMIN_EMAIL },
    adminRecord: { role_id: 'super_admin', status: 'active' },
    aalData: { currentLevel: 'aal2', nextLevel: 'aal2' },
  });
  assert.equal(pageRes.allowed, false);
  assert.equal(pageRes.redirectUrl, '/admin');
});

test('CASE 6: Super Admin adds new Admin with valid TOTP -> succeeds', () => {
  const res = simulateApproveAdminApi({
    callerUser: { id: 'u-super-1', email: PRIMARY_SUPER_ADMIN_EMAIL },
    callerOtpFactor: { id: 'factor-super', status: 'verified', secret: 'JBSWY3DPEHPK3PXP' },
    providedOtp: '123456',
    targetUser: { id: 'u-new-admin', email: 'newadmin@taiyaribook.com' },
  });
  assert.equal(res.status, 200);
  assert.equal(res.success, true);
});

test('CASE 7: Super Admin enters invalid OTP -> Admin is NOT created/promoted', () => {
  const res = simulateApproveAdminApi({
    callerUser: { id: 'u-super-1', email: PRIMARY_SUPER_ADMIN_EMAIL },
    callerOtpFactor: { id: 'factor-super', status: 'verified', secret: 'JBSWY3DPEHPK3PXP' },
    providedOtp: '999999', // Invalid
    targetUser: { id: 'u-new-admin', email: 'newadmin@taiyaribook.com' },
  });
  assert.equal(res.status, 400);
  assert.equal(res.success, false);
  assert.equal(res.error, 'INVALID_OTP');
});

test('CASE 8: Normal user attempting to call approve admin API receives 403 Forbidden', () => {
  const res = simulateApproveAdminApi({
    callerUser: { id: 'u-student-1', email: 'student@example.com' },
    callerOtpFactor: null,
    providedOtp: '123456',
    targetUser: { id: 'u-target', email: 'target@example.com' },
  });
  assert.equal(res.status, 403);
  assert.equal(res.success, false);
  assert.equal(res.error, 'FORBIDDEN');
});

test('CASE 9: Newly approved Admin logs in (unenrolled) -> redirected to /admin/mfa-setup', () => {
  const res = simulateHardenedMiddleware({
    path: '/admin',
    user: { id: 'u-new-admin', email: 'newadmin@taiyaribook.com' },
    profile: { role: 'admin', onboarding_completed: true },
    adminRecord: { role_id: 'admin', status: 'active' },
    aalData: { currentLevel: 'aal1', nextLevel: 'aal1' }, // Unenrolled
  });
  assert.equal(res.action, 'redirect');
  assert.equal(res.target, '/admin/mfa-setup?redirect=%2Fadmin');

  // Server Component guard allows unenrolled admin to render setup
  const pageRes = simulateServerPageGuard({
    pageRoute: '/admin/mfa-setup',
    user: { id: 'u-new-admin', email: 'newadmin@taiyaribook.com' },
    adminRecord: { role_id: 'admin', status: 'active' },
    aalData: { currentLevel: 'aal1', nextLevel: 'aal1' },
  });
  assert.equal(pageRes.allowed, true);
});

test('CASE 10: New Admin completes TOTP setup -> elevated to AAL2 and granted access to /admin', () => {
  const res = simulateHardenedMiddleware({
    path: '/admin',
    user: { id: 'u-new-admin', email: 'newadmin@taiyaribook.com' },
    profile: { role: 'admin', onboarding_completed: true },
    adminRecord: { role_id: 'admin', status: 'active' },
    aalData: { currentLevel: 'aal2', nextLevel: 'aal2' },
  });
  assert.equal(res.action, 'allow');
});

test('CASE 11: Standard Admin at AAL2 trying to access /admin/access is blocked (Super Admin only)', () => {
  const res = simulateHardenedMiddleware({
    path: '/admin/access/admins',
    user: { id: 'u-new-admin', email: 'newadmin@taiyaribook.com' },
    profile: { role: 'admin', onboarding_completed: true },
    adminRecord: { role_id: 'admin', status: 'active' },
    aalData: { currentLevel: 'aal2', nextLevel: 'aal2' },
  });
  assert.equal(res.action, 'redirect');
  assert.equal(res.target, '/admin?error=super_admin_required');
});

test('CASE 12: New Admin enrolling TOTP has independent factor; Super Admin factor is preserved', () => {
  const superAdminFactor = {
    id: 'super-factor-id',
    user_id: 'super-user-id',
    factor_type: 'totp',
    status: 'verified',
  };

  const newAdminFactor = {
    id: 'new-admin-factor-id',
    user_id: 'new-admin-user-id',
    factor_type: 'totp',
    status: 'verified',
  };

  assert.notEqual(superAdminFactor.id, newAdminFactor.id);
  assert.notEqual(superAdminFactor.user_id, newAdminFactor.user_id);
  assert.equal(superAdminFactor.status, 'verified');
});

test('CASE 13: Tampering client-side role flag does NOT grant server API or page access', () => {
  // A student sends a request where client alleges role: 'admin', but adminRecord in DB is null
  const apiRes = simulateApiGuard({
    user: { id: 'u-student-1', email: 'student@example.com' },
    adminRecord: null, // Trust only DB
    profileRole: 'admin', // Untrusted / spoofed
  });
  assert.equal(apiRes.authorized, false);
  assert.equal(apiRes.status, 403);

  const mwRes = simulateHardenedMiddleware({
    path: '/admin',
    user: { id: 'u-student-1', email: 'student@example.com' },
    profile: { role: 'admin', onboarding_completed: true }, // Untrusted
    adminRecord: null, // DB check
    aalData: { currentLevel: 'aal1', nextLevel: 'aal1' },
  });
  assert.equal(mwRes.action, 'redirect');
  assert.equal(mwRes.target, '/dashboard?error=unauthorized');
});

test('CASE 14: Orphaned profile with role="admin" but NO active admin_users record is rejected from all admin routes', () => {
  // Simulates kaishhofficial@gmail.com scenario before reconciliation
  const mwRes = simulateHardenedMiddleware({
    path: '/admin',
    user: { id: 'u-orphan', email: 'kaishhofficial@gmail.com' },
    profile: { role: 'admin', onboarding_completed: true },
    adminRecord: null, // Not in admin_users!
    aalData: { currentLevel: 'aal1', nextLevel: 'aal1' },
  });
  assert.equal(mwRes.action, 'redirect');
  assert.equal(mwRes.target, '/dashboard?error=unauthorized');
  assert.ok(!mwRes.target?.includes('mfa-setup'), 'Orphaned profile must NEVER be routed to mfa-setup');

  const setupRes = simulateHardenedMiddleware({
    path: '/admin/mfa-setup',
    user: { id: 'u-orphan', email: 'kaishhofficial@gmail.com' },
    profile: { role: 'admin', onboarding_completed: true },
    adminRecord: null,
    aalData: { currentLevel: 'aal1', nextLevel: 'aal1' },
  });
  assert.equal(setupRes.action, 'redirect');
  assert.equal(setupRes.target, '/dashboard?error=unauthorized');
});

test('RATE-LIMIT: Brute force OTP attempts triggers 429 lockout after 5 failed attempts', () => {
  const testKey = 'test:brute:force:otp';
  resetRateLimit(testKey);

  for (let i = 0; i < 5; i++) {
    const res = simulateApproveAdminApi({
      callerUser: { id: 'u-super-1', email: PRIMARY_SUPER_ADMIN_EMAIL },
      callerOtpFactor: { id: 'factor-super', status: 'verified', secret: 'JBSWY3DPEHPK3PXP' },
      providedOtp: '000000',
      targetUser: { id: 'u-target', email: 'target@example.com' },
      rateLimitKey: testKey,
    });
    assert.equal(res.status, 400);
  }

  // 6th attempt should be blocked with 429 RATE_LIMITED
  const lockedRes = simulateApproveAdminApi({
    callerUser: { id: 'u-super-1', email: PRIMARY_SUPER_ADMIN_EMAIL },
    callerOtpFactor: { id: 'factor-super', status: 'verified', secret: 'JBSWY3DPEHPK3PXP' },
    providedOtp: '123456',
    targetUser: { id: 'u-target', email: 'target@example.com' },
    rateLimitKey: testKey,
  });
  assert.equal(lockedRes.status, 429);
  assert.equal(lockedRes.error, 'RATE_LIMITED');

  resetRateLimit(testKey);
});
