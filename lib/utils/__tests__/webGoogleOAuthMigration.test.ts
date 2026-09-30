// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// ============================================================================
// Web Google OAuth Migration Test Suite
// Verifies Clerk OAuth redirect migration, safe destination validation,
// AuthSplitCard loading-state bounds, CSP frame-src configuration,
// and complete elimination of legacy Supabase OAuth fallback paths.
// ============================================================================

const ROOT = process.cwd();

test('WEB-OAUTH-1: loginWithGoogle in AuthContext calls signIn.authenticateWithRedirect with correct params', () => {
  const authContextPath = path.join(ROOT, 'lib/context/AuthContext.tsx');
  const content = fs.readFileSync(authContextPath, 'utf8');

  // Verify authenticateWithRedirect is called
  assert.ok(
    content.includes('authSignIn.authenticateWithRedirect') || content.includes('.authenticateWithRedirect('),
    'AuthContext.tsx must call authenticateWithRedirect'
  );

  // Verify signIn.sso is not used in AuthContext
  assert.ok(
    !content.includes('signIn.sso('),
    'AuthContext.tsx must NOT call signIn.sso'
  );

  // Verify strategy: 'oauth_google'
  assert.ok(
    content.includes("strategy: 'oauth_google'"),
    "AuthContext.tsx must specify strategy: 'oauth_google'"
  );

  // Verify redirectUrl: '/sso-callback'
  assert.ok(
    content.includes("redirectUrl: '/sso-callback'"),
    "AuthContext.tsx must specify redirectUrl: '/sso-callback'"
  );

  // Verify redirectUrlComplete: target
  assert.ok(
    content.includes('redirectUrlComplete: target'),
    'AuthContext.tsx must specify redirectUrlComplete: target'
  );
});

test('WEB-OAUTH-2: Destination path validation strictly rejects external and protocol-relative targets', () => {
  // Logic mirror of target calculation in AuthContext.tsx:
  // const target = redirectPath && redirectPath.startsWith('/') && !redirectPath.startsWith('//') ? redirectPath : '/dashboard';
  const resolveTarget = (redirectPath?: string): string => {
    return redirectPath && redirectPath.startsWith('/') && !redirectPath.startsWith('//') ? redirectPath : '/dashboard';
  };

  // Valid internal paths
  assert.equal(resolveTarget('/admin'), '/admin');
  assert.equal(resolveTarget('/dashboard'), '/dashboard');
  assert.equal(resolveTarget('/onboarding'), '/onboarding');
  assert.equal(resolveTarget('/exams/ssc-cgl'), '/exams/ssc-cgl');

  // Invalid / external paths fall back to /dashboard
  assert.equal(resolveTarget('https://evil.com'), '/dashboard');
  assert.equal(resolveTarget('//evil.com/phish'), '/dashboard');
  assert.equal(resolveTarget('javascript:alert(1)'), '/dashboard');
  assert.equal(resolveTarget('data:text/html,...'), '/dashboard');
  assert.equal(resolveTarget(''), '/dashboard');
  assert.equal(resolveTarget(undefined), '/dashboard');
});

test('WEB-OAUTH-3: app/sso-callback/page.tsx uses fallback redirect props to preserve requested targets', () => {
  const ssoCallbackPath = path.join(ROOT, 'app/sso-callback/page.tsx');
  const content = fs.readFileSync(ssoCallbackPath, 'utf8');

  // Verify AuthenticateWithRedirectCallback is rendered
  assert.ok(
    content.includes('<AuthenticateWithRedirectCallback'),
    'sso-callback/page.tsx must render AuthenticateWithRedirectCallback'
  );

  // Verify fallback redirect URLs are used so redirectUrlComplete is respected
  assert.ok(
    content.includes('signInFallbackRedirectUrl="/dashboard"'),
    'sso-callback must specify signInFallbackRedirectUrl="/dashboard"'
  );
  assert.ok(
    content.includes('signUpFallbackRedirectUrl="/onboarding"'),
    'sso-callback must specify signUpFallbackRedirectUrl="/onboarding"'
  );

  // Verify forced redirects are NOT used (which would override user-requested destination)
  assert.ok(
    !content.includes('signInForceRedirectUrl'),
    'sso-callback must not force redirect over redirectUrlComplete'
  );
  assert.ok(
    !content.includes('signUpForceRedirectUrl'),
    'sso-callback must not force redirect over redirectUrlComplete'
  );
});

