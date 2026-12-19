// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const read = (p: string) => fs.readFileSync(path.resolve(process.cwd(), p), 'utf8');

test('MEMBER-HOME-1: signed-in homepage uses MemberHome, not the dark carousel as the hero', () => {
  const src = read('components/home/HomeClient.tsx');
  assert.match(src, /<MemberHome[\s\S]*featuredSlot=\{featuredSlot\}/);
  assert.doesNotMatch(src, /DesktopPreparationDashboard|MobilePreparationLauncher/);
  // The carousel is only rendered inside the rounded featured slot.
  const carouselUses = src.match(/\{heroCarousel\}/g) || [];
  assert.equal(carouselUses.length, 1);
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
