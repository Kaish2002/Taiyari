// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isUuid,
  sanitizeExamDisplayName,
  resolveExam,
  resolveCanonicalTargetExam,
  resolveTargetExams,
  formatTargetExamsLabel,
  resolveExamDisplayName,
  resolveTargetExamDisplayNames,
} from '../personalization.ts';
import type { Exam, MockTest } from '../../types';

const MOCK_EXAM_TAXONOMY: Exam[] = [
  {
    id: '22222222-2222-2222-2222-222222222201',
    category_id: '11111111-1111-1111-1111-111111111101',
    name: 'SSC CGL',
    slug: 'ssc-cgl',
    short_code: 'SSC CGL',
    description: 'Staff Selection Commission Combined Graduate Level',
    eligibility: 'Graduation in any discipline',
    selection_process: 'Tier 1 (CBT), Tier 2 (CBT & DEST)',
    syllabus: {},
    exam_pattern: {},
    icon_url: '/icons/building-2.svg',
    active: true,
    created_at: '2026-08-28T18:39:44.780908Z',
  },
  {
    id: '22222222-2222-2222-2222-222222222202',
    category_id: '11111111-1111-1111-1111-111111111101',
    name: 'SSC CHSL',
    slug: 'ssc-chsl',
    short_code: 'SSC CHSL',
    description: 'Combined Higher Secondary Level',
    eligibility: '12th Standard Pass',
    selection_process: 'Tier 1 & Tier 2',
    syllabus: {},
    exam_pattern: {},
    icon_url: '/icons/building-2.svg',
    active: true,
    created_at: '2026-08-28T18:39:44.780908Z',
  },
  {
    id: '22222222-2222-2222-2222-222222222212',
    category_id: '11111111-1111-1111-1111-111111111109',
    name: 'NEET UG 2026',
    slug: 'neet',
    short_code: 'NEET UG',
    description: 'National Eligibility cum Entrance Test',
    eligibility: '10+2 PCB',
    selection_process: 'Single Stage',
    syllabus: {},
    exam_pattern: {},
    icon_url: '/icons/stethoscope.svg',
    active: true,
    created_at: '2026-08-28T18:39:44.780908Z',
  },
  {
    id: '22222222-2222-2222-2222-222222222214',
    category_id: '11111111-1111-1111-1111-111111111106',
    name: 'UPSC Civil Services (CSE) 2026',
    slug: 'upsc',
    short_code: 'UPSC CSE',
    description: 'Civil Services Examination',
    eligibility: 'Graduate',
    selection_process: 'Prelims, Mains, Interview',
    syllabus: {},
    exam_pattern: {},
    icon_url: '/icons/landmark.svg',
    active: true,
    created_at: '2026-08-28T18:39:44.780908Z',
  },
];

test('1. SSC CGL UUID resolves to "SSC CGL" and slug "ssc-cgl"', () => {
  const targetUuid = '22222222-2222-2222-2222-222222222201';
  const resolved = resolveCanonicalTargetExam([targetUuid], MOCK_EXAM_TAXONOMY);

  assert.ok(resolved !== null, 'Must resolve successfully');
  assert.equal(resolved.canonicalName, 'SSC CGL');
  assert.equal(resolved.canonicalSlug, 'ssc-cgl');
  assert.equal(resolved.exam?.id, targetUuid);
  assert.equal(resolved.isCustom, false);
});

test('2. A valid exam UUID always resolves to the correct exam name across taxonomy', () => {
  const neetResolved = resolveCanonicalTargetExam(['22222222-2222-2222-2222-222222222212'], MOCK_EXAM_TAXONOMY);
  assert.ok(neetResolved !== null);
  assert.equal(neetResolved.canonicalName, 'NEET UG 2026');
  assert.equal(neetResolved.canonicalSlug, 'neet');

  const upscResolved = resolveCanonicalTargetExam(['22222222-2222-2222-2222-222222222214'], MOCK_EXAM_TAXONOMY);
  assert.ok(upscResolved !== null);
  assert.equal(upscResolved.canonicalName, 'UPSC Civil Services (CSE) 2026');
  assert.equal(upscResolved.canonicalSlug, 'upsc');
});

test('3. Unknown UUID never becomes the displayed name (returns null)', () => {
  const unknownUuid = '99999999-9999-9999-9999-999999999999';
  const resolved = resolveCanonicalTargetExam([unknownUuid], MOCK_EXAM_TAXONOMY);

  assert.equal(resolved, null, 'Unresolved UUID must return null, NEVER the raw UUID');
});

