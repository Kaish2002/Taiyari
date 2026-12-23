import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canStayOnTop, movePriority, parsePriorityIds, splitByPriority } from '../priorityForms.ts';
import { getIndianTodayDateString } from '../../utils/deadlineHelper.ts';

const day = (offset: number) => new Date(Date.parse(getIndianTodayDateString()) + offset * 86_400_000).toISOString().slice(0, 10);
const form = (id: string, start: number, last: number) => ({ id, application_start_date: day(start), application_last_date: day(last) });

test('the stored priority list survives anything unexpected', () => {
  assert.deepEqual(parsePriorityIds({ ids: ['a', 'b'] }), ['a', 'b']);
  assert.deepEqual(parsePriorityIds({ ids: ['a', 'a', '', 7, null, 'b'] }), ['a', 'b']);
  for (const value of [null, undefined, 'a', [], {}, { ids: 'a' }]) assert.deepEqual(parsePriorityIds(value), []);
});

test('priority forms come first in the order the admin chose', () => {
  const forms = [form('soonest', -5, 1), form('second', -5, 9), form('first', -5, 30), form('later', -5, 40)];
  const { top, rest } = splitByPriority(forms, ['first', 'second']);
  assert.deepEqual(top.map((f) => f.id), ['first', 'second']);
  assert.deepEqual(rest.map((f) => f.id), ['soonest', 'later']);
});

test('a closed or deleted form gives up its place on top', () => {
  const forms = [form('closed', -30, -1), form('today', -5, 0), form('opens-soon', 3, 30)];
  const { top, rest } = splitByPriority(forms, ['deleted', 'closed', 'opens-soon', 'today']);
  assert.deepEqual(top.map((f) => f.id), ['opens-soon', 'today']);
  assert.deepEqual(rest.map((f) => f.id), ['closed']);
  assert.equal(canStayOnTop(form('x', -30, -1)), false);
});

test('without priority forms the list stays as it was', () => {
  const forms = [form('a', -5, 1), form('b', -5, 2)];
  assert.deepEqual(splitByPriority(forms, []), { top: [], rest: forms });
});

test('a priority form moves to the typed place and stops at the ends', () => {
  assert.deepEqual(movePriority(['a', 'b', 'c'], 'c', 2), ['a', 'c', 'b']);
  assert.deepEqual(movePriority(['a', 'b', 'c'], 'a', 3), ['b', 'c', 'a']);
  assert.deepEqual(movePriority(['a', 'b', 'c'], 'b', 2), ['a', 'b', 'c']);
  assert.deepEqual(movePriority(['a', 'b', 'c'], 'c', 0), ['c', 'a', 'b']);
  assert.deepEqual(movePriority(['a', 'b', 'c'], 'a', 40), ['b', 'c', 'a']);
  assert.deepEqual(movePriority(['a', 'b'], 'missing', 1), ['a', 'b']);
});
