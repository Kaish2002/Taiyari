import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLibrarySections,
  searchPapers,
  groupByYear,
  paperSessionLabel,
  showsYearHeadings,
  type LibraryExam,
  type LibraryPaper,
} from '../../pyq/library.ts';
import { paperDurationMinutes, paperTotalMarks } from '../../pyq/marking.ts';
import { matchingPdf } from '../../pyq/paperPdfs.ts';
import { examTheme, markingLabel, paperSubjects } from '../../pyq/examTheme.ts';

const cgl: LibraryExam = { id: 'e-cgl', name: 'SSC CGL', slug: 'ssc-cgl', short_code: 'CGL', category_id: 'c-ssc', category: { slug: 'ssc', name: 'SSC' } };
const chsl: LibraryExam = { id: 'e-chsl', name: 'SSC CHSL', slug: 'ssc-chsl', category_id: 'c-ssc', category: { slug: 'ssc', name: 'SSC' } };
const upsc: LibraryExam = { id: 'e-upsc', name: 'UPSC Civil Services', slug: 'upsc-cse', category_id: 'c-civil' };
const neet: LibraryExam = { id: 'e-neet', name: 'NEET UG', slug: 'neet-ug', category_id: 'c-med' };
const exams = [cgl, chsl, upsc, neet];

let n = 0;
function paper(exam: LibraryExam, year: number, extra: Partial<LibraryPaper> = {}): LibraryPaper {
  n += 1;
  return {
    id: `p${n}`, title: `${exam.name} ${year} paper ${n}`, slug: `p-${n}`, year,
    tier: 'tier-1', shift: 'shift-1', exam_date: null, total_questions: 100, duration_minutes: 60,
    has_answer_key: true, pdfs: ['solved'], allow_download: true, question_count: 100, download_count: 0, created_at: null,
    exam, ...extra,
  };
}

const papers = [paper(cgl, 2023), paper(cgl, 2024), paper(chsl, 2024), paper(upsc, 2025), paper(neet, 2022)];

test('PYQLIB-1: guests get latest first, then the rest', () => {
  const s = buildLibrarySections(papers, { exams, latestCount: 2 });
  assert.deepEqual(s.map((x) => x.kind), ['latest', 'rest']);
  assert.deepEqual(s[0].papers.map((p) => p.year), [2025, 2024]);
  assert.equal(s[1].papers.length, 3);
});

test('PYQLIB-2: target exam first (year-wise), then related, then rest', () => {
  const s = buildLibrarySections(papers, { exams, targetExamIds: ['ssc-cgl'] });
  assert.deepEqual(s.map((x) => x.kind), ['target', 'related', 'rest']);
  assert.deepEqual(s[0].years.map((y) => y.year), [2024, 2023]);
  assert.deepEqual(s[1].papers.map((p) => p.exam.id), ['e-chsl']);
  assert.equal(s[2].papers.length, 2);
});

test('PYQLIB-3: target with no papers still shows related exams', () => {
  const others = papers.filter((p) => p.exam.id !== 'e-cgl');
  const s = buildLibrarySections(others, { exams, targetExamIds: ['e-cgl'] });
  assert.equal(s[0].kind, 'target');
  assert.equal(s[0].papers.length, 0);
  assert.equal(s[1].kind, 'related');
});

test('PYQLIB-4: unknown targets fall back to the guest order', () => {
  const s = buildLibrarySections(papers, { exams, targetExamIds: ['clat', ''] });
  assert.equal(s[0].kind, 'latest');
});

test('PYQLIB-5: search by exam, short code, conducting body and year', () => {
  assert.equal(searchPapers(papers, 'cgl').length, 2);
  assert.equal(searchPapers(papers, 'staff selection commission').length, 3);
  assert.equal(searchPapers(papers, 'national testing agency').length, 1);
  assert.equal(searchPapers(papers, 'union public 2025').length, 1);
  assert.equal(searchPapers(papers, '  ').length, papers.length);
  assert.equal(searchPapers(papers, 'clat').length, 0);
});

