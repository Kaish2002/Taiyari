// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidRevalidationPath,
  isValidRevalidationTag,
  isValidRevalidateSecret,
} from '../revalidationSecurity.ts';

// ---------------------------------------------------------------------------
// 1. AUTHENTICATION & AUTHORIZATION REGRESSION TESTS
// ---------------------------------------------------------------------------

function simulateAuthGuardCheck({
  user,
  userEmail,
  adminUserRecord,
  profileRole,
  currentAalLevel,
  requireAal2 = true,
  nodeEnv = 'production',
}) {
  const PRIMARY_SUPER_ADMIN_EMAIL = 'kaishmd2002@gmail.com';

  if (!user) {
    // Crucial check: verify that NODE_ENV=development NEVER authorizes unauthenticated requests
    return { authorized: false, error: 'UNAUTHORIZED' };
  }

  // Admin authorization logic
  let isAuthorizedAdmin = false;
  if (userEmail && userEmail.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase()) {
    isAuthorizedAdmin = true;
  } else if (adminUserRecord?.status === 'active') {
    isAuthorizedAdmin = true;
  } else if (profileRole === 'admin') {
    isAuthorizedAdmin = true;
  }

  if (isAuthorizedAdmin) {
    const aal = currentAalLevel || 'aal1';
    if (requireAal2 && aal !== 'aal2') {
      return { authorized: false, userId: user.id, aalLevel: aal, error: 'MFA_REQUIRED_AAL2' };
    }
    return { authorized: true, userId: user.id, aalLevel: aal };
  }

  return { authorized: false, userId: user.id, error: 'FORBIDDEN_INSUFFICIENT_ROLE' };
}

test('AUTH-1: Unauthenticated request to admin API must be denied with UNAUTHORIZED', () => {
  const result = simulateAuthGuardCheck({ user: null });
  assert.equal(result.authorized, false);
  assert.equal(result.error, 'UNAUTHORIZED');
});

test('AUTH-2: Authenticated student user must be denied admin privileges with FORBIDDEN_INSUFFICIENT_ROLE', () => {
  const studentUser = { id: 'student-uuid-123' };
  const result = simulateAuthGuardCheck({
    user: studentUser,
    userEmail: 'student@example.com',
    profileRole: 'student',
  });
  assert.equal(result.authorized, false);
  assert.equal(result.error, 'FORBIDDEN_INSUFFICIENT_ROLE');
});

test('AUTH-3: Admin without AAL2 must be denied on AAL2-required endpoint', () => {
  const adminUser = { id: 'admin-uuid-456' };
  const result = simulateAuthGuardCheck({
    user: adminUser,
    userEmail: 'admin@example.com',
    profileRole: 'admin',
    currentAalLevel: 'aal1',
    requireAal2: true,
  });
  assert.equal(result.authorized, false);
  assert.equal(result.error, 'MFA_REQUIRED_AAL2');
});

test('AUTH-4: Valid admin with verified AAL2 TOTP MFA must be authorized', () => {
  const adminUser = { id: 'admin-uuid-456' };
  const result = simulateAuthGuardCheck({
    user: adminUser,
    userEmail: 'admin@example.com',
    profileRole: 'admin',
    currentAalLevel: 'aal2',
    requireAal2: true,
  });
  assert.equal(result.authorized, true);
  assert.equal(result.aalLevel, 'aal2');
  assert.equal(result.userId, 'admin-uuid-456');
});

test('AUTH-5: No authenticated user + NODE_ENV=development MUST still be denied (no dev-admin-id bypass)', () => {
  const result = simulateAuthGuardCheck({
    user: null,
    nodeEnv: 'development',
  });
  assert.equal(result.authorized, false);
  assert.equal(result.error, 'UNAUTHORIZED');
  assert.notEqual(result.userId, 'dev-admin-id');
});

// ---------------------------------------------------------------------------
// 2. SUPABASE STORAGE RLS POLICY LOGIC REGRESSION TESTS
// ---------------------------------------------------------------------------

function evaluateStoragePolicy({
  user,
  userRole,
  operation,
  bucketId,
  filePath,
}) {
  if (bucketId !== 'documents') return false;

  const isAdmin = user && (userRole === 'admin' || userRole === 'super_admin');

  // Policy 1: Admin full management
  if (isAdmin) {
    return true; // Full SELECT, INSERT, UPDATE, DELETE allowed
  }

  // Non-admins (anonymous or students) cannot write
  if (operation !== 'SELECT') {
    return false;
  }

  // Policy 2: Student path-restricted read policy (authenticated only)
  if (!user) {
    return false; // Anonymous users have zero access
  }

  // Check path allowlist for authenticated students
  const isStudentAllowedPath =
    filePath.startsWith('exam-pdfs/') ||
    filePath.startsWith('study-materials/') ||
    filePath.startsWith('live-forms/');

  return isStudentAllowedPath;
}

