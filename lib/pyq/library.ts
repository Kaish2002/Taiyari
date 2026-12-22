import { launchedHubFor } from '../exams/launchedExams.ts';
import type { PaperPdfKind } from './paperPdfs.ts';

/**
 * PYQ library: types plus the pure ordering/search rules used by /pyqs.
 * Kept free of React and Supabase so it can be unit-tested.
 */

export interface LibraryExam {
  id: string;
  name: string;
  slug: string;
  short_code?: string | null;
  category_id?: string | null;
  category?: { name?: string | null; slug?: string | null } | null;
}

export interface LibraryPaper {
  id: string;
  title: string;
  slug: string;
  year: number;
  tier: string | null;
  shift: string | null;
  exam_date: string | null;
  total_questions: number | null;
  duration_minutes: number | null;
  has_answer_key: boolean;
  /** PDFs students can open: without and with solutions. */
  pdfs: PaperPdfKind[];
  allow_download: boolean;
  /** Published questions on the paper (0 = PDF only). */
  question_count: number;
  download_count: number;
  created_at: string | null;
  exam: LibraryExam;
}

export type LibrarySectionKind = 'target' | 'related' | 'latest' | 'rest';

export interface LibraryYearGroup {
  year: number;
  papers: LibraryPaper[];
}

export interface LibrarySection {
  kind: LibrarySectionKind;
  /** Exam the section is about (target / related sections). */
  exam?: LibraryExam;
  papers: LibraryPaper[];
  years: LibraryYearGroup[];
}

/** Newest first: year, then exam date, then upload time. */
export function compareLatest(a: LibraryPaper, b: LibraryPaper): number {
  if (b.year !== a.year) return b.year - a.year;
  const da = a.exam_date ?? '';
  const db = b.exam_date ?? '';
  if (da !== db) return db.localeCompare(da);
  const ca = a.created_at ?? '';
  const cb = b.created_at ?? '';
  if (ca !== cb) return cb.localeCompare(ca);
  return a.title.localeCompare(b.title);
}

export function groupByYear(papers: LibraryPaper[]): LibraryYearGroup[] {
  const sorted = [...papers].sort(compareLatest);
  const groups: LibraryYearGroup[] = [];
  for (const paper of sorted) {
    const last = groups[groups.length - 1];
    if (last && last.year === paper.year) last.papers.push(paper);
    else groups.push({ year: paper.year, papers: [paper] });
  }
  return groups;
}

function section(kind: LibrarySectionKind, papers: LibraryPaper[], exam?: LibraryExam): LibrarySection {
  const sorted = [...papers].sort(compareLatest);
  return { kind, exam, papers: sorted, years: groupByYear(sorted) };
}

/** Resolve a profile target (id, slug, name or short code) to an exam. */
export function resolveTargetExam(identifier: string, exams: LibraryExam[]): LibraryExam | null {
  const clean = identifier.trim();
  if (!clean) return null;
  const lower = clean.toLowerCase();
  return (
    exams.find(
      (e) =>
        e.id === clean ||
        e.slug.toLowerCase() === lower ||
        e.name.toLowerCase() === lower ||
        (e.short_code ? e.short_code.toLowerCase() === lower : false)
    ) ?? null
  );
}

/** Exams related to the target: same hub (SSC / UPSC / NEET) or same category. */
export function isRelatedExam(target: LibraryExam, other: LibraryExam): boolean {
  if (target.id === other.id) return false;
  const hubA = launchedHubFor(target);
  const hubB = launchedHubFor(other);
  if (hubA && hubB && hubA.key === hubB.key) return true;
  return Boolean(target.category_id && target.category_id === other.category_id);
}

/**
 * Build the library sections.
 * - Signed in with a target exam: that exam's papers (year-wise), then papers of
 *   related exams, then everything else.
 * - No target exam (guest, or target has no papers and nothing related): latest
 *   papers first, then the rest.
 */
export function buildLibrarySections(
  papers: LibraryPaper[],
  options: { targetExamIds?: string[] | null; exams: LibraryExam[]; latestCount?: number }
): LibrarySection[] {
  const latestCount = options.latestCount ?? 6;
  const targets: LibraryExam[] = [];
  for (const id of options.targetExamIds ?? []) {
    const exam = id ? resolveTargetExam(id, options.exams) : null;
    if (exam && !targets.some((t) => t.id === exam.id)) targets.push(exam);
  }

  if (targets.length === 0) {
    const sorted = [...papers].sort(compareLatest);
    const sections: LibrarySection[] = [];
    if (sorted.length > 0) sections.push(section('latest', sorted.slice(0, latestCount)));
    if (sorted.length > latestCount) sections.push(section('rest', sorted.slice(latestCount)));
    return sections;
  }

  const used = new Set<string>();
  const sections: LibrarySection[] = [];

  for (const target of targets) {
    const own = papers.filter((p) => p.exam.id === target.id && !used.has(p.id));
    own.forEach((p) => used.add(p.id));
    // Always emit the target section, even when empty, so the UI can say so.
    sections.push(section('target', own, target));
  }

  const related = papers.filter(
    (p) => !used.has(p.id) && targets.some((t) => isRelatedExam(t, p.exam))
  );
  related.forEach((p) => used.add(p.id));
  if (related.length > 0) sections.push(section('related', related, targets[0]));

  const rest = papers.filter((p) => !used.has(p.id));
  if (rest.length > 0) sections.push(section('rest', rest));
  return sections;
}

/**
 * Whether the student's own exam is listed under year headings. The year is on every card,
 * so headings only help once there are several papers a year; before that each row holds one card.
 */
export function showsYearHeadings(section: LibrarySection): boolean {
  return section.kind === 'target' && section.papers.length >= section.years.length * 2;
}

/** Text a paper can be found by: title, exam, short code, category, conducting body, year. */
export function paperSearchText(paper: LibraryPaper): string {
  const hub = launchedHubFor(paper.exam);
  return [
    paper.title,
    paper.exam.name,
    paper.exam.short_code,
    paper.exam.slug.replace(/-/g, ' '),
    paper.exam.category?.name,
    hub?.name,
    hub?.conductingBody,
    hub?.tagline,
    String(paper.year),
    paper.tier,
    paper.shift,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

/** Every word of the query must appear somewhere in the paper's search text. */
export function searchPapers(papers: LibraryPaper[], query: string): LibraryPaper[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return papers;
  return papers.filter((p) => {
    const text = paperSearchText(p);
    return words.every((w) => text.includes(w));
  });
}

/** Labels like "Tier 1 · Shift 2" from raw tier/shift values. */
export function paperSessionLabel(paper: Pick<LibraryPaper, 'tier' | 'shift'>): string {
  const pretty = (v: string | null) =>
    v
      ? v
          .replace(/[-_]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase())
          .trim()
      : '';
  return [pretty(paper.tier), pretty(paper.shift)].filter(Boolean).join(' · ');
}