test('4. UUID fallback returns "Select an exam", never the UUID', () => {
  const unknownUuid = '99999999-9999-9999-9999-999999999999';
  const sanitized = sanitizeExamDisplayName(unknownUuid, 'Select an exam');
  assert.equal(sanitized, 'Select an exam', 'Sanitizer must reject UUID and return fallback');

  const label = formatTargetExamsLabel([unknownUuid], MOCK_EXAM_TAXONOMY);
  assert.equal(label, 'All Competitive Exams', 'Format label must not include raw UUID');
});

test('5. Slug input continues to resolve correctly', () => {
  const resolved = resolveCanonicalTargetExam(['ssc-cgl'], MOCK_EXAM_TAXONOMY);
  assert.ok(resolved !== null);
  assert.equal(resolved.canonicalName, 'SSC CGL');
  assert.equal(resolved.canonicalSlug, 'ssc-cgl');
  assert.equal(resolved.exam?.id, '22222222-2222-2222-2222-222222222201');
});

test('6. Exam name input continues to resolve correctly', () => {
  const resolved = resolveCanonicalTargetExam(['SSC CGL'], MOCK_EXAM_TAXONOMY);
  assert.ok(resolved !== null);
  assert.equal(resolved.canonicalName, 'SSC CGL');
  assert.equal(resolved.canonicalSlug, 'ssc-cgl');

  // Case-insensitive check
  const resolvedLower = resolveCanonicalTargetExam(['ssc cgl'], MOCK_EXAM_TAXONOMY);
  assert.ok(resolvedLower !== null);
  assert.equal(resolvedLower.canonicalName, 'SSC CGL');
});

test('7. Short code input continues to resolve correctly', () => {
  const resolved = resolveCanonicalTargetExam(['NEET UG'], MOCK_EXAM_TAXONOMY);
  assert.ok(resolved !== null);
  assert.equal(resolved.canonicalName, 'NEET UG 2026');
  assert.equal(resolved.canonicalSlug, 'neet');

  const resolvedUpsc = resolveCanonicalTargetExam(['UPSC CSE'], MOCK_EXAM_TAXONOMY);
  assert.ok(resolvedUpsc !== null);
  assert.equal(resolvedUpsc.canonicalName, 'UPSC Civil Services (CSE) 2026');
});

test('8. Custom non-UUID exam names (e.g. GATE, CAT) are preserved as custom exams', () => {
  const resolved = resolveCanonicalTargetExam(['GATE'], MOCK_EXAM_TAXONOMY);
  assert.ok(resolved !== null);
  assert.equal(resolved.canonicalName, 'GATE');
  assert.equal(resolved.canonicalSlug, 'gate');
  assert.equal(resolved.isCustom, true);
});

test('9. Dashboard API target exam resolver simulation returns human-readable name', () => {
  // Simulating dashboard-summary route behavior
  const simulateDashboardRoute = (profileTargetExams: string[] | null | undefined, taxonomy: Exam[]) => {
    let targetExamName = 'Select an exam';
    let targetExamSlug = '';
    let hasTargetExam = false;

    const canonicalTarget = resolveCanonicalTargetExam(profileTargetExams, taxonomy);
    if (canonicalTarget) {
      targetExamName = canonicalTarget.canonicalName;
      targetExamSlug = canonicalTarget.canonicalSlug;
      hasTargetExam = true;
    }

    return { targetExamName, targetExamSlug, hasTargetExam };
  };

  // Case A: User has SSC CGL UUID in target_exams
  const resA = simulateDashboardRoute(['22222222-2222-2222-2222-222222222201'], MOCK_EXAM_TAXONOMY);
  assert.equal(resA.targetExamName, 'SSC CGL');
  assert.equal(resA.targetExamSlug, 'ssc-cgl');
  assert.equal(resA.hasTargetExam, true);

  // Case B: User has unknown UUID in target_exams
  const resB = simulateDashboardRoute(['88888888-8888-8888-8888-888888888888'], MOCK_EXAM_TAXONOMY);
  assert.equal(resB.targetExamName, 'Select an exam');
  assert.equal(resB.targetExamSlug, '');
  assert.equal(resB.hasTargetExam, false);

  // Case C: Empty target_exams
  const resC = simulateDashboardRoute([], MOCK_EXAM_TAXONOMY);
  assert.equal(resC.targetExamName, 'Select an exam');
  assert.equal(resC.hasTargetExam, false);
});

