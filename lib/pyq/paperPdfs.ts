/** The PDFs a PYQ paper can have, and where each is kept. */
export const PAPER_PDFS = {
  paper: { column: 'question_pdf_path', label: 'Question paper', fileSuffix: '' },
  // Only for exams that give one PDF per language; otherwise 'paper' holds both
  paper_hi: { column: 'question_pdf_path_hi', label: 'Hindi question paper', fileSuffix: '-hindi' },
  solved: { column: 'pdf_storage_path', label: 'With solutions', fileSuffix: '-solved' },
} as const;

export type PaperPdfKind = keyof typeof PAPER_PDFS;
export const isPaperPdfKind = (v: unknown): v is PaperPdfKind => typeof v === 'string' && Object.hasOwn(PAPER_PDFS, v);

export interface PaperPdfPaths {
  question_pdf_path?: string | null;
  question_pdf_path_hi?: string | null;
  pdf_storage_path?: string | null;
}

const has = (path: string | null | undefined) => Boolean(path?.trim());

export function paperPdfKinds(paper: PaperPdfPaths): PaperPdfKind[] {
  return (Object.keys(PAPER_PDFS) as PaperPdfKind[]).filter((k) => has(paper[PAPER_PDFS[k].column]));
}

/** What a student can open on a paper's page. */
export type PaperView = PaperPdfKind | 'questions';

/** The view a link asks for if the paper has it. Otherwise the questions, then the paper without solutions. */
export function pickPaperView(asked: string | null | undefined, kinds: PaperPdfKind[], hasQuestions: boolean): PaperView | null {
  if (asked === 'questions' ? hasQuestions : isPaperPdfKind(asked) && kinds.includes(asked)) return asked as PaperView;
  return hasQuestions ? 'questions' : kinds[0] ?? null;
}

/** The PDF that matches what the student is looking at, or the other one if that is all there is. */
export function matchingPdf(kinds: PaperPdfKind[], withSolutions: boolean): PaperPdfKind | null {
  const wanted: PaperPdfKind = withSolutions ? 'solved' : 'paper';
  return kinds.includes(wanted) ? wanted : kinds[0] ?? null;
}

/** Free storage takes files up to 50 MB. */
export const MAX_PAPER_PDF_BYTES = 50 * 1024 * 1024;

export const newPdfPath = (paperId: string, kind: PaperPdfKind, unique: string) => `pyq-papers/${paperId}/${kind}-${unique}.pdf`;

/** Only files this paper's own upload created may be attached to it. */
export const isPdfPathOf = (path: unknown, paperId: string, kind: PaperPdfKind): path is string =>
  typeof path === 'string' && path.startsWith(`pyq-papers/${paperId}/${kind}-`) && /^[a-z0-9/_-]+\.pdf$/.test(path);
