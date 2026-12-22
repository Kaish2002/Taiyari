// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isBrokenStorageLink, isStudyFilePath, studyMaterialDownloadUrl, studyMaterialFileUrl } from '../fileLink.ts';

test('STUDY-FILE-1: uploads are saved as a link to the server, not to the private bucket', () => {
  assert.equal(studyMaterialFileUrl('geometry-notes'), '/api/study-materials/geometry-notes/file');
  assert.equal(studyMaterialDownloadUrl('/api/study-materials/a/file'), '/api/study-materials/a/file?download=1');
  assert.equal(studyMaterialDownloadUrl('https://example.org/a.pdf'), 'https://example.org/a.pdf');
  assert.equal(isBrokenStorageLink('https://x.supabase.co/storage/v1/object/public/documents/study-materials/a.pdf'), true);
});

test('STUDY-FILE-2: only study material files are ever signed', () => {
  assert.equal(isStudyFilePath('study-materials/1-a.pdf'), true);
  assert.equal(isStudyFilePath('pyq-papers/id/paper.pdf'), false);
  assert.equal(isStudyFilePath('study-materials/../pyq-papers/x.pdf'), false);
  assert.equal(isStudyFilePath(null), false);
});

test('STUDY-FILE-3: drafts need an admin, and the download switch is honoured', () => {
  const route = fs.readFileSync('app/api/study-materials/[slug]/file/route.ts', 'utf8');
  assert.match(route, /status !== 'published'/);
  assert.match(route, /verifyAdminRequest\(\{ permission: 'manage_content' \}\)/);
  assert.match(route, /download && !item\.is_downloadable/);
});

test('STUDY-FILE-4: a failed upload saves nothing, and there is no stand-in file', () => {
  const admin = fs.readFileSync('components/admin/AdminStudyMaterialClient.tsx', 'utf8');
  assert.doesNotMatch(admin, /dummy\.pdf|2500000|getPublicUrl/);
  assert.match(admin, /if \(uploadError\) throw/);
});
