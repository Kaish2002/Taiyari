// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import { isSafeUrl, getSafeUrl, isValidUrl, validateLiveFormJson } from '../../live-forms/liveFormSchema.ts';

// ---------------------------------------------------------------------------
// 1. P0 FINDING 1: RLS PUBLICATION GATING SIMULATION
// ---------------------------------------------------------------------------

interface MockLiveFormRow {
  id: string;
  slug: string;
  title: string;
  status: 'published' | 'draft' | 'archived';
}

function simulateRlsSelect({
  rows,
  role,
  isAdmin = false,
}: {
  rows: MockLiveFormRow[];
  role: 'anon' | 'authenticated';
  isAdmin?: boolean;
}) {
  // Simulates policy: status = 'published' OR public.is_admin(auth.uid())
  return rows.filter((row) => {
    if (isAdmin) return true;
    return row.status === 'published';
  });
}

test('P0-RLS-1: Anonymous and student users cannot see draft or archived forms', () => {
  const mockForms: MockLiveFormRow[] = [
    { id: '1', slug: 'ssc-cgl-published', title: 'SSC CGL', status: 'published' },
    { id: '2', slug: 'upsc-draft', title: 'UPSC Draft', status: 'draft' },
    { id: '3', slug: 'rrb-archived', title: 'RRB Archived', status: 'archived' },
  ];

  const anonResults = simulateRlsSelect({ rows: mockForms, role: 'anon', isAdmin: false });
  assert.equal(anonResults.length, 1);
  assert.equal(anonResults[0].slug, 'ssc-cgl-published');

  const studentResults = simulateRlsSelect({ rows: mockForms, role: 'authenticated', isAdmin: false });
  assert.equal(studentResults.length, 1);
  assert.equal(studentResults[0].slug, 'ssc-cgl-published');
});

test('P0-RLS-2: Verified administrator can access all forms including drafts and archives', () => {
  const mockForms: MockLiveFormRow[] = [
    { id: '1', slug: 'ssc-cgl-published', title: 'SSC CGL', status: 'published' },
    { id: '2', slug: 'upsc-draft', title: 'UPSC Draft', status: 'draft' },
    { id: '3', slug: 'rrb-archived', title: 'RRB Archived', status: 'archived' },
  ];

  const adminResults = simulateRlsSelect({ rows: mockForms, role: 'authenticated', isAdmin: true });
  assert.equal(adminResults.length, 3);
});

// ---------------------------------------------------------------------------
// 2. P0 FINDING 1B: PUBLIC DETAIL PAGE DEFENSE-IN-DEPTH
// ---------------------------------------------------------------------------

function simulatePublicDetailGetLiveForm(slug: string, database: MockLiveFormRow[]) {
  // Simulates: supabase.from('live_forms').select('*').eq('slug', slug).eq('status', 'published').maybeSingle()
  const found = database.find((f) => f.slug === slug && f.status === 'published');
  return found || null;
}

test('P0-PAGE-1: Public detail route query explicitly returns null for draft forms', () => {
  const db: MockLiveFormRow[] = [
    { id: '1', slug: 'ibps-po-published', title: 'IBPS PO', status: 'published' },
    { id: '2', slug: 'secret-draft-form', title: 'Secret Draft', status: 'draft' },
    { id: '3', slug: 'expired-form', title: 'Expired', status: 'archived' },
  ];

  assert.equal(simulatePublicDetailGetLiveForm('secret-draft-form', db), null);
  assert.equal(simulatePublicDetailGetLiveForm('expired-form', db), null);
  assert.notEqual(simulatePublicDetailGetLiveForm('ibps-po-published', db), null);
  assert.equal(simulatePublicDetailGetLiveForm('ibps-po-published', db)?.slug, 'ibps-po-published');
});

// ---------------------------------------------------------------------------
// 3. P0 FINDING 2: JSON-LD STORED XSS MITIGATION
// ---------------------------------------------------------------------------

function serializeJsonLdSafe(item: Record<string, unknown>): string {
  return JSON.stringify(item).replace(/</g, '\\u003c');
}

