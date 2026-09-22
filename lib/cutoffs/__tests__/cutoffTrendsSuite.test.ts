// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeCutoffDatasets,
  normalizeCutoffDataset,
  normalizeCutoffRecord,
  validateCutoffVerificationIntegrity,
} from '../cutoffNormalizer.ts';

import {
  validateCutoffImageFile,
  verifyFileMagicBytes,
  sanitizeStorageFileName,
  normalizeCategoryKey,
  validateAndSanitizeCutoffRecords,
  detectCutoffDuplicates,
  mergeCutoffRecords,
  convertAiRecordsToReviewRows,
  convertReviewRowsToCandidateRecords,
  parseAiJsonResponse,
} from '../cutoffImportPipeline.ts';

import {
  callGeminiVisionWithRetry,
  CUTOFF_EXTRACTION_SYSTEM_PROMPT,
} from '../cutoffAiExtractor.ts';

// ==============================================================================
// 1. NORMALIZATION & COMPATIBILITY SUITE
// ==============================================================================

test('1.1 normalizeCutoffDatasets safely handles null, undefined, and non-array inputs', () => {
  assert.deepEqual(normalizeCutoffDatasets(null), []);
  assert.deepEqual(normalizeCutoffDatasets(undefined), []);
  assert.deepEqual(normalizeCutoffDatasets('not-an-array' as any), []);
  assert.deepEqual(normalizeCutoffDatasets({} as any), []);
});

test('1.2 normalizeCutoffDatasets converts legacy camelCase dataset properties to canonical snake_case', () => {
  const legacyDataset = {
    id: 'ds-legacy-1',
    datasetTitle: 'CBT Stage 1 Cutoffs',
    datasetPubliclyActive: true,
    verifiedOfficialSource: true,
    sourceName: 'Official Gazette Notification',
    sourceUrl: 'https://ssc.gov.in',
    verifiedDate: '2026-09-22',
    stageName: 'Tier 1',
    maxMarks: 200,
    scoreType: 'Normalized Marks',
    entries: [
      {
        year: 2024,
        category: 'UR',
        cutoffValue: 144.25858,
        stage: 'Tier 1',
      },
    ],
  };

  const normalized = normalizeCutoffDatasets([legacyDataset]);
  assert.equal(normalized.length, 1);
  const ds = normalized[0];

  assert.equal(ds.id, 'ds-legacy-1');
  assert.equal(ds.title, 'CBT Stage 1 Cutoffs');
  assert.equal(ds.is_enabled, true);
  assert.equal(ds.is_verified, true);
  assert.equal(ds.source_name, 'Official Gazette Notification');
  assert.equal(ds.source_url, 'https://ssc.gov.in');
  assert.equal(ds.stage, 'Tier 1');
  assert.equal(ds.max_marks, 200);
  assert.equal(ds.cutoff_type, 'Normalized Marks');
  assert.equal(ds.records.length, 1);
  assert.equal(ds.records[0].cutoff_value, 144.25858);
  assert.equal(ds.records[0].category, 'UR');
});

test('1.3 normalizeCutoffDatasets unpacks nested year-grouped categoryScores dictionary into records', () => {
  const dictDataset = {
    id: 'ds-dict-1',
    title: 'Tier-I Multi-Year Cutoff',
    stage: 'Tier-I',
    categoryScores: {
      '2025': {
        UR: 156.42531,
        OBC: 153.28472,
        EWS: 151.01893,
        ESM: 91.24150,
      },
      '2024': {
        UR: 153.91142,
        OBC: 152.29837,
        SC: 133.56120,
        ST: 121.32045,
      },
    },
  };

  const normalized = normalizeCutoffDatasets([dictDataset]);
  assert.equal(normalized.length, 1);
  const ds = normalized[0];

  assert.equal(ds.records.length, 8);
  const rec2025UR = ds.records.find((r) => r.year === 2025 && r.category === 'UR');
  assert.ok(rec2025UR);
  assert.equal(rec2025UR.cutoff_value, 156.42531);

  const rec2025ESM = ds.records.find((r) => r.year === 2025 && r.category === 'ESM');
  assert.ok(rec2025ESM);
  assert.equal(rec2025ESM.cutoff_value, 91.24150);

  // Verifies available_categories dynamically extracted
  assert.ok(ds.available_categories.includes('ESM'));
  assert.ok(ds.available_categories.includes('UR'));
  assert.ok(ds.available_categories.includes('OBC'));
  assert.ok(ds.available_categories.includes('EWS'));
});

