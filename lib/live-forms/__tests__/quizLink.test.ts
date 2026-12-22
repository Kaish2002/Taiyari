import { test } from 'node:test';
import assert from 'node:assert/strict';
import { examChoices, quizHref, type PracticeExam } from '../quizLink.ts';

const EXAMS: PracticeExam[] = [
  { slug: 'neet', name: 'NEET UG 2026', questions: 0 },
  { slug: 'ssc', name: 'SSC', questions: 100 },
  { slug: 'upsc', name: 'UPSC', questions: null },
];

test('the card opens the chosen exam, else the one of the category, else the exam picker', () => {
  assert.equal(quizHref({ exam_slug: 'neet', target_url: '' }, 'SSC'), '/pyqs/practice?exam=neet');
  assert.equal(quizHref({ exam_slug: '', target_url: '' }, 'SSC'), '/pyqs/practice?exam=ssc');
  assert.equal(quizHref(null, 'State Government'), '/pyqs/practice');
  assert.equal(quizHref({ exam_slug: 'ssc', target_url: '/mock-tests' }, 'SSC'), '/mock-tests');
});

test('the dropdown lists every practice exam of the website', () => {
  const { options, problem } = examChoices(EXAMS, { exam_slug: '' }, 'SSC');
  assert.deepEqual(options, [
    { value: '', label: 'Same as category: SSC' },
    { value: 'neet', label: 'NEET UG 2026 (no questions yet)' },
    { value: 'ssc', label: 'SSC' },
    { value: 'upsc', label: 'UPSC' },
  ]);
  assert.equal(problem, null);
});

test('a category without a practice exam does not pretend to have one', () => {
  const { options, problem } = examChoices(EXAMS, { exam_slug: '' }, 'Railways');
  assert.equal(options[0].label, 'Student chooses the exam');
  assert.equal(problem, null);
});

test('an exam saved earlier that the website does not have stays visible with a warning', () => {
  const { options, problem } = examChoices(EXAMS, { exam_slug: 'railways' }, 'Railways');
  assert.deepEqual(options.at(-1), { value: 'railways', label: 'railways (not on the website)' });
  assert.match(problem!, /no practice exam called "railways"/);
});

test('an exam without published questions is pointed out, also when it comes from the category', () => {
  assert.match(examChoices(EXAMS, { exam_slug: 'neet' }, 'SSC').problem!, /no published practice questions/);
  assert.match(examChoices(EXAMS, { exam_slug: '' }, 'NEET').problem!, /no published practice questions/);
  assert.equal(examChoices(EXAMS, { exam_slug: 'upsc' }, 'SSC').problem, null);
});
