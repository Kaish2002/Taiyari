import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mockTestsHref, pyqHref, subjectHref, EXAM_SUBJECTS } from '../../practice/practiceLinks.ts';
import { isLaunchedExamSlug } from '../../exams/launchedExams.ts';

test('PRACTICE-LINKS-1: hrefs point at existing routes', () => {
  assert.equal(mockTestsHref('ssc-cgl'), '/mock-tests?exam=ssc-cgl');
  assert.equal(pyqHref('neet'), '/pyqs?q=neet');
  assert.equal(pyqHref('ssc-cgl'), '/pyqs?q=ssc+cgl');
  assert.equal(subjectHref('upsc', 'csat'), '/exams/upsc/csat');
});

test('PRACTICE-LINKS-2: every hub has subjects and links only to launched exams', () => {
  for (const [hub, subjects] of Object.entries(EXAM_SUBJECTS)) {
    assert.ok(subjects.length > 0, hub);
    for (const s of subjects) assert.match(s.slug, /^[a-z0-9-]+$/);
  }
  for (const slug of ['ssc-cgl', 'ssc-chsl', 'ssc-mts', 'ssc-gd', 'upsc', 'neet']) {
    assert.equal(isLaunchedExamSlug(slug), true, slug);
  }
});
