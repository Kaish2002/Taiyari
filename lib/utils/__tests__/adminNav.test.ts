// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { findActiveNavHref } from '../../admin/adminNavActive.ts';

const HREFS = [
  '/admin',
  '/admin/exams',
  '/admin/content/exams',
  '/admin/content/exams?tab=questions',
  '/admin/content/exams?tab=mocks',
  '/admin/content/exams?tab=pyqs',
  '/admin/content/review',
  '/admin/pyqs',
  '/admin/pyqs/manage',
];

test('ADMIN-NAV-1: hub tab links highlight their own tab, not the hub', () => {
  assert.equal(findActiveNavHref(HREFS, '/admin/content/exams', 'mocks'), '/admin/content/exams?tab=mocks');
  assert.equal(findActiveNavHref(HREFS, '/admin/content/exams', 'pyqs'), '/admin/content/exams?tab=pyqs');
  assert.equal(findActiveNavHref(HREFS, '/admin/content/exams', null), '/admin/content/exams');
  assert.equal(findActiveNavHref(HREFS, '/admin/content/review', null), '/admin/content/review');
});

test('ADMIN-NAV-2: longest path wins and /admin only matches itself', () => {
  assert.equal(findActiveNavHref(HREFS, '/admin/pyqs/manage', null), '/admin/pyqs/manage');
  assert.equal(findActiveNavHref(HREFS, '/admin/pyqs', null), '/admin/pyqs');
  assert.equal(findActiveNavHref(HREFS, '/admin', null), '/admin');
  assert.equal(findActiveNavHref(HREFS, '/admin/users', null), null);
  assert.equal(findActiveNavHref(HREFS, '/admin/examsx', null), null);
});

test('ADMIN-NAV-3: every sidebar link points at an existing admin page', () => {
  const src = fs.readFileSync('components/admin/AdminLayoutClient.tsx', 'utf8');
  const hrefs = [...src.matchAll(/href: '(\/admin[^'?]*)/g)].map((m) => m[1]);
  assert.ok(hrefs.length >= 20);
  for (const h of new Set(hrefs)) {
    assert.ok(fs.existsSync(`app${h}/page.tsx`), `missing page for ${h}`);
  }
});

test('ADMIN-NAV-4: content hub follows ?tab= changes from the sidebar', () => {
  const src = fs.readFileSync('components/admin/ExamContentHubClient.tsx', 'utf8');
  assert.match(src, /const tabParam = searchParams\.get\('tab'\);\s*useEffect\(/);
  assert.doesNotMatch(src, /Status: <span className="font-bold text-emerald-700">Active<\/span>/);
});
