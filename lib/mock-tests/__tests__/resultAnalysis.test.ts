// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  analyseAttempt,
  analyseTime,
  formatChance,
  formatClock,
  formatDuration,
  formatMarks,
  SLOW_SECONDS,
} from '../resultAnalysis.ts';

const read = (p) => fs.readFileSync(path.resolve(process.cwd(), p), 'utf8');

let seq = 0;
function q(section, order, outcome, extra = {}) {
  seq += 1;
  return {
    id: `q${seq}`,
    order,
    section_name: section,
    marks: '2.00',
    negative_marks: '0.50',
    question_text: `Question ${seq}`,
    explanation: 'Because.',
    correct_option: 'A',
    selected_option: outcome === 'correct' ? 'A' : outcome === 'wrong' ? 'B' : null,
    time_spent_seconds: 30,
    marked_for_review: false,
    options: [{ option_key: 'A', option_text: '1' }, { option_key: 'B', option_text: '2' }],
    ...extra,
  };
}

/** 4 sections of 25, matching the design's sample: 64 right, 18 wrong, 18 skipped = 119/200. */
function sampleAttempt() {
  const plan = {
    Reasoning: 'CCCCCCWCCCCCCCCCCCCSCCWCC',
    'General Awareness': 'CWCCSCCWCSCCWSCCCWCSSCWWS',
    Quant: 'CCWCCCSCCWCCCSWCCSCWCCSWS',
    English: 'CCCWCSCCWCCSCCWSCCSWCSCWS',
  };
  const map = { C: 'correct', W: 'wrong', S: 'skipped' };
  const out = [];
  // Deliberately out of order: the RPC sorts sections by name.
  for (const name of ['English', 'General Awareness', 'Quant', 'Reasoning']) {
    plan[name].split('').forEach((c, i) => out.push(q(name, i + 1, map[c])));
  }
  return out;
}

test('RESULT-1: totals, marks lost and score match the marking scheme', () => {
  const r = analyseAttempt({ questions: sampleAttempt() });
  assert.equal(r.totals.questions, 100);
  assert.equal(r.totals.correct, 64);
  assert.equal(r.totals.wrong, 18);
  assert.equal(r.totals.skipped, 18);
  assert.equal(r.totals.earned, 128);
  assert.equal(r.totals.negative, 9);
  assert.equal(r.totals.score, 119);
  assert.equal(r.totals.maxMarks, 200);
  assert.equal(r.totals.skippedMarks, 36);
  assert.equal(r.totals.wrongMarks, 36);
  // Everything lost is either a wrong answer (its marks + the negative) or a skip.
  assert.equal(r.totals.maxMarks - r.totals.score, r.totals.wrongMarks + r.totals.negative + r.totals.skippedMarks);
  assert.equal(r.totals.accuracy, 78);
});

test('RESULT-2: sections follow the test order and number questions 1..n', () => {
  const r = analyseAttempt({
    questions: sampleAttempt(),
    sectionOrder: ['Reasoning', 'General Awareness', 'Quant', 'English'],
  });
  assert.deepEqual(r.sections.map((s) => s.name), ['Reasoning', 'General Awareness', 'Quant', 'English']);
  assert.equal(r.questions[0].section_name, 'Reasoning');
  assert.equal(r.questions[0].number, 1);
  assert.equal(r.questions[99].number, 100);
  assert.equal(r.questions[50].section_name, 'Quant');
  const quant = r.sections[2];
  assert.equal(quant.correct, 15);
  assert.equal(quant.wrong, 5);
  assert.equal(quant.skipped, 5);
  assert.equal(quant.score, 27.5);
  assert.equal(quant.maxMarks, 50);
  assert.equal(quant.accuracy, 75);
});

test('RESULT-3: the server score wins over the computed one', () => {
  const r = analyseAttempt({ questions: sampleAttempt(), serverScore: '118.5' });
  assert.equal(r.totals.score, 118.5);
});

test('RESULT-4: break-even guess chance comes from the real marking scheme', () => {
  assert.equal(analyseAttempt({ questions: sampleAttempt() }).guessBreakEven, 0.2);
  const third = analyseAttempt({ questions: [q('A', 1, 'correct', { marks: 1, negative_marks: 0.33 })] });
  assert.ok(Math.abs(third.guessBreakEven - 0.33 / 1.33) < 1e-9);
  const noNeg = analyseAttempt({ questions: [q('A', 1, 'correct', { negative_marks: 0 })] });
  assert.equal(noNeg.guessBreakEven, 0);
  const mixed = analyseAttempt({ questions: [q('A', 1, 'correct'), q('A', 2, 'wrong', { marks: 1 })] });
  assert.equal(mixed.guessBreakEven, null);
});

test('RESULT-5: headline names the costliest section, skipped marks and the change since last time', () => {
  const r = analyseAttempt({
    questions: sampleAttempt(),
    sectionOrder: ['Reasoning', 'General Awareness', 'Quant', 'English'],
    previousScore: 104.5,
  });
  assert.equal(r.costliestSection.name, 'General Awareness'); // 27 lost vs Quant's 22.5
  assert.equal(
    r.headline,
    'Up 14.5 marks on your last attempt. General Awareness cost you the most, and 18 skipped questions left 36 marks on the table.',
  );
  const first = analyseAttempt({ questions: sampleAttempt() });
  assert.doesNotMatch(first.headline, /last attempt/);
});