test('WEB-OAUTH-4: AuthSplitCard has bounded timeout for Google auth loading state with unmount cleanup', () => {
  const authSplitCardPath = path.join(ROOT, 'components/auth/AuthSplitCard.tsx');
  const content = fs.readFileSync(authSplitCardPath, 'utf8');

  // Verify timeout refs are declared
  assert.ok(
    content.includes('googleLoginTimeoutRef = useRef'),
    'AuthSplitCard must declare googleLoginTimeoutRef'
  );
  assert.ok(
    content.includes('googleSignupTimeoutRef = useRef'),
    'AuthSplitCard must declare googleSignupTimeoutRef'
  );

  // Verify unmount cleanup exists
  assert.ok(
    content.includes('clearTimeout(googleLoginTimeoutRef.current)'),
    'AuthSplitCard must clean up googleLoginTimeoutRef on unmount'
  );
  assert.ok(
    content.includes('clearTimeout(googleSignupTimeoutRef.current)'),
    'AuthSplitCard must clean up googleSignupTimeoutRef on unmount'
  );

  // Verify bounded fallback timeout is set in handleGoogleLogin
  assert.ok(
    content.includes('googleLoginTimeoutRef.current = setTimeout'),
    'handleGoogleLogin must schedule a bounded loading reset timeout'
  );

  // Verify bounded fallback timeout is set in handleGoogleSignup
  assert.ok(
    content.includes('googleSignupTimeoutRef.current = setTimeout'),
    'handleGoogleSignup must schedule a bounded loading reset timeout'
  );
});

test('WEB-OAUTH-5: next.config.ts explicitly includes Clerk domain in frame-src directive', async () => {
  const nextConfigModule = await import('../../../next.config.ts');
  const nextConfig = nextConfigModule.default || nextConfigModule;
  const headersConfig = await nextConfig.headers();
  const rootRule = headersConfig.find((r: any) => r.source === '/:path*');

  const cspHeader = rootRule.headers.find((h: any) => h.key.toLowerCase() === 'content-security-policy')?.value;
  assert.ok(cspHeader, 'Content-Security-Policy header must exist');

  // Verify frame-src contains the configured Clerk dev instance
  assert.ok(
    cspHeader.includes('frame-src'),
    'CSP must contain frame-src directive'
  );
  assert.ok(
    cspHeader.includes('https://desired-pup-9624.clerk.accounts.dev'),
    'CSP frame-src must include https://desired-pup-9624.clerk.accounts.dev'
  );

  // Verify existing origins in frame-src are intact
  assert.ok(
    cspHeader.includes('https://accounts.google.com'),
    'CSP frame-src must include https://accounts.google.com'
  );
  assert.ok(
    cspHeader.includes('https://fgeynvegdligvuqwprks.supabase.co'),
    'CSP frame-src must include Supabase project'
  );
  assert.ok(
    cspHeader.includes('https://challenges.cloudflare.com'),
    'CSP frame-src must include Cloudflare challenges'
  );
});

test('WEB-OAUTH-6: Zero web source files call supabase.auth.signInWithOAuth', () => {
  const searchDirs = ['app', 'components', 'lib'];
  const violations: string[] = [];

  const scanDir = (dir: string) => {
    const fullDirPath = path.join(ROOT, dir);
    if (!fs.existsSync(fullDirPath)) return;

    const entries = fs.readdirSync(fullDirPath, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(fullDirPath, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules' && entry.name !== '.next') {
          scanDir(path.join(dir, entry.name));
        }
      } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name) && !entry.name.includes('.test.')) {
        const fileContent = fs.readFileSync(fullPath, 'utf8');
        if (fileContent.includes('signInWithOAuth')) {
          violations.push(path.join(dir, entry.name));
        }
      }
    }
  };

  for (const dir of searchDirs) {
    scanDir(dir);
  }

  assert.deepEqual(violations, [], `No web source files may contain signInWithOAuth. Found in: ${violations.join(', ')}`);
});

test('WEB-OAUTH-7: Web auth context and login components do not invoke supabase.auth.exchangeCodeForSession', () => {
  const webAuthFiles = [
    'lib/context/AuthContext.tsx',
    'components/auth/AuthSplitCard.tsx',
    'components/auth/AuthModal.tsx',
    'app/auth/login/page.tsx',
    'app/sso-callback/page.tsx',
  ];

  for (const relPath of webAuthFiles) {
    const fullPath = path.join(ROOT, relPath);
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, 'utf8');
      assert.ok(
        !content.includes('exchangeCodeForSession'),
        `${relPath} must not contain exchangeCodeForSession`
      );
    }
  }
});
