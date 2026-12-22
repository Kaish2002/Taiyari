// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { addTime, countStatuses, nextUnanswered, restoreAnswers, statusOf } from '../examState.ts';

const questions = ['q1', 'q2', 'q3'].map((id) => ({ id, section: 'S', text: id, marks: 4, negative: 1, options: ['A', 'B'].map((key) => ({ key, label: key, text: key })) }));
const a = (id, selectedOption = null, rest = {}) => ({ questionId: id, selectedOption, markedForReview: false, timeSpentSeconds: 0, isVisited: true, ...rest });

test('EXAM-1: the five states follow from the answer', () => {
  assert.equal(statusOf(undefined), 'not_visited');
  assert.equal(statusOf(a('q1')), 'not_answered');
  assert.equal(statusOf(a('q1', 'A')), 'answered');
  assert.equal(statusOf(a('q1', null, { markedForReview: true })), 'marked_for_review');
  assert.equal(statusOf(a('q1', 'A', { markedForReview: true })), 'answered_and_marked');
  assert.deepEqual(countStatuses(questions, { q1: a('q1', 'A') }), { not_visited: 2, not_answered: 0, answered: 1, marked_for_review: 0, answered_and_marked: 0 });
});

test('EXAM-2: goes on with the newer copy, and only with what belongs to the test', () => {
  const device = { savedAt: 10, answers: { q1: a('q1', 'A') } };
  const server = { savedAt: 20, answers: { q1: a('q1', 'B', { timeSpentSeconds: 9 }), other: a('other', 'A'), q2: a('q2', 'Z') } };
  const restored = restoreAnswers(questions, [device, server]);
  assert.equal(restored.q1.selectedOption, 'B');
  assert.equal(restored.q1.timeSpentSeconds, 9);
  assert.equal(restored.q2.selectedOption, null);
  assert.equal(restored.other, undefined);
  assert.deepEqual(restoreAnswers(questions, [null, undefined]), {});
});

test('EXAM-3: time adds up, and the next unanswered question goes round', () => {
  assert.equal(addTime(addTime({}, 'q1', 4), 'q1', 5).q1.timeSpentSeconds, 9);
  assert.equal(nextUnanswered(questions, { q1: a('q1', 'A'), q3: a('q3', 'A') }, 2), 1);
  assert.equal(nextUnanswered(questions, { q1: a('q1', 'A'), q2: a('q2', 'A'), q3: a('q3', 'A') }, 0), -1);
});

test('EXAM-4: students cannot write their own scores, guests can save', () => {
  const sql = fs.readFileSync('supabase/migrations/20261222000005_exam_autosave_and_analysis.sql', 'utf8');
  for (const policy of ['attempts_insert_own', 'attempts_update_own_in_progress', 'answers_write_own_in_progress', 'answers_update_own_in_progress']) {
    assert.match(sql, new RegExp(`DROP POLICY IF EXISTS "${policy}"`));
  }
  for (const action of ['start', 'questions', 'save', 'submit', 'result', 'practice', 'practice_set', 'practice_plan']) assert.match(sql, new RegExp(`WHEN '${action}' THEN`));
});
