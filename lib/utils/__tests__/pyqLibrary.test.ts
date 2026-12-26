import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchPapers, paperSessionLabel, type LibraryExam, type LibraryPaper } from '../../pyq/library.ts';
import { buildPaperTables, durationText, examDateText } from '../../pyq/paperTable.ts';
import { paperDurationMinutes, paperTotalMarks } from '../../pyq/marking.ts';
import { matchingPdf } from '../../pyq/paperPdfs.ts';
import { examTheme, markingLabel } from '../../pyq/examTheme.ts';

const cgl: LibraryExam = { id: 'e-cgl', name: 'SSC CGL', slug: 'ssc-cgl', short_code: 'CGL', category_id: 'c-ssc', category: { slug: 'ssc', name: 'SSC' } };
const chsl: LibraryExam = { id: 'e-chsl', name: 'SSC CHSL', slug: 'ssc-chsl', category_id: 'c-ssc', category: { slug: 'ssc', name: 'SSC' } };
const upsc: LibraryExam = { id: 'e-upsc', name: 'UPSC Civil Services', slug: 'upsc-cse', category_id: 'c-civil' };
const neet: LibraryExam = { id: 'e-neet', name: 'NEET UG', slug: 'neet-ug', category_id: 'c-med' };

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

const rowsOf = (list: LibraryPaper[]) => buildPaperTables(list)[0].tabs.flatMap((t) => t.groups.flatMap((g) => g.rows));

test('PYQLIB-1: every exam gets its own table, the student\'s exams first', () => {
  assert.deepEqual(buildPaperTables(papers).map((t) => t.title), ['SSC CGL Tier 1', 'SSC CHSL Tier 1', 'UPSC CSE Prelims', 'NEET UG']);
  assert.equal(buildPaperTables(papers, ['neet'])[0].title, 'NEET UG');
  assert.deepEqual(buildPaperTables([]), []);
});

test('PYQLIB-2: UPSC puts GS and CSAT of a year in one row, with a live test for each', () => {
  const p = { tier: null, shift: '' };
  const rows = rowsOf([
    paper(upsc, 2026, { ...p, title: 'UPSC CSE 2026 CSAT PAPER', pdfs: ['paper'], question_count: 80, duration_minutes: 120 }),
    paper(upsc, 2026, { ...p, title: 'UPSC CSE 2026 GS PAPER', pdfs: ['paper'], duration_minutes: 120 }),
    // This CSAT paper does not say so in its name
    paper(upsc, 2017, { ...p, title: 'UPSC Civil Services (CSE) 2017', pdfs: [], question_count: 80 }),
    paper(upsc, 2017, { ...p, title: 'UPSC CSE 2017 GS PAPER', pdfs: [] }),
    paper(upsc, 2005, { ...p, title: 'UPSC CSE 2005 GS PAPER', pdfs: [] }),
  ]);
  assert.deepEqual(rows.map((r) => r.label), ['2026', '2017', '2005']);
  assert.deepEqual(rows[0].cells.map((c) => c?.tag), ['Official PYQ', 'Official PYQ']);
  assert.deepEqual(rows[0].attempts.map((a) => `${a.name}: ${a.meta}`), ['GS I: 100 Q, 2 hr', 'CSAT: 80 Q, 2 hr']);
  assert.deepEqual(rows[1].cells.map((c) => c?.format), ['Read', 'Read'], 'no PDF, so the questions open');
  assert.equal(rows[1].attempts[1].meta.startsWith('80 Q'), true);
  assert.equal(rows[2].cells[1], null, 'there was no CSAT before 2011');
});

test('PYQLIB-3: SSC has a row for each shift under its date, with an English and a Hindi PDF', () => {
  const shift = (date: string, n: number, extra: Partial<LibraryPaper> = {}) => paper(cgl, 2026, { exam_date: date, shift: `Shift ${n}`, pdfs: ['paper', 'paper_hi'], ...extra });
  const [table] = buildPaperTables([shift('2026-10-01', 1), shift('2026-09-30', 2), shift('2026-09-30', 1, { pdfs: ['paper'], question_count: 0 })]);
  assert.deepEqual(table.columns, ['Shift', 'English', 'Hindi', 'Live test']);
  const groups = table.tabs[0].groups;
  assert.deepEqual(groups.map((g) => [g.heading, g.rows.map((r) => r.label)]), [['Wed, 30 Sep', ['S1', 'S2']], ['Thu, 1 Oct', ['S1']]]);
  assert.equal(groups[0].rows[0].cells[1], null);
  assert.equal(groups[0].rows[0].attempts.length, 0);
  assert.match(groups[0].rows[1].cells[1]!.href, /view=paper_hi$/);
});

test('PYQLIB-4: no paper is lost, whatever it is called', () => {
  const list = [
    ...papers,
    paper(upsc, 2025), paper(upsc, 2025, { tier: 'mains', title: 'UPSC Mains 2025 GS Paper I' }), paper(cgl, 2024, { shift: '', title: 'CGL set' }), paper(cgl, 2024, { tier: 'tier-2' }), paper(neet, 2022),
  ];
  const shown = buildPaperTables(list).flatMap((t) => t.tabs.flatMap((x) => x.groups.flatMap((g) => g.rows.flatMap((r) => r.attempts.map((a) => a.href)))));
  assert.equal(new Set(shown).size, list.length);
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
  assert.equal(durationText(195), '195 min');
  assert.equal(durationText(60), '60 min');
  assert.equal(examDateText('30 September'), '30 September');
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

test('PYQLIB-8: each exam has its own look and marking', () => {
  assert.equal(examTheme('ssc-cgl').key, 'ssc');
  assert.equal(examTheme('upsc').key, 'upsc');
  assert.equal(examTheme('neet').key, 'neet');
  assert.equal(examTheme('clat').key, 'other');
  assert.equal(markingLabel({ examSlug: 'neet' }), '+4 / −1');
  assert.equal(markingLabel({ examSlug: 'upsc', tier: 'mains' }), null);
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
