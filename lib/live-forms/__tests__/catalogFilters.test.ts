import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { LiveForm } from '../../types.ts';
import { examDateOrder, filterForms, sortForms, type CatalogFilters } from '../catalogFilters.ts';
import { getIndianTodayDateString } from '../../utils/deadlineHelper.ts';

const day = (offset: number) => new Date(Date.parse(getIndianTodayDateString()) + offset * 86_400_000).toISOString().slice(0, 10);
const form = (id: string, start: number, last: number, more: Partial<LiveForm> = {}) =>
  ({ id, title: id, organization: 'Board', category: 'Police', eligibility: '12th pass', application_start_date: day(start), application_last_date: day(last), created_at: day(-1), ...more }) as LiveForm;

const ALL: CatalogFilters = { status: 'all', category: 'All', qualification: 'All Qualifications', query: '' };
const ids = (forms: LiveForm[]) => forms.map((f) => f.id);

test('each tab shows the right forms', () => {
  const forms = [form('open', -5, 20), form('closing', -5, 2), form('today', -5, 0), form('upcoming', 4, 30), form('closed', -30, -2)];
  const tab = (status: string, priority: string[] = []) => ids(filterForms(forms, { ...ALL, status }, priority));
  assert.deepEqual(tab('open'), ['open', 'closing', 'today']);
  assert.deepEqual(tab('closing_soon'), ['closing', 'today']);
  assert.deepEqual(tab('upcoming'), ['upcoming']);
  assert.deepEqual(tab('closed'), ['closed']);
  assert.equal(tab('all').length, 5);
  // The admin put it on top, so students see it on the first tab before it opens. A closed one stays hidden.
  assert.deepEqual(tab('open', ['upcoming', 'closed']), ['open', 'closing', 'today', 'upcoming']);
});

test('the qualification filter agrees with the qualification on the card', () => {
  const forms = [
    form('graduate', -5, 20, { eligibility: 'Graduate in any subject', educational_qualification: 'All posts: Degree. For ex-servicemen, 12th pass is enough. Needs recognition by the state' }),
    form('twelfth', -5, 20, { eligibility: '12th pass from a recognised board' }),
    form('tenth', -5, 20, { eligibility: '10th pass from a school in the state', educational_qualification: 'All posts: 10th pass or ITI' }),
    form('diploma', -5, 20, { eligibility: 'Diploma in engineering' }),
  ];
  const pick = (qualification: string) => ids(filterForms(forms, { ...ALL, qualification }));
  assert.deepEqual(pick('Graduate'), ['graduate']);
  assert.deepEqual(pick('12th Pass'), ['twelfth']);
  assert.deepEqual(pick('10th Pass'), ['tenth']);
  assert.deepEqual(pick('Diploma'), ['diploma']);
  assert.deepEqual(pick('Post Graduate'), []);
  assert.equal(pick('Any Qualification').length, 4);
});

test('category and search narrow the list together', () => {
  const forms = [form('AP Police SI', -5, 20), form('AP Group 1', -5, 20, { category: 'State Government' }), form('UP Police', -5, 20)];
  assert.deepEqual(ids(filterForms(forms, { ...ALL, category: 'Police', query: ' ap ' })), ['AP Police SI']);
  assert.deepEqual(ids(filterForms(forms, { ...ALL, query: 'state gov' })), ['AP Group 1']);
});

test('forms sort by last date, posts and exam date', () => {
  const forms = [
    form('late', -5, 20, { vacancies: '1,438 posts', exam_date: '4 April 2027 (tentative)' }),
    form('closed', -30, -2, { vacancies: '50', exam_date: 'Based on GATE score' }),
    form('soon', -5, 1, { vacancies: 'No posts', exam_date: '28 February 2027 (prelims)' }),
    form('middle', -5, 9, { vacancies: '2954', exam_date: 'April 2027' }),
  ];
  assert.deepEqual(ids(sortForms(forms, 'deadline_soonest')), ['soon', 'middle', 'late', 'closed']);
  assert.deepEqual(ids(sortForms(forms, 'most_vacancies')), ['middle', 'late', 'closed', 'soon']);
  assert.deepEqual(ids(sortForms(forms, 'exam_date')), ['soon', 'late', 'middle', 'closed']);
  assert.deepEqual(ids(sortForms(forms, 'alphabetical')), ['closed', 'late', 'middle', 'soon']);
  assert.deepEqual(ids(forms), ['late', 'closed', 'soon', 'middle'], 'the list that came in is not changed');
});

test('exam dates typed as text are read in calendar order', () => {
  const inOrder = ['16 January 2027 (tentative)', '1 February 2027 (Phase 1)', '26 and 27 February 2027', '2027-03-01', '13 and 14 March 2027', 'March 2027', '11 April 2027', 'Based on GATE, NET or CLAT score'];
  const shuffled = [...inOrder].reverse();
  assert.deepEqual(shuffled.sort((a, b) => examDateOrder(a) - examDateOrder(b) || 0), inOrder);
  assert.equal(examDateOrder(null), Number.POSITIVE_INFINITY);
  assert.equal(examDateOrder('The exam may be held later'), Number.POSITIVE_INFINITY);
});
