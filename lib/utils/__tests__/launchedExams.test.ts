import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isLaunchedExam, isLaunchedExamSlug, launchedCategoryIds } from '../../exams/launchedExams.ts';

test('LAUNCH-1: SSC, UPSC CSE and NEET UG are launched', () => {
  for (const slug of ['ssc', 'ssc-cgl', 'ssc-chsl', 'ssc-selection-post', 'upsc', 'upsc-cse', 'neet', 'neet-ug']) {
    assert.equal(isLaunchedExamSlug(slug), true, slug);
  }
});

test('LAUNCH-2: other exams are hidden', () => {
  for (const slug of ['cuet', 'clat', 'ibps-po', 'rrb-ntpc', 'bpsc', 'neet-pg', 'upsc-nda', 'upsc-cds', 'sscx', '', undefined]) {
    assert.equal(isLaunchedExamSlug(slug as string), false, String(slug));
  }
});

test('LAUNCH-3: exams in the SSC category count even with odd slugs', () => {
  assert.equal(isLaunchedExam({ slug: 'staff-selection-steno', category: { slug: 'ssc' } }), true);
  assert.equal(isLaunchedExam({ slug: 'staff-selection-steno', category: { slug: 'banking' } }), false);
});

test('LAUNCH-4: launchedCategoryIds keeps only categories with a launched exam', () => {
  const ids = launchedCategoryIds([
    { slug: 'ssc-cgl', category_id: 'c-ssc' },
    { slug: 'upsc', category_id: 'c-civil' },
    { slug: 'bpsc', category_id: 'c-civil' },
    { slug: 'ibps-po', category_id: 'c-bank' },
  ]);
  assert.deepEqual([...ids].sort(), ['c-civil', 'c-ssc']);
});

import { launchedExamsOnly } from '../../exams/launchedExams.ts';

test('LAUNCH-5: admin pickers keep only launched exams (plus kept ids)', () => {
  const list = [{ id: '1', slug: 'afcat' }, { id: '2', slug: 'ssc-cgl' }, { id: '3', slug: 'neet-ug' }, { id: '4', slug: 'clat' }];
  assert.deepEqual(launchedExamsOnly(list).map((e) => e.id), ['2', '3']);
  assert.deepEqual(launchedExamsOnly(list, ['4', null]).map((e) => e.id), ['2', '3', '4']);
  assert.deepEqual(launchedExamsOnly(null), []);
});
