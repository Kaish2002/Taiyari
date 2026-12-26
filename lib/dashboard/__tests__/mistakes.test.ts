import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bySubject, placeOf, type Mistake } from '../mistakes.ts';

test('MISTAKES-1: a UPSC paper is split into its subjects, other exams keep their sections', () => {
  const gs = { name: 'General Studies (Paper 1)', slug: 'general-studies-paper-1' };
  assert.deepEqual(placeOf({ section: gs, exam_topic: { name: 'Modern India' }, chapterName: 'History of India & Indian National Movement' }), { subject: 'Indian History', chapter: 'Modern India' });
  assert.deepEqual(placeOf({ section: gs, exam_topic: { name: 'Indian Polity & Governance' } }), { subject: 'Polity', chapter: '' });
  assert.deepEqual(placeOf({ section: gs, exam_topic: { name: 'Miscellaneous' } }), { subject: 'Other topics', chapter: '' });
  assert.deepEqual(placeOf({ section: gs }), { subject: 'Gen. Studies', chapter: '' });
  assert.deepEqual(placeOf({ section: { name: 'Physics', slug: 'physics' }, exam_topic: { name: 'Optics' } }), { subject: 'Physics', chapter: 'Optics' });
  assert.deepEqual(placeOf({ subject: { name: 'Reasoning' } }), { subject: 'Reasoning', chapter: '' });
  assert.equal(placeOf({}).subject, 'General');
});

test('MISTAKES-2: the subject with the most mistakes comes first, its newest mistake on top', () => {
  const mistake = (id: string, subject: string): Mistake => ({ id, questionId: id, subject, chapter: '', text: '', chosen: null });
  const groups = bySubject([mistake('1', 'Polity'), mistake('2', 'History'), mistake('3', 'History')]);
  assert.deepEqual(groups.map((g) => [g.subject, g.mistakes.map((m) => m.id)]), [['History', ['2', '3']], ['Polity', ['1']]]);
});
