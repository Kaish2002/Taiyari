// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  isValidStoragePath,
  detectDocumentFormat,
  extractStorageReference,
  resolveOfficialDocumentUrl,
  resolveLiveFormDocuments,
  ALLOWED_STORAGE_BUCKETS,
} from '../../live-forms/documentUrlResolver.ts';

// ---------------------------------------------------------------------------
// 1. STORAGE PATH VALIDATION & PATH TRAVERSAL PREVENTION
// ---------------------------------------------------------------------------

test('DOCS-PATH-1: isValidStoragePath accepts clean, relative storage paths', () => {
  assert.equal(isValidStoragePath('live-forms/documents/rrb-ntpc/notice-123.pdf'), true);
  assert.equal(isValidStoragePath('ntpc-graduate.webp'), true);
  assert.equal(isValidStoragePath('exam-pdfs/ssc/2026/paper.pdf'), true);
});

test('DOCS-PATH-2: isValidStoragePath strictly rejects directory traversal and unsafe characters', () => {
  assert.equal(isValidStoragePath('../secret.pdf'), false);
  assert.equal(isValidStoragePath('live-forms/../../etc/passwd'), false);
  assert.equal(isValidStoragePath('/absolute/path.pdf'), false);
  assert.equal(isValidStoragePath('\\windows\\path.pdf'), false);
  assert.equal(isValidStoragePath(''), false);
  assert.equal(isValidStoragePath(null), false);
  assert.equal(isValidStoragePath('file<name>.pdf'), false);
});

// ---------------------------------------------------------------------------
// 2. DOCUMENT FORMAT DETECTION (PDF vs IMAGE vs EXTERNAL)
// ---------------------------------------------------------------------------

test('DOCS-FORMAT-1: detectDocumentFormat detects PDF files', () => {
  assert.equal(detectDocumentFormat('notice.pdf'), 'pdf');
  assert.equal(detectDocumentFormat('https://example.com/docs/file.pdf?token=123'), 'pdf');
  assert.equal(detectDocumentFormat('doc', 'application/pdf'), 'pdf');
});

test('DOCS-FORMAT-2: detectDocumentFormat detects image notifications (webp, png, jpg)', () => {
  assert.equal(detectDocumentFormat('ntpc-graduate.webp'), 'image');
  assert.equal(detectDocumentFormat('notice.png'), 'image');
  assert.equal(detectDocumentFormat('gazette.jpg'), 'image');
  assert.equal(detectDocumentFormat('scan', 'image/webp'), 'image');
});

test('DOCS-FORMAT-3: detectDocumentFormat detects external commission portals and websites', () => {
  assert.equal(detectDocumentFormat('https://rrbapply.gov.in'), 'external');
  assert.equal(detectDocumentFormat('https://ssc.gov.in/portal/apply'), 'external');
  assert.equal(detectDocumentFormat('https://www.ibps.in/index.php/rural-bank-xv/'), 'external');
});

// ---------------------------------------------------------------------------
// 3. STORAGE REFERENCE EXTRACTION & TOKEN SANITIZATION
// ---------------------------------------------------------------------------

test('DOCS-EXTRACT-1: extractStorageReference parses bucket and path from Supabase signed URL', () => {
  const url = 'https://fgeynvegdligvuqwprks.supabase.co/storage/v1/object/sign/notification/ntpc-graduate.webp?token=eyJhbGciOiJIUzI1NiJ9';
  const res = extractStorageReference(url);
  assert.deepEqual(res, { bucket: 'notification', path: 'ntpc-graduate.webp' });
});

test('DOCS-EXTRACT-2: extractStorageReference parses bucket and path from public Supabase URL', () => {
  const url = 'https://fgeynvegdligvuqwprks.supabase.co/storage/v1/object/public/documents/live-forms/guide.pdf';
  const res = extractStorageReference(url);
  assert.deepEqual(res, { bucket: 'documents', path: 'live-forms/guide.pdf' });
});

test('DOCS-EXTRACT-3: extractStorageReference repairs corrupted tokens with trailing URLs', () => {
  // Exact bug: user accidentally pasted download link at end of token
  const corruptedUrl = 'https://fgeynvegdligvuqwprks.supabase.co/storage/v1/object/sign/notification/ntpc-graduate.webp?token=abc123token://rrb.indianrailways.gov.in';
  const res = extractStorageReference(corruptedUrl);
  assert.deepEqual(res, { bucket: 'notification', path: 'ntpc-graduate.webp' });
});

test('DOCS-EXTRACT-4: extractStorageReference returns null for non-storage URLs', () => {
  assert.equal(extractStorageReference('https://ssc.gov.in/notice.pdf'), null);
  assert.equal(extractStorageReference('https://rrbapply.gov.in'), null);
  assert.equal(extractStorageReference(''), null);
});

// ---------------------------------------------------------------------------
// 4. SERVER-SIDE RESOLVER LOGIC & BACKWARD COMPATIBILITY
// ---------------------------------------------------------------------------

