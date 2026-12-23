import test from 'node:test';
import assert from 'node:assert/strict';
import { describeTargets, targetLabel, toggleChoice, type ExamRow } from '../targets.ts';

const SSC: ExamRow = { id: '22222222-2222-2222-2222-222222222201', name: 'SSC', slug: 'ssc', category: { slug: 'ssc' } };
const UPSC: ExamRow = { id: '22222222-2222-2222-2222-222222222214', name: 'UPSC Civil Services (CSE) 2026', slug: 'upsc' };
const BANK: ExamRow = { id: '22222222-2222-2222-2222-222222222299', name: 'IBPS PO 2026', slug: 'ibps-po' };
const REMOVED = '33333333-3333-3333-3333-333333333333';
const ROWS = [SSC, UPSC, BANK];

test('stored exams read by their short name, whatever way they were stored', () => {
  assert.equal(targetLabel(describeTargets([SSC.id], ROWS)), 'SSC');
  assert.equal(targetLabel(describeTargets([UPSC.id, 'neet'], ROWS)), 'UPSC CSE, NEET UG');
  assert.equal(targetLabel(describeTargets(['SSC CGL', SSC.id], ROWS)), 'SSC');
  assert.equal(targetLabel(describeTargets([BANK.id, 'CAT'], ROWS)), 'IBPS PO 2026, CAT');
  assert.equal(targetLabel(describeTargets([REMOVED], ROWS)), '');
  assert.equal(targetLabel(describeTargets([], ROWS)), '');
  assert.equal(targetLabel(describeTargets([SSC.id, 'neet', 'CAT'], ROWS), true), 'SSC +2');
  assert.equal(targetLabel(describeTargets(['SSC CGL', SSC.id], ROWS), true), 'SSC');
});

test('choosing an exam adds it and choosing it again removes every form of it', () => {
  assert.deepEqual(toggleChoice([], 'ssc', ROWS), ['ssc']);
  assert.deepEqual(toggleChoice([SSC.id], 'neet', ROWS), [SSC.id, 'neet']);
  assert.deepEqual(toggleChoice(['SSC CGL', UPSC.id, SSC.id], 'ssc', ROWS), [UPSC.id]);
});

test('an exam that the student typed in is never dropped or mixed up with another one', () => {
  assert.equal(describeTargets(['CAT'], ROWS)[0].choice, null);
  assert.deepEqual(toggleChoice(['CAT', REMOVED], 'ssc', ROWS), ['CAT', REMOVED, 'ssc']);
  assert.deepEqual(toggleChoice(['CAT', REMOVED, 'ssc'], 'ssc', ROWS), ['CAT', REMOVED]);
});
