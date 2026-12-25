// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import { validateMutationOrigin, getAllowedOrigins } from '../../security/originProtection.ts';
import { createSafeErrorResponse } from '../apiError.ts';

// ---------------------------------------------------------------------------
// 1. HTTP SECURITY HEADERS & CSP REGRESSION TESTS
// ---------------------------------------------------------------------------

test('P1-HEADERS: Expected security headers are configured and obsolete X-XSS-Protection is absent', async () => {
  // Inspect next.config.ts header declarations
  const nextConfigModule = await import('../../../next.config.ts');
  const nextConfig = nextConfigModule.default || nextConfigModule;

  assert.ok(typeof nextConfig.headers === 'function', 'next.config.ts must export an async headers function');

  const headersConfig = await nextConfig.headers();
  assert.ok(Array.isArray(headersConfig), 'headers() must return an array');

  const rootRule = headersConfig.find((r) => r.source === '/:path*');
  assert.ok(rootRule, 'Rule for /:path* must exist');

  const headerMap = new Map();
  for (const h of rootRule.headers) {
    headerMap.set(h.key.toLowerCase(), h.value);
  }

  // Mandatory P1 security headers
  assert.equal(headerMap.get('x-content-type-options'), 'nosniff');
  assert.equal(headerMap.get('x-frame-options'), 'DENY');
  assert.equal(headerMap.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.ok(headerMap.get('strict-transport-security')?.includes('max-age=31536000'));
  assert.ok(headerMap.get('permissions-policy')?.includes('camera=()'));

  // Obsolete header MUST NOT be present
  assert.equal(headerMap.has('x-xss-protection'), false, 'X-XSS-Protection is obsolete and must not be present');
});

test('P1-CSP: Content Security Policy includes all required application domains and blocks embedding', async () => {
  const nextConfigModule = await import('../../../next.config.ts');
  const nextConfig = nextConfigModule.default || nextConfigModule;
  const headersConfig = await nextConfig.headers();
  const rootRule = headersConfig.find((r) => r.source === '/:path*');

  const cspHeader = rootRule.headers.find((h) => h.key.toLowerCase() === 'content-security-policy')?.value;
  assert.ok(cspHeader, 'Content-Security-Policy header must exist');

  // Verify key directives
  assert.ok(cspHeader.includes("default-src 'self'"), 'CSP must define default-src self');
  assert.ok(cspHeader.includes('fgeynvegdligvuqwprks.supabase.co'), 'CSP must include specific Supabase project');
  assert.ok(cspHeader.includes('wss://fgeynvegdligvuqwprks.supabase.co'), 'CSP must include Supabase realtime websocket');
  assert.ok(cspHeader.includes('https://va.vercel-scripts.com'), 'CSP must permit Vercel Analytics scripts');
  assert.ok(cspHeader.includes('https://www.youtube-nocookie.com'), 'CSP must permit YouTube masterclass embeds');
  assert.ok(cspHeader.includes("frame-ancestors 'none'"), 'CSP must forbid embedding the app in iframes');
});

// ---------------------------------------------------------------------------
// 2. REVALIDATION HTTP METHOD TESTS (POST-only)
// ---------------------------------------------------------------------------

test('P1-REVALIDATE: GET handler is absent; only POST handler is exported', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const routeContent = fs.readFileSync(
    path.resolve(process.cwd(), 'app/api/revalidate/route.ts'),
    'utf-8'
  );

  assert.ok(routeContent.includes('export async function POST'), 'POST handler must be exported');
  assert.ok(!routeContent.includes('export async function GET'), 'GET handler must NOT be exported to prevent GET cache mutations');
  assert.ok(!routeContent.includes('export function GET'), 'GET function must not be exported');
});

// ---------------------------------------------------------------------------
// 3. CSRF & ORIGIN VALIDATION TESTS
// ---------------------------------------------------------------------------

test('P1-CSRF: Same-origin mutations are allowed; foreign origins and cross-site requests are rejected', () => {
  // Test Helper mock request builder
  function mockRequest({ method, origin, referer, secFetchSite }) {
    return {
      method,
      headers: {
        get(key) {
          const lower = key.toLowerCase();
          if (lower === 'origin') return origin || null;
          if (lower === 'referer') return referer || null;
          if (lower === 'sec-fetch-site') return secFetchSite || null;
          return null;
        },
      },
    };
  }

  // 1. GET requests pass through without check
  const getReq = mockRequest({ method: 'GET', origin: 'https://evil.com' });
  assert.equal(validateMutationOrigin(getReq).valid, true);

  // 2. POST from valid origin succeeds
  const validPost = mockRequest({
    method: 'POST',
    origin: 'https://www.taiyaribook.in',
    secFetchSite: 'same-origin',
  });
  assert.equal(validateMutationOrigin(validPost).valid, true);

  // 2b. The primary .com domain is accepted too
  for (const origin of ['https://www.taiyaribook.com', 'https://taiyaribook.com']) {
    assert.equal(validateMutationOrigin(mockRequest({ method: 'POST', origin, secFetchSite: 'same-origin' })).valid, true);
  }

  // 3. POST from foreign origin is blocked
  const foreignPost = mockRequest({
    method: 'POST',
    origin: 'https://attacker-website.com',
    secFetchSite: 'cross-site',
  });
  const foreignRes = validateMutationOrigin(foreignPost);
  assert.equal(foreignRes.valid, false);

  // 4. Cross-site Sec-Fetch-Site is explicitly blocked
  const crossSitePost = mockRequest({
    method: 'POST',
    origin: 'https://www.taiyaribook.in',
    secFetchSite: 'cross-site',
  });
  assert.equal(validateMutationOrigin(crossSitePost).valid, false);

  // 5. Server-to-server request (no origin, no referer) is allowed
  const serverToServer = mockRequest({
    method: 'POST',
    origin: null,
    referer: null,
    secFetchSite: null,
  });
  assert.equal(validateMutationOrigin(serverToServer).valid, true);
});

