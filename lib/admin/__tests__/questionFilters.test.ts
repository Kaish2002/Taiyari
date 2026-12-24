import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyQuestionFilters } from '../questionFilters.ts';

function record() {
  const calls: string[] = [];
  const query: any = new Proxy({}, { get: (_t, name) => (...args: unknown[]) => { calls.push(`${String(name)} ${JSON.stringify(args)}`); return query; } });
  return { query, calls };
}

test('no filters leave the query alone', () => {
  const { query, calls } = record();
  applyQuestionFilters(query, {});
  assert.deepEqual(calls, []);
});

test('subject, topic with subtopics and origin all narrow the query', () => {
  const { query, calls } = record();
  applyQuestionFilters(query, { sectionId: 's', topicIds: ['t', 't1'], source: 'pyq', difficulty: 'easy' });
  assert.deepEqual(calls, ['eq ["section_id","s"]', 'in ["exam_topic_id",["t","t1"]]', 'eq ["difficulty","easy"]', 'eq ["origin_type","pyq"]']);
});

test('a question number opens one question instead of searching the text', () => {
  const { query, calls } = record();
  applyQuestionFilters(query, { questionId: 'q', search: 'AP11' });
  assert.deepEqual(calls, ['eq ["id","q"]']);
});
