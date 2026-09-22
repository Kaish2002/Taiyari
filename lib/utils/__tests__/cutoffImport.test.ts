// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateCutoffImageFile,
  sanitizeStorageFileName,
  normalizeCategoryKey,
  validateAndSanitizeCutoffRecords,
  getCutoffSourceLabel,
  detectCutoffDuplicates,
  mergeCutoffRecords,
  convertAiRecordsToReviewRows,
  convertReviewRowsToCandidateRecords,
  parseAiJsonResponse,
  MAX_CUTOFF_IMAGE_SIZE_BYTES,
} from '../../cutoffs/cutoffImportPipeline.ts';

test('1. validateCutoffImageFile accepts valid JPG, PNG, and WEBP formats', () => {
  const jpgFile = { name: 'cutoff-2025.jpg', type: 'image/jpeg', size: 1024 * 500 };
  const pngFile = { name: 'cbt1_table.png', type: 'image/png', size: 1024 * 1200 };
  const webpFile = { name: 'rrb-cutoffs.webp', type: 'image/webp', size: 1024 * 800 };

  assert.equal(validateCutoffImageFile(jpgFile).valid, true);
  assert.equal(validateCutoffImageFile(pngFile).valid, true);
  assert.equal(validateCutoffImageFile(webpFile).valid, true);
});

test('2. validateCutoffImageFile accepts PDF and rejects unsupported MIME types', () => {
  const pdfFile = { name: 'cutoff.pdf', type: 'application/pdf', size: 1024 * 500 };
  const exeFile = { name: 'virus.exe', type: 'application/x-msdownload', size: 1024 };
  const svgFile = { name: 'image.svg', type: 'image/svg+xml', size: 1024 };
  const txtFile = { name: 'document.txt', type: 'text/plain', size: 1024 };

  const resPdf = validateCutoffImageFile(pdfFile);
  assert.equal(resPdf.valid, true);

  const resExe = validateCutoffImageFile(exeFile);
  assert.equal(resExe.valid, false);

  const resSvg = validateCutoffImageFile(svgFile);
  assert.equal(resSvg.valid, false);

  const resTxt = validateCutoffImageFile(txtFile);
  assert.equal(resTxt.valid, false);
});

test('3. validateCutoffImageFile rejects empty files and oversized files (>15MB)', () => {
  const emptyFile = { name: 'empty.png', type: 'image/png', size: 0 };
  const resEmpty = validateCutoffImageFile(emptyFile);
  assert.equal(resEmpty.valid, false);
  assert.match(resEmpty.error || '', /empty/i);

  const oversizedFile = {
    name: 'huge-table.png',
    type: 'image/png',
    size: MAX_CUTOFF_IMAGE_SIZE_BYTES + 1024,
  };
  const resHuge = validateCutoffImageFile(oversizedFile);
  assert.equal(resHuge.valid, false);
  assert.match(resHuge.error || '', /exceeds maximum allowed limit/i);
});

test('4. sanitizeStorageFileName sanitizes storage path and prevents directory traversal', () => {
  const unsafePath = '../../../etc/passwd.jpg';
  const sanitized = sanitizeStorageFileName(unsafePath, 'rrb-ntpc 2026/cbt-1');

  assert.equal(sanitized.includes('..'), false);
  assert.match(sanitized, /^live-forms\/cutoffs\/rrb-ntpc-2026-cbt-1-\d+-[a-z0-9]+\.jpg$/);
});

