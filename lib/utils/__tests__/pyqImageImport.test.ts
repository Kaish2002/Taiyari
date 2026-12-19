// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  parseAndValidateBase64ImageDataUri,
  validateStructuredPyqImport,
} from '../../pyq/structuredImportValidator.ts';

// Valid 1x1 transparent PNG data URI
const SAMPLE_PNG_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

test('1. parseAndValidateBase64ImageDataUri decodes valid raster PNG base64 URI', () => {
  const result = parseAndValidateBase64ImageDataUri(SAMPLE_PNG_BASE64);
  assert.equal(result.mimeType, 'image/png');
  assert.equal(result.extension, 'png');
  assert.ok(result.buffer.length > 0);
});

test('2. parseAndValidateBase64ImageDataUri rejects SVG and non-raster data URIs', () => {
  assert.throws(
    () => parseAndValidateBase64ImageDataUri('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='),
    /Disallowed data URI MIME type/
  );
  assert.throws(
    () => parseAndValidateBase64ImageDataUri('data:text/plain;base64,aGVsbG8='),
    /Disallowed data URI MIME type/
  );
  assert.throws(
    () => parseAndValidateBase64ImageDataUri('not-a-data-uri'),
    /Malformed base64/
  );
});

test('3. validateStructuredPyqImport accepts embedded Base64 data URIs in plain JSON for question, options, and explanation', () => {
  const payload = {
    paper: { exam: 'SSC', year: 2024, tier: 'Tier 1', shift: 'Shift 1' },
    questions: [
      {
        question_number: 72,
        question_text: 'Refer to the bar chart below.',
        question_image: SAMPLE_PNG_BASE64,
        options: [
          { label: 'A', text: '100', option_image: SAMPLE_PNG_BASE64 },
          { label: 'B', text: '200' },
          { label: 'C', text: '300' },
          { label: 'D', text: '400' },
        ],
        correct_answer: 'D',
        explanation: 'Calculated from graph.',
        explanation_image: SAMPLE_PNG_BASE64,
      },
    ],
  };

  const res = validateStructuredPyqImport(payload);
  assert.equal(res.summary.isValid, true);
  assert.equal(res.summary.errors.length, 0);
  assert.equal(res.summary.questionImagesCount, 1);
  assert.equal(res.summary.optionImagesCount, 1);
  assert.equal(res.summary.explanationImagesCount, 1);
  assert.equal(res.questions[0].question_image, SAMPLE_PNG_BASE64);
});

test('4. validateStructuredPyqImport emits a helpful warning when plain JSON uses local relative image paths without ZIP', () => {
  const payload = {
    questions: [
      {
        question_number: 72,
        question_text: 'Find average from bar graph.',
        question_image: 'images/q072.png',
        options: { A: '1', B: '2', C: '3', D: '4' },
        correct_answer: 'D',
      },
    ],
  };

  const res = validateStructuredPyqImport(payload);
  assert.equal(res.summary.isValid, true);
  assert.ok(
    res.summary.warnings.some((w) => w.includes('Question #72') && w.includes('images/q072.png')),
    'Should warn that local path has no binary attached yet'
  );
});

test('5. import-structured and upload-image routes use public-assets storage and verifyAdminRequest', () => {
  const importRoute = fs.readFileSync('app/api/admin/pyq/import-structured/route.ts', 'utf-8');
  const uploadRoute = fs.readFileSync('app/api/admin/pyq/upload-image/route.ts', 'utf-8');
  const modal = fs.readFileSync('components/admin/pyq/StructuredImportModal.tsx', 'utf-8');

  assert.ok(importRoute.includes("storageBucket = 'public-assets'"));
  assert.ok(importRoute.includes('getPublicUrl(targetPath)'));
  assert.ok(importRoute.includes('parseAndValidateBase64ImageDataUri'));
  assert.ok(importRoute.includes("formData.get('questions_json')"));
  assert.ok(uploadRoute.includes('verifyAdminRequest()'));
  assert.ok(uploadRoute.includes("from('public-assets')"));
  assert.ok(modal.includes('/api/admin/pyq/upload-image'));
  assert.ok(modal.includes('isUnresolvedLocalImagePath'));
});
