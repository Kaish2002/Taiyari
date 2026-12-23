import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { LiveForm } from '../../types.ts';
import { formPlaces, orderByRank, parseListSettings, parseRanks, placeForm, type FormRanks } from '../formRanks.ts';
import { getIndianTodayDateString } from '../../utils/deadlineHelper.ts';

const day = (offset: number) => new Date(Date.parse(getIndianTodayDateString()) + offset * 86_400_000).toISOString().slice(0, 10);
const form = (id: string, last: number, start = -5) => ({ id, title: id, application_start_date: day(start), application_last_date: day(last) }) as LiveForm;
const order = (forms: LiveForm[], ranks: FormRanks) => orderByRank(forms, ranks).map((f) => f.id).join(' ');

/** Six open forms, a to f by last date. */
const FORMS = ['a', 'b', 'c', 'd', 'e', 'f'].map((id, index) => form(id, index + 1));

test('without ranks the list follows the last date, then come upcoming and closed forms', () => {
  const forms = [form('closed', -1, -30), form('opens', 30, 2), form('late', 20), form('soon', 1)];
  assert.equal(order(forms, {}), 'soon late opens closed');
  // The same day gives the same order, whatever order the forms arrive in
  assert.equal(order([form('y', 3), form('x', 3)], {}), 'x y');
  assert.equal(order([form('x', 3), form('y', 3)], {}), 'x y');
});

test('a ranked form holds its place and the others fill the gaps by last date', () => {
  assert.equal(order(FORMS, { f: 1 }), 'f a b c d e');
  assert.equal(order(FORMS, { f: 2, e: 4 }), 'a f b e c d');
  assert.equal(order(FORMS, { a: 6 }), 'b c d e f a');
  // A new form with an early last date does not move the ranked ones
  assert.equal(order([...FORMS, form('new', 0)], { f: 2 }), 'new f a b c d e');
});

test('a typed number moves the form exactly there and nothing else changes order', () => {
  const ids = FORMS.map((f) => f.id);
  for (const start of [{}, { e: 1 }, { c: 1, a: 2, f: 5 }] as FormRanks[]) {
    for (const id of ids) {
      for (let place = 1; place <= ids.length; place += 1) {
        const expected = order(FORMS, start).split(' ').filter((other) => other !== id);
        expected.splice(place - 1, 0, id);
        const ranks = placeForm(FORMS, start, id, place);
        assert.equal(order(FORMS, ranks), expected.join(' '), `${id} to ${place}`);
        assert.equal(ranks[id], place);
        assert.deepEqual(Object.keys(ranks).sort(), Array.from(new Set([...Object.keys(start), id])).sort());
      }
    }
  }
});

test('a number outside the list means the first or the last place', () => {
  assert.equal(order(FORMS, placeForm(FORMS, {}, 'c', 99)), 'a b d e f c');
  assert.equal(placeForm(FORMS, {}, 'c', 99).c, 6);
  assert.equal(order(FORMS, placeForm(FORMS, {}, 'c', 0)), 'c a b d e f');
});

test('a cleared rank sorts the form by last date again and closes the gap', () => {
  const ranks = placeForm(FORMS, { f: 1, e: 2, d: 3 }, 'e', null);
  assert.deepEqual(ranks, { f: 1, d: 2 });
  assert.equal(order(FORMS, ranks), 'f d a b c e');
});

test('when a ranked form closes or is deleted the next ones move up', () => {
  const forms = [form('closed', -1, -30), ...FORMS];
  assert.equal(order(forms, { closed: 1, f: 2, e: 3 }), 'f e a b c d closed');
  assert.equal(order(forms, { f: 1, deleted: 2, e: 3 }), 'f e a b c d closed');
  // An extended last date brings the form back to its place
  assert.equal(order([form('closed', 9), ...FORMS], { closed: 1, f: 2, e: 3 }), 'closed f e a b c d');
});

test('every open and upcoming form has a number, a closed one has none', () => {
  const places = formPlaces([form('closed', -1, -30), form('opens', 30, 2), ...FORMS], { opens: 2 });
  assert.deepEqual(Object.fromEntries(places), { a: 1, opens: 2, b: 3, c: 4, d: 5, e: 6, f: 7 });
});

test('no stored value loses or repeats a form', () => {
  for (const value of [null, undefined, 'x', [], {}, { ranks: [1, 2] }, { ranks: { a: 0, b: -1, c: 1.5, d: '2' } }]) assert.deepEqual(parseRanks(value), {});
  assert.deepEqual(parseRanks({ ranks: { a: 3, b: null } }), { a: 3 });
  for (const ranks of [{ a: 2, b: 2, c: 2 }, { f: 500, e: 500 }] as FormRanks[]) assert.equal(order(FORMS, ranks).split(' ').sort().join(' '), 'a b c d e f');
  assert.deepEqual(parseListSettings([{ key: 'live_forms_ranks', value: { ranks: { a: 1 } } }]), { priorityIds: [], ranks: { a: 1 } });
  assert.deepEqual(parseListSettings(null), { priorityIds: [], ranks: {} });
});