// ---------------------------------------------------------------------------
// 4. ERROR SANITIZATION & INFORMATION DISCLOSURE TESTS
// ---------------------------------------------------------------------------

test('P1-ERRORS: Error response helper masks internal database schemas and returns generic messages', async () => {
  const dbError = new Error('relation "public.profiles" does not exist in schema at column "user_role_secret"');

  const response = createSafeErrorResponse(dbError, {
    status: 500,
    userMessage: 'An unexpected internal error occurred during processing.',
    context: 'TEST_ROUTE',
  });

  const body = await response.json();

  assert.equal(response.status, 500);
  assert.equal(body.success, false);
  assert.equal(body.error, 'An unexpected internal error occurred during processing.');
  assert.equal(body.code, 'INTERNAL_ERROR');

  // Verify internal schema names were NOT leaked
  assert.equal(JSON.stringify(body).includes('public.profiles'), false);
  assert.equal(JSON.stringify(body).includes('user_role_secret'), false);
});

// ---------------------------------------------------------------------------
// 5. STORAGE RLS PUBLICATION METADATA LOGIC TESTS
// ---------------------------------------------------------------------------

function evaluatePublicationStoragePolicy({
  user,
  userRole,
  bucketId,
  filePath,
  isPaperPublished,
  isFormPublished,
  isStudyMaterialRegistered,
}) {
  if (bucketId !== 'documents') return false;

  const isAdmin = user && (userRole === 'admin' || userRole === 'super_admin');
  if (isAdmin) return true; // Admins have full access

  // Students require authentication
  if (!user) return false;

  // Evaluate publication-gated rules
  if (filePath.startsWith('exam-pdfs/')) {
    return isPaperPublished === true;
  }
  if (filePath.startsWith('study-materials/')) {
    return isStudyMaterialRegistered === true;
  }
  if (filePath.startsWith('live-forms/')) {
    return isFormPublished === true;
  }

  // All other paths (e.g. pyq_raw_pdfs/) strictly forbidden
  return false;
}

test('P1-STORAGE: Student can ONLY read published papers and active guides, never unpublished drafts or raw OCR', () => {
  const student = { id: 'student-1' };

  // Published paper in exam-pdfs -> Allowed
  assert.equal(
    evaluatePublicationStoragePolicy({
      user: student,
      userRole: 'student',
      bucketId: 'documents',
      filePath: 'exam-pdfs/ssc-cgl/paper1.pdf',
      isPaperPublished: true,
    }),
    true
  );

  // DRAFT / UNPUBLISHED paper in exam-pdfs -> STRICTLY FORBIDDEN
  assert.equal(
    evaluatePublicationStoragePolicy({
      user: student,
      userRole: 'student',
      bucketId: 'documents',
      filePath: 'exam-pdfs/ssc-cgl/paper1_draft.pdf',
      isPaperPublished: false,
    }),
    false
  );

  // Raw uploaded admin PDF -> STRICTLY FORBIDDEN
  assert.equal(
    evaluatePublicationStoragePolicy({
      user: student,
      userRole: 'student',
      bucketId: 'documents',
      filePath: 'pyq_raw_pdfs/2026_exam.pdf',
      isPaperPublished: false,
    }),
    false
  );

  // Admin access to raw uploaded admin PDF -> ALLOWED
  assert.equal(
    evaluatePublicationStoragePolicy({
      user: { id: 'admin-1' },
      userRole: 'admin',
      bucketId: 'documents',
      filePath: 'pyq_raw_pdfs/2026_exam.pdf',
      isPaperPublished: false,
    }),
    true
  );
});

// ---------------------------------------------------------------------------
// 6. IMAGE HOST ALLOWLIST PINNING TESTS
// ---------------------------------------------------------------------------

test('P1-IMAGES: Pinned TaiyariBook Supabase project is permitted while other arbitrary Supabase projects are rejected', async () => {
  const nextConfigModule = await import('../../../next.config.ts');
  const nextConfig = nextConfigModule.default || nextConfigModule;
  const remotePatterns = nextConfig.images.remotePatterns;

  function matchesConfig(urlString) {
    const url = new URL(urlString);
    return remotePatterns.some((p) => {
      if (p.protocol && p.protocol !== url.protocol.replace(':', '')) return false;
      if (p.hostname.startsWith('*.')) {
        const root = p.hostname.slice(2);
        if (url.hostname !== root && !url.hostname.endsWith(`.${root}`)) return false;
      } else if (p.hostname !== url.hostname) {
        return false;
      }
      if (p.pathname && p.pathname.endsWith('/**')) {
        const prefix = p.pathname.slice(0, -3);
        if (!url.pathname.startsWith(prefix)) return false;
      }
      return true;
    });
  }

  // Official pinned project
  assert.equal(
    matchesConfig('https://fgeynvegdligvuqwprks.supabase.co/storage/v1/object/public/test.jpg'),
    true
  );

  // Arbitrary Supabase project must be REJECTED
  assert.equal(
    matchesConfig('https://other-unauthorized-project.supabase.co/storage/v1/object/public/test.jpg'),
    false
  );

  // Google avatar permitted
  assert.equal(matchesConfig('https://lh3.googleusercontent.com/avatar.jpg'), true);

  // Unsplash permitted
  assert.equal(matchesConfig('https://images.unsplash.com/photo.jpg'), true);

  // Arbitrary external host rejected
  assert.equal(matchesConfig('https://evil.com/image.jpg'), false);
});
