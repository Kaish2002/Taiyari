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
