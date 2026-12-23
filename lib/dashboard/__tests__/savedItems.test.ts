import { test } from 'node:test';
import assert from 'node:assert/strict';
import { savedItems } from '../savedItems.ts';
import { getIndianTodayDateString } from '../../utils/deadlineHelper.ts';

const inDays = (days: number) => getIndianTodayDateString(new Date(Date.now() + days * 86_400_000));
const form = (changes = {}) => ({ id: 'f1', slug: 'sbi-po', title: 'SBI PO 2026', category: 'Banking' as const, application_start_date: inDays(-20), application_last_date: inDays(2), ...changes });
const saved = (metadata: object, content_type = 'live_form', content_id = 'f1') => ({ id: 'b1', content_type, content_id, metadata });

test('SAVED-1: a saved form shows the date it has now, not the one it had when it was saved', () => {
  const [item] = savedItems([saved({ title: 'Old title', last_date: inDays(-3) })], [form()]);
  assert.deepEqual([item.title, item.detail, item.href, item.form?.lastDate, item.form?.isUrgent], ['SBI PO 2026', '2 days left', '/live-forms/sbi-po', inDays(2), true]);
  assert.equal(savedItems([saved({})], [form({ application_last_date: inDays(0) })])[0].detail, 'Last day');
  assert.equal(savedItems([saved({})], [form({ application_start_date: inDays(3), application_last_date: inDays(30) })])[0].detail, 'Opens soon');
});

test('SAVED-2: a closed form still opens its own page', () => {
  const [item] = savedItems([saved({ slug: 'sbi-po', title: 'SBI PO 2026', category: 'Banking', last_date: '2026-11-01' })], []);
  assert.deepEqual([item.detail, item.href, item.form?.isClosed, item.form?.lastDate], ['Closed', '/live-forms/sbi-po', true, '2026-11-01']);
});

test('SAVED-2b: closed forms come after everything that still matters', () => {
  const rows = [{ ...saved({ title: 'Closed' }, 'live_form', 'gone'), id: 'closed' }, { ...saved({ title: 'A question' }, 'question', 'q1'), id: 'question' }, { ...saved({}), id: 'open' }];
  assert.deepEqual(savedItems(rows, [form()]).map((item) => item.id), ['question', 'open', 'closed']);
});

test('SAVED-3: a saved question opens itself, and a formula that was cut in half is left out', () => {
  const [item] = savedItems([saved({ title: 'If $x = 2$, find $\\frac{x', subject: 'Maths' }, 'question', 'q1')], []);
  assert.deepEqual([item.title, item.detail, item.href], ['If $x = 2$, find…', 'Maths', '/pyqs/practice?qid=q1']);
});

test('SAVED-4: a form in its correction window says so', () => {
  const [item] = savedItems([saved({})], [form({ application_last_date: inDays(-2), correction_start_date: inDays(-1), correction_last_date: inDays(1) })]);
  assert.deepEqual([item.detail, item.form?.isClosed, item.form?.isUrgent], ['Only corrections', false, false]);
});
