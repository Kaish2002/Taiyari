import test from 'node:test';
import assert from 'node:assert/strict';
import { afterAnswer, likelyNext, pickNext, startState, type Level, type LevelState, type PracticePlan } from '../adaptive.ts';
import { summarizePractice } from '../summary.ts';

const answer = (state: LevelState, isCorrect: boolean, seconds = 20, level: Level = state.level, isReview = false) =>
  afterAnswer(state, { isCorrect, seconds, question: { id: 'x', level, isReview } });

test('two right in a row go up a level, two wrong go down', () => {
  let s = answer(startState('easy'), true);
  assert.equal(s.level, 'easy');
  s = answer(s, true);
  assert.deepEqual(s, startState('medium'));
  s = answer(answer(s, false), false);
  assert.deepEqual(s, startState('easy'));
});

test('a mix of right and wrong stays at the level', () => {
  let s = startState('medium');
  for (const ok of [true, false, true, false, true]) s = answer(s, ok);
  assert.equal(s.level, 'medium');
});

test('levels stop at easy and hard', () => {
  assert.equal(answer(answer(startState('easy'), false), false).level, 'easy');
  assert.equal(answer(answer(startState('hard'), true), true).level, 'hard');
});

test('a very slow right answer does not count, but breaks a run of wrong ones', () => {
  let s = answer(answer(startState('easy'), true), true, 91);
  assert.equal(s.level, 'easy');
  s = answer(answer(answer(startState('medium'), false), true, 500), false);
  assert.equal(s.level, 'medium');
});

test('an earlier mistake asked again does not change the level', () => {
  const s = answer(startState('easy'), true);
  assert.equal(answer(s, true, 10, 'hard', true), s);
});

const plan: PracticePlan = { start_level: 'easy', total: 8, due: [{ id: 'd1', level: 'hard' }], easy: ['e1', 'e2'], medium: ['m1', 'm2', 'm3'], hard: ['h1', 'd1'] };
const run = (p: PracticePlan, level: Level, only?: Level) => {
  const used = new Set<string>();
  const ids: string[] = [];
  for (let n = pickNext(p, startState(level), used, only); n; n = pickNext(p, startState(level), used, only)) {
    ids.push(n.id);
    used.add(n.id);
  }
  return ids;
};

test('questions come from the level, earlier mistakes every third, and never twice', () => {
  const ids = run(plan, 'medium');
  assert.deepEqual(ids.slice(0, 4), ['m1', 'm2', 'd1', 'm3']);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, 7);
});

test('an empty level uses the nearest one', () => {
  assert.deepEqual(run({ ...plan, due: [], hard: [] }, 'hard'), ['m1', 'm2', 'm3', 'e1', 'e2']);
  assert.equal(pickNext({ ...plan, due: [], easy: [], medium: [], hard: [] }, startState('easy'), new Set()), null);
});

test('a chosen difficulty is kept', () => {
  assert.deepEqual(run(plan, 'easy', 'easy'), ['e1', 'e2']);
  assert.deepEqual(run(plan, 'hard', 'hard'), ['h1', 'd1']);
});

test('what can come next is loaded ahead, whatever the answer', () => {
  const ahead = likelyNext(plan, startState('medium'), new Set(['m1']));
  for (const id of ['m2', 'e1', 'h1', 'd1']) assert.ok(ahead.includes(id), id);
  assert.ok(!ahead.includes('m1'));
});

test('the summary lists the weakest topic first and leaves skipped questions out of accuracy', () => {
  const q = (outcome: any, topicId: string, seconds = 10) => ({ outcome, seconds, topicId, topicName: topicId, sectionId: 's' });
  const s = summarizePractice([q('right', 'A'), q('right', 'A'), q('wrong', 'B', 40), q('right', 'B', 20), q('skipped', 'B', 90)]);
  assert.deepEqual([s.answered, s.right, s.wrong, s.skipped, s.averageSeconds], [4, 3, 1, 1, 20]);
  assert.deepEqual(s.topics.map((t) => [t.name, t.right, t.answered]), [['B', 1, 2], ['A', 2, 2]]);
});