test('RESULT-6: empty and perfect attempts get honest headlines', () => {
  const none = analyseAttempt({ questions: [q('A', 1, 'skipped'), q('A', 2, 'skipped')] });
  assert.equal(none.totals.accuracy, null);
  assert.match(none.headline, /did not answer any questions/);
  const full = analyseAttempt({ questions: [q('A', 1, 'correct'), q('B', 1, 'correct')] });
  assert.match(full.headline, /Full marks/);
});

test('RESULT-7: slow questions, slow skips and weak topics', () => {
  const r = analyseAttempt({
    questions: [
      q('Quant', 1, 'wrong', { topic_id: 't1', topic_name: 'Geometry', time_spent_seconds: SLOW_SECONDS + 10 }),
      q('Quant', 2, 'wrong', { topic_id: 't1', topic_name: 'Geometry' }),
      q('Quant', 3, 'skipped', { topic_id: 't1', topic_name: 'Geometry', time_spent_seconds: 120 }),
      q('Quant', 4, 'wrong', { topic_id: 't2', topic_name: 'Algebra' }),
      q('GA', 1, 'skipped', { topic_id: 't3', topic_name: 'Static GK' }),
      q('GA', 2, 'wrong'), // untagged: not a topic
      q('GA', 3, 'correct', { topic_id: 't4', topic_name: 'History' }),
    ],
  });
  assert.equal(r.totals.slow, 2);
  assert.equal(r.totals.slowSkipped, 1);
  assert.deepEqual(r.weakTopics.map((t) => [t.topicName, t.wrong, t.skipped]), [
    ['Geometry', 2, 1],
    ['Algebra', 1, 0],
    ['Static GK', 0, 1],
  ]);
  assert.equal(r.weakTopics[0].avgSeconds, Math.round((100 + 30 + 120) / 3));
});

test('RESULT-8: topper section scores come from the cohort when present', () => {
  const r = analyseAttempt({
    questions: sampleAttempt(),
    cohort: { size: 30, min_size: 20, rank: 4, percentile: 88.3, average_score: 101, topper_score: 178, topper_section_scores: { Quant: { score: '47' } } },
  });
  assert.equal(r.sections.find((s) => s.name === 'Quant').topperScore, 47);
  assert.equal(r.sections.find((s) => s.name === 'English').topperScore, null);
});

test('RESULT-9: formatters', () => {
  assert.equal(formatMarks(119, true), '119.00');
  assert.equal(formatMarks(27.5), '27.5');
  assert.equal(formatMarks(-9), '-9');
  assert.equal(formatClock(3492), '58:12');
  assert.equal(formatClock(3725), '1:02:05');
  assert.equal(formatDuration(154), '2m 34s');
  assert.equal(formatDuration(41), '41s');
  assert.equal(formatChance(0.2), '1 in 5');
  assert.equal(formatChance(0.33 / 1.33), '25%');
});

test('RESULT-10: the result page shows no made-up figures and reads the insights RPC', () => {
  const src = read('app/mock-tests/[testId]/result/[attemptId]/page.tsx');
  assert.match(src, /getAttemptResult\(/);
  assert.match(read('lib/mock-tests/attemptApi.ts'), /get_attempt_result_insights/);
  assert.doesNotMatch(src, /84\.5|rankEstimate \|\| 24|Passing Cutoff|averageTimePerQuestion \|\| 42/);
  assert.doesNotMatch(src, /Correct \(\+2\.0\)|Incorrect \(-0\.5\)/);
  const sql = read('supabase/migrations/20261219000002_attempt_result_insights.sql');
  assert.match(sql, /v_attempt\.user_id <> v_user_id AND NOT public\.is_admin/);
  assert.match(sql, /status NOT IN \('submitted', 'timed_out'\)/);
  assert.match(sql, /DISTINCT ON \(a\.user_id\)/);
});

test('RESULT-11: time budget per section, wasted time and time sinks', () => {
  const r = analyseAttempt({
    questions: [
      q('Quant', 1, 'correct', { time_spent_seconds: 60 }),
      q('Quant', 2, 'wrong', { time_spent_seconds: 200 }),
      q('Quant', 3, 'skipped', { time_spent_seconds: 95 }),
      q('English', 1, 'correct', { time_spent_seconds: 20 }),
      q('English', 2, 'wrong', { time_spent_seconds: 40 }),
      q('English', 3, 'skipped', { time_spent_seconds: 10 }),
    ],
    sectionOrder: ['Quant', 'English'],
  });
  const t = analyseTime(r, 10); // 600s for 6 questions → 300s per section
  assert.deepEqual(t.sections.map((s) => [s.name, s.usedSeconds, s.budgetSeconds, s.overSeconds]), [
    ['Quant', 355, 300, 55],
    ['English', 70, 300, -230],
  ]);
  // Quant score 2 − 0.5 = 1.5 in 355s.
  assert.equal(t.sections[0].marksPerMinute, Math.round((1.5 / (355 / 60)) * 100) / 100);
  assert.equal(t.avgCorrectSeconds, 40);
  assert.equal(t.avgWrongSeconds, 120);
  assert.equal(t.unproductiveSeconds, 200 + 95 + 40 + 10);
  assert.equal(t.totalSeconds, 425);
  assert.deepEqual(t.timeSinks.map((s) => s.time_spent_seconds), [200, 95]);
  assert.equal(analyseTime(r, null).sections[0].budgetSeconds, null);
});
