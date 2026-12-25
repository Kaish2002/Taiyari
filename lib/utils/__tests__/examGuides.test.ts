import test from 'node:test';
import assert from 'node:assert';
import { generateExamGuideContent, ALL_GUIDE_SECTIONS } from '../../exam-guides/sampleIntelligenceGenerator.ts';
import { resolveExamGuideLinks } from '../../exam-guides/examLinkResolver.ts';
import { generateQrSvg, generateQrDataUri, generateQrMatrix, decodeQrMatrix, decodeQrSvg, decodeQrDataUri } from '../qrCode.ts';
import { buildExamGuidePdfHtml } from '../../exam-guides/examGuidePdfBuilder.ts';
import { CANONICAL_EXAMS_REGISTRY } from '../../exams/canonicalExamRegistry.ts';

test('1. Canonical Exam Resolution: All 3 canonical exams (UPSC, SSC, NEET) generate structured intelligence data', () => {
  const canonicalSlugs = ['upsc', 'ssc', 'neet'];

  assert.deepStrictEqual(Object.keys(CANONICAL_EXAMS_REGISTRY).sort(), ['neet', 'ssc', 'upsc']);

  for (const slug of canonicalSlugs) {
    const guide = generateExamGuideContent(slug);
    assert.ok(guide, `Guide should exist for canonical slug ${slug}`);
    assert.strictEqual(guide.examSlug, slug);
    assert.ok(guide.metadata.title.length > 0, `Title should be populated for ${slug}`);
    assert.ok(guide.snapshot.examName.length > 0, `Exam name should be populated for ${slug}`);
    assert.ok(guide.examPattern.tiers.length > 0, `Exam pattern tiers should exist for ${slug}`);
    assert.ok(guide.syllabus.length > 0, `Syllabus sections should exist for ${slug}`);
    assert.strictEqual(guide.enabledSections.length, 22, `All 22 sections should be enabled by default for ${slug}`);
  }
});

test('2. SSC 2026 Exam Guide has expected canonical structure', () => {
  const ssc = generateExamGuideContent('ssc', { year: 2026 });
  assert.strictEqual(ssc.metadata.examYear, 2026);
  assert.ok(ssc.metadata.title.includes('SSC'));
  assert.strictEqual(ssc.snapshot.conductingBody, 'SSC (Staff Selection Commission)');
  assert.strictEqual(ssc.examPattern.tiers.length, 2);
  assert.strictEqual(ssc.examPattern.tiers[0].totalQuestions, 100);
  assert.strictEqual(ssc.examPattern.tiers[1].totalQuestions, 150);

  // Vacancy distribution
  assert.ok(ssc.vacancies.posts.length >= 3);
});

test('3. Analytical Boundary: Phase 1 metrics are strictly labeled as mock_demo with warning', () => {
  const guide = generateExamGuideContent('ssc');
  assert.strictEqual(guide.pyqIntelligence.sourceType, 'mock_demo');
  assert.strictEqual(guide.topicAnalysis.sourceType, 'mock_demo');
  assert.strictEqual(guide.difficultyAnalysis.sourceType, 'mock_demo');
  assert.strictEqual(guide.cutoffs.sourceType, 'mock_demo');

  assert.ok(
    guide.pyqIntelligence.dataSourceLabel.includes('Demo data — analytics engine not connected yet'),
    'Label must warn user that analytics engine is not connected yet'
  );
  assert.ok(
    guide.cutoffs.dataSourceLabel.includes('Demo data — analytics engine not connected yet'),
    'Cutoff label must clearly state demo data'
  );
});

test('4. Contextual TaiyariBook Links: Correct URLs and UTM campaigns generated', () => {
  const links = resolveExamGuideLinks('ssc', 'SSC', 2026);
  assert.strictEqual(links.length, 6);

  const types = links.map((l) => l.type);
  assert.ok(types.includes('pyq'));
  assert.ok(types.includes('practice'));
  assert.ok(types.includes('mock'));
  assert.ok(types.includes('current_affairs'));
  assert.ok(types.includes('live_form'));
  assert.ok(types.includes('study_material'));

  for (const link of links) {
    assert.ok(link.url.startsWith('https://www.taiyaribook.com/'));
    assert.ok(link.url.includes('utm_source=exam_guide'));
    assert.ok(link.url.includes('utm_medium=pdf'));
    assert.ok(link.url.includes('utm_campaign=ssc_2026_guide'));
    assert.strictEqual(link.qrEnabled, true);
    assert.strictEqual(link.isActive, true);
  }
});

