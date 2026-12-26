import { launchedHubFor, LAUNCHED_HUBS } from '../exams/launchedExams.ts';
import type { ExamThemeKey } from './examTheme.ts';
import { compareLatest, paperSessionLabel, type LibraryPaper } from './library.ts';
import { isWrittenPaper, paperText } from './marking.ts';

/**
 * The papers on /pyqs as tables: one row per year (UPSC, NEET) or per shift (SSC), with two
 * papers to open and a live test. Kept free of React so the rules can be unit-tested.
 */

export interface PaperCell {
  /** For screen readers, e.g. "GS Paper I". */
  name: string;
  /** A PDF, or the questions on a page when the paper has no PDF. */
  format: 'PDF' | 'Read';
  tag: 'Official PYQ' | 'With solutions' | 'With answers';
  href: string;
}

export interface PaperAttempt {
  /** Empty when the row has one test only. */
  name: string;
  /** "100 Q, 2 hr" */
  meta: string;
  href: string;
}

export interface PaperRow {
  key: string;
  label: string;
  note: string;
  /** What the row is, in full, for screen readers. */
  title: string;
  /** The two papers; null when there is none. */
  cells: [PaperCell | null, PaperCell | null];
  attempts: PaperAttempt[];
}

export interface PaperRowGroup {
  /** The exam date above a day's shifts. Empty when rows need no heading. */
  heading: string;
  rows: PaperRow[];
}

export interface PaperTable {
  key: string;
  theme: ExamThemeKey;
  title: string;
  /** Row label column, the two papers, the live test. */
  columns: [string, string, string, string];
  /** Shown one at a time when there are several. */
  tabs: Array<{ name: string; groups: PaperRowGroup[] }>;
}

const pdfCell = (paper: LibraryPaper, view: 'paper' | 'paper_hi' | 'solved', name: string): PaperCell | null =>
  paper.pdfs.includes(view)
    ? { name, format: 'PDF', tag: view === 'solved' ? 'With solutions' : 'Official PYQ', href: `/pyqs/${paper.slug}?view=${view}` }
    : null;

const questionsCell = (paper: LibraryPaper, name: string): PaperCell | null =>
  paper.question_count > 0 ? { name, format: 'Read', tag: 'With answers', href: `/pyqs/${paper.slug}?view=questions` } : null;

/** The best way to open a paper: the question paper, else the solved one, else its questions. */
const anyCell = (paper: LibraryPaper | undefined, name: string): PaperCell | null =>
  paper ? pdfCell(paper, 'paper', name) ?? pdfCell(paper, 'solved', name) ?? questionsCell(paper, name) : null;

export function durationText(minutes: number | null): string {
  if (!minutes) return '';
  // One hour reads better as the 60 minutes that exams print, and "3 hr 15 min" is too long for a phone's button
  return minutes > 60 && minutes % 60 === 0 ? `${minutes / 60} hr` : `${minutes} min`;
}

function attemptsOf(papers: Array<{ name: string; paper: LibraryPaper | undefined }>): PaperAttempt[] {
  return papers.flatMap(({ name, paper }) =>
    paper && paper.question_count > 0
      ? [{ name, meta: [`${paper.question_count} Q`, durationText(paper.duration_minutes)].filter(Boolean).join(', '), href: `/pyqs/${paper.slug}/attempt` }]
      : []
  );
}

const CSAT = /\bcsat\b|\b(gs|general studies)?\s*paper\s*(2|ii)\b/;

