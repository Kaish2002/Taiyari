// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isPdfPathOf, newPdfPath, paperPdfKinds, pickPaperView } from '../paperPdfs.ts';

test('PAPER-PDF-1: a paper offers exactly the PDFs it has', () => {
  assert.deepEqual(paperPdfKinds({ question_pdf_path: 'a.pdf', pdf_storage_path: 'b.pdf' }), ['paper', 'solved']);
  assert.deepEqual(paperPdfKinds({ question_pdf_path: 'a.pdf', question_pdf_path_hi: 'h.pdf' }), ['paper', 'paper_hi']);
  assert.deepEqual(paperPdfKinds({ question_pdf_path: null, pdf_storage_path: '' }), []);
});

test('PAPER-PDF-2: opens what the link asks for, or the best thing there is', () => {
  assert.equal(pickPaperView('solved', ['paper', 'solved'], true), 'solved');
  assert.equal(pickPaperView('solved', ['paper'], false), 'paper');
  assert.equal(pickPaperView(undefined, ['paper', 'solved'], false), 'paper');
  assert.equal(pickPaperView('nonsense', ['paper'], true), 'questions');
  assert.equal(pickPaperView('questions', [], false), null);
});

test('PAPER-PDF-3: only a file uploaded for this paper and slot can be attached', () => {
  const id = '11111111-1111-4111-8111-111111111111';
  const path = newPdfPath(id, 'paper', 'abc-1');
  assert.equal(isPdfPathOf(path, id, 'paper'), true);
  assert.equal(isPdfPathOf(path, id, 'solved'), false);
  assert.equal(isPdfPathOf(newPdfPath(id, 'paper_hi', 'abc-1'), id, 'paper_hi'), true);
  assert.equal(isPdfPathOf(newPdfPath(id, 'paper_hi', 'abc-1'), id, 'paper'), false);
  assert.equal(isPdfPathOf(`pyq-papers/${id}/paper-../../other.pdf`, id, 'paper'), false);
  assert.equal(isPdfPathOf('exam-pdfs/x.pdf', id, 'paper'), false);
});

test('PAPER-PDF-4: a read-only paper gives no download, and drafts give nothing', () => {
  const route = fs.readFileSync('app/api/pyq/download/[paperId]/route.ts', 'utf8');
  assert.match(route, /!isView && !paper\.allow_download/);
  // Only the reader's JSON request counts as reading; a plain link with view=1 is still a download
  assert.match(route, /isView = Boolean\(wantsJson\) &&/);
  assert.match(route, /\.eq\('status', 'published'\)/);
});

test('PAPER-PDF-5: rows of questions are only counted with the server rights', () => {
  // Visitors and signed-in admins hold column grants on questions; counting its rows fails for them
  const files = ['app', 'components', 'lib'].flatMap((d) => fs.readdirSync(d, { recursive: true }).map((f) => `${d}/${f}`)).filter((f) => /\.tsx?$/.test(f) && !f.includes('__tests__'));
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    if (/(^|[\s,:'"`])questions\(count\)/.test(src)) assert.ok(/getPyqServerSupabase|server-only/.test(src), `${f} counts questions without the server rights`);
  }
});
