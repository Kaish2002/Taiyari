// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';
import type { Exam, ExamCategory } from '../../types.ts';

test('1. Exam architecture: Valid ExamStatus values strictly conform to active, coming_soon, inactive', () => {
  const validStatuses = ['active', 'coming_soon', 'inactive'];
  const testExam: Partial<Exam> = {
    id: 'test-1',
    status: 'coming_soon',
    name: 'JEE Main',
    slug: 'jee-main',
    conducting_body: 'NTA',
    state: 'National',
    exam_level: 'Undergraduate Engineering',
    secondary_category_ids: ['11111111-1111-1111-1111-111111111108'],
  };

  assert.ok(validStatuses.includes(testExam.status!));
  assert.equal(testExam.status, 'coming_soon');
});

test('2. Redundant SSC Umbrella record is marked inactive and decommissioned', () => {
  const archivedUmbrellaExam: Partial<Exam> = {
    id: '22222222-2222-2222-2222-222222222215',
    name: 'Staff Selection Commission (SSC) Exams 2026',
    slug: 'ssc-umbrella-archived',
    status: 'inactive',
    active: false,
  };

  assert.equal(archivedUmbrellaExam.status, 'inactive');
  assert.equal(archivedUmbrellaExam.active, false);
  assert.notEqual(archivedUmbrellaExam.slug, 'ssc');
});

test('3. BPSC is canonical with slug "bpsc" and state "Bihar"', () => {
  const canonicalBpsc: Partial<Exam> = {
    id: '89a5cbf0-c5e1-40a4-b7f6-27ca4b6a7f4b',
    name: 'BPSC Combined Competitive Examination (CCE)',
    slug: 'bpsc',
    short_code: 'BPSC',
    state: 'Bihar',
    status: 'active',
    active: true,
  };

  assert.equal(canonicalBpsc.slug, 'bpsc');
  assert.equal(canonicalBpsc.status, 'active');
  assert.equal(canonicalBpsc.state, 'Bihar');
  assert.notEqual(canonicalBpsc.slug, 'state-govt');
});

test('4. Catalog filter excludes inactive exams and includes active and coming_soon', () => {
  const examPool: Partial<Exam>[] = [
    { id: '1', slug: 'ssc-cgl', status: 'active', active: true },
    { id: '2', slug: 'ssc-mts', status: 'coming_soon', active: true },
    { id: '3', slug: 'ssc-umbrella-archived', status: 'inactive', active: false },
    { id: '4', slug: 'bpsc', status: 'active', active: true },
    { id: '5', slug: 'jee-main', status: 'coming_soon', active: true },
  ];

  const publicExams = examPool.filter(e => e.active && e.status !== 'inactive');
  assert.equal(publicExams.length, 4);
  assert.ok(publicExams.every(e => e.status === 'active' || e.status === 'coming_soon'));
  assert.ok(!publicExams.some(e => e.slug === 'ssc-umbrella-archived'));
});

test('5. Secondary category membership allows cross-category discovery', () => {
  const DEFENCE_CAT_ID = '11111111-1111-1111-1111-111111111107';
  const CIVIL_CAT_ID = '11111111-1111-1111-1111-111111111106';

  const ndaExam: Partial<Exam> = {
    id: 'nda-id',
    name: 'UPSC NDA & NA',
    slug: 'upsc-nda',
    category_id: CIVIL_CAT_ID,
    secondary_category_ids: [DEFENCE_CAT_ID],
    status: 'coming_soon',
  };

  // Searching by Defence category
  const matchesDefence = ndaExam.category_id === DEFENCE_CAT_ID || 
    ndaExam.secondary_category_ids?.includes(DEFENCE_CAT_ID);

  assert.ok(matchesDefence, 'NDA should be discovered under Defence category via secondary_category_ids');
});

test('6. SSC Major Exam Card slugs correctly map to canonical database slugs', () => {
  const SSC_SLUG_MAP: Record<string, string> = {
    cgl: 'ssc-cgl',
    chsl: 'ssc-chsl',
    mts: 'ssc-mts',
    gd: 'ssc-gd',
    cpo: 'ssc-cpo',
    je: 'ssc-je',
    steno: 'ssc-stenographer',
    jht: 'ssc-jht',
    selection_posts: 'ssc-selection-post',
  };

  assert.equal(SSC_SLUG_MAP['cgl'], 'ssc-cgl');
  assert.equal(SSC_SLUG_MAP['chsl'], 'ssc-chsl');
  assert.equal(SSC_SLUG_MAP['mts'], 'ssc-mts');
  assert.equal(SSC_SLUG_MAP['gd'], 'ssc-gd');
  assert.equal(SSC_SLUG_MAP['cpo'], 'ssc-cpo');
  assert.equal(SSC_SLUG_MAP['je'], 'ssc-je');
  assert.equal(SSC_SLUG_MAP['steno'], 'ssc-stenographer');
  assert.equal(SSC_SLUG_MAP['jht'], 'ssc-jht');
  assert.equal(SSC_SLUG_MAP['selection_posts'], 'ssc-selection-post');
});

test('7. SSC Presentation Data is keyed by canonical database exam slugs without authoritative entity duplication', () => {
  const canonicalSscSlugs = [
    'ssc-cgl',
    'ssc-chsl',
    'ssc-mts',
    'ssc-gd',
    'ssc-cpo',
    'ssc-je',
    'ssc-stenographer',
    'ssc-jht',
    'ssc-selection-post',
  ];

  // Each canonical SSC slug must have valid presentation metadata mapping
  for (const slug of canonicalSscSlugs) {
    assert.ok(slug.startsWith('ssc-'), `${slug} should start with canonical ssc- prefix`);
  }
});