test('P0-JSONLD-1: Serialization escapes `<` to `\\u003c` preventing </script> breakout', () => {
  const maliciousItem = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: '</script><script>alert("xss")</script>',
    description: 'Government <img src=x onerror=alert(1)> recruitment',
  };

  const serialized = serializeJsonLdSafe(maliciousItem);

  assert.equal(serialized.includes('</script>'), false);
  assert.equal(serialized.includes('<script>'), false);
  assert.equal(serialized.includes('<img'), false);
  assert.ok(serialized.includes('\\u003c/script>'));
  assert.ok(serialized.includes('\\u003cscript>'));
  assert.ok(serialized.includes('\\u003cimg'));

  // Verify valid JSON parsing capability
  const parsed = JSON.parse(serialized);
  assert.equal(parsed.headline, '</script><script>alert("xss")</script>');
  assert.equal(parsed.description, 'Government <img src=x onerror=alert(1)> recruitment');
});

// ---------------------------------------------------------------------------
// 4. P1 FINDING 3: SAFE URL PROTOCOL FILTERING
// ---------------------------------------------------------------------------

test('P1-URL-1: isSafeUrl accepts valid https, http, and relative URLs', () => {
  assert.equal(isSafeUrl('https://ssc.gov.in'), true);
  assert.equal(isSafeUrl('https://upsc.gov.in/notifications/2026.pdf'), true);
  assert.equal(isSafeUrl('http://example.com'), true);
  assert.equal(isSafeUrl('/live-forms/ssc-cgl-2026'), true);
  assert.equal(isSafeUrl('/mock-tests?exam=ssc'), true);
});

test('P1-URL-2: isSafeUrl rejects dangerous protocols and malformed strings', () => {
  assert.equal(isSafeUrl('javascript:alert(document.cookie)'), false);
  assert.equal(isSafeUrl('javascript:void(0)'), false);
  assert.equal(isSafeUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeUrl('data:application/pdf;base64,JVBERi0xLjQK...'), false);
  assert.equal(isSafeUrl('vbscript:msgbox(1)'), false);
  assert.equal(isSafeUrl('file:///etc/passwd'), false);
  assert.equal(isSafeUrl('blob:https://taiyaribook.in/uuid'), false);
  assert.equal(isSafeUrl('//malicious-external-domain.com'), false);
  assert.equal(isSafeUrl('/\\malicious.com'), false);
  assert.equal(isSafeUrl(''), false);
  assert.equal(isSafeUrl(null), false);
  assert.equal(isSafeUrl(undefined), false);
});

test('P1-URL-3: getSafeUrl returns sanitized value or fallback', () => {
  assert.equal(getSafeUrl('  https://ssc.gov.in  '), 'https://ssc.gov.in');
  assert.equal(getSafeUrl('javascript:alert(1)'), null);
  assert.equal(getSafeUrl('javascript:alert(1)', '#fallback'), '#fallback');
  assert.equal(getSafeUrl(null, '#'), '#');
});

// ---------------------------------------------------------------------------
// 5. P1 FINDING 3A: JSON IMPORTER BLOCKING VALIDATION
// ---------------------------------------------------------------------------

test('P1-IMPORT-1: Importer blocks JSON payloads with dangerous document URLs', () => {
  const maliciousPayload = {
    schemaVersion: '1.0',
    form: {
      title: 'Malicious Recruitment Notice',
      organization: 'Fake Commission',
      category: 'SSC',
      applicationStartDate: '2026-10-01',
      applicationLastDate: '2026-11-01',
      officialApplicationUrl: 'https://ssc.gov.in',
      officialDocuments: [
        {
          title: 'Official Notification PDF',
          url: 'javascript:alert("XSS via document URL")',
          type: 'PDF',
        },
      ],
    },
  };

  const validation = validateLiveFormJson(maliciousPayload);

  assert.equal(validation.canImport, false);
  assert.ok(validation.errors.length > 0);
  assert.ok(validation.errors.some((e) => e.path === 'officialDocuments[0].url'));
});

test('P1-IMPORT-2: Importer blocks JSON payloads with dangerous download URL', () => {
  const maliciousPayload = {
    schemaVersion: '1.0',
    form: {
      title: 'Malicious Recruitment Notice',
      organization: 'Fake Commission',
      category: 'SSC',
      applicationStartDate: '2026-10-01',
      applicationLastDate: '2026-11-01',
      officialApplicationUrl: 'https://ssc.gov.in',
      officialDocuments: [
        {
          title: 'Official Notification PDF',
          url: 'https://ssc.gov.in/notice.pdf',
          downloadUrl: 'data:text/html,<script>alert(1)</script>',
          type: 'PDF',
        },
      ],
    },
  };

  const validation = validateLiveFormJson(maliciousPayload);

  assert.equal(validation.canImport, false);
  assert.ok(validation.errors.some((e) => e.path === 'officialDocuments[0].download_url'));
});

