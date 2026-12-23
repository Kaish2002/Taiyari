// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (path) => fs.readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');

test('ONBOARDING-1: a sign-in counts as loading until its own profile is in state', () => {
  // Without this the page saw "no user" right after a Google sign-up and left, so the form vanished.
  const src = read('lib/context/AuthContext.tsx');
  assert.match(src, /const loading = .*userId \? syncedUserId !== userId/);
  assert.ok(src.indexOf('setProfile(resolvedP);') < src.indexOf('setSyncedUserId(clerkUser.id);'));
});

test('ONBOARDING-2: saving the answers does not send the student away on its own', () => {
  const src = read('app/onboarding/page.tsx');
  assert.match(src, /if \(loading \|\| hasSubmitted\.current\) return;/);
  assert.ok(src.indexOf('hasSubmitted.current = true;') < src.indexOf('await completeOnboarding('));
});

test('ONBOARDING-3: answers use only values the profiles table and its route accept', () => {
  const questions = read('lib/onboarding/questions.ts');
  const route = read('app/api/user/profile/route.ts');
  for (const value of ['beginner', 'intermediate', 'advanced', 'en', 'hi']) {
    assert.ok(questions.includes(`value: '${value}'`), value);
    assert.match(route, new RegExp(`(PREPARATION_LEVELS|LANGUAGES) = \\[.*'${value}'`));
  }
});

test('ONBOARDING-4: the middleware shortcut for students never covers admin pages', () => {
  assert.match(read('middleware.ts'), /requiresOnboarding && clerkUserId && !user && !path\.startsWith\('\/admin'\)/);
});

test('ONBOARDING-5: the page refresh Clerk does after a sign-up leads new students to the questions', () => {
  const src = read('middleware.ts');
  const authPages = src.slice(src.indexOf("path === '/auth/login' || path === '/auth/signup'", src.indexOf('// 2. Guard auth routes')));
  assert.match(authPages, /if \(!isOnboarded && \(user \|\| !isAuthorizedAdmin\)\)/);
  assert.ok(authPages.indexOf("'/onboarding'") < authPages.indexOf("'/dashboard'"));
  // Without this pair a browser and server that disagree about the session would redirect forever
  assert.match(src, /isAuthenticated && !isSignedOutInBrowser/);
  assert.match(read('app/onboarding/page.tsx'), /\/auth\/login\?signed_out=1/);
});

test('ONBOARDING-6: a tap before Clerk has loaded waits, and Clerk can show its robot check', () => {
  const src = read('lib/context/AuthContext.tsx');
  assert.equal(src.match(/const notReady = await clerkNotReady\(\);/g).length, 3);
  assert.ok(!read('app/layout.tsx').includes('prefetchUI={false}'));
  for (const file of ['components/auth/AuthSplitCard.tsx', 'components/auth/AuthModal.tsx', 'app/sso-callback/page.tsx']) {
    assert.ok(read(file).includes('id="clerk-captcha"'), file);
  }
});

test('ONBOARDING-7: both email sign-up forms ask for the emailed code and state the real password length', () => {
  // Clerk requires a code for new accounts; without this step an email sign-up can never finish.
  for (const file of ['components/auth/AuthSplitCard.tsx', 'components/auth/AuthModal.tsx']) {
    const src = read(file);
    assert.match(src, /res\.needsVerification/, file);
    assert.match(src, /signUp\.verifications\.sendEmailCode\(\)/, file);
    assert.ok(src.includes('<EmailCodeForm'), file);
    assert.match(src, /useMinPasswordLength\(\)/, file);
    assert.ok(!/At least \d+ characters/.test(src), file);
  }
});

test('ONBOARDING-8: every sign-in with unanswered questions leads to them, and a skip is respected', () => {
  // A Google sign-in goes straight to the dashboard, which used to let unanswered questions pass.
  assert.ok(read('app/layout.tsx').includes('<QuestionsGate />'));
  const gate = read('components/onboarding/QuestionsGate.tsx');
  assert.match(gate, /!profile\?\.onboarding_completed/);
  assert.match(gate, /!isAdmin/);
  assert.match(gate, /!areQuestionsSkipped\(\)/);
  assert.ok(read('app/onboarding/page.tsx').includes('markQuestionsSkipped(true)'));
  assert.ok(read('lib/context/AuthContext.tsx').includes('markQuestionsSkipped(false)'));
});
