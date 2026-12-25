import { NextRequest, NextResponse } from 'next/server.js';

export const dynamic = 'force-dynamic';

const CANONICAL_DOMAIN = 'https://www.taiyaribook.com';

/**
 * Maps resource types to internal canonical paths.
 */
function resolveDestinationPath(examSlug: string, actionType: string): string {
  const normExam = examSlug.toLowerCase().trim();
  const action = (actionType || '').toLowerCase().trim();

  switch (action) {
    case 'pyq':
    case 'pyqs':
      return `/exams/${normExam}/pyq`;
    case 'practice':
      return `/exams/${normExam}`;
    case 'mock':
    case 'mocks':
      return `/mock-tests?exam=${normExam}`;
    case 'eligibility':
    case 'live-forms':
    case 'recruitment':
    case 'updates':
      // Form pages are per notice, not per exam, so an exam slug has no page of its own there.
      return `/live-forms`;
    case 'result':
    case 'results':
    case 'cutoff':
      return `/results`;
    case 'answer-key':
    case 'answerkey':
      return `/results`;
    case 'current-affairs':
    case 'ca':
      return `/current-affairs`;
    case 'study-material':
    case 'notes':
      return `/study-material?exam=${normExam}`;
    case 'syllabus':
      return `/exams/${normExam}`;
    case 'guide':
    case 'intelligence':
      return `/exam-guides/${normExam}`;
    default:
      return `/exams/${normExam}`;
  }
}

/**
 * Helper to resolve short slugs into redirect URLs and analytics parameters.
 */
function resolveShortRedirect(rawSlug: string): { targetPath: string; fullUrl: string; examSlug: string; actionType: string } {
  const norm = (rawSlug || '').toLowerCase().trim();
  const knownActions = [
    'pyqs',
    'pyq',
    'practice',
    'mocks',
    'mock',
    'eligibility',
    'live-forms',
    'recruitment',
    'updates',
    'results',
    'result',
    'cutoff',
    'answer-key',
    'answerkey',
    'current-affairs',
    'ca',
    'study-material',
    'notes',
    'syllabus',
    'guide',
  ];

  let examSlug = norm;
  let actionType = '';

  for (const action of knownActions) {
    const suffix = `-${action}`;
    if (norm.endsWith(suffix)) {
      examSlug = norm.slice(0, -suffix.length);
      actionType = action;
      break;
    }
  }

  const targetPath = resolveDestinationPath(examSlug, actionType);
  const targetUrl = new URL(targetPath, CANONICAL_DOMAIN);
  targetUrl.searchParams.set('utm_source', 'guide_qr');
  targetUrl.searchParams.set('utm_medium', 'pdf');
  targetUrl.searchParams.set('utm_campaign', `${examSlug.replace(/[^a-z0-9]+/g, '_')}_guide`);

  return {
    targetPath,
    fullUrl: targetUrl.toString(),
    examSlug,
    actionType,
  };
}

/**
 * GET /g/[slug]
 * High-speed redirect engine for print & PDF QR codes.
 * Decodes short slugs like /g/rrb-ntpc-pyq and safely redirects with attribution.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (!slug || typeof slug !== 'string') {
    return NextResponse.redirect(new URL('/', CANONICAL_DOMAIN), 302);
  }

  const resolved = resolveShortRedirect(slug);
  const targetUrl = new URL(resolved.targetPath, CANONICAL_DOMAIN);

  // Forward existing request query params
  const requestUrl = new URL(request.url);
  requestUrl.searchParams.forEach((val, key) => {
    targetUrl.searchParams.set(key, val);
  });

  // Attach standard guide attribution UTM params if not already set
  if (!targetUrl.searchParams.has('utm_source')) {
    targetUrl.searchParams.set('utm_source', 'guide_qr');
    targetUrl.searchParams.set('utm_medium', 'pdf');
    targetUrl.searchParams.set('utm_campaign', `${resolved.examSlug.replace(/[^a-z0-9]+/g, '_')}_guide`);
  }

  // 307 Temporary Redirect preserves HTTP method and analytics
  return NextResponse.redirect(targetUrl, 307);
}