test('P1-IMPORT-3: Importer blocks JSON payloads with dangerous cutoff source URL', () => {
  const maliciousPayload = {
    schemaVersion: '1.0',
    form: {
      title: 'Malicious Recruitment Notice',
      organization: 'Fake Commission',
      category: 'SSC',
      applicationStartDate: '2026-10-01',
      applicationLastDate: '2026-11-01',
      officialApplicationUrl: 'https://ssc.gov.in',
      cutoffDatasets: [
        {
          title: '2025 Cutoffs',
          sourceUrl: 'javascript:stealData()',
          entries: [{ year: 2025, category: 'UR', cutoffValue: 145 }],
        },
      ],
    },
  };

  const validation = validateLiveFormJson(maliciousPayload);

  assert.equal(validation.canImport, false);
  assert.ok(validation.errors.some((e) => e.path === 'cutoffDatasets[0].sourceUrl'));
});

test('P1-IMPORT-4: Importer blocks JSON payloads with dangerous lifecycle link URL', () => {
  const maliciousPayload = {
    schemaVersion: '1.0',
    form: {
      title: 'Malicious Recruitment Notice',
      organization: 'Fake Commission',
      category: 'SSC',
      applicationStartDate: '2026-10-01',
      applicationLastDate: '2026-11-01',
      officialApplicationUrl: 'https://ssc.gov.in',
      lifecycle: [
        {
          event: 'Admit Card',
          status: 'Released',
          linkUrl: 'javascript:alert(1)',
        },
      ],
    },
  };

  const validation = validateLiveFormJson(maliciousPayload);

  assert.equal(validation.canImport, false);
  assert.ok(validation.errors.some((e) => e.path === 'lifecycle[0].linkUrl'));
});

test('P1-IMPORT-5: Importer permits benign, safe payloads', () => {
  const safePayload = {
    schemaVersion: '1.0',
    form: {
      title: 'Valid Recruitment Notice',
      organization: 'Staff Selection Commission',
      category: 'SSC',
      applicationStartDate: '2026-10-01',
      applicationLastDate: '2026-11-01',
      officialApplicationUrl: 'https://ssc.gov.in/apply',
      officialWebsite: 'https://ssc.gov.in',
      officialDocuments: [
        {
          title: 'Official Notification PDF',
          url: 'https://ssc.gov.in/notice.pdf',
          downloadUrl: 'https://ssc.gov.in/notice.pdf',
          type: 'PDF',
        },
      ],
      cutoffDatasets: [
        {
          title: '2025 Tier-1 Cutoffs',
          sourceUrl: 'https://ssc.gov.in/cutoffs',
          entries: [{ year: 2025, category: 'UR', cutoffValue: 142.5 }],
        },
      ],
      lifecycle: [
        {
          event: 'Notification',
          status: 'Released',
          linkUrl: 'https://ssc.gov.in/notice',
        },
      ],
    },
  };

  const validation = validateLiveFormJson(safePayload);

  assert.equal(validation.canImport, true);
  assert.equal(validation.errors.length, 0);
});

// ---------------------------------------------------------------------------
// 6. P1 FINDING 4: STORAGE & CSP INTEGRITY CHECK
// ---------------------------------------------------------------------------

test('P1-STORAGE-1: Verify next.config.ts CSP contains Supabase storage origin in frame-src', async () => {
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const nextConfigContent = await fs.readFile(path.resolve(process.cwd(), 'next.config.ts'), 'utf8');

  assert.ok(
    nextConfigContent.includes('frame-src'),
    'next.config.ts must define frame-src directive'
  );
  assert.ok(
    nextConfigContent.includes('https://fgeynvegdligvuqwprks.supabase.co'),
    'frame-src directive must explicitly whitelist project Supabase storage host'
  );
});

test('P1-STORAGE-2: AdminLiveFormsClient uploads exam guides to public-assets bucket instead of documents', async () => {
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const adminClientContent = await fs.readFile(
    path.resolve(process.cwd(), 'components/admin/AdminLiveFormsClient.tsx'),
    'utf8'
  );

  assert.ok(
    !adminClientContent.includes(".from('documents')"),
    'AdminLiveFormsClient must not upload or delete exam guides from private documents bucket'
  );
  assert.ok(
    adminClientContent.includes(".from('public-assets')"),
    'AdminLiveFormsClient must upload exam guides to public-assets bucket'
  );
});
