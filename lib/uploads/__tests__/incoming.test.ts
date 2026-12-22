// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DIRECT_UPLOAD_OVER_BYTES, UPLOAD_PURPOSES, isIncomingPath, isUploadPurpose, newIncomingPath } from '../incoming.ts';

test('LARGE-UPLOAD-1: files near the 4.5 MB request limit go straight to storage', () => {
  assert.ok(DIRECT_UPLOAD_OVER_BYTES < 4.5 * 1024 * 1024);
});

test('LARGE-UPLOAD-2: a route reads only files uploaded for it', () => {
  const path = newIncomingPath('ocr', '0b7c9a52-1111-4222-8333-944444444444');
  assert.equal(isIncomingPath(path, 'ocr'), true);
  assert.equal(isIncomingPath(path, 'question-zip'), false);
  assert.equal(isIncomingPath('admin-incoming/ocr/../../pyq-papers/x', 'ocr'), false);
  assert.equal(isIncomingPath('pyq-papers/abc/paper.pdf', 'ocr'), false);
  assert.equal(isUploadPurpose('toString'), false);
});

test('LARGE-UPLOAD-3: the upload link needs the same permission as the route that reads the file', () => {
  const routes = {
    'live-form-document': 'app/api/admin/live-forms/documents/upload/route.ts',
    'question-zip': 'app/api/admin/questions/import/route.ts',
    'structured-import': 'app/api/admin/pyq/import-structured/route.ts',
    ocr: 'app/api/admin/ocr/extract/route.ts',
  };
  assert.deepEqual(Object.keys(routes).sort(), Object.keys(UPLOAD_PURPOSES).sort());
  for (const [purpose, file] of Object.entries(routes)) {
    const src = fs.readFileSync(file, 'utf8');
    const { permission } = UPLOAD_PURPOSES[purpose];
    assert.match(src, permission ? new RegExp(`permission: '${permission}'`) : /verifyAdminRequest\(\)/, file);
    assert.match(src, new RegExp(`readUploadedFile\\(formData, '${purpose}'\\)`), file);
    // The admin is checked before anything is read from storage
    assert.ok(src.indexOf('verifyAdminRequest(') < src.indexOf('readUploadedFile(formData'), file);
  }
});
