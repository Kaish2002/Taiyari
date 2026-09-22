// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseAiJsonResponse,
  validateCutoffImageFile,
  validateImageBufferMagicBytes,
  convertAiRecordsToReviewRows,
  convertReviewRowsToCandidateRecords,
  validateAndSanitizeCutoffRecords,
  detectCutoffDuplicates,
  mergeCutoffRecords,
  type ExtractedCutoffEntry,
} from '../../cutoffs/cutoffImportPipeline.ts';
import { extractCutoffsFromImage } from '../../cutoffs/cutoffAiExtractor.ts';

// Helper to create synthetic 1x1 test image buffers with valid magic bytes
function createSampleImageBuffer(type: 'jpeg' | 'png' | 'webp'): Buffer {
  if (type === 'jpeg') {
    return Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01]);
  }
  if (type === 'png') {
    return Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D]);
  }
  // webp: RIFF....WEBP
  return Buffer.from([
    0x52, 0x49, 0x46, 0x46,
    0x20, 0x00, 0x00, 0x00,
    0x57, 0x45, 0x42, 0x50,
    0x56, 0x50, 0x38, 0x20
  ]);
}

test('1. Valid cutoff table image -> structured records via parseAiJsonResponse', () => {
  const jsonOutput = JSON.stringify({
    raw_title: 'SSC CPO Official Cutoff Notification 2024',
    detected_year: 2024,
    detected_stage: 'Paper-1',
    entries: [
      {
        year: 2024,
        zone: 'Delhi Police',
        discipline: 'Sub-Inspector (Executive)',
        category: 'UR',
        cutoffValue: 76.34,
      },
      {
        year: 2024,
        zone: 'Delhi Police',
        discipline: 'Sub-Inspector (Executive)',
        category: 'OBC',
        cutoffValue: 71.50,
      },
    ],
    warnings: [],
  });

  const res = parseAiJsonResponse(jsonOutput, 'mock');
  assert.equal(res.success, true);
  assert.equal(res.entries.length, 2);
  assert.equal(res.entries[0].year, 2024);
  assert.equal(res.entries[0].zone, 'Delhi Police');
  assert.equal(res.entries[0].discipline, 'Sub-Inspector (Executive)');
  assert.equal(res.entries[0].category, 'UR');
  assert.equal(res.entries[0].cutoffValue, 76.34);
});

test('2. Screenshot of cutoff table with header metadata -> structured records', () => {
  const screenshotJson = JSON.stringify({
    raw_title: 'Notice No. 12/2024 - Official Cut-off Marks for CBT',
    detected_year: 2024,
    detected_stage: 'CBT Stage 1',
    entries: [
      {
        year: 2024,
        zone: 'Northern Railway',
        discipline: 'Track Maintainer Grade IV',
        category: 'UR',
        cutoffValue: 68.22,
        confidence: 'high',
      },
      {
        year: 2024,
        zone: 'Northern Railway',
        discipline: 'Track Maintainer Grade IV',
        category: 'SC',
        cutoffValue: 54.10,
        confidence: 'high',
      },
    ],
    warnings: [],
  });

  const res = parseAiJsonResponse(screenshotJson, 'gemini');
  assert.equal(res.success, true);
  assert.equal(res.detected_year, 2024);
  assert.equal(res.detected_stage, 'CBT Stage 1');
  assert.equal(res.entries.length, 2);
  assert.equal(res.entries[1].category, 'SC');
  assert.equal(res.entries[1].cutoffValue, 54.10);
});

test('3. Small/low-resolution table flags uncertain rows with review warnings', () => {
  const lowResJson = JSON.stringify({
    raw_title: 'Scanned Gazette Cutoff Table',
    detected_year: 2023,
    entries: [
      {
        year: 2023,
        zone: 'Kolkata',
        discipline: 'Clerk Grade II',
        category: 'UR',
        cutoffValue: 81.50,
        confidence: 'high',
        needs_review: false,
      },
      {
        year: 2023,
        zone: 'Kolkata',
        discipline: 'Clerk Grade II',
        category: 'ST',
        cutoffValue: 47.30,
        confidence: 'low',
        needs_review: true,
        review_reason: 'Low contrast digit 7 in scanned image cell',
      },
    ],
    warnings: ['Low resolution scan: cell ST was difficult to read.'],
  });

  const res = parseAiJsonResponse(lowResJson, 'gemini');
  assert.equal(res.success, true);
  assert.equal(res.entries.length, 2);
  assert.equal(res.confidence_summary.needs_review_count, 1);
  assert.equal(res.entries[1].needs_review, true);
  assert.match(res.entries[1].review_reason || '', /Low contrast/);
});