/** UPSC Prelims: GS Paper I and CSAT of a year side by side. */
function upscRows(papers: LibraryPaper[]): Array<PaperRow & { year: number }> {
  return byYear(papers).flatMap(([year, list]) => {
    const namesGs = list.some((p) => /\bgs\b/.test(paperText(p)) && !CSAT.test(paperText(p)));
    // Some CSAT papers are only called "Civil Services 2017"; the year's other paper says GS
    const isCsat = (p: LibraryPaper) => CSAT.test(paperText(p)) || (namesGs && !/\bgs\b/.test(paperText(p)));
    const gs = list.filter((p) => !isCsat(p));
    const csat = list.filter(isCsat);
    return Array.from({ length: Math.max(gs.length, csat.length) }, (_, i) => ({
      key: `${year}-${i}`,
      year,
      label: String(year),
      note: '',
      title: `UPSC Prelims ${year}`,
      cells: [anyCell(gs[i], 'GS Paper I'), anyCell(csat[i], 'CSAT')] as PaperRow['cells'],
      attempts: attemptsOf([
        { name: 'GS I', paper: gs[i] },
        { name: 'CSAT', paper: csat[i] },
      ]),
    }));
  });
}

/** One paper a year: the question paper and the solved one. */
function yearRows(papers: LibraryPaper[]): PaperRow[] {
  return byYear(papers).flatMap(([year, list]) =>
    // The main exam first, then its re-exam
    [...list].sort((a, b) => Number(isReExam(a)) - Number(isReExam(b))).map((p) => ({
      key: p.id,
      label: String(year),
      note: isReExam(p) ? 'Re-exam' : paperSessionLabel(p),
      title: p.title,
      cells: [pdfCell(p, 'paper', 'Question paper'), pdfCell(p, 'solved', 'Solved paper') ?? questionsCell(p, 'Solved paper')] as PaperRow['cells'],
      attempts: attemptsOf([{ name: '', paper: p }]),
    }))
  );
}

const isReExam = (p: LibraryPaper) => /\bre ?exam/.test(paperText(p));

function byYear(papers: LibraryPaper[]): Array<[number, LibraryPaper[]]> {
  const years = new Map<number, LibraryPaper[]>();
  for (const p of [...papers].sort(compareLatest)) years.set(p.year, [...(years.get(p.year) ?? []), p]);
  return [...years];
}

/** "Wed, 30 Sep" for an ISO date. Anything else is shown as it was typed. */
export function examDateText(date: string | null): string {
  if (!date) return '';
  const day = /^\d{4}-\d{2}-\d{2}/.test(date) ? new Date(`${date.slice(0, 10)}T00:00:00Z`) : null;
  if (!day || Number.isNaN(day.getTime())) return date;
  const part = (o: Intl.DateTimeFormatOptions) => day.toLocaleString('en-GB', { ...o, timeZone: 'UTC' });
  return `${part({ weekday: 'short' })}, ${day.getUTCDate()} ${part({ month: 'short' }).slice(0, 3)}`;
}

const shiftNumber = (p: LibraryPaper) => Number((p.shift || p.title.match(/\bshift\W*\d+/i)?.[0] || '').match(/\d+/)?.[0] ?? 0);

/** SSC: the same paper in many shifts, so a row is a shift and the exam date is the heading. */
function shiftGroups(papers: LibraryPaper[]): PaperRowGroup[] {
  const sorted = [...papers].sort(
    (a, b) => (a.exam_date ?? '').localeCompare(b.exam_date ?? '') || shiftNumber(a) - shiftNumber(b) || a.title.localeCompare(b.title)
  );
  const groups: PaperRowGroup[] = [];
  for (const p of sorted) {
    const heading = examDateText(p.exam_date);
    const shift = shiftNumber(p);
    const row: PaperRow = {
      key: p.id,
      label: shift ? `S${shift}` : String(p.year),
      note: '',
      title: p.title,
      cells: [anyCell(p, 'English paper'), pdfCell(p, 'paper_hi', 'Hindi paper')],
      attempts: attemptsOf([{ name: '', paper: p }]),
    };
    const last = groups[groups.length - 1];
    if (last && last.heading === heading) last.rows.push(row);
    else groups.push({ heading, rows: [row] });
  }
  return groups;
}