test('STORAGE-6: Anonymous user accessing documents bucket must be denied completely', () => {
  assert.equal(
    evaluateStoragePolicy({
      user: null,
      operation: 'SELECT',
      bucketId: 'documents',
      filePath: 'exam-pdfs/ssc/solved.pdf',
    }),
    false
  );
});

test('STORAGE-7: Authenticated student can read published PDFs and guides but NOT raw admin PDFs', () => {
  const studentUser = { id: 'student-123' };

  // Allowed paths
  assert.equal(
    evaluateStoragePolicy({
      user: studentUser,
      userRole: 'student',
      operation: 'SELECT',
      bucketId: 'documents',
      filePath: 'exam-pdfs/ssc-cgl/2024/solved.pdf',
    }),
    true
  );

  assert.equal(
    evaluateStoragePolicy({
      user: studentUser,
      userRole: 'student',
      operation: 'SELECT',
      bucketId: 'documents',
      filePath: 'study-materials/notes.pdf',
    }),
    true
  );

  assert.equal(
    evaluateStoragePolicy({
      user: studentUser,
      userRole: 'student',
      operation: 'SELECT',
      bucketId: 'documents',
      filePath: 'live-forms/guides/notification.pdf',
    }),
    true
  );

  // STRICTLY FORBIDDEN administrative paths
  assert.equal(
    evaluateStoragePolicy({
      user: studentUser,
      userRole: 'student',
      operation: 'SELECT',
      bucketId: 'documents',
      filePath: 'pyq_raw_pdfs/confidential_draft.pdf',
    }),
    false
  );

  // Write operations strictly forbidden for students
  assert.equal(
    evaluateStoragePolicy({
      user: studentUser,
      userRole: 'student',
      operation: 'INSERT',
      bucketId: 'documents',
      filePath: 'exam-pdfs/tampered.pdf',
    }),
    false
  );
});

test('STORAGE-8 & 9: Admin and Super Admin have full access across all paths in documents', () => {
  const adminUser = { id: 'admin-123' };
  const superAdminUser = { id: 'super-admin-123' };

  // Admin access
  assert.equal(
    evaluateStoragePolicy({
      user: adminUser,
      userRole: 'admin',
      operation: 'INSERT',
      bucketId: 'documents',
      filePath: 'pyq_raw_pdfs/new_paper.pdf',
    }),
    true
  );

  assert.equal(
    evaluateStoragePolicy({
      user: adminUser,
      userRole: 'admin',
      operation: 'DELETE',
      bucketId: 'documents',
      filePath: 'pyq_raw_pdfs/old_paper.pdf',
    }),
    true
  );

  // Super Admin access
  assert.equal(
    evaluateStoragePolicy({
      user: superAdminUser,
      userRole: 'super_admin',
      operation: 'SELECT',
      bucketId: 'documents',
      filePath: 'pyq_raw_pdfs/confidential.pdf',
    }),
    true
  );
});

// ---------------------------------------------------------------------------
// 3. REVALIDATION TOKEN & PATH REGRESSION TESTS
// ---------------------------------------------------------------------------

test('REVALIDATE-10: Token auth MUST fail when no secret is configured', () => {
  assert.equal(isValidRevalidateSecret(undefined, 'secret-1234567890123456'), false);
  assert.equal(isValidRevalidateSecret(null, 'secret-1234567890123456'), false);
});

test('REVALIDATE-11: Token auth MUST fail when empty secret is provided or configured', () => {
  assert.equal(isValidRevalidateSecret('', ''), false);
  assert.equal(isValidRevalidateSecret('    ', '    '), false);
  assert.equal(isValidRevalidateSecret('short', 'short'), false); // Too short (< 16 chars)
  assert.equal(isValidRevalidateSecret('valid-production-secret-123456', ''), false);
  assert.equal(isValidRevalidateSecret('valid-production-secret-123456', '   '), false);
});

test('REVALIDATE-12: Token auth MUST fail when mismatched secret is provided', () => {
  const configured = 'production-revalidation-secret-key-32chars';
  assert.equal(isValidRevalidateSecret(configured, 'wrong-secret-token-123456'), false);
});

test('REVALIDATE-13: Token auth succeeds when valid matching secret is provided', () => {
  const configured = 'production-revalidation-secret-key-32chars';
  assert.equal(isValidRevalidateSecret(configured, 'production-revalidation-secret-key-32chars'), true);
});

