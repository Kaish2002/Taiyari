// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (p: string) => fs.readFileSync(path.resolve(root, p), 'utf8');

function walk(dir: string, out: string[] = []) {
  for (const entry of fs.readdirSync(path.resolve(root, dir), { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '__tests__' || entry.name.startsWith('.')) continue;
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(rel, out);
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(rel);
  }
  return out;
}

test('FOLLOWUP-1: primary super admin email never reaches client code', () => {
  const files = [...walk('app'), ...walk('components'), ...walk('lib')];
  const offenders: string[] = [];
  for (const f of files) {
    const src = read(f);
    const isClient = /^\s*['"]use client['"]/m.test(src) || f === path.join('lib', 'admin', 'rbac.ts');
    if (!isClient) continue;
    if (src.includes('kaishmd2002@gmail.com') || src.includes('primarySuperAdmin')) offenders.push(f);
  }
  assert.deepEqual(offenders, []);
});

test('FOLLOWUP-2: clear-bank archives questions with student history instead of deleting it', () => {
  const sql = read('supabase/migrations/20261216000003_clear_bank_preserve_student_history.sql');
  assert.match(sql, /SET status = 'archived'/);
  assert.match(sql, /'archived_questions'/);
  for (const table of ['test_answers', 'question_attempts', 'user_question_revision']) {
    assert.ok(!new RegExp(`DELETE FROM public\\.${table}`).test(sql), `must not delete ${table}`);
  }
  assert.ok(!/DELETE FROM public\.bookmarks/.test(sql), 'must not delete bookmarks');
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.admin_clear_all_questions\(\) TO service_role/);
});

test('FOLLOWUP-3: super admin approval uses the durable rate limiter', () => {
  const route = read('app/api/admin/users/approve/route.ts');
  assert.match(route, /checkRateLimitDurable/);
  assert.ok(!/from '@\/lib\/security\/rateLimit'/.test(route));
  const sql = read('supabase/migrations/20261216000004_durable_rate_limits.sql');
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /REVOKE ALL ON public\.security_rate_limits FROM PUBLIC, anon, authenticated/);
});
