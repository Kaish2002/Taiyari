import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDailyPlan, getEffectivePlanDate, topicHref, type PlanInput } from '../dailyStudyPlan.ts';

const SSC = { name: 'SSC', slug: 'ssc' };
const input = (changes: Partial<PlanInput> = {}): PlanInput => ({
  date: '2026-12-24',
  exam: SSC,
  open: { questions: 0, papers: 0, mocks: 0 },
  answeredToday: 0,
  dueCount: 0,
  weakTopic: null,
  mistakeCount: 0,
  hadMockThisWeek: false,
  article: null,
  didQuizToday: false,
  closingForms: 0,
  savedClosing: [],
  doneIds: new Set(),
  ...changes,
});
const kinds = (changes: Partial<PlanInput>) => buildDailyPlan(input(changes)).map((task) => task.kind);
const everything = { questions: 100, papers: 8, mocks: 2 };

test('PLAN-1: nothing is offered that students cannot open yet', () => {
  assert.deepEqual(kinds({}), []);
  assert.deepEqual(kinds({ closingForms: 14 }), ['forms']);
  // Current affairs, the daily quiz, notes and the revision page still say "Coming soon"
  const links = buildDailyPlan(input({ open: everything, closingForms: 3, weakTopic: { id: 't1', name: 'Percentage', percent: 42, examId: 'e1' } })).map((task) => task.href);
  for (const closed of ['/current-affairs', '/study-material', '/revision']) assert.ok(!links.some((href) => href.startsWith(closed)), closed);
});

test('PLAN-2: practice comes first and is done by itself after ten answers', () => {
  const [practice] = buildDailyPlan(input({ open: everything }));
  assert.equal(practice.kind, 'practice');
  assert.equal(practice.href, '/pyqs/practice?mode=today');
  assert.equal(practice.isDone, false);
  assert.equal(buildDailyPlan(input({ open: everything, answeredToday: 6 }))[0].detail, '4 more to go');
  assert.equal(buildDailyPlan(input({ open: everything, answeredToday: 10 }))[0].isDone, true);
  assert.equal(buildDailyPlan(input({ open: everything, dueCount: 7 }))[0].detail, 'New ones and old mistakes');
});

test('PLAN-3: a weak topic opens its own practice, in its own exam', () => {
  const tasks = buildDailyPlan(input({ open: everything, weakTopic: { id: 't1', name: 'Percentage', percent: 42, examId: 'e1' }, mistakeCount: 9 }));
  const topic = tasks.find((task) => task.kind === 'topic');
  assert.equal(topic?.title, 'Practise Percentage');
  assert.equal(topic?.href, '/pyqs/practice?mode=adaptive&exam=e1&topic=t1');
  assert.ok(!tasks.some((task) => task.kind === 'mistakes'));
  assert.deepEqual(kinds({ open: everything, mistakeCount: 3 }).slice(0, 2), ['practice', 'mistakes']);
  assert.equal(topicHref({ id: null, examId: null }), '/pyqs/practice?mode=adaptive');
});

test('PLAN-4: one mock test a week, past papers on the other days', () => {
  assert.ok(kinds({ open: everything }).includes('mock'));
  assert.ok(!kinds({ open: everything }).includes('paper'));
  assert.ok(kinds({ open: everything, hadMockThisWeek: true }).includes('paper'));
  assert.deepEqual(kinds({ open: { questions: 0, papers: 8, mocks: 0 }, exam: { name: 'NEET UG 2026', slug: 'neet' } }), ['paper']);
});

test('PLAN-5: job forms are left out for medical students, unless they saved one', () => {
  const neet = { name: 'NEET UG 2026', slug: 'neet' };
  assert.deepEqual(kinds({ exam: neet, closingForms: 14 }), []);
  const savedClosing = [{ title: 'AIIMS NORCET 11', daysLeft: 1 }, { title: 'SBI PO 2026', daysLeft: 3 }];
  const [saved] = buildDailyPlan(input({ exam: neet, closingForms: 14, savedClosing }));
  assert.deepEqual([saved.title, saved.detail], ['A form you saved closes tomorrow', 'AIIMS NORCET 11']);
  assert.equal(buildDailyPlan(input({ closingForms: 14, savedClosing }))[0].detail, 'You saved 2 of them. The first closes tomorrow.');
  assert.equal(buildDailyPlan(input({ closingForms: 14, savedClosing: savedClosing.slice(1) }))[0].detail, 'You saved one of them. It closes in 3 days.');
  assert.equal(buildDailyPlan(input({ closingForms: 1 }))[0].title, '1 form closing soon');
  assert.deepEqual(kinds({ exam: null, closingForms: 2, open: everything }), ['forms']);
});

test('PLAN-6: a published article joins the plan, and ticks last all day', () => {
  const article = { title: 'New rules for bank mergers', slug: 'bank-mergers' };
  const [news] = buildDailyPlan(input({ article }));
  assert.equal(news.href, '/current-affairs/bank-mergers');
  assert.equal(buildDailyPlan(input({ article, doneIds: new Set([news.id]) }))[0].isDone, true);
  assert.equal(buildDailyPlan(input({ article, date: '2026-12-25', doneIds: new Set([news.id]) }))[0].isDone, false);
});

test('PLAN-7: the day changes at midnight in India', () => {
  assert.equal(getEffectivePlanDate(new Date('2026-12-23T18:29:00Z')), '2026-12-23');
  assert.equal(getEffectivePlanDate(new Date('2026-12-23T18:31:00Z')), '2026-12-24');
});
