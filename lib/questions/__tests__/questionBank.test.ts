import test from 'node:test';
import assert from 'node:assert/strict';
import { hasSameOptions, normalizeQuestionText } from '../questionText.ts';
import { findLinkedSection, findLinkedTopic, pickPracticeIds } from '../practiceSelection.ts';
import { ilikeAny } from '../searchFilter.ts';

test('duplicate check ignores case, spacing, punctuation and formatting tags', () => {
  assert.equal(normalizeQuestionText('<p>What is  DNA?</p>'), normalizeQuestionText('what is dna'));
});

test('duplicate check keeps Hindi questions, operators and comparisons apart', () => {
  assert.notEqual(normalizeQuestionText('भारत की राजधानी क्या है?'), '');
  assert.notEqual(normalizeQuestionText('भारत की राजधानी'), normalizeQuestionText('नेपाल की राजधानी'));
  assert.notEqual(normalizeQuestionText('Find 2 + 3'), normalizeQuestionText('Find 2 - 3'));
  assert.notEqual(normalizeQuestionText('If a<b and c>d'), normalizeQuestionText('If a<x and y>d'));
});

test('options match in any order, and differ when one differs', () => {
  assert.equal(hasSameOptions(['Delhi', 'Agra', null], ['agra', 'Delhi', '']), true);
  assert.equal(hasSameOptions(['Delhi', 'Agra'], ['Delhi', 'Pune']), false);
});

const topics = [
  { id: 't1', name: 'Percentage', slug: 'percentage-t1', section_id: 's1', parent_topic_id: null },
  { id: 't2', name: 'Percentage', slug: 'percentage-t2', section_id: 's2', parent_topic_id: null },
  { id: 't3', name: 'Time & Work', slug: 'time-work', section_id: 's2', parent_topic_id: null },
];

test('topic links work with an id, slug or name, and prefer the linked section', () => {
  assert.equal(findLinkedTopic(topics, 't2')?.id, 't2');
  assert.equal(findLinkedTopic(topics, 'time-work')?.id, 't3');
  assert.equal(findLinkedTopic(topics, 'Time and Work')?.id, 't3');
  assert.equal(findLinkedTopic(topics, 'percentage')?.id, 't1');
  assert.equal(findLinkedTopic(topics, 'percentage', 's2')?.id, 't2');
  assert.equal(findLinkedTopic(topics, 'Genetics'), null);
});

test('section links match part of a name only when it is unambiguous', () => {
  const sections = [
    { id: 'a', name: 'General Awareness', slug: 'general-awareness' },
    { id: 'b', name: 'General Intelligence & Reasoning', slug: 'reasoning-1' },
  ];
  assert.equal(findLinkedSection(sections, 'reasoning')?.id, 'b');
  assert.equal(findLinkedSection(sections, 'general'), null);
});

test('drills use new questions first, then wrong ones, then solved ones', () => {
  const last = new Map([['solved', true], ['wrong', false]]);
  const ids = ['solved', 'wrong', 'new1', 'new2'];
  for (let i = 0; i < 50; i++) {
    assert.deepEqual(pickPracticeIds(ids, last, 2).sort(), ['new1', 'new2']);
    assert.deepEqual(pickPracticeIds(ids, last, 3).sort(), ['new1', 'new2', 'wrong']);
  }
  assert.equal(pickPracticeIds(ids, last, 10).length, 4);
});

test('drills reach the whole pool, not only the first questions', () => {
  const ids = Array.from({ length: 40 }, (_, i) => `q${i}`);
  const seen = new Set<string>();
  for (let i = 0; i < 100; i++) pickPracticeIds(ids, new Map(), 10).forEach((id) => seen.add(id));
  assert.equal(seen.size, 40);
});

test('search text is quoted and escaped', () => {
  assert.equal(ilikeAny(['a', 'b'], 'x, (y)'), 'a.ilike."%x, (y)%",b.ilike."%x, (y)%"');
  assert.equal(ilikeAny(['a'], '50%'), 'a.ilike."%50\\\\%%"');
  assert.equal(ilikeAny(['a'], '"hi"'), 'a.ilike."%\\"hi\\"%"');
});