/** "SSC CGL Tier 1": papers may all sit under one "SSC" exam, so the title helps to tell them apart. */
function sscSeries(p: LibraryPaper): string {
  const text = `${p.exam.slug.replace(/-/g, ' ')} ${paperText(p)}`.toLowerCase();
  const exam = text.match(/\b(cgl|chsl|mts|gd|cpo|je|stenographer|steno)\b/)?.[1];
  const tier = text.match(/\b(tier|paper)\s*(1|2|3|iii|ii|i)\b/);
  const number = tier && ({ i: '1', ii: '2', iii: '3' }[tier[2]] ?? tier[2]);
  return ['SSC', exam && (exam.startsWith('steno') ? 'Steno' : exam.toUpperCase()), tier && `${tier[1] === 'tier' ? 'Tier' : 'Paper'} ${number}`]
    .filter(Boolean)
    .join(' ');
}

/** The first year of each UPSC tab. 2011 is the first year with a CSAT paper. */
const UPSC_TAB_STARTS = [2018, 2011, 0];

function upscTables(papers: LibraryPaper[]): PaperTable[] {
  const prelims = upscRows(papers.filter((p) => !isWrittenPaper(paperInfo(p))));
  const mains = papers.filter((p) => isWrittenPaper(paperInfo(p)));
  const tables: PaperTable[] = [];
  if (prelims.length > 0) {
    const parts = UPSC_TAB_STARTS.map((from, i) => prelims.filter((r) => r.year >= from && (i === 0 || r.year < UPSC_TAB_STARTS[i - 1])))
      .filter((rows) => rows.length > 0)
      .map((rows) => {
        const [last, first] = [rows[0].year, rows[rows.length - 1].year];
        return { name: first === last ? String(first) : `${first} to ${last}`, groups: [{ heading: '', rows }] };
      });
    tables.push({ key: 'upsc-prelims', theme: 'upsc', title: 'UPSC CSE Prelims', columns: ['Year', 'GS Paper I', 'CSAT', 'Live test'], tabs: parts });
  }
  if (mains.length > 0) tables.push(yearTable('upsc-mains', 'upsc', 'UPSC CSE Mains', mains));
  return tables;
}

const paperInfo = (p: LibraryPaper) => ({ examSlug: p.exam.slug, tier: p.tier, shift: p.shift, title: p.title, year: p.year });

const yearTable = (key: string, theme: ExamThemeKey, title: string, papers: LibraryPaper[]): PaperTable => ({
  key,
  theme,
  title,
  columns: ['Year', 'Question paper', 'Solved', 'Live test'],
  tabs: [{ name: 'All years', groups: [{ heading: '', rows: yearRows(papers) }] }],
});

function sscTables(papers: LibraryPaper[]): PaperTable[] {
  const series = new Map<string, LibraryPaper[]>();
  for (const p of papers) series.set(sscSeries(p), [...(series.get(sscSeries(p)) ?? []), p]);
  return [...series].sort(([a], [b]) => a.localeCompare(b)).map(([title, list]) => ({
    key: title,
    theme: 'ssc',
    title,
    columns: ['Shift', 'English', 'Hindi', 'Live test'],
    tabs: byYear(list).map(([year, own]) => ({ name: String(year), groups: shiftGroups(own) })),
  }));
}

/** Every paper in the list, as tables. The student's own exams come first. */
export function buildPaperTables(papers: LibraryPaper[], firstHubs: string[] = []): PaperTable[] {
  const place = (key: string) => (firstHubs.includes(key) ? firstHubs.indexOf(key) : firstHubs.length);
  return [...LAUNCHED_HUBS]
    .sort((a, b) => place(a.key) - place(b.key))
    .flatMap((hub) => {
      const own = papers.filter((p) => launchedHubFor(p.exam)?.key === hub.key);
      if (own.length === 0) return [];
      if (hub.key === 'upsc') return upscTables(own);
      if (hub.key === 'ssc') return sscTables(own);
      return [yearTable(hub.key, hub.key, hub.name, own)];
    });
}
