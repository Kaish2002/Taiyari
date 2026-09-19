const PRIMARY_SUPER_ADMIN_EMAIL = 'kaishmd2002@gmail.com';

let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    console.log(`✓ [PASS] ${testName}`);
    passed++;
  } else {
    console.error(`✕ [FAIL] ${testName}${detail ? ` - ${detail}` : ''}`);
    failed++;
  }
}

async function runMfaVerificationSuite() {
  console.log('\n====================================================================');
  console.log('STARTING TAIYARIBOOK ADMIN MANDATORY TOTP MFA VERIFICATION SUITE');
  console.log('====================================================================\n');

  const mfaModule = await import(new URL('../lib/admin/mfa.ts', import.meta.url).href);
  const { getAdminMfaStatus, enrollAdminTotp, verifyAdminTotpCode, unenrollAdminTotp, getSafeAdminRedirect } = mfaModule;

  // --- 1. MFA UTILITY EXPORTS & RFC-6238 TOTP COMPATIBILITY ---
  console.log('--- 1. MFA UTILITY MODULE INSPECTION ---');
  assert(typeof getAdminMfaStatus === 'function', '1.1 getAdminMfaStatus export exists and is callable');
  assert(typeof enrollAdminTotp === 'function', '1.2 enrollAdminTotp export exists and is callable');
  assert(typeof verifyAdminTotpCode === 'function', '1.3 verifyAdminTotpCode export exists and is callable');
  assert(typeof unenrollAdminTotp === 'function', '1.4 unenrollAdminTotp export exists and is callable');

  // Test TOTP code format validation
  const invalidCodeRes = await verifyAdminTotpCode({ auth: { mfa: {} } } as any, 'fake-factor', '12345');
  assert(
    Boolean(invalidCodeRes.error && invalidCodeRes.error.message.includes('6-digit')),
    '1.5 verifyAdminTotpCode rejects malformed non-6-digit codes prior to network invocation'
  );

  const nonNumericRes = await verifyAdminTotpCode({ auth: { mfa: {} } } as any, 'fake-factor', '12a456');
  assert(
    Boolean(nonNumericRes.error && nonNumericRes.error.message.includes('6-digit')),
    '1.6 verifyAdminTotpCode rejects non-numeric alphanumeric inputs'
  );

  // Open redirect sanitizer tests
  assert(getSafeAdminRedirect('https://evil.com') === '/admin', '1.7 getSafeAdminRedirect blocks external https:// URLs');
  assert(getSafeAdminRedirect('//evil.com') === '/admin', '1.8 getSafeAdminRedirect blocks protocol-relative //evil.com');
  assert(getSafeAdminRedirect('javascript:alert(1)') === '/admin', '1.9 getSafeAdminRedirect blocks javascript: URIs');
  assert(getSafeAdminRedirect('/\\evil.com') === '/admin', '1.10 getSafeAdminRedirect blocks backslash evasion attempts');
  assert(getSafeAdminRedirect('/admin/questions') === '/admin/questions', '1.11 getSafeAdminRedirect allows valid relative admin paths');

  // QR Code Data URI normalization tests
  const mockSupabaseWithDataUri = {
    auth: {
      mfa: {
        listFactors: async () => ({ data: { totp: [] }, error: null }),
        enroll: async () => ({
          data: {
            id: 'factor-1',
            totp: {
              qr_code: 'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100"/></svg>',
              secret: 'JBSWY3DPEHPK3PXP',
              uri: 'otpauth://totp/TaiyariBook:admin?secret=JBSWY3DPEHPK3PXP&issuer=TaiyariBook',
            },
          },
          error: null,
        }),
      },
    },
  };
  const enrollRes1 = await enrollAdminTotp(mockSupabaseWithDataUri as any);
  assert(
    Boolean(enrollRes1.data && enrollRes1.data.qrCode.startsWith('data:image/svg+xml;utf-8,')),
    '1.12 enrollAdminTotp preserves valid Supabase data:image/svg+xml data URI'
  );

  const mockSupabaseWithRawSvg = {
    auth: {
      mfa: {
        listFactors: async () => ({ data: { totp: [] }, error: null }),
        enroll: async () => ({
          data: {
            id: 'factor-2',
            totp: {
              qr_code: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100"/></svg>',
              secret: 'JBSWY3DPEHPK3PXP',
              uri: 'otpauth://totp/TaiyariBook:admin?secret=JBSWY3DPEHPK3PXP&issuer=TaiyariBook',
            },
          },
          error: null,
        }),
      },
    },
  };
  const enrollRes2 = await enrollAdminTotp(mockSupabaseWithRawSvg as any);
  assert(
    Boolean(enrollRes2.data && enrollRes2.data.qrCode.startsWith('data:image/svg+xml;utf-8,')),
    '1.13 enrollAdminTotp converts raw SVG string to valid data:image/svg+xml URI'
  );

  // --- FACTOR LIFECYCLE & IDEMPOTENCY TESTS ---
  console.log('\n--- FACTOR LIFECYCLE & IDEMPOTENCY TESTS ---');

  // Test 1.14: Verified factor exists -> enrollAdminTotp refuses to re-enroll and NEVER unenrolls verified factor
  let unenrollCalledOnVerified = false;
  const mockWithVerifiedFactor = {
    auth: {
      mfa: {
        listFactors: async () => ({
          data: {
            totp: [
              {
                id: 'verified-factor-123',
                friendly_name: 'TaiyariBook Admin Authenticator',
                factor_type: 'totp',
                status: 'verified',
              },
            ],
          },
          error: null,
        }),
        unenroll: async ({ factorId }: { factorId: string }) => {
          if (factorId === 'verified-factor-123') {
            unenrollCalledOnVerified = true;
          }
          return { data: null, error: null };
        },
        enroll: async () => {
          throw new Error('enroll() should not be called when verified factor exists');
        },
      },
    },
  };
  const verifiedEnrollRes = await enrollAdminTotp(mockWithVerifiedFactor as any);
  assert(
    Boolean(verifiedEnrollRes.error && verifiedEnrollRes.error.message.includes('verified TOTP factor')),
    '1.14 Verified factor present: enrollAdminTotp rejects enrollment attempt'
  );
  assert(
    !unenrollCalledOnVerified,
    '1.15 Verified factor is strictly preserved and NEVER automatically unenrolled'
  );

  // Test 1.16: Unverified/pending factor exists -> safely removes unverified factor and enrolls cleanly
  const unenrolledFactors: string[] = [];
  let enrollCalledWithPending = false;
  const mockWithUnverifiedFactor = {
    auth: {
      mfa: {
        listFactors: async () => ({
          data: {
            totp: [
              {
                id: 'unverified-factor-456',
                friendly_name: 'kaishmd2002@gmail.com',
                factor_type: 'totp',
                status: 'unverified',
              },
            ],
          },
          error: null,
        }),
        unenroll: async ({ factorId }: { factorId: string }) => {
          unenrolledFactors.push(factorId);
          return { data: null, error: null };
        },
        enroll: async ({ friendlyName }: { friendlyName: string }) => {
          enrollCalledWithPending = true;
          return {
            data: {
              id: 'new-factor-789',
              totp: {
                qr_code: '<svg>qr</svg>',
                secret: 'NEWSECRET123',
                uri: 'otpauth://totp/...',
              },
            },
            error: null,
          };
        },
      },
    },
  };
  const unverifiedEnrollRes = await enrollAdminTotp(mockWithUnverifiedFactor as any, 'TaiyariBook Admin Authenticator', {
    userEmail: 'kaishmd2002@gmail.com',
  });
  assert(
    unenrolledFactors.includes('unverified-factor-456') && unenrolledFactors.length === 1,
    '1.16 Unverified pending factor safely removed before fresh enrollment'
  );
  assert(
    Boolean(enrollCalledWithPending && unverifiedEnrollRes.data?.factorId === 'new-factor-789'),
    '1.17 Fresh enrollment succeeds after unverified factor cleanup'
  );

  // Test 1.18: Unrelated unverified factor (different friendly name or non-TOTP) is NOT deleted
  const deletedFactorsList: string[] = [];
  const mockWithDiverseFactors = {
    auth: {
      mfa: {
        listFactors: async () => ({
          data: {
            all: [
              {
                id: 'unrelated-unverified-factor-999',
                friendly_name: 'Unrelated App Key',
                factor_type: 'totp',
                status: 'unverified',
              },
              {
                id: 'phone-factor-888',
                friendly_name: 'SMS Recovery',
                factor_type: 'phone',
                status: 'unverified',
              },
              {
                id: 'stale-admin-factor-777',
                friendly_name: 'TaiyariBook Admin Authenticator',
                factor_type: 'totp',
                status: 'unverified',
              },
            ],
          },
          error: null,
        }),
        unenroll: async ({ factorId }: { factorId: string }) => {
          deletedFactorsList.push(factorId);
          return { data: null, error: null };
        },
        enroll: async () => ({
          data: {
            id: 'fresh-factor-111',
            totp: {
              qr_code: '<svg>qr</svg>',
              secret: 'FRESHSECRET',
              uri: 'otpauth://totp/...',
            },
          },
          error: null,
        }),
      },
    },
  };
  await enrollAdminTotp(mockWithDiverseFactors as any, 'TaiyariBook Admin Authenticator');
  assert(
    deletedFactorsList.includes('stale-admin-factor-777') && !deletedFactorsList.includes('unrelated-unverified-factor-999') && !deletedFactorsList.includes('phone-factor-888'),
    '1.18 Precision cleanup: Only matching collision unverified factor is removed; unrelated factors are untouched'
  );

  // Test 1.19: Repeated setup calls (idempotency simulation)
  let existingTotpList: any[] = [];
  const mockIdempotentSupabase = {
    auth: {
      mfa: {
        listFactors: async () => ({
          data: { totp: [...existingTotpList] },
          error: null,
        }),
        unenroll: async ({ factorId }: { factorId: string }) => {
          existingTotpList = existingTotpList.filter((f) => f.id !== factorId);
          return { data: null, error: null };
        },
        enroll: async ({ friendlyName }: { friendlyName: string }) => {
          // Check collision
          const collision = existingTotpList.find((f) => f.friendly_name === friendlyName);
          if (collision) {
            return {
              data: null,
              error: new Error(`A factor with the friendly name "${friendlyName}" for this user already exists.`),
            };
          }
          const newFactor = {
            id: `factor-${Date.now()}-${Math.random()}`,
            friendly_name: friendlyName,
            status: 'unverified',
            factor_type: 'totp',
          };
          existingTotpList.push(newFactor);
          return {
            data: {
              id: newFactor.id,
              totp: {
                qr_code: '<svg>qr</svg>',
                secret: 'MOCKSECRET',
                uri: 'otpauth://totp/...',
              },
            },
            error: null,
          };
        },
      },
    },
  };

  const attempt1 = await enrollAdminTotp(mockIdempotentSupabase as any);
  assert(Boolean(attempt1.data && !attempt1.error), '1.19 First setup visit creates pending factor');
  const attempt2 = await enrollAdminTotp(mockIdempotentSupabase as any);
  assert(
    Boolean(attempt2.data && !attempt2.error && existingTotpList.length === 1),
    '1.20 Repeated setup visit cleanly replaces pending factor without duplicate collision error'
  );

  // --- 2. MIDDLEWARE ROUTING SIMULATION MATRIX ---
  console.log('\n--- 2. MIDDLEWARE ROUTING SECURITY MATRIX ---');

  interface SimulationContext {
    path: string;
    user: { id: string; email: string } | null;
    profile: { role: string; onboarding_completed: boolean } | null;
    adminRecord: { role_id: string; status: string } | null;
    aalData: { currentLevel: 'aal1' | 'aal2'; nextLevel: 'aal1' | 'aal2' };
  }

  function simulateMiddleware(ctx: SimulationContext): { action: 'allow' | 'redirect'; target?: string } {
    const { path, user, profile, adminRecord, aalData } = ctx;
    const isSuperAdminEmail = user?.email?.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase();
    const isSuperAdmin = isSuperAdminEmail || (adminRecord && adminRecord.status === 'active' && adminRecord.role_id === 'super_admin');
    const isAdmin = isSuperAdmin || (adminRecord && adminRecord.status === 'active' && ['admin', 'super_admin', 'moderator'].includes(adminRecord.role_id));
    const isOnboarded = profile?.onboarding_completed === true;

    if (path.startsWith('/admin')) {
      if (!user) {
        return { action: 'redirect', target: `/auth/login?redirect=${encodeURIComponent(path)}` };
      }

      if (!isAdmin) {
        return { action: 'redirect', target: isOnboarded ? '/dashboard?error=unauthorized' : '/onboarding' };
      }

      const currentLevel = aalData.currentLevel || 'aal1';
      const nextLevel = aalData.nextLevel || 'aal1';

      if (path === '/admin/mfa-setup') {
        if (currentLevel === 'aal2' || nextLevel === 'aal2') {
          return { action: 'redirect', target: '/admin' };
        }
        return { action: 'allow' };
      }

      if (path === '/admin/mfa-verify') {
        if (currentLevel === 'aal2') {
          return { action: 'redirect', target: '/admin' };
        }
        if (nextLevel !== 'aal2') {
          return { action: 'redirect', target: '/admin/mfa-setup' };
        }
        return { action: 'allow' };
      }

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

  // 2.1 Unauthenticated user blocked from /admin
  {
    const res = simulateMiddleware({
      path: '/admin',
      user: null,
      profile: null,
      adminRecord: null,
      aalData: { currentLevel: 'aal1', nextLevel: 'aal1' },
    });
    assert(Boolean(res.action === 'redirect' && res.target?.includes('/auth/login')), '2.1 Unauthenticated request redirected to /auth/login');
  }

  // 2.2 Student user blocked from /admin
  {
    const res = simulateMiddleware({
      path: '/admin',
      user: { id: 'u1', email: 'student@example.com' },
      profile: { role: 'user', onboarding_completed: true },
      adminRecord: null,
      aalData: { currentLevel: 'aal1', nextLevel: 'aal1' },
    });
    assert(Boolean(res.action === 'redirect' && res.target?.includes('/dashboard?error=unauthorized')), '2.2 Regular student account redirected with 403 unauthorized');
  }

  // 2.3 Admin with AAL1 and NO TOTP factor enrolled is redirected to /admin/mfa-setup
  {
    const res = simulateMiddleware({
      path: '/admin',
      user: { id: 'a1', email: 'admin@example.com' },
      profile: { role: 'admin', onboarding_completed: true },
      adminRecord: { role_id: 'admin', status: 'active' },
      aalData: { currentLevel: 'aal1', nextLevel: 'aal1' },
    });
    assert(res.action === 'redirect' && res.target === '/admin/mfa-setup?redirect=%2Fadmin', '2.3 Admin without MFA enrolled is routed to /admin/mfa-setup');
  }

  // 2.4 Admin with AAL1 and enrolled factor is redirected to /admin/mfa-verify
  {
    const res = simulateMiddleware({
      path: '/admin/questions',
      user: { id: 'a1', email: 'admin@example.com' },
      profile: { role: 'admin', onboarding_completed: true },
      adminRecord: { role_id: 'admin', status: 'active' },
      aalData: { currentLevel: 'aal1', nextLevel: 'aal2' },
    });
    assert(res.action === 'redirect' && res.target === '/admin/mfa-verify?redirect=%2Fadmin%2Fquestions', '2.4 Admin with MFA enrolled is routed to /admin/mfa-verify with preserved path');
  }

  // 2.5 Admin at AAL1 accessing /admin/mfa-verify without enrolled factor is redirected to /admin/mfa-setup
  {
    const res = simulateMiddleware({
      path: '/admin/mfa-verify',
      user: { id: 'a1', email: 'admin@example.com' },
      profile: { role: 'admin', onboarding_completed: true },
      adminRecord: { role_id: 'admin', status: 'active' },
      aalData: { currentLevel: 'aal1', nextLevel: 'aal1' },
    });
    assert(res.action === 'redirect' && res.target === '/admin/mfa-setup', '2.5 /admin/mfa-verify redirects unenrolled admin to /admin/mfa-setup');
  }

  // 2.6 Admin at AAL1 allowed to access /admin/mfa-setup
  {
    const res = simulateMiddleware({
      path: '/admin/mfa-setup',
      user: { id: 'a1', email: 'admin@example.com' },
      profile: { role: 'admin', onboarding_completed: true },
      adminRecord: { role_id: 'admin', status: 'active' },
      aalData: { currentLevel: 'aal1', nextLevel: 'aal1' },
    });
    assert(res.action === 'allow', '2.6 Admin at AAL1 is allowed to render /admin/mfa-setup');
  }

  // 2.7 Admin at AAL2 accessing /admin/mfa-setup is redirected back to /admin
  {
    const res = simulateMiddleware({
      path: '/admin/mfa-setup',
      user: { id: 'a1', email: 'admin@example.com' },
      profile: { role: 'admin', onboarding_completed: true },
      adminRecord: { role_id: 'admin', status: 'active' },
      aalData: { currentLevel: 'aal2', nextLevel: 'aal2' },
    });
    assert(res.action === 'redirect' && res.target === '/admin', '2.7 Admin already at AAL2 is bounced from setup back to /admin');
  }

  // 2.8 Admin at AAL2 allowed full access to /admin
  {
    const res = simulateMiddleware({
      path: '/admin',
      user: { id: 'a1', email: 'admin@example.com' },
      profile: { role: 'admin', onboarding_completed: true },
      adminRecord: { role_id: 'admin', status: 'active' },
      aalData: { currentLevel: 'aal2', nextLevel: 'aal2' },
    });
    assert(res.action === 'allow', '2.8 Admin at AAL2 is granted direct access to /admin');
  }

  // 2.9 Standard admin blocked from /admin/access (Super Admin only)
  {
    const res = simulateMiddleware({
      path: '/admin/access/admins',
      user: { id: 'a1', email: 'regular_admin@example.com' },
      profile: { role: 'admin', onboarding_completed: true },
      adminRecord: { role_id: 'admin', status: 'active' },
      aalData: { currentLevel: 'aal2', nextLevel: 'aal2' },
    });
    assert(Boolean(res.action === 'redirect' && res.target?.includes('super_admin_required')), '2.9 Standard admin at AAL2 blocked from /admin/access');
  }

  // 2.10 Super Admin allowed access to /admin/access at AAL2
  {
    const res = simulateMiddleware({
      path: '/admin/access/admins',
      user: { id: 'sa1', email: PRIMARY_SUPER_ADMIN_EMAIL },
      profile: { role: 'admin', onboarding_completed: true },
      adminRecord: { role_id: 'super_admin', status: 'active' },
      aalData: { currentLevel: 'aal2', nextLevel: 'aal2' },
    });
    assert(res.action === 'allow', '2.10 Primary Super Admin at AAL2 granted access to /admin/access');
  }

  // --- 3. FINAL RESULTS ---
  console.log('\n====================================================================');
  console.log(`VERIFICATION SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log('====================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runMfaVerificationSuite().catch((err) => {
  console.error('Fatal error in MFA verification suite:', err);
  process.exit(1);
});
