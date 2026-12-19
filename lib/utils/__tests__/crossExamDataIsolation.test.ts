// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';
import { CANONICAL_EXAMS_REGISTRY, getCanonicalExam } from '../../exams/canonicalExamRegistry.ts';

const ACTIVE_SLUGS = ['upsc', 'ssc', 'neet'];

const REMOVED_SLUGS = ['bpsc', 'ctet', 'cuet', 'ibps-po', 'rrb-ntpc', 'sbi-po', 'ssc-chsl'];

test('1. Only the 3 active exams (UPSC, SSC, NEET) are registered in canonicalExamRegistry', () => {
  assert.deepEqual(Object.keys(CANONICAL_EXAMS_REGISTRY).sort(), ['neet', 'ssc', 'upsc']);

  ACTIVE_SLUGS.forEach((slug) => {
    const canonical = getCanonicalExam(slug);
    assert.ok(canonical, `Canonical entry must exist for ${slug}`);
    assert.ok(canonical.name, `${slug} must have a valid name`);
    assert.ok(canonical.conducting_body, `${slug} must have a conducting body`);
    assert.ok(canonical.eligibility, `${slug} must have explicit eligibility criteria`);
    assert.ok(canonical.selection_process, `${slug} must have explicit selection process`);
    assert.ok(canonical.exam_pattern?.tiers?.length > 0, `${slug} must have at least one exam tier`);
    assert.ok(canonical.syllabus?.sections?.length > 0, `${slug} must have syllabus sections`);
    assert.ok(canonical.important_dates?.length > 0, `${slug} must have timeline dates`);
  });

  REMOVED_SLUGS.forEach((slug) => {
    assert.equal(getCanonicalExam(slug), null, `Removed exam ${slug} must return null`);
  });
});

test('2. UPSC and SSC are strictly isolated from NEET medical content', () => {
  for (const slug of ['upsc', 'ssc']) {
    const exam = getCanonicalExam(slug);
    assert.ok(exam);
    const text = JSON.stringify(exam).toLowerCase();

    assert.ok(!text.includes('17 years of age'), `${slug} must not contain NEET age limit`);
    assert.ok(!text.includes('minimum 50% aggregate marks in pcb'), `${slug} must not contain NEET PCB 50% marks`);
    assert.ok(!text.includes('physics, chemistry, biology'), `${slug} must not contain PCB subject requirement`);
    assert.ok(!text.includes('botany'), `${slug} must not contain Botany section`);
    assert.ok(!text.includes('zoology'), `${slug} must not contain Zoology section`);
    assert.ok(!text.includes('mbbs'), `${slug} must not contain MBBS reference`);
    assert.ok(!text.includes('bds'), `${slug} must not contain BDS reference`);
    assert.ok(!text.includes('mcc aiq'), `${slug} must not contain MCC counselling reference`);
    assert.ok(!text.includes('neet'), `${slug} must not contain NEET reference`);
  }
});

test('3. Non-NEET exams are strictly free from medical terms and NEET-specific leaks', () => {
  const nonNeetSlugs = ACTIVE_SLUGS.filter((s) => s !== 'neet');

  nonNeetSlugs.forEach((slug) => {
    const exam = getCanonicalExam(slug);
    assert.ok(exam, `Canonical exam for ${slug} must be defined`);
    const serialized = JSON.stringify(exam).toLowerCase();

    assert.ok(!serialized.includes('minimum 50% aggregate marks in pcb'), `${slug} must not leak NEET PCB marks requirement`);
    assert.ok(!serialized.includes('physics, chemistry, biology/biotechnology'), `${slug} must not leak NEET PCB combination`);
    assert.ok(!serialized.includes('mcc 15% all india quota'), `${slug} must not leak MCC AIQ counselling`);
    assert.ok(!serialized.includes('mbbs'), `${slug} must not reference MBBS`);
    assert.ok(!serialized.includes('720 marks'), `${slug} must not reference 720 marks (NEET total)`);
  });
});

test('4. Dedicated NEET UG profile remains authentic and intact', () => {
  const neet = getCanonicalExam('neet');
  assert.ok(neet, 'NEET canonical entry must exist');

  assert.equal(neet.name, 'NEET UG 2026');
  assert.equal(neet.exam_pattern.tiers[0].total_marks, 720, 'NEET total marks must be 720');
  assert.equal(neet.exam_pattern.tiers[0].total_questions, 180, 'NEET questions count must be 180');
  assert.ok(neet.eligibility.includes('17 years'), 'NEET must contain 17 years minimum age');
  assert.ok(neet.eligibility.includes('Physics, Chemistry, Biology'), 'NEET must require PCB');
  assert.ok(neet.selection_process.includes('MCC 15% All India Quota'), 'NEET must include MCC AIQ counselling');

  const syllabusSections = neet.syllabus.sections.map((s) => s.name);
  assert.ok(syllabusSections.includes('Physics'), 'NEET syllabus must include Physics');
  assert.ok(syllabusSections.includes('Chemistry'), 'NEET syllabus must include Chemistry');
  assert.ok(syllabusSections.includes('Biology (Botany & Zoology)'), 'NEET syllabus must include Biology');
});

test('5. Aliased and canonical slugs resolve reliably and removed aliases return null', () => {
  const upscFromAlias = getCanonicalExam('upsc-cse');
  assert.equal(upscFromAlias?.slug, 'upsc');

  const sscFromCglAlias = getCanonicalExam('ssc-cgl');
  assert.equal(sscFromCglAlias?.slug, 'ssc');

  const sscFromCombinedAlias = getCanonicalExam('ssc-combined');
  assert.equal(sscFromCombinedAlias?.slug, 'ssc');

  const neetFromAlias = getCanonicalExam('neet-ug');
  assert.equal(neetFromAlias?.slug, 'neet');

  const sscUpper = getCanonicalExam('SSC');
  assert.equal(sscUpper?.slug, 'ssc');

  assert.equal(getCanonicalExam('state-govt'), null);
  assert.equal(getCanonicalExam('cuet-ug'), null);
});

test('6. Consolidated SSC retains tier-1 100 questions / 200 marks schema', () => {
  const ssc = getCanonicalExam('ssc');
  assert.ok(ssc);
  assert.equal(ssc.id, '22222222-2222-2222-2222-222222222201');
  assert.equal(ssc.exam_pattern.tiers[0].total_questions, 100);
  assert.equal(ssc.exam_pattern.tiers[0].total_marks, 200);
  assert.equal(ssc.exam_pattern.tiers[0].duration_minutes, 60);
});
