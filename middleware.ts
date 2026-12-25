import { clerkMiddleware } from '@clerk/nextjs/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { hasVerifiedClerkSecondFactor } from '@/lib/admin/clerkMfa';
import { ADMIN_MFA_COOKIE, verifyAdminMfaSessionToken } from '@/lib/admin/mfaSession';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '@/lib/admin/primarySuperAdmin';
import { isSafeInternalRedirect, getSafeRedirect } from '@/lib/security/redirectValidation';

function createRedirect(url: URL | string, sourceResponse: NextResponse) {
  const redirectResponse = NextResponse.redirect(url);
  sourceResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });
  return redirectResponse;
}

export default clerkMiddleware(async (auth, request: NextRequest) => {
  // Send the bare domain to www. The .in to .com redirect is set on the domains in Vercel, not here,
  // so that the two can't redirect to each other while the primary domain is being switched.
  const host = request.headers.get('host') || '';
  if (host === 'taiyaribook.com' || host === 'taiyaribook.in') {
    const canonicalUrl = new URL(request.nextUrl.pathname + request.nextUrl.search, `https://www.${host}`);
    return NextResponse.redirect(canonicalUrl, 301);
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-current-path', request.nextUrl.pathname);

  let response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  const path = request.nextUrl.pathname;

  // ⚠️ DEV ONLY: Skip all auth checks for /admin when bypass is enabled in non-production environments
  if (
    process.env.NODE_ENV !== 'production' &&
    path.startsWith('/admin') &&
    (process.env.ADMIN_DEV_BYPASS === 'true' || process.env.NEXT_PUBLIC_ADMIN_DEV_BYPASS === 'true')
  ) {
    return response;
  }

  const tab = request.nextUrl.searchParams.get('tab');

  // Permanent redirects for legacy support tab links
  if (path === '/support' && tab === 'terms') {
    return NextResponse.redirect(new URL('/terms', request.url), 301);
  }
  if (path === '/support' && tab === 'disclaimer') {
    return NextResponse.redirect(new URL('/disclaimer', request.url), 301);
  }

  // Permanent redirect for legacy BPSC exam slug collision (/exams/state-govt -> /exams/bpsc)
  if (path === '/exams/state-govt') {
    return NextResponse.redirect(new URL('/exams/bpsc', request.url), 301);
  }

  const code = request.nextUrl.searchParams.get('code');

  // If Supabase ever redirects an OAuth callback to root ('/?code=...') or any non-callback route,
  // immediately forward it to /auth/callback so the authorization code can be exchanged for a session!
  if (code && !path.startsWith('/auth/callback')) {
    const callbackUrl = new URL('/auth/callback', request.nextUrl.origin);
    callbackUrl.search = request.nextUrl.search;
    return NextResponse.redirect(callbackUrl);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request: {
            headers: requestHeaders,
          },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // Refresh Supabase auth session
  const { data: { user } } = await supabase.auth.getUser();

  // Check Clerk auth session
  let clerkUserId: string | null = null;
  let clerkSessionId: string | null = null;
  let clerkFactorVerificationAge: [number, number] | null | undefined = undefined;
  try {
    const clerkAuth = await auth();
    clerkUserId = clerkAuth?.userId ?? null;
    clerkSessionId = clerkAuth?.sessionId ?? null;
    clerkFactorVerificationAge = clerkAuth?.factorVerificationAge ?? null;
  } catch {
    // If Clerk auth resolution encounters an issue, fall back to Supabase session
  }

  const isAuthenticated = !!user || !!clerkUserId;

  const requiresOnboarding = 
    path.startsWith('/dashboard') ||
    path.startsWith('/bookmarks') ||
    path.includes('/attempt');

  const isGuardedRoute =
    path.startsWith('/admin') ||
    path === '/onboarding' ||
    path === '/auth/login' ||
    path === '/auth/signup' ||
    requiresOnboarding;

  // Performance & Latency optimization:
  // On public routes, avoid heavy DB queries to profiles and admin_users.
  if (!isGuardedRoute) {
    return response;
  }

  // A signed-in Clerk student needs no profile lookup on these pages: the pages load it themselves.
  // Admin paths always go through the full check below.
  if (requiresOnboarding && clerkUserId && !user && !path.startsWith('/admin')) {
    return response;
  }

  // Administrative database client for secure server-side role resolution without browser cookies
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const adminDbClient = serviceRoleKey && serviceRoleKey !== 'placeholder-key'
    ? createServerClient(supabaseUrl, serviceRoleKey, {
        cookies: {
          getAll: () => [],
          setAll: () => {},
        },
      })
    : supabase;

  // Resolve profile and admin record across both providers
  let profile: any = null;
  let adminRecord: any = null;

  if (clerkUserId) {
    // 1. Clerk provider: resolve profiles.clerk_user_id -> profiles.id -> admin_users.user_id
    let { data: cProfile } = await adminDbClient
      .from('profiles')
      .select('id, email, onboarding_completed')
      .eq('clerk_user_id', clerkUserId)
      .maybeSingle();

    if (!cProfile) {
      // If profile not yet linked by clerk_user_id, attempt safe auto-linking via verified email
      try {
        const { clerkClient } = await import('@clerk/nextjs/server');
        const clerk = await clerkClient();
        const cUser = await clerk.users.getUser(clerkUserId);
        const verifiedEmails = (cUser.emailAddresses || [])
          .filter((e) => e.verification?.status === 'verified')
          .map((e) => e.emailAddress.trim().toLowerCase());

        if (verifiedEmails.length > 0) {
          const { data: legacyProfile } = await adminDbClient
            .from('profiles')
            .select('id, email, onboarding_completed')
            .in('email', verifiedEmails)
            .is('clerk_user_id', null)
            .maybeSingle();

          if (legacyProfile) {
            await adminDbClient
              .from('profiles')
              .update({ clerk_user_id: clerkUserId, updated_at: new Date().toISOString() })
              .eq('id', legacyProfile.id);
            cProfile = legacyProfile;
          }
        }
      } catch {
        // Fall through safely
      }
    }

    if (cProfile) {
      profile = cProfile;
      // Onboarding does not depend on admin roles
      if (path !== '/onboarding') {
        const { data: cAdmin } = await adminDbClient
          .from('admin_users')
          .select('role_id, status')
          .eq('user_id', cProfile.id)
          .maybeSingle();

        adminRecord = cAdmin;
      }
    }
  } else if (user) {
    // 2. Legacy Supabase provider: resolve profiles.id and admin_users.user_id = user.id
    const [{ data: pData }, { data: aData }] = await Promise.all([
      adminDbClient
        .from('profiles')
        .select('role, onboarding_completed, email')
        .eq('id', user.id)
        .maybeSingle(),
      adminDbClient
        .from('admin_users')
        .select('role_id, status')
        .eq('user_id', user.id)
        .maybeSingle(),
    ]);
    profile = pData;
    adminRecord = aData;
  }

  const activeEmail = (user?.email || profile?.email || '')?.toLowerCase();
  const isSuperAdminEmail = activeEmail === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase();
  const isSuperAdmin = isSuperAdminEmail || (adminRecord && adminRecord.status === 'active' && adminRecord.role_id === 'super_admin');
  const isAuthorizedAdmin = isSuperAdmin || (adminRecord && adminRecord.status === 'active' && ['admin', 'super_admin', 'moderator'].includes(adminRecord.role_id));
  const isOnboarded = profile?.onboarding_completed === true;

  // 1. Guard /onboarding route
  if (path === '/onboarding') {
    if (!isAuthenticated) {
      const loginUrl = new URL('/auth/login', request.url);
      loginUrl.searchParams.set('redirect', '/onboarding');
      return createRedirect(loginUrl, response);
    }
    if (isOnboarded) {
      return createRedirect(new URL('/dashboard', request.url), response);
    }
    return response;
  }

  // 2. Guard auth routes for logged in users
  if (path === '/auth/login' || path === '/auth/signup') {
    // The browser found no session although a cookie is still here: show the form instead of
    // sending the student back and forth.
    const isSignedOutInBrowser = request.nextUrl.searchParams.get('signed_out') === '1';
    if (isAuthenticated && !isSignedOutInBrowser) {
      const redirect = request.nextUrl.searchParams.get('redirect');
      // Clerk re-requests this page right after a sign-up, so a new student must not be sent
      // past the personalisation questions here.
      if (!isOnboarded && (user || !isAuthorizedAdmin)) {
        const onboardingUrl = new URL('/onboarding', request.url);
        if (redirect && isSafeInternalRedirect(redirect) && !/^\/(onboarding|admin)/.test(redirect)) {
          onboardingUrl.searchParams.set('redirect', redirect);
        }
        return createRedirect(onboardingUrl, response);
      }
      if (redirect && isSafeInternalRedirect(redirect) && !redirect.startsWith('/onboarding')) {
        return createRedirect(new URL(redirect, request.url), response);
      }

      return createRedirect(new URL(isAuthorizedAdmin ? '/admin' : '/dashboard', request.url), response);
    }
  }

  // 3. Guard /admin routes with dual-stack Clerk and Supabase authorization
  if (path.startsWith('/admin')) {
    // 1. ⚠️ DEV ONLY: Skip ALL admin auth checks (login, role, MFA) when ADMIN_DEV_BYPASS=true in non-production environments
    if (
      process.env.NODE_ENV !== 'production' &&
      (process.env.ADMIN_DEV_BYPASS === 'true' || process.env.NEXT_PUBLIC_ADMIN_DEV_BYPASS === 'true')
    ) {
      return response;
    }

    // 2. Clerk authentication branch
    if (clerkUserId) {
      if (!profile) {
        // Authenticated Clerk user has no mapped profile in database
        const dashUrl = new URL('/dashboard', request.url);
        dashUrl.searchParams.set('error', 'unauthorized');
        return createRedirect(dashUrl, response);
      }

      if (!isAuthorizedAdmin) {
        // Authenticated Clerk student or unauthorized user
        const dashUrl = new URL(isOnboarded ? '/dashboard' : '/onboarding', request.url);
        dashUrl.searchParams.set('error', 'unauthorized');
        return createRedirect(dashUrl, response);
      }

      // MFA setup / verify pages decide for themselves (they redirect away once verified)
      if (path === '/admin/mfa-setup' || path === '/admin/mfa-verify') {
        return response;
      }

      // Mandatory 2FA for Clerk administrators: Clerk-native second factor (paid plans)
      // OR the app-level TOTP session cookie bound to this profile + Clerk session.
      const hasClerkSecondFactor = hasVerifiedClerkSecondFactor(clerkFactorVerificationAge);
      const hasAppTotpSession = hasClerkSecondFactor
        ? true
        : await verifyAdminMfaSessionToken(
            request.cookies.get(ADMIN_MFA_COOKIE)?.value,
            profile.id,
            clerkSessionId
          );

      if (!hasAppTotpSession) {
        const { data: factor } = await adminDbClient
          .from('admin_mfa_factors')
          .select('status')
          .eq('user_id', profile.id)
          .maybeSingle();
        const mfaUrl = new URL(
          factor?.status === 'verified' ? '/admin/mfa-verify' : '/admin/mfa-setup',
          request.url
        );
        mfaUrl.searchParams.set('redirect', path);
        return createRedirect(mfaUrl, response);
      }

      // Access control routes (/admin/access) restricted to super_admin only
      if (path.startsWith('/admin/access') && !isSuperAdmin) {
        const adminHome = new URL('/admin', request.url);
        adminHome.searchParams.set('error', 'super_admin_required');
        return createRedirect(adminHome, response);
      }

      // Authorized Clerk admin with verified 2FA: allow request through
      return response;
    }

    // 3. Legacy Supabase Auth fallback branch
    if (!user) {
      const loginUrl = new URL('/auth/login', request.url);
      loginUrl.searchParams.set('redirect', path);
      return createRedirect(loginUrl, response);
    }

    if (!isAuthorizedAdmin) {
      const dashUrl = new URL(isOnboarded ? '/dashboard' : '/onboarding', request.url);
      dashUrl.searchParams.set('error', 'unauthorized');
      return createRedirect(dashUrl, response);
    }

    // Check Supabase Authenticator Assurance Level (AAL)
    const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    const currentLevel = aalData?.currentLevel || 'aal1';
    const nextLevel = aalData?.nextLevel || 'aal1';

    // MFA Setup Route: Only unenrolled authorized admins can access; verified admins/super_admin are bounced to /admin
    if (path === '/admin/mfa-setup') {
      if (currentLevel === 'aal2' || nextLevel === 'aal2') {
        const rawRedirect = request.nextUrl.searchParams.get('redirect');
        const redirect = getSafeRedirect(rawRedirect, '/admin');
        return createRedirect(new URL(redirect, request.url), response);
      }
      return response;
    }

    // MFA Challenge/Verification Route
    if (path === '/admin/mfa-verify') {
      if (currentLevel === 'aal2') {
        const rawRedirect = request.nextUrl.searchParams.get('redirect');
        const redirect = getSafeRedirect(rawRedirect, '/admin');
        return createRedirect(new URL(redirect, request.url), response);
      }
      // If no factor has been enrolled yet, force enrollment first
      if (nextLevel !== 'aal2') {
        const setupUrl = new URL('/admin/mfa-setup', request.url);
        const redirectParam = request.nextUrl.searchParams.get('redirect');
        if (redirectParam && isSafeInternalRedirect(redirectParam)) {
          setupUrl.searchParams.set('redirect', redirectParam);
        }
        return createRedirect(setupUrl, response);
      }
      return response;
    }

    // All other /admin/* routes require AAL2 for legacy Supabase users
    if (currentLevel !== 'aal2') {
      if (nextLevel === 'aal2') {
        // Admin has an enrolled TOTP factor -> Prompt for verification
        const verifyUrl = new URL('/admin/mfa-verify', request.url);
        verifyUrl.searchParams.set('redirect', path);
        return createRedirect(verifyUrl, response);
      } else {
        // Admin has NOT yet enrolled TOTP -> Force enrollment
        const setupUrl = new URL('/admin/mfa-setup', request.url);
        setupUrl.searchParams.set('redirect', path);
        return createRedirect(setupUrl, response);
      }
    }

    // Access control routes (/admin/access) restricted to super_admin only
    if (path.startsWith('/admin/access') && !isSuperAdmin) {
      const adminHome = new URL('/admin', request.url);
      adminHome.searchParams.set('error', 'super_admin_required');
      return createRedirect(adminHome, response);
    }
  }

  // 4. Guard protected student routes requiring completed onboarding
  if (requiresOnboarding) {
    if (!isAuthenticated) {
      // Tests can be taken without an account; the page asks for a name
      if (path.includes('/attempt')) return response;
      const loginUrl = new URL('/auth/login', request.url);
      loginUrl.searchParams.set('redirect', path);
      return createRedirect(loginUrl, response);
    }

    if (user && !isOnboarded) {
      const onboardingUrl = new URL('/onboarding', request.url);
      return createRedirect(onboardingUrl, response);
    }
  }

  return response;
});

export const config = {
  matcher: [
    '/((?!_next/static|pdfjs/|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
