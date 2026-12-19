import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toAttemptQuestions, scoreAttempt, attemptDurationSeconds, formatClock } from '../../pyq/attempt.ts';

const rows = [
  { id: 'q2', question_number: 2, question_text: 'B?', correct_option: 'b', marks: '2', negative_marks: '-0.5',
    question_options: [{ option_key: 'b', option_text: 'two' }, { option_key: 'a', option_text: 'one' }] },
  { id: 'q1', question_number: 1, question_text: 'A?', correct_option: 'A', marks: 2, negative_marks: 0.5, question_options: [] },
  { id: 'q3', question_number: 3, question_text: 'gone', status: 'archived' },
  { id: 'q4', question_number: 4, question_text: 'C?', correct_option: 'C' },
];

test('PYQATT-1: maps, sorts and normalises questions', () => {
  const qs = toAttemptQuestions(rows);
  assert.deepEqual(qs.map((q) => q.id), ['q1', 'q2', 'q4']);
  assert.deepEqual(qs[1].options.map((o) => o.key), ['A', 'B']);
  assert.equal(qs[1].correct, 'B');
  assert.equal(qs[1].marks, 2);
  assert.equal(qs[1].negative, 0.5);
  assert.equal(qs[2].marks, 1);
  assert.equal(qs[2].negative, 0);
});

test('PYQATT-2: scores with negative marking', () => {
  const qs = toAttemptQuestions(rows);
  const r = scoreAttempt(qs, { q1: 'A', q2: 'A' });
  assert.deepEqual(r, { score: 1.5, maxScore: 5, correct: 1, wrong: 1, skipped: 1, accuracy: 50 });
  assert.equal(scoreAttempt(qs, {}).accuracy, 0);
});

test('PYQATT-3: duration and clock', () => {
  assert.equal(attemptDurationSeconds(60, 100), 3600);
  assert.equal(attemptDurationSeconds(null, 25), 1500);
  assert.equal(attemptDurationSeconds(0, 3), 600);
  assert.equal(formatClock(3725), '1:02:05');
  assert.equal(formatClock(65), '01:05');
  assert.equal(formatClock(-4), '00:00');
});

import { resolveMarkingScheme, questionMarks } from '../../pyq/marking.ts';
import { attemptImagePaths, applyImageUrls } from '../../pyq/attempt.ts';

test('PYQATT-4: exam marking schemes', () => {
  assert.deepEqual(resolveMarkingScheme({ examSlug: 'neet-ug' }), { label: 'NEET UG', marks: 4, negative: 1, durationMinutes: 180 });
  assert.equal(resolveMarkingScheme({ examSlug: 'ssc-cgl', tier: 'tier-1' })?.durationMinutes, 60);
  assert.equal(resolveMarkingScheme({ examSlug: 'ssc-cgl', tier: 'tier-2' })?.marks, 3);
  assert.equal(resolveMarkingScheme({ examSlug: 'ssc-chsl', title: 'SSC CHSL 2024 Tier II' })?.negative, 1);
  assert.equal(resolveMarkingScheme({ examSlug: 'upsc-cse', shift: 'csat' })?.marks, 2.5);
  assert.equal(resolveMarkingScheme({ examSlug: 'upsc', tier: 'prelims', shift: 'gs-paper-1' })?.negative, 0.66);
  assert.equal(resolveMarkingScheme({ examSlug: 'ssc-mts' }), null);
});

test('PYQATT-5: question values win unless they are the DB defaults', () => {
  const neet = resolveMarkingScheme({ examSlug: 'neet' });
  assert.deepEqual(questionMarks({ marks: 2, negative: 0.5 }, neet), { marks: 4, negative: 1 });
  assert.deepEqual(questionMarks({ marks: null, negative: null }, neet), { marks: 4, negative: 1 });
  assert.deepEqual(questionMarks({ marks: 5, negative: -1 }, neet), { marks: 5, negative: 1 });
  assert.deepEqual(questionMarks({ marks: 2, negative: 0.5 }, null), { marks: 2, negative: 0.5 });
  const qs = toAttemptQuestions([{ id: 'x', marks: 2, negative_marks: 0.5, question_options: [{ option_key: 'a' }] }], neet);
  assert.equal(qs[0].marks, 4);
  assert.equal(attemptDurationSeconds(null, 180, neet?.durationMinutes), 10800);
  assert.equal(attemptDurationSeconds(90, 180, neet?.durationMinutes), 5400);
});

test('PYQATT-6: images are collected and swapped for URLs', () => {
  const qs = toAttemptQuestions([
    { id: 'i', question_image: 'pyq_images/p/q1.png', explanation_image_path: ' ', question_options: [{ option_key: 'A', option_image: 'pyq_images/p/a.png' }, { option_key: 'B' }] },
  ]);
  assert.deepEqual(attemptImagePaths(qs), ['pyq_images/p/q1.png', 'pyq_images/p/a.png']);
  const out = applyImageUrls(qs, new Map([['pyq_images/p/q1.png', 'https://x/q1']]));
  assert.equal(out[0].image, 'https://x/q1');
  assert.equal(out[0].options[0].image, null);
  assert.equal(out[0].explanationImage, null);
});
