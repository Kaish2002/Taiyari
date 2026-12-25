// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';
import { countQuestions, fetchAllRows, pyqYearsOf } from '../questionCounts.ts';

test('reads past the 1,000 row limit, each row once', async () => {
  const all = Array.from({ length: 2350 }, (_, i) => i);
  const rows = await fetchAllRows(async (from, to) => ({ data: all.slice(from, to + 1), error: null, count: all.length }));
  assert.deepEqual(rows, all);
});

test('a failed page is an error, not a shorter list', async () => {
  await assert.rejects(fetchAllRows(async (from) => (from ? { data: null, error: { message: 'down' } } : { data: [1], error: null, count: 1500 })));
});

test('counts by section, topic and year, per exam', () => {
  const q = { exam_id: 'neet', section_id: 's', exam_topic_id: 't', subject_id: null, topic_id: null, year: 2024, is_pyq: true };
  const counts = countQuestions([...Array(5).fill(q), { ...q, year: 2023 }, { ...q, exam_id: 'upsc' }, { ...q, is_pyq: false, year: 2020 }]);
  assert.equal(counts.topics['neet:t'], 7);
  assert.equal(counts.sections['upsc:s'], 1);
  assert.deepEqual(pyqYearsOf(counts, 'neet'), [2024]);
});