test('PYQLIB-6: helpers', () => {
  assert.deepEqual(groupByYear(papers).map((g) => g.year), [2025, 2024, 2023, 2022]);
  assert.equal(paperSessionLabel({ tier: 'tier-1', shift: 'shift_2' }), 'Tier 1 · Shift 2');
  assert.equal(paperSessionLabel({ tier: null, shift: null }), '');
});

test('PYQLIB-7: duration follows the exam when the paper only has the DB default', () => {
  assert.equal(paperDurationMinutes(60, { examSlug: 'neet', title: 'NEET UG 2026 PYQ', year: 2026 }), 180);
  assert.equal(paperDurationMinutes(60, { examSlug: 'neet', title: 'NEET UG 2026 RE-EXAM PYQ', year: 2026 }), 195);
  assert.equal(paperDurationMinutes(60, { examSlug: 'neet', year: 2023 }), 200);
  assert.equal(paperDurationMinutes(60, { examSlug: 'neet', year: 2021 }), 180);
  assert.equal(paperDurationMinutes(60, { examSlug: 'upsc', title: 'Prelims 2025 CSAT Paper II' }), 120);
  assert.equal(paperDurationMinutes(null, { examSlug: 'ssc-cgl', tier: 'tier-1' }), 60);
  assert.equal(paperDurationMinutes(90, { examSlug: 'neet' }), 90, 'a value set on purpose wins');
  assert.equal(paperDurationMinutes(60, { examSlug: 'unknown-exam' }), 60);
  assert.equal(paperDurationMinutes(60, { examSlug: 'upsc', tier: 'mains', title: 'GS Paper I' }), null);
});

test('PYQLIB-8: each exam has its own look, marking and subjects', () => {
  assert.equal(examTheme('ssc-cgl').key, 'ssc');
  assert.equal(examTheme('upsc').key, 'upsc');
  assert.equal(examTheme('neet').key, 'neet');
  assert.equal(examTheme('clat').key, 'other');
  assert.equal(markingLabel({ examSlug: 'neet' }), '+4 / −1');
  assert.equal(markingLabel({ examSlug: 'upsc', tier: 'mains' }), null);
  assert.deepEqual(paperSubjects({ examSlug: 'neet' }), ['Physics', 'Chemistry', 'Biology']);
  assert.deepEqual(paperSubjects({ examSlug: 'upsc', title: 'Prelims CSAT' }), ['Comprehension', 'Reasoning', 'Numeracy']);
  assert.equal(paperSubjects({ examSlug: 'ssc', title: 'SSC CGL 2025 Tier 1' }).length, 4);
  assert.deepEqual(paperSubjects({ examSlug: 'ssc-cgl', tier: 'tier-2' }), []);
  assert.deepEqual(paperSubjects({ examSlug: 'ssc', title: 'SSC JE 2025' }), []);
});

test('PYQLIB-9: year headings appear once an exam has several papers a year', () => {
  const own = (list: LibraryPaper[]) => buildLibrarySections(list, { exams, targetExamIds: ['neet-ug'] })[0];
  const onePerYear = [2026, 2026, 2025, 2024, 2023].map((y) => paper(neet, y));
  const manyPerYear = [2026, 2026, 2026, 2025, 2025].map((y) => paper(neet, y));
  assert.equal(showsYearHeadings(own(onePerYear)), false);
  assert.equal(showsYearHeadings(own(manyPerYear)), true);
  assert.equal(showsYearHeadings(buildLibrarySections(manyPerYear, { exams })[0]), false, 'only for the student\'s own exam');
});

test('a paper is worth what its exam gives, not a fixed 2 marks a question', () => {
  assert.equal(paperTotalMarks(180, { examSlug: 'neet', year: 2025 }), 720);
  assert.equal(paperTotalMarks(200, { examSlug: 'neet', year: 2022 }), 720);
  assert.equal(paperTotalMarks(100, { examSlug: 'ssc-cgl', tier: 'Tier 1' }), 200);
  assert.equal(paperTotalMarks(100, { examSlug: 'unknown' }), null);
});

test('the download follows what the student is looking at', () => {
  assert.equal(matchingPdf(['paper', 'solved'], true), 'solved');
  assert.equal(matchingPdf(['paper', 'solved'], false), 'paper');
  assert.equal(matchingPdf(['paper'], true), 'paper');
  assert.equal(matchingPdf([], true), null);
});
