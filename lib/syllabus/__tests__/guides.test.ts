import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SYLLABUS_GUIDES } from '../index.ts';
import { pick } from '../types.ts';

const DEVANAGARI = /[\u0900-\u097F]/;

for (const guide of SYLLABUS_GUIDES) {
  test(`${guide.slug}: titles fit in search results and Hindi is Hindi`, () => {
    for (const lang of ['en', 'hi'] as const) assert.ok(pick(guide.seoTitle, lang).length <= 60, pick(guide.seoTitle, lang));
    for (const text of [guide.description, guide.lead, ...guide.faqs.flatMap((f) => [f.q, f.a])]) {
      assert.match(pick(text, 'hi'), DEVANAGARI);
      assert.doesNotMatch(pick(text, 'en'), DEVANAGARI);
    }
  });

  test(`${guide.slug}: section ids are unique and tables are even`, () => {
    const ids = guide.sections.map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const s of guide.sections) {
      if (s.kind === 'table') for (const row of s.rows) assert.equal(row.length, s.head?.length ?? 2, `${s.id}: ${pick(row[0], 'en')}`);
    }
  });

  test(`${guide.slug}: category posts add up to the total`, () => {
    const posts = guide.sections.find((s) => s.id === 'posts');
    if (posts?.kind !== 'table') return;
    const number = (cell: unknown) => Number(String(cell).replace(/,/g, ''));
    const total = posts.rows[posts.rows.length - 1];
    for (let col = 1; col < total.length; col++) {
      assert.equal(posts.rows.slice(0, -1).reduce((sum, row) => sum + number(row[col]), 0), number(total[col]));
    }
  });
}
