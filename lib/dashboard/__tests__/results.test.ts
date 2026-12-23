import { test } from 'node:test';
import assert from 'node:assert/strict';
import { overallResult, studyResults, studyTime, testResults } from '../results.ts';

const answer = (section: string, topic: string | null, isCorrect: boolean, extra = {}) => ({
  is_correct: isCorrect, topic_id: null, attempt_id: null, exam_id: 'ssc',
  question: { section: { id: section, name: section }, exam_topic: topic ? { id: `t-${topic}`, name: topic } : null },
  ...extra,
});

test('RESULTS-1: answers are counted by subject, the weakest first', () => {
  const { subjects } = studyResults([], [answer('English', 'Idioms', true), answer('English', 'Idioms', true), answer('Maths', 'Percentage', false), answer('Maths', 'Percentage', true)]);
  assert.deepEqual(subjects.map((s) => [s.name, s.right, s.answered, s.percent]), [['Maths', 1, 2, 50], ['English', 2, 2, 100]]);
});

test('RESULTS-2: weak and strong topics carry what their practice link needs', () => {
  const { weak, strong } = studyResults([], [answer('Maths', 'Percentage', false), answer('English', 'Idioms', true)]);
  assert.deepEqual(weak.map((t) => [t.name, t.id, t.examId, t.percent]), [['Percentage', 't-Percentage', 'ssc', 0]]);
  assert.deepEqual(strong.map((t) => t.name), ['Idioms']);
});

test('RESULTS-3: an answer that the older topic list covers is not counted twice', () => {
  const mastery = [{ topic: { id: 'old', name: 'Algebra' }, subject: [{ name: 'Maths' }], exam_id: 'ssc', total_attempts: 4, correct_attempts: 1 }];
  const { subjects, weak } = studyResults(mastery, [answer('Maths', 'Algebra', false, { topic_id: 'old' }), answer('Maths', null, true)]);
  assert.deepEqual(subjects.map((s) => [s.right, s.answered]), [[2, 5]]);
  assert.deepEqual(weak.map((t) => [t.name, t.percent]), [['Algebra', 25]]);
});

test('RESULTS-4: an answer whose question is not public any more still counts, under General', () => {
  const { subjects, weak } = studyResults([], [answer('x', null, false, { question: null })]);
  assert.deepEqual(subjects.map((s) => s.name), ['General']);
  assert.deepEqual(weak, []);
});

test('RESULTS-5: tests and practice sets share one list, the newest first', () => {
  const tests = testResults(
    [
      { id: 'a', test_id: 'm1', status: 'submitted', score: 142, accuracy: 71.4, submitted_at: '2026-12-20T10:00:00Z', time_taken_seconds: 3500, mock_test: { title: 'SSC CGL Mock 1', total_marks: 200, exam: { name: 'SSC' } } },
      { id: 'b', test_id: 'm2', status: 'in_progress', created_at: '2026-12-22T10:00:00Z' },
    ],
    [{ id: 'c', practice_set_id: 's1', score: '14.0', max_marks: '20.0', accuracy: '70.0', submitted_at: '2026-12-21T10:00:00Z', practice_set: { title: 'Percentage set 1', slug: 'percentage-1' } }]
  );
  assert.deepEqual(tests.map((t) => [t.id, t.marks, t.maxMarks, t.percent, t.href]), [
    ['c', 14, 20, 70, '/practice-sets/percentage-1'],
    ['a', 142, 200, 71, '/mock-tests/m1/result/a'],
  ]);
});

test('RESULTS-6: the stored summary wins, and answers inside tests are not counted again', () => {
  assert.deepEqual(overallResult({ total_questions_attempted: 900, overall_accuracy: '67.6' }, []), { answered: 900, percent: 68 });
  assert.deepEqual(overallResult(null, [answer('Maths', null, true), answer('Maths', null, false), answer('Maths', null, true, { attempt_id: 'a' })]), { answered: 2, percent: 50 });
  assert.deepEqual(overallResult({ total_questions_attempted: 0 }, []), { answered: 0, percent: 0 });
});

test('RESULTS-7: study time reads naturally', () => {
  assert.deepEqual([0, 20, 2700, 3600, 12000].map(studyTime), ['0 min', '1 min', '45 min', '1 h', '3 h 20 min']);
});