test('1.4 normalizeCutoffRecord strictly preserves official float precision without rounding', () => {
  const rec = normalizeCutoffRecord({
    year: 2023,
    category: 'UR',
    cutoff_value: 144.25858,
  });

  assert.equal(rec.cutoff_value, 144.25858);
  assert.notEqual(rec.cutoff_value, 144.26); // Must NOT round to two decimals
});

// ==============================================================================
// 2. IMPORT PIPELINE & FILE VERIFICATION SUITE
// ==============================================================================

test('2.1 verifyFileMagicBytes correctly identifies PDF, PNG, JPEG, and WEBP magic bytes', () => {
  // PDF: %PDF- (0x25, 0x50, 0x44, 0x46)
  const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
  assert.equal(verifyFileMagicBytes(pdfBytes, 'application/pdf'), true);
  assert.equal(verifyFileMagicBytes(pdfBytes, 'image/png'), false);

  // PNG: \x89PNG\r\n\x1a\n (0x89, 0x50, 0x4E, 0x47)
  const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(verifyFileMagicBytes(pngBytes, 'image/png'), true);

  // JPEG: 0xFF, 0xD8, 0xFF
  const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  assert.equal(verifyFileMagicBytes(jpegBytes, 'image/jpeg'), true);

  // WEBP: RIFF....WEBP
  const webpBytes = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
  ]);
  assert.equal(verifyFileMagicBytes(webpBytes, 'image/webp'), true);
});

test('2.2 validateCutoffImageFile accepts PDF, JPG, PNG, WEBP and rejects arbitrary binaries', () => {
  const validPdf = { name: 'cutoff_table.pdf', type: 'application/pdf', size: 1024 * 500 };
  const validJpg = { name: 'cutoff.jpg', type: 'image/jpeg', size: 1024 * 300 };
  const validPng = { name: 'cutoff.png', type: 'image/png', size: 1024 * 600 };
  const validWebp = { name: 'cutoff.webp', type: 'image/webp', size: 1024 * 400 };
  const invalidExe = { name: 'malware.exe', type: 'application/octet-stream', size: 1024 };

  assert.equal(validateCutoffImageFile(validPdf).valid, true);
  assert.equal(validateCutoffImageFile(validJpg).valid, true);
  assert.equal(validateCutoffImageFile(validPng).valid, true);
  assert.equal(validateCutoffImageFile(validWebp).valid, true);
  assert.equal(validateCutoffImageFile(invalidExe).valid, false);
});

test('2.3 Dynamic categories (ESM, OH, HH, VH, PwBD-Others) are preserved in review rows', () => {
  const aiRecords = [
    { year: 2024, category: 'UR', cutoff_value: 153.91, stage: 'Tier 1' },
    { year: 2024, category: 'ESM', cutoff_value: 88.40, stage: 'Tier 1' },
    { year: 2024, category: 'OH', cutoff_value: 115.82, stage: 'Tier 1' },
    { year: 2024, category: 'PwBD Others', cutoff_value: 68.12, stage: 'Tier 1' },
  ];

  const reviewRows = convertAiRecordsToReviewRows(aiRecords);
  assert.equal(reviewRows.length, 1);
  const row = reviewRows[0];

  assert.equal(row.year, 2024);
  assert.equal(row.UR, '153.91');
  assert.equal(row.ESM, '88.4');
  assert.equal(row.OH, '115.82');
  assert.equal(row['PwBD Others'], '68.12');

  // Convert back to candidate records
  const candidates = convertReviewRowsToCandidateRecords(reviewRows, 'Tier 1', 200, 'Normalized Marks');
  assert.equal(candidates.length, 4);
  assert.ok(candidates.some((c) => c.category === 'ESM' && c.cutoff_value === 88.4));
  assert.ok(candidates.some((c) => c.category === 'OH' && c.cutoff_value === 115.82));
  assert.ok(candidates.some((c) => c.category === 'PwBD Others' && c.cutoff_value === 68.12));
});