test('5. normalizeCategoryKey maps standard variations and preserves dynamic categories', () => {
  // Aliases for UR
  assert.deepEqual(normalizeCategoryKey('GEN'), {
    category: 'UR',
    isStandard: true,
    isAmbiguous: false,
    original: 'GEN',
  });
  assert.deepEqual(normalizeCategoryKey('UNRESERVED'), {
    category: 'UR',
    isStandard: true,
    isAmbiguous: false,
    original: 'UNRESERVED',
  });

  // Aliases for OBC
  assert.deepEqual(normalizeCategoryKey('OBC-NCL'), {
    category: 'OBC',
    isStandard: true,
    isAmbiguous: false,
    original: 'OBC-NCL',
  });

  // Official non-standard categories preserved
  const esmRes = normalizeCategoryKey('ESM');
  assert.equal(esmRes.category, 'ESM');
  assert.equal(esmRes.isStandard, false);
  assert.equal(esmRes.isAmbiguous, false);

  // Dynamic custom category preserved
  const customRes = normalizeCategoryKey('SPECIAL_RESERVATION_XYZ');
  assert.equal(customRes.category, 'SPECIAL_RESERVATION_XYZ');
  assert.equal(customRes.isStandard, false);
  assert.equal(customRes.isAmbiguous, false);

  // Empty category is flagged ambiguous
  const emptyRes = normalizeCategoryKey('');
  assert.equal(emptyRes.isAmbiguous, true);
});

test('6. validateAndSanitizeCutoffRecords validates years and numeric scores', () => {
  const records = [
    { year: 2024, category: 'UR', cutoff_value: '74.25', discipline: 'Civil', zone: 'Chandigarh' },
    { year: 2024, category: 'OBC', cutoff_value: 69.5, discipline: 'Civil', zone: 'Chandigarh' },
  ];

  const result = validateAndSanitizeCutoffRecords(records);
  assert.equal(result.valid, true);
  assert.equal(result.errors.length, 0);
  assert.equal(result.sanitizedRecords.length, 2);
  assert.equal(result.sanitizedRecords[0].cutoff_value, 74.25);
  assert.equal(result.sanitizedRecords[0].category, 'UR');
});

test('7. validateAndSanitizeCutoffRecords rejects invalid years and negative scores', () => {
  const invalidRecords = [
    { year: 1850, category: 'UR', cutoff_value: 70 }, // Year too old
    { year: 2024, category: 'OBC', cutoff_value: -15 }, // Negative score
    { year: 2024, category: 'SC', cutoff_value: 'not-a-number' }, // NaN
  ];

  const result = validateAndSanitizeCutoffRecords(invalidRecords);
  assert.equal(result.valid, false);
  assert.equal(result.errors.length, 3);
  assert.equal(result.sanitizedRecords.length, 0);
});

test('8. getCutoffSourceLabel enforces official labeling only when dataset.is_verified === true', () => {
  const verifiedDataset = { is_verified: true, source_name: 'Official Gazette' };
  const verifiedLabels = getCutoffSourceLabel(verifiedDataset);
  assert.equal(verifiedLabels.isOfficial, true);
  assert.equal(verifiedLabels.buttonLabel, 'View Original Cutoff Table');
  assert.equal(verifiedLabels.badgeLabel, 'Verified Official Source');

  const unverifiedDataset = { is_verified: false, source_name: 'Online Forum' };
  const unverifiedLabels = getCutoffSourceLabel(unverifiedDataset);
  assert.equal(unverifiedLabels.isOfficial, false);
  assert.equal(unverifiedLabels.buttonLabel, 'View Source Table');
  assert.notEqual(unverifiedLabels.buttonLabel.includes('Original Cutoff Table'), true);
  assert.equal(unverifiedLabels.badgeLabel, 'Historical Archive');
});

test('9. detectCutoffDuplicates accurately detects matching year/stage/zone/discipline/category records', () => {
  const existing = [
    { year: 2024, stage: 'CBT-1', zone: 'Mumbai', discipline: 'Civil', category: 'UR', cutoff_value: 71.5 },
    { year: 2024, stage: 'CBT-1', zone: 'Mumbai', discipline: 'Civil', category: 'OBC', cutoff_value: 67.0 },
  ];

  const incoming = [
    { year: 2024, stage: 'CBT-1', zone: 'Mumbai', discipline: 'Civil', category: 'UR', cutoff_value: 72.0 }, // Duplicate!
    { year: 2024, stage: 'CBT-1', zone: 'Mumbai', discipline: 'Civil', category: 'SC', cutoff_value: 61.5 }, // New!
  ];

  const dupResult = detectCutoffDuplicates(existing, incoming);
  assert.equal(dupResult.hasDuplicates, true);
  assert.equal(dupResult.duplicateCount, 1);
  assert.equal(dupResult.conflicts.length, 1);
  assert.equal(dupResult.conflicts[0].existing.cutoff_value, 71.5);
  assert.equal(dupResult.conflicts[0].incoming.cutoff_value, 72.0);
  assert.equal(dupResult.nonDuplicates.length, 1);
  assert.equal(dupResult.nonDuplicates[0].category, 'SC');
});