test('DOCS-RESOLVE-1: resolveOfficialDocumentUrl preserves external official links without SSRF proxying', async () => {
  const doc = {
    id: 'doc-ext-1',
    title: 'RRB Apply Online',
    type: 'Application Portal',
    url: 'https://rrbapply.gov.in',
    download_url: 'https://rrbapply.gov.in',
    is_verified: true,
  };

  const resolved = await resolveOfficialDocumentUrl(doc);
  assert.equal(resolved.previewUrl, 'https://rrbapply.gov.in');
  assert.equal(resolved.downloadUrl, 'https://rrbapply.gov.in');
  assert.equal(resolved.format, 'external');
  assert.equal(resolved.isVerified, true);
});

test('DOCS-RESOLVE-2: resolveOfficialDocumentUrl sanitizes corrupted token and resolves format correctly', async () => {
  const corruptedDoc = {
    id: 'doc-corrupted-ntpc',
    title: 'Official Notification PDF',
    type: 'Official Notification',
    url: 'https://fgeynvegdligvuqwprks.supabase.co/storage/v1/object/sign/notification/ntpc-graduate.webp?token=xyz123://rrb.indianrailways.gov.in',
    download_url: 'https://rrb.indianrailways.gov.in',
    file_size: '2.5 MB',
  };

  const resolved = await resolveOfficialDocumentUrl(corruptedDoc);
  assert.equal(resolved.storageBucket, 'notification');
  assert.equal(resolved.storagePath, 'ntpc-graduate.webp');
  assert.equal(resolved.format, 'image');
  assert.equal(resolved.downloadUrl, 'https://rrb.indianrailways.gov.in');
  assert.ok(resolved.previewUrl.includes('/storage/v1/object/sign/notification/ntpc-graduate.webp'));
});

test('DOCS-RESOLVE-3: resolveLiveFormDocuments batch resolves documents list', async () => {
  const docs = [
    {
      id: 'doc-1',
      title: 'Portal Link',
      type: 'Portal',
      url: 'https://rrbapply.gov.in',
    },
    {
      id: 'doc-2',
      title: 'Guide PDF',
      type: 'Exam Guide',
      storage_bucket: 'documents',
      storage_path: 'live-forms/guides/guide.pdf',
    },
  ];

  const resolved = await resolveLiveFormDocuments(docs);
  assert.equal(resolved.length, 2);
  assert.equal(resolved[0].format, 'external');
  assert.equal(resolved[1].format, 'pdf');
  assert.equal(resolved[1].storageBucket, 'documents');
});

// ---------------------------------------------------------------------------
// 5. CSP SECURITY HEADERS AUDIT
// ---------------------------------------------------------------------------

test('DOCS-CSP-1: next.config.ts explicitly includes Supabase storage origin in frame-src and object-src', async () => {
  const nextConfigContent = await fs.readFile(
    path.resolve(process.cwd(), 'next.config.ts'),
    'utf8'
  );

  // frame-src check
  const frameSrcMatch = nextConfigContent.match(/frame-src[^;"]+/);
  assert.ok(frameSrcMatch, 'frame-src directive must exist in next.config.ts');
  assert.ok(
    frameSrcMatch[0].includes('https://fgeynvegdligvuqwprks.supabase.co'),
    'frame-src must explicitly include Supabase storage origin'
  );

  // object-src check
  const objectSrcMatch = nextConfigContent.match(/object-src[^;"]+/);
  assert.ok(objectSrcMatch, 'object-src directive must exist in next.config.ts');
  assert.ok(
    objectSrcMatch[0].includes('https://fgeynvegdligvuqwprks.supabase.co'),
    'object-src must explicitly include Supabase storage origin'
  );
});

// ---------------------------------------------------------------------------
// 6. ADMIN UPLOAD ROUTE INTEGRITY CHECK
// ---------------------------------------------------------------------------

test('DOCS-ADMIN-1: Admin upload endpoint exists and enforces admin authentication', async () => {
  const uploadRouteContent = await fs.readFile(
    path.resolve(process.cwd(), 'app/api/admin/live-forms/documents/upload/route.ts'),
    'utf8'
  );

  assert.ok(
    uploadRouteContent.includes('verifyAdminRequest'),
    'Upload endpoint must call verifyAdminRequest'
  );
  assert.ok(
    uploadRouteContent.includes('detectMimeTypeFromBuffer'),
    'Upload endpoint must validate file buffer MIME type'
  );
  assert.ok(
    uploadRouteContent.includes("storageBucket = 'documents'"),
    'Upload endpoint must target documents bucket'
  );
});

test('DOCS-PUBLIC-1: Public resolve endpoint exists and filters for published forms only', async () => {
  const resolveRouteContent = await fs.readFile(
    path.resolve(process.cwd(), 'app/api/live-forms/documents/resolve/route.ts'),
    'utf8'
  );

  assert.ok(
    resolveRouteContent.includes(".eq('publication_status', 'published')") &&
      resolveRouteContent.includes(`.not('status', 'in', '("draft","archived")')`),
    'Public resolve endpoint must strictly gate access to published live forms (publication_status=published and non-draft/non-archived status)'
  );
  assert.ok(
    resolveRouteContent.includes('resolveOfficialDocumentUrl'),
    'Public resolve endpoint must invoke resolveOfficialDocumentUrl'
  );
});