test('2.4 detectCutoffDuplicates identifies exact duplicates and isolates non-duplicates', () => {
  const existing = [
    { year: 2024, category: 'UR', cutoff_value: 140.0, stage: 'Tier 1' },
    { year: 2024, category: 'OBC', cutoff_value: 135.0, stage: 'Tier 1' },
  ];

  const incoming = [
    { year: 2024, category: 'UR', cutoff_value: 144.25858, stage: 'Tier 1' }, // Conflict!
    { year: 2024, category: 'EWS', cutoff_value: 132.5, stage: 'Tier 1' }, // New!
    { year: 2025, category: 'UR', cutoff_value: 156.42, stage: 'Tier 1' }, // New year!
  ];

  const detection = detectCutoffDuplicates(existing, incoming);
  assert.equal(detection.hasDuplicates, true);
  assert.equal(detection.duplicateCount, 1);
  assert.equal(detection.conflicts[0].existing.cutoff_value, 140.0);
  assert.equal(detection.conflicts[0].incoming.cutoff_value, 144.25858);
  assert.equal(detection.nonDuplicates.length, 2);
});

test('2.5 mergeCutoffRecords supports both replace and keep_existing strategies', () => {
  const existing = [
    { year: 2024, category: 'UR', cutoff_value: 140.0, stage: 'Tier 1' },
  ];
  const incoming = [
    { year: 2024, category: 'UR', cutoff_value: 153.91142, stage: 'Tier 1' },
    { year: 2024, category: 'OBC', cutoff_value: 152.29837, stage: 'Tier 1' },
  ];

  // Strategy: replace
  const replaced = mergeCutoffRecords(existing, incoming, 'replace');
  const urReplaced = replaced.find((r) => r.category === 'UR');
  assert.equal(urReplaced?.cutoff_value, 153.91142);
  assert.equal(replaced.length, 2);

  // Strategy: keep_existing
  const kept = mergeCutoffRecords(existing, incoming, 'keep_existing');
  const urKept = kept.find((r) => r.category === 'UR');
  assert.equal(urKept?.cutoff_value, 140.0);
  assert.equal(kept.length, 2);
});

// ==============================================================================
// 3. AI EXTRACTOR RETRY & RESILIENCE SUITE
// ==============================================================================

test('3.1 CUTOFF_EXTRACTION_SYSTEM_PROMPT includes strict JSON schema and multi-year instructions', () => {
  assert.match(CUTOFF_EXTRACTION_SYSTEM_PROMPT, /multi-year/i);
  assert.match(CUTOFF_EXTRACTION_SYSTEM_PROMPT, /JSON/i);
  assert.match(CUTOFF_EXTRACTION_SYSTEM_PROMPT, /ESM|OH|HH|VH|PwBD/i);
  assert.match(CUTOFF_EXTRACTION_SYSTEM_PROMPT, /categoryScores/i);
});

test('3.2 callGeminiVisionWithRetry handles 503 errors and retries before succeeding', async () => {
  let callCount = 0;

  // Mock caller simulating 503 on attempt 1, succeeding on attempt 2
  const mockApiCall = async () => {
    callCount++;
    if (callCount === 1) {
      const err = new Error('Model is experiencing high demand (503)');
      (err as any).status = 503;
      throw err;
    }
    return {
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  dataset_title: 'SSC CHSL 2024 Cutoff',
                  records: [
                    { year: 2024, category: 'UR', cutoff_value: 153.91142 },
                  ],
                }),
              },
            ],
          },
        },
      ],
    };
  };

  const result = await callGeminiVisionWithRetry(mockApiCall, 3, 50); // fast 50ms delay for test
  assert.equal(callCount, 2);
  assert.ok(result);
  assert.ok(result.candidates[0].content.parts[0].text.includes('153.91142'));
});

test('3.3 callGeminiVisionWithRetry exhausts retries and throws descriptive error after 3 failed attempts', async () => {
  let callCount = 0;

  const failingApiCall = async () => {
    callCount++;
    const err = new Error('503 Service Unavailable');
    (err as any).status = 503;
    throw err;
  };

  await assert.rejects(
    async () => {
      await callGeminiVisionWithRetry(failingApiCall, 3, 20);
    },
    /AI extraction service is temporarily unavailable/i
  );

  assert.equal(callCount, 3);
});

// ==============================================================================
// 4. DATA INTEGRITY & OFFICIAL VERIFICATION ENFORCEMENT SUITE
// ==============================================================================