test('10. mergeCutoffRecords with replace strategy updates collided records with new values', () => {
  const existing = [
    { year: 2024, stage: 'CBT-1', zone: 'Mumbai', discipline: 'Civil', category: 'UR', cutoff_value: 71.5 },
    { year: 2024, stage: 'CBT-1', zone: 'Mumbai', discipline: 'Civil', category: 'OBC', cutoff_value: 67.0 },
  ];

  const incoming = [
    { year: 2024, stage: 'CBT-1', zone: 'Mumbai', discipline: 'Civil', category: 'UR', cutoff_value: 72.0 },
    { year: 2024, stage: 'CBT-1', zone: 'Mumbai', discipline: 'Civil', category: 'SC', cutoff_value: 61.5 },
  ];

  const merged = mergeCutoffRecords(existing, incoming, 'replace');
  assert.equal(merged.length, 3);
  
  const urRec = merged.find((r) => r.category === 'UR');
  assert.equal(urRec?.cutoff_value, 72.0); // Replaced!

  const obcRec = merged.find((r) => r.category === 'OBC');
  assert.equal(obcRec?.cutoff_value, 67.0); // Preserved!

  const scRec = merged.find((r) => r.category === 'SC');
  assert.equal(scRec?.cutoff_value, 61.5); // Appended!
});

test('11. mergeCutoffRecords with keep_existing strategy preserves original records on collision', () => {
  const existing = [
    { year: 2024, stage: 'CBT-1', zone: 'Mumbai', discipline: 'Civil', category: 'UR', cutoff_value: 71.5 },
    { year: 2024, stage: 'CBT-1', zone: 'Mumbai', discipline: 'Civil', category: 'OBC', cutoff_value: 67.0 },
  ];

  const incoming = [
    { year: 2024, stage: 'CBT-1', zone: 'Mumbai', discipline: 'Civil', category: 'UR', cutoff_value: 72.0 },
    { year: 2024, stage: 'CBT-1', zone: 'Mumbai', discipline: 'Civil', category: 'SC', cutoff_value: 61.5 },
  ];

  const merged = mergeCutoffRecords(existing, incoming, 'keep_existing');
  assert.equal(merged.length, 3);

  const urRec = merged.find((r) => r.category === 'UR');
  assert.equal(urRec?.cutoff_value, 71.5); // Kept existing!

  const scRec = merged.find((r) => r.category === 'SC');
  assert.equal(scRec?.cutoff_value, 61.5); // Appended new non-duplicate!
});

test('12. convertAiRecordsToReviewRows groups flat scores into matrix rows with review flags', () => {
  const aiRecords = [
    { year: 2024, zone: 'Mumbai', discipline: 'Civil', category: 'UR', cutoff_value: 74.5, confidence: 'high' },
    { year: 2024, zone: 'Mumbai', discipline: 'Civil', category: 'OBC', cutoff_value: 69.2, confidence: 'high' },
    { year: 2024, zone: 'Mumbai', discipline: 'Civil', category: 'EWS', cutoff_value: 66.0, confidence: 'low', needs_review: true, review_reason: 'Low contrast watermark' },
  ];

  const reviewRows = convertAiRecordsToReviewRows(aiRecords);
  assert.equal(reviewRows.length, 1);
  assert.equal(reviewRows[0].year, 2024);
  assert.equal(reviewRows[0].zone, 'Mumbai');
  assert.equal(reviewRows[0].discipline, 'Civil');
  assert.equal(reviewRows[0].UR, '74.5');
  assert.equal(reviewRows[0].OBC, '69.2');
  assert.equal(reviewRows[0].EWS, '66');
  assert.equal(reviewRows[0].needs_review, true);
  assert.equal(reviewRows[0].cell_flags?.EWS?.needs_review, true);
  assert.match(reviewRows[0].cell_flags?.EWS?.reason || '', /Low contrast watermark/);
});