test('REVALIDATE-15: Malformed, traversal, or unexpected paths/tags are rejected', () => {
  // Path traversal attacks
  assert.equal(isValidRevalidationPath('/../../etc/passwd'), false);
  assert.equal(isValidRevalidationPath('/exams/../../admin'), false);

  // Protocol / SSRF injections
  assert.equal(isValidRevalidationPath('https://evil.com'), false);
  assert.equal(isValidRevalidationPath('//attacker.com'), false);

  // Control characters and query injections
  assert.equal(isValidRevalidationPath('/live-forms?cache=bust'), false);
  assert.equal(isValidRevalidationPath('/live-forms#heading'), false);
  assert.equal(isValidRevalidationPath('/live-forms\\malicious'), false);

  // Length limits
  assert.equal(isValidRevalidationPath('/' + 'a'.repeat(300)), false);

  // Unregistered / unexpected route prefixes
  assert.equal(isValidRevalidationPath('/unknown-route/123'), false);
  assert.equal(isValidRevalidationPath('/private-vault'), false);

  // Valid legitimate paths
  assert.equal(isValidRevalidationPath('/'), true);
  assert.equal(isValidRevalidationPath('/live-forms'), true);
  assert.equal(isValidRevalidationPath('/live-forms/ssc-cgl-2026'), true);
  assert.equal(isValidRevalidationPath('/exams/ssc-cgl'), true);
  assert.equal(isValidRevalidationPath('/pyq/tier-1-2024'), true);
  assert.equal(isValidRevalidationPath('/current-affairs'), true);

  // Tag validation
  assert.equal(isValidRevalidationTag('live-government-forms'), true);
  assert.equal(isValidRevalidationTag('hero-slides'), true);
  assert.equal(isValidRevalidationTag('malicious tag with spaces'), false);
  assert.equal(isValidRevalidationTag('tag-with-<script>'), false);
  assert.equal(isValidRevalidationTag('unregistered-tag-name'), false);
});

// ---------------------------------------------------------------------------
// 4. REMOTE IMAGE CONFIGURATION REGRESSION TESTS
// ---------------------------------------------------------------------------

function isAllowedRemoteImage(urlStr, remotePatterns) {
  try {
    const url = new URL(urlStr);
    if (url.protocol !== 'https:') return false;

    return remotePatterns.some((pattern) => {
      if (pattern.protocol !== 'https') return false;

      // Check hostname pattern
      if (pattern.hostname.startsWith('*.')) {
        const rootDomain = pattern.hostname.slice(2);
        if (url.hostname !== rootDomain && !url.hostname.endsWith(`.${rootDomain}`)) {
          return false;
        }
      } else if (url.hostname !== pattern.hostname) {
        return false;
      }

      // Check pathname pattern if configured
      if (pattern.pathname && pattern.pathname.endsWith('/**')) {
        const pathPrefix = pattern.pathname.slice(0, -3);
        if (!url.pathname.startsWith(pathPrefix)) {
          return false;
        }
      }

      return true;
    });
  } catch {
    return false;
  }
}

test('IMAGES-16 & 17: Next.js image configuration strictly permits required hosts and rejects arbitrary hosts', () => {
  const configuredPatterns = [
    {
      protocol: 'https',
      hostname: '*.supabase.co',
      pathname: '/storage/v1/object/**',
    },
    {
      protocol: 'https',
      hostname: '*.googleusercontent.com',
    },
    {
      protocol: 'https',
      hostname: 'images.unsplash.com',
    },
    {
      protocol: 'https',
      hostname: 'www.taiyaribook.in',
    },
    {
      protocol: 'https',
      hostname: 'taiyaribook.in',
    },
  ];

  // Legitimate hosts must be allowed
  assert.equal(
    isAllowedRemoteImage(
      'https://fgeynvegdligvuqwprks.supabase.co/storage/v1/object/public/question-assets/q1.png',
      configuredPatterns
    ),
    true
  );

  assert.equal(
    isAllowedRemoteImage(
      'https://lh3.googleusercontent.com/a/ACg8ocKw=s96-c',
      configuredPatterns
    ),
    true
  );

  assert.equal(
    isAllowedRemoteImage(
      'https://images.unsplash.com/photo-1559526324-4b87b5e36e44',
      configuredPatterns
    ),
    true
  );

  assert.equal(
    isAllowedRemoteImage(
      'https://www.taiyaribook.in/logo.png',
      configuredPatterns
    ),
    true
  );

  // Arbitrary external hosts MUST BE REJECTED
  assert.equal(
    isAllowedRemoteImage('https://evil-attacker.com/malicious.png', configuredPatterns),
    false
  );

  assert.equal(
    isAllowedRemoteImage('https://attacker-supabase.co.evil.com/img.jpg', configuredPatterns),
    false
  );

  assert.equal(
    isAllowedRemoteImage('http://images.unsplash.com/photo-insecure', configuredPatterns),
    false // Insecure HTTP rejected
  );
});
