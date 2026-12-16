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

test('FOLLOWUP-4: browser code never selects hidden columns (admin_code / *) on questions or pyq_papers', () => {
  const files = [...walk('app'), ...walk('components'), ...walk('lib')];
  const offenders: string[] = [];
  for (const f of files) {
    const src = read(f);
    if (!(/^\s*['"]use client['"]/m.test(src) || src.includes("lib/supabase/client"))) continue;
    // Direct queries on the restricted tables
    const re = /\.from\('(questions|pyq_papers)'\)/g;
    let m;
    while ((m = re.exec(src))) {
      // The chain ends at the statement end or where the next query starts (Promise.all siblings).
      const rest = src.slice(m.index + m[0].length);
      const stops = [rest.indexOf(';'), rest.search(/\bsupabase\b|\.from\(/)].filter((i) => i >= 0);
      const chain = m[0] + rest.slice(0, stops.length ? Math.min(...stops) : undefined);
      for (const sel of chain.matchAll(/\.select\(\s*(?:'([^']*)'|`([^`]*)`)?\s*(,[^)]*)?\)/g)) {
        if ((sel[3] || '').includes('head: true')) continue;
        const cols = sel[1] ?? sel[2] ?? '*';
        const top = cols.replace(/\([^()]*\)/g, '');
        if (/(^|,)\s*\*/.test(top) || /\badmin_code\b/.test(cols)) {
          offenders.push(`${f}:${src.slice(0, m.index).split('\n').length}`);
        }
      }
    }
    // Embedded relations such as question:questions(*)
    if (/\bquestions\(\s*\*/.test(src) || /\bpyq_papers\(\s*\*/.test(src)) offenders.push(`${f} (embedded *)`);
  }
  assert.deepEqual(offenders, []);
  const sql = read('supabase/migrations/20261216000005_admin_column_access.sql');
  assert.match(sql, /GRANT SELECT \(job_id, is_archived, archived_at\) ON public\.pyq_papers/);
  assert.ok(!/GRANT SELECT \([^)]*admin_code/.test(sql), 'admin_code must stay hidden from students');
  assert.match(sql, /IF NOT public\.is_admin\(public\.current_user_profile_id\(\)\)/);
});

test('STUDENT-1: support tickets go through the rate-limited server route', () => {
  for (const f of ['components/support/SupportClient.tsx', 'components/live-forms/LiveFormsCatalogClient.tsx']) {
    const src = read(f);
    assert.ok(!src.includes("from('support_requests')"), `${f} must not insert support_requests directly`);
    assert.ok(src.includes("'/api/support'"), `${f} must post to /api/support`);
  }
  const route = read('app/api/support/route.ts');
  assert.match(route, /checkRateLimitDurable/);
  assert.match(route, /LIMITS\.message/);
  const sql = read('supabase/migrations/20261216000006_student_side_hardening.sql');
  assert.match(sql, /REVOKE EXECUTE ON FUNCTION public\.get_personalized_feed\(uuid, integer, uuid\) FROM anon/);
  assert.match(sql, /DROP POLICY IF EXISTS "support_insert"/);
});

test('STUDENT-2: pdf-preview is admin-only and 404s instead of crashing', () => {
  const src = read('app/pdf-preview/page.tsx');
  assert.match(src, /resolveServerAdminAuth/);
  assert.match(src, /isMfaVerified/);
  assert.match(src, /notFound\(\)/);
  assert.ok(!/258be8e8-86b9-45f6-899e-04a0652eee05/.test(src), 'no hard-coded default paper');
});

test('STUDENT-3: fallback profile never carries the Clerk ID as profiles.id', () => {
  const src = read('lib/context/AuthContext.tsx');
  assert.ok(!/baselineProfile: UserProfile = \{\s*id: cUser\.id/.test(src));
  assert.match(src, /baselineProfile: UserProfile = \{\s*id: ''/);
  assert.ok(!read('app/bookmarks/page.tsx').includes('profile?.id || user?.id'));
});

test('STUDENT-4: public exam pages are cacheable (no cookies/searchParams, ISR revalidate)', () => {
  for (const f of ['app/exams/[slug]/page.tsx', 'app/exams/[slug]/[subject]/page.tsx', 'app/exams/[slug]/[subject]/[topic]/page.tsx']) {
    const src = read(f);
    assert.match(src, /export const revalidate = \d+/, f);
    assert.ok(!src.includes('searchParams'), `${f} must not read searchParams on the server`);
    assert.ok(!src.includes("@/lib/supabase/server"), `${f} must not use the cookie-based client`);
  }
});