test('4. Multiple zones preserved separately without row merging', () => {
  const multiZoneJson = JSON.stringify({
    entries: [
      { year: 2024, zone: 'Mumbai', discipline: 'ALP', category: 'UR', cutoffValue: 65.80 },
      { year: 2024, zone: 'Kolkata', discipline: 'ALP', category: 'UR', cutoffValue: 61.25 },
      { year: 2024, zone: 'Chandigarh', discipline: 'ALP', category: 'UR', cutoffValue: 70.15 },
      { year: 2024, zone: 'Patna', discipline: 'ALP', category: 'UR', cutoffValue: 67.90 },
    ],
  });

  const res = parseAiJsonResponse(multiZoneJson, 'mock');
  assert.equal(res.success, true);
  assert.equal(res.entries.length, 4);
  const zones = res.entries.map((e) => e.zone);
  assert.deepEqual(zones, ['Mumbai', 'Kolkata', 'Chandigarh', 'Patna']);
});

test('5. Multiple disciplines/posts preserved separately', () => {
  const multiDiscJson = JSON.stringify({
    entries: [
      { year: 2024, zone: 'All India', discipline: 'Civil Engineering', category: 'UR', cutoffValue: 128.5 },
      { year: 2024, zone: 'All India', discipline: 'Electrical Engineering', category: 'UR', cutoffValue: 134.2 },
      { year: 2024, zone: 'All India', discipline: 'Mechanical Engineering', category: 'UR', cutoffValue: 131.8 },
    ],
  });

  const res = parseAiJsonResponse(multiDiscJson, 'mock');
  assert.equal(res.success, true);
  assert.equal(res.entries.length, 3);
  assert.equal(res.entries[0].discipline, 'Civil Engineering');
  assert.equal(res.entries[1].discipline, 'Electrical Engineering');
  assert.equal(res.entries[2].discipline, 'Mechanical Engineering');
});

test('6. Standard categories (UR, OBC, EWS, SC, ST) mapped and aliases normalized', () => {
  const catJson = JSON.stringify({
    entries: [
      { year: 2024, zone: 'Central', discipline: 'General', category: 'GEN', cutoffValue: 75.0 },
      { year: 2024, zone: 'Central', discipline: 'General', category: 'OBC-NCL', cutoffValue: 70.5 },
      { year: 2024, zone: 'Central', discipline: 'General', category: 'EWS', cutoffValue: 68.0 },
      { year: 2024, zone: 'Central', discipline: 'General', category: 'SCHEDULED CASTE', cutoffValue: 62.0 },
      { year: 2024, zone: 'Central', discipline: 'General', category: 'ST', cutoffValue: 56.5 },
    ],
  });

  const res = parseAiJsonResponse(catJson, 'mock');
  assert.equal(res.success, true);
  assert.equal(res.entries[0].category, 'UR');
  assert.equal(res.entries[1].category, 'OBC');
  assert.equal(res.entries[2].category, 'EWS');
  assert.equal(res.entries[3].category, 'SC');
  assert.equal(res.entries[4].category, 'ST');
});

test('7. Decimal cutoff values parsed accurately preserving full precision', () => {
  const decimalJson = JSON.stringify({
    entries: [
      { year: 2024, zone: 'Zone A', discipline: 'Post 1', category: 'UR', cutoffValue: 76.3456 },
      { year: 2024, zone: 'Zone A', discipline: 'Post 1', category: 'OBC', cutoffValue: 71.5 },
      { year: 2024, zone: 'Zone A', discipline: 'Post 1', category: 'SC', cutoffValue: '62.80' },
    ],
  });

  const res = parseAiJsonResponse(decimalJson, 'mock');
  assert.equal(res.success, true);
  assert.equal(res.entries[0].cutoffValue, 76.3456);
  assert.equal(res.entries[1].cutoffValue, 71.5);
  assert.equal(res.entries[2].cutoffValue, 62.80);
});