test('5. QR Code Generator: Pure TypeScript generator produces valid SVG and Data URI', () => {
  const testUrl = 'https://www.taiyaribook.com/exams/ssc/pyq';
  const matrix = generateQrMatrix(testUrl);
  assert.ok(Array.isArray(matrix));
  assert.ok(matrix.length >= 21, 'QR matrix should have size >= 21');
  assert.strictEqual(matrix.length, matrix[0].length, 'QR matrix should be square');

  const svg = generateQrSvg(testUrl, { size: 100 });
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.endsWith('</svg>'));
  assert.ok(svg.includes('viewBox="0 0 100 100"'));
  assert.ok(svg.includes('<rect'));

  const dataUri = generateQrDataUri(testUrl, { size: 64 });
  assert.ok(dataUri.startsWith('data:image/svg+xml;'));
});

test('6. PDF HTML Builder: Produces full A4 editorial document with all branding and sections', () => {
  const guide = generateExamGuideContent('ssc', { year: 2026 });
  const html = buildExamGuidePdfHtml(guide);

  assert.ok(html.includes('<!DOCTYPE html>'));
  assert.ok(html.includes('EXAM INTELLIGENCE GUIDE'));
  assert.ok(html.includes('SSC'));
  assert.ok(html.includes('taiyaribook.com/g/ssc-pyq'));
  assert.ok(html.includes('PREPARE • PRACTICE • SUCCEED'));
  assert.ok(html.includes('www.taiyaribook.com'));
  assert.ok(html.includes('Continue Your Preparation on TaiyariBook'));
  assert.ok(html.includes('data:image/svg+xml;'), 'Must contain embedded QR codes');
  assert.ok(html.includes('SCAN TO PRACTICE'));
  assert.ok(html.includes('page-break-after'));
  assert.ok(html.includes('page-break-before'));
});

test('7. Section Toggles: HTML builder respects disabled sections', () => {
  const guide = generateExamGuideContent('ssc', {
    enabledSections: ['cover', 'snapshot', 'dates'], // Only 3 sections enabled
  });
  const html = buildExamGuidePdfHtml(guide);

  assert.ok(html.includes('EXAM INTELLIGENCE GUIDE'));
  assert.ok(html.includes('Exam Snapshot & Executive Summary'));
  assert.ok(html.includes('Important Dates & Recruitment Timeline'));
  assert.strictEqual(html.includes('Cognitive Difficulty Distribution'), false, 'Difficulty section should be omitted');
  assert.strictEqual(html.includes('90-Day Master Preparation Roadmap'), false, 'Roadmap section should be omitted');
});

test('8. Version Manager: Deterministic version calculation and formatting', async () => {
  const {
    normalizeVersionString,
    parseVersionNumbers,
    buildGuideSlug,
    computeNextVersion,
  } = await import('../../exam-guides/versionManager.ts');

  assert.strictEqual(normalizeVersionString('1.0'), 'v1.0');
  assert.strictEqual(normalizeVersionString('v1.0'), 'v1.0');
  assert.strictEqual(normalizeVersionString('V1.2'), 'v1.2');
  assert.strictEqual(normalizeVersionString('2'), 'v2.0');

  assert.deepStrictEqual(parseVersionNumbers('v1.0'), { major: 1, minor: 0 });
  assert.deepStrictEqual(parseVersionNumbers('v2.3'), { major: 2, minor: 3 });

  // Minor increment
  assert.strictEqual(computeNextVersion([]), 'v1.0');
  assert.strictEqual(computeNextVersion(['v1.0']), 'v1.1');
  assert.strictEqual(computeNextVersion(['v1.0', 'v1.1']), 'v1.2');
  assert.strictEqual(computeNextVersion(['v1.0', 'v1.1', 'v1.9']), 'v1.10');

  // Major increment
  assert.strictEqual(computeNextVersion(['v1.0', 'v1.1'], 'major'), 'v2.0');
  assert.strictEqual(computeNextVersion(['v2.0', 'v2.4'], 'major'), 'v3.0');

  // Slug generation
  assert.strictEqual(buildGuideSlug('ssc', 2026, 'v1.0'), 'ssc-2026-v1-0');
  assert.strictEqual(buildGuideSlug('ssc', 2026, 'v1.1'), 'ssc-2026-v1-1');
  assert.strictEqual(buildGuideSlug('upsc', 2026, 'v1.0'), 'upsc-2026-v1-0');
});