test('4.1 validateCutoffVerificationIntegrity prevents unverified placeholder or seed data from being marked is_verified=true', () => {
  // Reject placeholder/seed source names
  const placeholderDataset = {
    id: 'ds-placeholder',
    title: 'SSC CHSL Cutoff',
    stage: 'Tier-I CBT',
    is_verified: true,
    source_name: 'Seed Placeholder Data',
    source_url: 'https://ssc.gov.in',
    verified_date: '2024-09-06',
    records: [{ year: 2024, category: 'UR', cutoff_value: 157.36168 }],
  };
  const res1 = validateCutoffVerificationIntegrity(placeholderDataset);
  assert.equal(res1.canBeVerified, false);
  assert.ok(res1.issues.some((msg) => msg.includes('placeholder')));

  // Reject missing source URL
  const noUrlDataset = {
    ...placeholderDataset,
    source_name: 'Staff Selection Commission',
    source_url: '',
  };
  const res2 = validateCutoffVerificationIntegrity(noUrlDataset);
  assert.equal(res2.canBeVerified, false);
  assert.ok(res2.issues.some((msg) => msg.includes('source URL')));

  // Reject missing/invalid verification date
  const badDateDataset = {
    ...placeholderDataset,
    source_name: 'Staff Selection Commission',
    verified_date: 'invalid-date',
  };
  const res3 = validateCutoffVerificationIntegrity(badDateDataset);
  assert.equal(res3.canBeVerified, false);
  assert.ok(res3.issues.some((msg) => msg.includes('verification date')));

  // Reject future unannounced exam years
  const futureDataset = {
    ...placeholderDataset,
    source_name: 'Staff Selection Commission Official Gazette',
    records: [{ year: 2029, category: 'UR', cutoff_value: 160.5 }],
  };
  const res4 = validateCutoffVerificationIntegrity(futureDataset, 2026);
  assert.equal(res4.canBeVerified, false);
  assert.ok(res4.issues.some((msg) => msg.includes('exceeds current examination cycle')));

  // Reject zero records
  const emptyDataset = {
    ...placeholderDataset,
    source_name: 'Staff Selection Commission Official Gazette',
    records: [],
  };
  const res5 = validateCutoffVerificationIntegrity(emptyDataset);
  assert.equal(res5.canBeVerified, false);
  assert.ok(res5.issues.some((msg) => msg.includes('zero records')));
});

test('4.2 normalizeCutoffDatasets automatically strips is_verified=true if integrity criteria fail', () => {
  const datasetWithFakeVerification = {
    id: 'ds-fake-verified',
    title: 'Test Cutoff',
    stage: 'Tier-I',
    is_verified: true, // Marked true illegally
    source_name: 'Mock Seed Generator',
    source_url: '',
    records: [{ year: 2024, category: 'UR', cutoff_value: 150.0 }],
  };

  const normalized = normalizeCutoffDatasets([datasetWithFakeVerification]);
  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].is_verified, false); // Must be demoted to false
});

test('4.3 Verified SSC CHSL historical dataset satisfies 100% of official verification integrity rules', () => {
  const verifiedChslDataset = {
    id: 'ds-ssc-chsl-tier1',
    title: 'SSC CHSL Tier-I Cutoff Marks – List-I (LDC/JSA)',
    stage: 'Tier-I CBT',
    max_marks: 200,
    cutoff_type: 'Normalized Marks',
    is_enabled: true,
    is_verified: true,
    source_name: 'Staff Selection Commission (SSC) Official Tier-I Result Write-up Gazette Notifications',
    source_url: 'https://ssc.gov.in',
    verified_date: '2024-09-06',
    records: [
      { year: 2024, category: 'UR', cutoff_value: 157.36168 },
      { year: 2024, category: 'OBC', cutoff_value: 156.61665 },
      { year: 2023, category: 'UR', cutoff_value: 153.91142 },
      { year: 2022, category: 'UR', cutoff_value: 157.72984 },
      { year: 2021, category: 'UR', cutoff_value: 140.18226 },
      { year: 2020, category: 'UR', cutoff_value: 141.88884 },
    ],
  };

  const result = validateCutoffVerificationIntegrity(verifiedChslDataset, 2026);
  assert.equal(result.canBeVerified, true);
  assert.equal(result.issues.length, 0);

  const normalized = normalizeCutoffDatasets([verifiedChslDataset]);
  assert.equal(normalized[0].is_verified, true);
});
