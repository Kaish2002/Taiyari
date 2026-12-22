// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import { analyseMistakes, byDifficulty, byTopic, drillHref } from '../deepAnalysis.ts';
import { analyseAttempt, inTestOrder } from '../resultAnalysis.ts';

const make = (id, selected, seconds, rest = {}) => ({
  id, order: Number(id), section_name: 'Physics', marks: 4, negative_marks: 1, question_text: id, explanation: null,
  correct_option: 'A', selected_option: selected, time_spent_seconds: seconds, marked_for_review: false, options: [], difficulty: 'medium', ...rest,
});
const optics = { topic_name: 'Optics', exam_topic_id: 't1', section_id: 's1' };
const { questions } = analyseAttempt({
  questions: [
    make('1', 'A', 100, optics), make('2', 'B', 4, optics), make('3', 'B', 70, optics), make('4', 'B', 70, { difficulty: 'easy' }),
    make('5', null, 30, { topic_name: 'Waves' }), make('6', null, 0, { difficulty: 'hard' }),
  ],
});
const ids = (list) => list.map((q) => q.id);

test('DEEP-1: mistakes are sorted by fixed rules', () => {
  const m = analyseMistakes(questions, 6, 360);
  assert.equal(m.quickSeconds, 15);
  assert.deepEqual([ids(m.careless), ids(m.didNotKnow), ids(m.leftBlank), ids(m.notReached), ids(m.slowCorrect)], [['2', '4'], ['3'], ['5'], ['6'], ['1']]);
  assert.equal(m.ranOutOfTime, true);
  assert.equal(analyseMistakes(questions, 6, 200).ranOutOfTime, false);
});

test('DEEP-2: an attempt without times has no rushed answers', () => {
  const m = analyseMistakes(questions.map((q) => ({ ...q, difficulty: 'medium', time_spent_seconds: 0 })), 6, 200);
  assert.equal(m.careless.length, 0);
  assert.equal(m.didNotKnow.length, 3);
});

test('DEEP-3: topics by marks lost, difficulty from easy to hard', () => {
  const topics = byTopic(questions);
  assert.deepEqual(topics.map((t) => [t.name, t.score, t.maxMarks]), [['Optics', 2, 12], ['Waves', 0, 4]]);
  assert.deepEqual(byDifficulty(questions).map((l) => [l.key, l.total]), [['easy', 1], ['medium', 4], ['hard', 1]]);
  assert.equal(drillHref('neet', topics[0]), '/pyqs/practice?exam=neet&subject=s1&topic=t1&mode=drill&count=10');
  assert.equal(drillHref('neet', topics[1]), null);
});

test('DEEP-4: the exam screen and the result number questions alike', () => {
  const rows = [['English', 1], ['Quant', 1], ['English', 2], ['Quant', 2]].map(([section_name, order]) => ({ section_name, order }));
  const label = (list) => list.map((q) => `${q.section_name}${q.order}`).join(' ');
  assert.equal(label(inTestOrder(rows, ['Quant', 'English'])), 'Quant1 Quant2 English1 English2');
  assert.equal(label(inTestOrder(rows)), label(inTestOrder([...rows].reverse())));
});
