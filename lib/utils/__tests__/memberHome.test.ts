// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const read = (p: string) => fs.readFileSync(path.resolve(process.cwd(), p), 'utf8');

test('MEMBER-HOME-1: signed-in homepage uses MemberHome, not the dark carousel as the hero', () => {
  const src = read('components/home/HomeClient.tsx');
  assert.match(src, /<MemberHome[\s\S]*notificationSlot=\{<LiveNotificationStrip \/>\}/);
  assert.doesNotMatch(src, /DesktopPreparationDashboard|MobilePreparationLauncher/);
  // Signed-in users get the MemberSpotlight banner, not the CMS carousel.
  const memberBlock = src.slice(src.indexOf('<MemberHome'), src.indexOf('/>', src.indexOf('<MemberHome')));
  assert.doesNotMatch(memberBlock, /featuredSlot|heroCarousel/);
  assert.match(read('components/home/member/MemberHome.tsx'), /<MemberSpotlight/);
});

test('MEMBER-HOME-2: a user with a target exam never gets the generic SSC subject list', () => {
  const src = read('components/home/HomeClient.tsx');
  assert.match(src, /if \(hasTargetExam && primaryTargetExam\) \{\s*const targetSections/);
});

test('MEMBER-HOME-3: member links point at routes that exist', () => {
  const src = read('components/home/member/MemberHome.tsx');
  assert.doesNotMatch(src, /\/exams\/\$\{examSlug\}\/(mock-tests|pyqs)\b/);
  assert.ok(fs.existsSync('app/exams/[slug]/pyq/page.tsx'));
  assert.ok(fs.existsSync('app/mock-tests/page.tsx'));
  assert.ok(fs.existsSync('app/pyqs/practice/page.tsx'));
});

test('MEMBER-HOME-4: practice answers are saved through record_practice_attempts, not direct inserts', () => {
  for (const f of ['components/practice/PracticeSession.tsx', 'components/current-affairs/CurrentAffairsQuizClient.tsx']) {
    const src = read(f);
    assert.doesNotMatch(src, /from\('question_attempts'\)\.insert/, f);
    assert.match(src, /recordPracticeAttempts\(/, f);
    // The streak only moves when something was actually saved.
    assert.match(src, /result && result\.saved > 0|result\.saved > 0 && !hasSaved/, f);
  }
  const sql = read('supabase/migrations/20261219000001_record_practice_attempts.sql');
  assert.match(sql, /current_user_profile_id\(\)/);
  assert.match(sql, /upper\(trim\(q\.correct_option\)\)/, 'graded on the server');
  assert.doesNotMatch(sql, /a->>'is_correct'/, 'never trusts is_correct from the browser');
});

test('MEMBER-HOME-5: headings use a short exam name', async () => {
  const { shortExamName } = await import('../personalization.ts');
  assert.equal(shortExamName({ name: 'CLAT UG (Common Law Admission Test)' }), 'CLAT UG');
  assert.equal(shortExamName({ name: 'Whatever', short_name: 'CLAT' }), 'CLAT');
  assert.equal(shortExamName({ name: 'SSC CGL' }), 'SSC CGL');
  assert.equal(shortExamName(null, 'your exam'), 'your exam');
});

test('MEMBER-HOME-6: recommendation never falls back to a hardcoded topic from another exam', () => {
  const src = read('app/api/user/dashboard-summary/route.ts');
  assert.doesNotMatch(src, /'Percentage, Profit & Loss'/);
  assert.match(src, /from\('exam_sections'\)[\s\S]*\.eq\('exam_id', targetExamId\)/);
  assert.match(src, /lastActiveDate\.slice\(0, 10\) === todayIST/);
});