test('13. convertReviewRowsToCandidateRecords converts matrix rows back into candidate records', () => {
  const reviewRows = [
    {
      id: 'row-1',
      year: 2024,
      zone: 'Chandigarh',
      discipline: 'Mechanical',
      UR: '78.50',
      OBC: '73.25',
      EWS: '',
      SC: '65.00',
      ST: '',
      confidence: 'high',
      needs_review: false,
    },
  ];

  const candidates = convertReviewRowsToCandidateRecords(reviewRows, 'CBT-2', 100, 'normalized');
  assert.equal(candidates.length, 3); // UR, OBC, SC (empty EWS/ST skipped)
  assert.equal(candidates[0].year, 2024);
  assert.equal(candidates[0].stage, 'CBT-2');
  assert.equal(candidates[0].max_marks, 100);
  assert.equal(candidates[0].cutoff_type, 'normalized');
  assert.equal(candidates[0].category, 'UR');
  assert.equal(candidates[0].cutoff_value, 78.50);
});

test('14. parseAiJsonResponse parses markdown-wrapped JSON, normalizes aliases, and flags uncertainty', () => {
  const mockAiOutput = `
\`\`\`json
{
  "raw_title": "RRB CEN 03/2024 Cutoff Table",
  "detected_year": 2024,
  "detected_stage": "CBT-1",
  "records": [
    {
      "year": 2024,
      "zone": "RRB Mumbai",
      "discipline": "Junior Engineer Civil",
      "category": "GEN",
      "cutoff_value": 74.85,
      "confidence": "high",
      "needs_review": false
    },
    {
      "year": 2024,
      "zone": "RRB Mumbai",
      "discipline": "Junior Engineer Civil",
      "category": "OBC-NCL",
      "cutoff_value": 69.10,
      "confidence": "high",
      "needs_review": false
    },
    {
      "year": 2024,
      "zone": "RRB Mumbai",
      "discipline": "Junior Engineer Civil",
      "category": "ST",
      "cutoff_value": 54.30,
      "confidence": "low",
      "needs_review": true,
      "review_reason": "Digit 5 partially obscured by stamp"
    },
    {
      "year": 2024,
      "zone": "RRB Mumbai",
      "discipline": "Junior Engineer Civil",
      "category": "PWD",
      "cutoff_value": -99,
      "confidence": "low"
    }
  ]
}
\`\`\`
  `;

  const parsed = parseAiJsonResponse(mockAiOutput, 'mock');
  assert.equal(parsed.success, true);
  assert.equal(parsed.detected_year, 2024);
  assert.equal(parsed.detected_stage, 'CBT-1');
  
  // Negative score (-99) must be filtered out
  assert.equal(parsed.records.length, 3);

  // Category normalization checks
  assert.equal(parsed.records[0].category, 'UR'); // GEN -> UR
  assert.equal(parsed.records[0].cutoff_value, 74.85);
  assert.equal(parsed.records[0].needs_review, false);

  assert.equal(parsed.records[1].category, 'OBC'); // OBC-NCL -> OBC
  assert.equal(parsed.records[1].cutoff_value, 69.10);

  assert.equal(parsed.records[2].category, 'ST');
  assert.equal(parsed.records[2].needs_review, true);
  assert.match(parsed.records[2].review_reason || '', /partially obscured/);

  // Confidence summary
  assert.equal(parsed.confidence_summary.total_records, 3);
  assert.equal(parsed.confidence_summary.high_confidence, 2);
  assert.equal(parsed.confidence_summary.needs_review_count, 1);
});

test('15. parseAiJsonResponse returns graceful error on malformed JSON without crashing', () => {
  const brokenJson = 'This is not JSON at all, model failed.';
  const result = parseAiJsonResponse(brokenJson, 'mock');
  assert.equal(result.success, false);
  assert.equal(result.error, 'INVALID_AI_JSON');
  assert.equal(result.records.length, 0);
  assert.equal(result.confidence_summary.total_records, 0);
});