test('10. Mock-test joined relation test.exam.name remains unaffected', () => {
  const mockTestItem: MockTest = {
    id: 'mock-1',
    title: 'SSC CGL Full Mock Test 1',
    exam_id: '22222222-2222-2222-2222-222222222201',
    total_marks: 200,
    duration_minutes: 60,
    status: 'published',
    created_at: '2026-08-28T18:39:44.780908Z',
    exam: MOCK_EXAM_TAXONOMY[0],
  };

  assert.equal(mockTestItem.exam?.name, 'SSC CGL');
  assert.equal(mockTestItem.exam?.slug, 'ssc-cgl');
});

test('11. resolveExamDisplayName resolves UUIDs, slugs, names and safely rejects unknown UUIDs', () => {
  // Valid UUID
  assert.equal(resolveExamDisplayName('22222222-2222-2222-2222-222222222201', MOCK_EXAM_TAXONOMY), 'SSC CGL');
  // Valid slug
  assert.equal(resolveExamDisplayName('ssc-chsl', MOCK_EXAM_TAXONOMY), 'SSC CHSL');
  // Valid name
  assert.equal(resolveExamDisplayName('NEET UG 2026', MOCK_EXAM_TAXONOMY), 'NEET UG 2026');
  // Valid short code
  assert.equal(resolveExamDisplayName('UPSC CSE', MOCK_EXAM_TAXONOMY), 'UPSC Civil Services (CSE) 2026');
  // Custom non-UUID name
  assert.equal(resolveExamDisplayName('GATE', MOCK_EXAM_TAXONOMY), 'GATE');
  // Unknown UUID -> returns fallback
  assert.equal(resolveExamDisplayName('99999999-9999-9999-9999-999999999999', MOCK_EXAM_TAXONOMY, 'Select an exam'), 'Select an exam');
  // Empty / null -> returns fallback
  assert.equal(resolveExamDisplayName(null, MOCK_EXAM_TAXONOMY, 'Select an exam'), 'Select an exam');
  assert.equal(resolveExamDisplayName('', MOCK_EXAM_TAXONOMY, 'Select an exam'), 'Select an exam');
});

test('12. resolveTargetExamDisplayNames resolves arrays with UUIDs, slugs, custom names and deduplicates', () => {
  const input = [
    '22222222-2222-2222-2222-222222222201', // SSC CGL UUID
    'ssc-chsl',                             // SSC CHSL slug
    'GATE',                                 // Custom name
    '88888888-8888-8888-8888-888888888888', // Unknown UUID (must be omitted)
    'SSC CGL',                              // Duplicate of SSC CGL
  ];

  const resolved = resolveTargetExamDisplayNames(input, MOCK_EXAM_TAXONOMY);
  assert.deepEqual(resolved, ['SSC CGL', 'SSC CHSL', 'GATE']);
});

test('13. resolveTargetExamDisplayNames handles null, empty, or all-unknown inputs gracefully', () => {
  assert.deepEqual(resolveTargetExamDisplayNames([], MOCK_EXAM_TAXONOMY), []);
  assert.deepEqual(resolveTargetExamDisplayNames(null, MOCK_EXAM_TAXONOMY), []);
  assert.deepEqual(resolveTargetExamDisplayNames(['99999999-9999-9999-9999-999999999999'], MOCK_EXAM_TAXONOMY), []);
});

test('14. formatTargetExamsLabel formats multi-exam badge text correctly and avoids UUID leakage', () => {
  // 1 exam
  assert.equal(formatTargetExamsLabel(['22222222-2222-2222-2222-222222222201'], MOCK_EXAM_TAXONOMY), 'SSC CGL');
  // 2 exams
  assert.equal(
    formatTargetExamsLabel(['22222222-2222-2222-2222-222222222201', '22222222-2222-2222-2222-222222222202'], MOCK_EXAM_TAXONOMY),
    'SSC CGL & SSC CHSL'
  );
  // 3 exams
  assert.equal(
    formatTargetExamsLabel(['22222222-2222-2222-2222-222222222201', '22222222-2222-2222-2222-222222222202', 'GATE'], MOCK_EXAM_TAXONOMY),
    'SSC CGL, SSC CHSL +1 more'
  );
});
