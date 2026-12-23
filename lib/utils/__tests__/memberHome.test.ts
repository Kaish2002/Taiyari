// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const read = (p: string) => fs.readFileSync(path.resolve(process.cwd(), p), 'utf8');

test('MEMBER-HOME-1: signed-in students get the metro map, with the live updates of the admin', () => {
  const src = read('components/home/HomeClient.tsx');
  assert.match(src, /user && profile\) return <MetroHome [\s\S]*notificationSlot=\{<LiveNotificationStrip \/>\}/);
  assert.match(src, /return <GuestHome \/>/);
  // Visitors keep the carousel that the admin fills
  assert.match(read('components/home/guest/GuestHome.tsx'), /<HeroCarousel/);
  assert.doesNotMatch(read('components/home/metro/MetroHome.tsx'), /HeroCarousel/);
});

test('MEMBER-HOME-2: the map is built from the subjects of the chosen exam only', () => {
  const src = read('app/api/user/metro/route.ts');
  assert.match(src, /from\('exam_sections'\)[\s\S]*\.eq\('exam_id', exam\.id\)/);
  assert.match(src, /\.eq\('user_id', profileId\)\s*\.eq\('question\.exam_id', exam\.id\)/);
  assert.match(src, /current_user_profile_id/, 'the student comes from the session, never from the request');
});

test('MEMBER-HOME-3: member links point at routes that exist', () => {
  const src = read('components/home/metro/MetroHome.tsx');
  assert.doesNotMatch(src, /\/exams\/\$\{exam\}\/(mock-tests|pyqs)\b/);
  assert.ok(fs.existsSync('app/exams/[slug]/pyq/page.tsx'));
  assert.ok(fs.existsSync('app/pyqs/[slug]/page.tsx'));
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

test('MEMBER-HOME-6: a past paper solved online counts for the progress of a signed-in student', () => {
  const src = read('components/pyq/PyqLiveAttempt.tsx');
  assert.match(src, /if \(profile\) \{\s*save\(/);
  assert.match(src, /recordPracticeAttempts\(/);
  assert.match(src, /source: 'pyq'/);
});
