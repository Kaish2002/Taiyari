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