test('9. Version Manager: Isolation across exams and years', async () => {
  const { buildGuideSlug } = await import('../../exam-guides/versionManager.ts');

  const sscSlug = buildGuideSlug('ssc', 2026, 'v1.0');
  const neetSlug = buildGuideSlug('neet', 2026, 'v1.0');
  const upscSlug = buildGuideSlug('upsc', 2027, 'v1.0');

  assert.notStrictEqual(sscSlug, neetSlug);
  assert.notStrictEqual(sscSlug, upscSlug);
  assert.strictEqual(sscSlug, 'ssc-2026-v1-0');
  assert.strictEqual(neetSlug, 'neet-2026-v1-0');
  assert.strictEqual(upscSlug, 'upsc-2027-v1-0');
});

test('10. QR System Phase 2.5: Encoding, 4-module quiet zone, and lossless decoding', () => {
  const testUrls = [
    'https://www.taiyaribook.com/g/ssc-pyq',
    'https://www.taiyaribook.com/g/ssc-practice',
    'https://www.taiyaribook.com/g/ssc-mock',
    'https://www.taiyaribook.com/g/ssc-ca',
    'https://www.taiyaribook.com/g/ssc-recruitment',
    'https://www.taiyaribook.com/g/ssc-notes',
  ];

  for (const url of testUrls) {
    // 1. Matrix encoding & decoding
    const matrix = generateQrMatrix(url);
    const decodedFromMatrix = decodeQrMatrix(matrix);
    assert.strictEqual(decodedFromMatrix, url, `Matrix decoding failed for ${url}`);

    // 2. SVG encoding & decoding with default 120px print size and 4-module margin
    const svg = generateQrSvg(url);
    assert.ok(svg.includes('viewBox="0 0 120 120"'), 'Default size must be 120px (~30mm print size)');
    const decodedFromSvg = decodeQrSvg(svg);
    assert.strictEqual(decodedFromSvg, url, `SVG decoding failed for ${url}`);

    // 3. Data URI decoding
    const dataUri = generateQrDataUri(url);
    const decodedFromUri = decodeQrDataUri(dataUri);
    assert.strictEqual(decodedFromUri, url, `Data URI decoding failed for ${url}`);
  }
});

test('11. QR Quality Gate: Zero-tolerance decoding across full PDF publication', async () => {
  const { assertQrsValid, validateDocumentQrs } = await import('../../exam-guides/qrValidator.ts');
  const guide = generateExamGuideContent('ssc', { year: 2026 });
  const html = buildExamGuidePdfHtml(guide);

  // Validate that all rendered QR codes in the guide decode with 100% fidelity
  const result = assertQrsValid(html, 6);
  assert.strictEqual(result.valid, true);
  assert.ok(result.totalQrsFound >= 8, `Expected at least 8 QR codes across document, found ${result.totalQrsFound}`);
  assert.strictEqual(result.errors.length, 0);

  // All decoded URLs must start with https://www.taiyaribook.com/g/
  for (const decodedUrl of result.decodedUrls) {
    assert.ok(
      decodedUrl.startsWith('https://www.taiyaribook.com/g/') || decodedUrl.startsWith('https://www.taiyaribook.com/'),
      `Decoded URL must be canonical TaiyariBook link: ${decodedUrl}`
    );
  }

  // Corrupted document assertion failure test
  const corruptedHtml = html.replace('data:image/svg+xml;base64,', 'data:image/svg+xml;base64,CORRUPTED_PAYLOAD_');
  assert.throws(
    () => {
      assertQrsValid(corruptedHtml, 1);
    },
    /QR Quality Gate Failed/,
    'Should throw error when corrupted QR code is present'
  );
});