test('8. Missing/unreadable cutoff values are skipped without hallucination', () => {
  const missingValJson = JSON.stringify({
    entries: [
      { year: 2024, zone: 'Zone 1', discipline: 'Post A', category: 'UR', cutoffValue: 80.0 },
      { year: 2024, zone: 'Zone 1', discipline: 'Post A', category: 'OBC', cutoffValue: null },
      { year: 2024, zone: 'Zone 1', discipline: 'Post A', category: 'SC', cutoffValue: 'NA' },
      { year: 2024, zone: 'Zone 1', discipline: 'Post A', category: 'ST', cutoffValue: 60.0 },
    ],
  });

  const res = parseAiJsonResponse(missingValJson, 'mock');
  assert.equal(res.success, true);
  assert.equal(res.entries.length, 2);
  assert.equal(res.entries[0].category, 'UR');
  assert.equal(res.entries[1].category, 'ST');
  assert.match(res.warnings.join(' '), /Missing cutoff value/i);
});

test('9. Invalid AI JSON returns INVALID_AI_JSON error', () => {
  const brokenJson = '{"entries": [ { "year": 2024, "zone": "incomplete...';
  const res = parseAiJsonResponse(brokenJson, 'gemini');
  assert.equal(res.success, false);
  assert.equal(res.error, 'INVALID_AI_JSON');
  assert.match(res.details || '', /invalid JSON/i);
  assert.equal(res.entries.length, 0);
});

test('10. AI response wrapped in markdown code fences unwraps cleanly', () => {
  const fenced = `\`\`\`json
  {
    "entries": [
      { "year": 2024, "zone": "HQ", "discipline": "Admin", "category": "UR", "cutoffValue": 88.50 }
    ],
    "warnings": []
  }
\`\`\``;

  const res = parseAiJsonResponse(fenced, 'gemini');
  assert.equal(res.success, true);
  assert.equal(res.entries.length, 1);
  assert.equal(res.entries[0].cutoffValue, 88.50);
});

test('11. Empty AI response returns EMPTY_EXTRACTION error', () => {
  const emptyRes = parseAiJsonResponse('', 'gemini');
  assert.equal(emptyRes.success, false);
  assert.equal(emptyRes.error, 'EMPTY_EXTRACTION');
  assert.equal(emptyRes.entries.length, 0);

  const emptyEntriesRes = parseAiJsonResponse('{"entries": []}', 'gemini');
  assert.equal(emptyEntriesRes.success, false);
  assert.equal(emptyEntriesRes.error, 'EMPTY_EXTRACTION');
});

test('12. API upload failure: empty buffer or missing payload rejected', async () => {
  const res = await extractCutoffsFromImage({});
  assert.equal(res.success, false);
  assert.equal(res.error, 'UPLOAD_FAILED');
  assert.match(res.message || '', /No image data was received/i);
});

test('13. Schema validation failure: invalid years and negative scores rejected', () => {
  const invalidJson = JSON.stringify({
    entries: [
      { year: 1800, zone: 'Invalid Year Zone', discipline: 'Post', category: 'UR', cutoffValue: 70.0 },
      { year: 2024, zone: 'Negative Score Zone', discipline: 'Post', category: 'UR', cutoffValue: -50.0 },
    ],
  });

  const res = parseAiJsonResponse(invalidJson, 'mock');
  assert.equal(res.success, false);
  assert.equal(res.error, 'SCHEMA_VALIDATION_FAILED');
  assert.equal(res.entries.length, 0);
});

test('14. Duplicate records: detects duplicate combinations of year+zone+discipline+category', () => {
  const dupJson = JSON.stringify({
    entries: [
      { year: 2024, zone: 'Delhi Police', discipline: 'SI Ex', category: 'UR', cutoffValue: 76.34 },
      { year: 2024, zone: 'Delhi Police', discipline: 'SI Ex', category: 'UR', cutoffValue: 76.34 },
      { year: 2024, zone: 'Delhi Police', discipline: 'SI Ex', category: 'OBC', cutoffValue: 71.50 },
    ],
  });

  const res = parseAiJsonResponse(dupJson, 'mock');
  assert.equal(res.success, true);
  // Duplicate UR row should be preserved only once
  assert.equal(res.entries.length, 2);
  assert.match(res.warnings.join(' '), /Duplicate entry detected/i);
});

