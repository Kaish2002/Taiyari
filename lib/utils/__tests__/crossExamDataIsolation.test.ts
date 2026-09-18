// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';
import { CANONICAL_EXAMS_REGISTRY, getCanonicalExam } from '../../exams/canonicalExamRegistry.ts';

const ACTIVE_SLUGS = [
  'bpsc',
  'ctet',
  'cuet',
  'ibps-po',
  'neet',
  'rrb-ntpc',
  'sbi-po',
  'ssc-cgl',
  'ssc-chsl',
  'upsc'
];

test('1. All 10 active exams are registered in canonicalExamRegistry', () => {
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
});

test('2. BPSC is strictly isolated from NEET medical content', () => {
  const bpsc = getCanonicalExam('bpsc');
  assert.ok(bpsc);

  const bpscText = JSON.stringify(bpsc).toLowerCase();
  
  // Forbidden NEET leaks in BPSC
  assert.ok(!bpscText.includes('17 years of age'), 'BPSC must not contain NEET age limit (17 years of age)');
  assert.ok(!bpscText.includes('minimum 50% aggregate marks in pcb'), 'BPSC must not contain NEET PCB 50% marks');
  assert.ok(!bpscText.includes('physics, chemistry, biology'), 'BPSC must not contain PCB subject requirement');
  assert.ok(!bpscText.includes('botany'), 'BPSC must not contain Botany section');
  assert.ok(!bpscText.includes('zoology'), 'BPSC must not contain Zoology section');
  assert.ok(!bpscText.includes('mbbs'), 'BPSC must not contain MBBS reference');
  assert.ok(!bpscText.includes('bds'), 'BPSC must not contain BDS reference');
  assert.ok(!bpscText.includes('mcc aiq'), 'BPSC must not contain MCC counselling reference');
  assert.ok(!bpscText.includes('neet'), 'BPSC must not contain NEET reference');

  // Required authentic BPSC attributes
  assert.ok(bpsc.eligibility.toLowerCase().includes('graduation') || bpsc.eligibility.toLowerCase().includes('degree'), 'BPSC eligibility must require graduation');
  assert.ok(bpsc.selection_process.toLowerCase().includes('preliminary'), 'BPSC selection must have preliminary stage');
  assert.ok(bpsc.selection_process.toLowerCase().includes('main'), 'BPSC selection must have main stage');
  assert.ok(bpsc.selection_process.toLowerCase().includes('interview') || bpsc.selection_process.toLowerCase().includes('personality'), 'BPSC selection must have interview stage');
  assert.ok(bpscText.includes('bihar'), 'BPSC syllabus must have Bihar-specific context');
  assert.equal(bpsc.exam_pattern.tiers[0].total_marks, 150, 'BPSC Prelims must be 150 marks');
});

test('3. Non-NEET exams are strictly free from medical terms and NEET-specific leaks', () => {
  const nonNeetSlugs = ACTIVE_SLUGS.filter((s) => s !== 'neet');

  nonNeetSlugs.forEach((slug) => {
    const exam = getCanonicalExam(slug);
    assert.ok(exam, `Canonical exam for ${slug} must be defined`);
    const serialized = JSON.stringify(exam).toLowerCase();

    // Verify absence of NEET leakage tokens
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

test('5. Aliased and canonical slugs resolve reliably', () => {
  const bpscFromAlias = getCanonicalExam('state-govt');
  assert.equal(bpscFromAlias?.slug, 'bpsc');

  const upscFromAlias = getCanonicalExam('upsc-cse');
  assert.equal(upscFromAlias?.slug, 'upsc');

  const cuetFromAlias = getCanonicalExam('cuet-ug');
  assert.equal(cuetFromAlias?.slug, 'cuet');

  const sscFromAlias = getCanonicalExam('ssc-combined');
  assert.equal(sscFromAlias?.slug, 'ssc-cgl');

  // Case-insensitivity check
  const bpscUpper = getCanonicalExam('BPSC');
  assert.equal(bpscUpper?.slug, 'bpsc');
});

test('6. SSC CGL has correct tier-1 100 questions / 200 marks schema', () => {
  const sscCgl = getCanonicalExam('ssc-cgl');
  assert.ok(sscCgl);
  assert.equal(sscCgl.exam_pattern.tiers[0].total_questions, 100);
  assert.equal(sscCgl.exam_pattern.tiers[0].total_marks, 200);
  assert.equal(sscCgl.exam_pattern.tiers[0].duration_minutes, 60);
  assert.ok(sscCgl.eligibility.toLowerCase().includes('graduation') || sscCgl.eligibility.toLowerCase().includes('bachelor'));
});

test('7. Banking exams (IBPS PO & SBI PO) have distinct authentic structures', () => {
  const ibps = getCanonicalExam('ibps-po');
  const sbi = getCanonicalExam('sbi-po');

  assert.ok(ibps);
  assert.ok(sbi);

  assert.equal(ibps.exam_pattern.tiers[0].total_questions, 100);
  assert.equal(ibps.exam_pattern.tiers[1].total_marks, 225);

  assert.equal(sbi.exam_pattern.tiers[0].total_questions, 100);
  assert.ok(sbi.selection_process.includes('Psychometric Test') || sbi.exam_pattern.tiers.some((t) => t.mode?.includes('Psychometric Test')));
});

test('8. CTET has Paper 1 & Paper 2 teacher eligibility structure without negative marking', () => {
  const ctet = getCanonicalExam('ctet');
  assert.ok(ctet);
  assert.equal(ctet.exam_pattern.tiers.length, 2);
  assert.equal(ctet.exam_pattern.tiers[0].negative_marking, 0.0);
  assert.equal(ctet.exam_pattern.tiers[1].negative_marking, 0.0);
  assert.ok(ctet.eligibility.includes('D.El.Ed') || ctet.eligibility.includes('B.Ed'));
});
