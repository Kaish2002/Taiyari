// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { findActiveNavHref } from '../../admin/adminNavActive.ts';
import { ADMIN_MENU } from '../../admin/adminMenu.ts';
import { QUESTION_CHECKS, applyQuestionCheck, isQuestionCheck } from '../../admin/questionChecks.ts';

const HREFS = ADMIN_MENU.flatMap((g) => g.items.map((i) => i.href));

test('ADMIN-NAV-1: exactly one link is marked, the closest one', () => {
  assert.equal(findActiveNavHref(HREFS, '/admin/questions'), '/admin/questions');
  assert.equal(findActiveNavHref(HREFS, '/admin/questions/import'), '/admin/questions/import');
  assert.equal(findActiveNavHref(HREFS, '/admin/pyqs/process/1'), '/admin/pyqs');
  assert.equal(findActiveNavHref(HREFS, '/admin'), '/admin');
  assert.equal(findActiveNavHref(HREFS, '/admin/examsx'), null);
});

test('ADMIN-NAV-2: every menu link opens an existing page, once', () => {
  assert.equal(new Set(HREFS).size, HREFS.length);
  for (const h of HREFS) assert.ok(fs.existsSync(`app${h}/page.tsx`), `missing page for ${h}`);
});

test('ADMIN-NAV-3: every admin page is in the menu or reached from one', () => {
  const pages = fs.readdirSync('app/admin', { recursive: true }).filter((f) => String(f).endsWith('page.tsx')).map((f) => `/admin/${f}`.replace(/\/?page\.tsx$/, ''));
  // Old uploader, old hub address and the two-step sign-in
  const apart = ['/admin/ocr', '/admin/content/exams', '/admin/mfa-setup', '/admin/mfa-verify'];
  for (const p of pages) assert.ok(apart.includes(p) || findActiveNavHref(HREFS, p), `${p} is not under a menu link`);
});

test('ADMIN-NAV-4: only the dashboard is open to every admin', () => {
  for (const item of ADMIN_MENU.flatMap((g) => g.items)) {
    assert.ok(item.href === '/admin' || item.permission || item.superAdminOnly, `${item.name} has no permission`);
  }
});

test('ADMIN-CHECK-1: dashboard and question bank use the same rule for each list', () => {
  const calls = [];
  const query = Object.fromEntries(['eq', 'is', 'or', 'like'].map((m) => [m, (...args) => (calls.push([m, ...args]), query)]));
  QUESTION_CHECKS.forEach((c) => applyQuestionCheck(query, c.id));
  assert.equal(calls.length, QUESTION_CHECKS.length);
  assert.deepEqual(applyQuestionCheck(query, 'draft') && calls.at(-1), ['eq', 'status', 'draft']);
  assert.equal(isQuestionCheck('published'), false);
  for (const file of ['lib/admin/overview.ts', 'app/api/admin/questions/route.ts']) assert.match(fs.readFileSync(file, 'utf8'), /applyQuestionCheck\(/);
});