test('15. Large extraction returns 10+ rows correctly', () => {
  const categories = ['UR', 'OBC', 'EWS', 'SC', 'ST'];
  const zones = ['Ahmedabad', 'Ajmer', 'Bengaluru', 'Bhopal'];
  const entries = [];

  zones.forEach((z) => {
    categories.forEach((cat, idx) => {
      entries.push({
        year: 2024,
        zone: z,
        discipline: 'Junior Engineer',
        category: cat,
        cutoffValue: 80 - idx * 5,
      });
    });
  });

  assert.equal(entries.length, 20);
  const largeJson = JSON.stringify({ entries, warnings: [] });
  const res = parseAiJsonResponse(largeJson, 'mock');
  assert.equal(res.success, true);
  assert.equal(res.entries.length, 20);
  assert.equal(res.confidence_summary.total_records, 20);
});

test('16. Frontend flow simulation: upload image -> extraction -> Recorded Cutoff Values (N Entries)', () => {
  // Step A: Client selects image and sends base64 to extraction
  const sampleJpeg = createSampleImageBuffer('jpeg');
  const magicResult = validateImageBufferMagicBytes(sampleJpeg);
  assert.equal(magicResult.valid, true);
  assert.equal(magicResult.detectedMime, 'image/jpeg');

  // Step B: Mock response with canonical SSC CPO entries
  const extractionJson = JSON.stringify({
    raw_title: 'SSC CPO 2024 Cutoff',
    detected_year: 2024,
    detected_stage: 'Paper-1',
    entries: [
      { year: 2024, zone: 'Delhi Police', discipline: 'SI', category: 'UR', cutoffValue: 76.34 },
      { year: 2024, zone: 'Delhi Police', discipline: 'SI', category: 'OBC', cutoffValue: 71.50 },
      { year: 2024, zone: 'Delhi Police', discipline: 'SI', category: 'EWS', cutoffValue: 69.25 },
      { year: 2024, zone: 'Delhi Police', discipline: 'SI', category: 'SC', cutoffValue: 62.80 },
      { year: 2024, zone: 'Delhi Police', discipline: 'SI', category: 'ST', cutoffValue: 58.40 },
    ],
    warnings: [],
  });

  const parsed = parseAiJsonResponse(extractionJson, 'mock');
  assert.equal(parsed.success, true);
  assert.equal(parsed.entries.length, 5);

  // Step C: Client validates and sanitizes candidate records
  const candidates = parsed.entries.map((e) => ({
    year: e.year,
    stage: 'Paper-1',
    zone: e.zone,
    discipline: e.discipline,
    category: e.category,
    cutoff_value: e.cutoffValue,
  }));

  const validation = validateAndSanitizeCutoffRecords(candidates);
  assert.equal(validation.valid, true);
  assert.equal(validation.sanitizedRecords.length, 5);

  // Step D: Dataset records populate directly (UI changes from 0 to 5 entries)
  const initialDataset = { records: [], available_disciplines: [], available_zones: [] };
  assert.equal(initialDataset.records.length, 0); // Originally "Recorded Cutoff Values (0 Entries)"

  const merged = mergeCutoffRecords(initialDataset.records, validation.sanitizedRecords, 'replace');
  const updatedDataset = {
    ...initialDataset,
    records: merged,
    available_disciplines: Array.from(new Set(merged.map((r) => r.discipline).filter(Boolean))),
    available_zones: Array.from(new Set(merged.map((r) => r.zone).filter(Boolean))),
  };

  // Step E: Verify updated entries
  assert.equal(updatedDataset.records.length, 5); // Now "Recorded Cutoff Values (5 Entries)"
  assert.deepEqual(updatedDataset.available_zones, ['Delhi Police']);
  assert.deepEqual(updatedDataset.available_disciplines, ['SI']);
  assert.equal(updatedDataset.records[0].cutoff_value, 76.34);
});