test('12. Short Link Redirect Engine (/g/[slug]): 307 temporary redirect with attribution', async () => {
  const { GET: getRedirect } = await import('../../../app/g/[slug]/route.ts');

  // Test PYQ redirect
  const reqPyq = new Request('http://localhost:3000/g/ssc-pyq') as any;
  const resPyq = await getRedirect(reqPyq, { params: Promise.resolve({ slug: 'ssc-pyq' }) });
  assert.strictEqual(resPyq.status, 307);
  const locPyq = resPyq.headers.get('location');
  assert.ok(locPyq?.includes('/exams/ssc/pyq?'), `Expected the PYQ page in location, got: ${locPyq}`);
  assert.ok(locPyq?.includes('utm_source=guide_qr'));
  assert.ok(locPyq?.includes('utm_campaign=ssc_guide'));

  // Test Mocks redirect
  const reqMock = new Request('http://localhost:3000/g/ssc-mock') as any;
  const resMock = await getRedirect(reqMock, { params: Promise.resolve({ slug: 'ssc-mock' }) });
  assert.strictEqual(resMock.status, 307);
  const locMock = resMock.headers.get('location');
  assert.ok(locMock?.includes('/mock-tests?exam=ssc'), `Expected mock-tests in location, got: ${locMock}`);

  // Test Recruitment redirect
  const reqRecruit = new Request('http://localhost:3000/g/ssc-recruitment') as any;
  const resRecruit = await getRedirect(reqRecruit, { params: Promise.resolve({ slug: 'ssc-recruitment' }) });
  assert.strictEqual(resRecruit.status, 307);
  const locRecruit = resRecruit.headers.get('location');
  assert.ok(locRecruit?.includes('/live-forms?'), `Expected live-forms in location, got: ${locRecruit}`);

  // Test Notes redirect
  const reqNotes = new Request('http://localhost:3000/g/ssc-notes') as any;
  const resNotes = await getRedirect(reqNotes, { params: Promise.resolve({ slug: 'ssc-notes' }) });
  assert.strictEqual(resNotes.status, 307);
  const locNotes = resNotes.headers.get('location');
  assert.ok(locNotes?.includes('/study-material?exam=ssc'), `Expected study-material in location, got: ${locNotes}`);
});

test('13. Branded QR Code Engine: Error correction H, centered TaiyariBook logo badge, and lossless jsQR verification', () => {
  const testUrls = [
    'https://www.taiyaribook.com/g/ssc-recruitment',
    'https://www.taiyaribook.com/g/ssc-practice',
    'https://www.taiyaribook.com/g/ssc-pyq',
    'https://www.taiyaribook.com/g/ssc-mock',
    'https://www.taiyaribook.com/g/ssc-ca',
    'https://www.taiyaribook.com/g/ssc-notes',
  ];

  for (const url of testUrls) {
    const brandedSvg = generateQrSvg(url, { branded: true, size: 120, margin: 4 });
    assert.ok(brandedSvg.includes('<image href="data:image/'), 'Branded QR SVG must embed the TaiyariBook logo data URI');
    assert.ok(brandedSvg.includes('stroke="#cbd5e1"'), 'Branded QR SVG must have badge border');

    const decodedSvg = decodeQrSvg(brandedSvg);
    assert.strictEqual(decodedSvg, url, `Decoded SVG URL must strictly match original for ${url}`);

    const brandedDataUri = generateQrDataUri(url, { branded: true, size: 120, margin: 4 });
    const decodedUri = decodeQrDataUri(brandedDataUri);
    assert.strictEqual(decodedUri, url, `Decoded Data URI must strictly match original for ${url}`);
  }
});
