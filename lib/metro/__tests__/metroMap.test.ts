import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMetroMap, nextStop, stopGoal, stopNumbers, stopState, stopsDone, type Stop } from '../metroMap.ts';
import { lineName, stopLabel, stopTitle } from '../labels.ts';

const section = (id: string, order: number, extra = {}) => ({ id, name: id, slug: id, stage_id: null, display_order: order, ...extra });
const topic = (id: string, section_id: string, order: number, questions = 0, parent_topic_id: string | null = null) => ({ id, name: id, section_id, parent_topic_id, display_order: order, questions });
const answer = (topicId: string | null, isRight = true, seconds = 30) => ({ topicId, isRight, seconds });
const build = (input: Partial<Parameters<typeof buildMetroMap>[0]> = {}) =>
  buildMetroMap({ sections: [section('physics', 1), section('chemistry', 2)], stages: [], topics: [topic('Kinematics', 'physics', 2, 20), topic('Units', 'physics', 1, 20), topic('Organic', 'chemistry', 1, 20)], answers: [], ticked: new Set(), writtenStages: [], ...input });
const stop = (changes: Partial<Stop> = {}): Stop => ({ id: 's', name: 'Kinematics', questions: 40, answered: 0, right: 0, seconds: 0, isTicked: false, ...changes });

test('METRO-1: subjects are lines and chapters are stops, in the order of the syllabus', () => {
  const [stage] = build().stages;
  assert.deepEqual(stage.lines.map((line) => [line.name, line.stops.map((s) => s.name)]), [['physics', ['Units', 'Kinematics']], ['chemistry', ['Organic']]]);
  assert.notEqual(stage.lines[0].color, stage.lines[1].color);
});

test('METRO-2: answers on part of a chapter count for the chapter, and its questions too', () => {
  const map = build({
    topics: [topic('Kinematics', 'physics', 1, 3), topic('Projectiles', 'physics', 1, 9, 'Kinematics')],
    answers: [answer('Kinematics'), answer('Projectiles', false, 50)],
  });
  const [kinematics] = map.stages[0].lines[0].stops;
  assert.deepEqual([kinematics.questions, kinematics.answered, kinematics.right, kinematics.seconds], [12, 2, 1, 80]);
  assert.equal(map.stages[0].lines[0].stops.length, 1);
});

test('METRO-3: answers without a chapter count for the exam only, and "Miscellaneous" is no stop', () => {
  const map = build({ topics: [topic('Kinematics', 'physics', 1, 5), topic('Miscellaneous', 'physics', 9, 5)], answers: [answer(null), answer('Miscellaneous'), answer('gone'), answer('Kinematics')] });
  assert.equal(map.answered, 4);
  assert.deepEqual(map.stages[0].lines[0].stops.map((s) => [s.name, s.answered]), [['Kinematics', 1]]);
});

test('METRO-4: every stage has its own map, and choices of one are left out', () => {
  const map = build({
    stages: [{ id: 'm', code: 'MAINS', display_order: 2 }, { id: 'p', code: 'PRELIMS', display_order: 1 }],
    sections: [section('gs', 1, { stage_id: 'p' }), section('essay', 1, { stage_id: 'm' }), section('optional-subject', 2, { stage_id: 'm' })],
    topics: [topic('Polity', 'gs', 1), topic('Philosophy', 'essay', 1), topic('Law', 'optional-subject', 1)],
    ticked: new Set(['Philosophy']),
    writtenStages: ['MAINS'],
  });
  assert.deepEqual(map.stages.map((s) => [s.code, s.isWritten, s.lines.map((l) => l.name)]), [['PRELIMS', false, ['gs']], ['MAINS', true, ['essay']]]);
  assert.deepEqual(stopsDone(map.stages[1]), { done: 1, total: 1 });
});

test('METRO-5: a stop fills up: closed, open, started, done', () => {
  assert.equal(stopState(stop({ questions: 0 })), 'closed');
  assert.equal(stopState(stop()), 'open');
  assert.equal(stopState(stop({ answered: 9, right: 9 })), 'started');
  assert.equal(stopState(stop({ answered: 10, right: 5 })), 'started');
  assert.equal(stopState(stop({ answered: 10, right: 6 })), 'done');
  // Only four questions exist, so four answers are enough
  assert.equal(stopState(stop({ questions: 4, answered: 4, right: 3 })), 'done');
  // The questions went offline, the work of the student did not
  assert.equal(stopState(stop({ questions: 0, answered: 10, right: 8 })), 'done');
  assert.equal(stopState(stop({ isTicked: true }), true), 'done');
});

test('METRO-6: the next stop is the weakest one that was started, then the first new one', () => {
  const next = (answers: ReturnType<typeof answer>[], topics?: ReturnType<typeof topic>[]) => nextStop(build({ answers, ...(topics ? { topics } : {}) }).stages[0])?.stop.name;
  assert.equal(next([]), 'Units');
  assert.equal(next([answer('Organic', false), answer('Kinematics')]), 'Organic');
  assert.equal(next(Array.from({ length: 10 }, () => answer('Units'))), 'Kinematics');
  assert.equal(next([], [topic('Kinematics', 'physics', 1, 0)]), undefined);
  assert.equal(next([answer('Units')], [topic('Units', 'physics', 1, 0), topic('Kinematics', 'physics', 2, 8)]), 'Kinematics');
});

test('METRO-7: the numbers and the goal read naturally', () => {
  assert.equal(stopNumbers(stop({ answered: 4, right: 2, seconds: 170 })), '4 solved, 50% right, 3 min');
  assert.equal(stopGoal(stop()), 'Answer 10 questions and get 6 right to finish this stop.');
  assert.equal(stopGoal(stop({ questions: 1 })), 'Answer 1 question and get 1 right to finish this stop.');
  assert.equal(stopGoal(stop({ answered: 4, right: 2 })), '4 solved so far, 50% right. Reach 10 with 60% right to finish this stop.');
  assert.equal(stopGoal(stop({ answered: 14, right: 7 })), '14 solved so far, 50% right. Get to 60% to finish this stop.');
});

test('METRO-8: names fit on the map', () => {
  assert.equal(lineName({ name: 'General Studies (Paper 1)', slug: 'general-studies-paper-1' }), 'Gen. Studies');
  assert.equal(lineName({ name: 'Physics', slug: 'physics' }), 'Physics');
  assert.deepEqual(stopLabel('Thermodynamics'), ['Thermo-', 'dynamics']);
  assert.deepEqual(stopLabel('Work, Energy and Power'), ['Work, Energy', 'and Power']);
  assert.deepEqual(stopLabel('Optics'), ['Optics']);
  // A chapter that an admin adds later
  assert.deepEqual(stopLabel('Semiconductor Physics, Diodes and Transistors'), ['Semiconductor', 'Physics']);
  assert.ok(stopLabel('Pseudopseudohypoparathyroidism').every((line) => line.length <= 14));
  assert.equal(stopTitle('Kinematics'), 'Kinematics');
  assert.equal(stopTitle('Electromagnetic Induction and Alternating Currents'), 'Induction and AC');
  assert.equal(stopTitle('Biotechnology and Its Applications'), 'Biotechnology');
});
