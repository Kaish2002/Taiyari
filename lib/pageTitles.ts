import { formatIndianDate } from './utils/deadlineHelper.ts';

/**
 * Search titles and descriptions for exam, paper and job form pages.
 * Google shows about 60 characters, so each title puts the words people search for first
 * and drops the least important ones when the name is long.
 */
export const MAX_TITLE = 60;

/** The first candidate that fits, or the last (shortest) one. List them from richest to shortest. */
export function fitTitle(...candidates: string[]): string {
  return candidates.find((c) => c.length <= MAX_TITLE) ?? candidates[candidates.length - 1];
}

/** "UPSC Civil Services (CSE) 2026" becomes "UPSC CSE", "NEET UG 2026" becomes "NEET UG". */
export function examSearchName(name: string): string {
  const clean = name.replace(/\s*\b20\d{2}\b/, '').trim();
  const long = /^([A-Z]{2,}) .+ \(([A-Z]{2,})\)$/.exec(clean);
  return long ? `${long[1]} ${long[2]}` : clean;
}

const STAGE_NAMES: Record<string, string> = { 'preliminary examination': 'Prelims', 'main examination': 'Mains' };

function stageShortName(stage?: string | null): string {
  if (!stage) return '';
  return STAGE_NAMES[stage.toLowerCase()] ?? stage.replace(/\s+examination$/i, '');
}

export interface PageText {
  title: string;
  description: string;
}

export interface FormTitleInput {
  title: string;
  description?: string | null;
  organization?: string | null;
  vacancies?: string | number | null;
  application_last_date?: string | null;
}

/** "1,375 Posts" from "1375". Empty when the form gives no plain number. */
function postsLabel(vacancies: FormTitleInput['vacancies']): string {
  const digits = String(vacancies ?? '').replace(/,/g, '').trim();
  const count = /^\d+$/.test(digits) ? Number(digits) : 0;
  return count > 0 ? `${count.toLocaleString('en-IN')} ${count === 1 ? 'Post' : 'Posts'}` : '';
}

export function liveFormText(form: FormTitleInput, closed: boolean): PageText {
  const name = form.title.trim();
  const posts = postsLabel(form.vacancies);
  const lastDate = form.application_last_date ? formatIndianDate(form.application_last_date) : '';
  const about = form.description?.trim() || `Check eligibility, age limit and fee for ${name}${form.organization ? ` by ${form.organization}` : ''}.`;

  if (closed) {
    return {
      title: fitTitle(
        ...(posts ? [`${name}: ${posts}, Eligibility & Dates (Closed)`] : []),
        `${name}: Eligibility & Dates (Closed)`,
        `${name} (Closed)`
      ),
      description: `Applications closed on ${lastDate}. ${about}`,
    };
  }

  if (!lastDate) {
    return { title: fitTitle(`${name}: Eligibility, Fee & Dates`, name), description: about };
  }

  const shortDate = lastDate.replace(/ \d{4}$/, '');
  return {
    title: fitTitle(
      ...(posts ? [`${name}: ${posts}, Last Date ${lastDate}`, `${name}: ${posts}, Last Date ${shortDate}`] : []),
      ...(posts ? [] : [`${name}: Last Date ${lastDate}, Apply Online`]),
      `${name}: Last Date ${lastDate}`,
      `${name}: Last Date ${shortDate}`
    ),
    description: `Last date ${lastDate}. ${about}`,
  };
}

export interface PaperTitleInput {
  title: string;
  tier?: string | null;
  hasSolutions: boolean;
  hasPdf: boolean;
  /** The PDF itself has the solutions, not only the page. */
  hasSolvedPdf: boolean;
  /** Published questions, which can be taken as a timed test. */
  questionCount: number;
}

/** Admins type names like "NEET UG 2024 PYQ" and "UPSC CSE 2018 GS PAPER". */
export function paperSearchName(title: string, tier?: string | null): string {
  const upsc = /^UPSC (?:CSE|Civil Services \(CSE\)) (\d{4})(?: (GS|CSAT) PAPER)?$/i.exec(title.trim());
  if (upsc && !/main/i.test(tier ?? '')) {
    return `UPSC CSE Prelims ${upsc[1]} ${upsc[2] ? `${upsc[2].toUpperCase()} ` : 'Question '}Paper`;
  }
  return title
    .trim()
    .replace(/\bPYQ\b/i, 'Question Paper')
    .replace(/\bPAPER\b/, 'Paper')
    .replace(/\bRE-EXAM\b/, 'Re-Exam');
}

export function paperText(paper: PaperTitleInput): PageText {
  const name = paperSearchName(paper.title, paper.tier);
  const solutions = paper.hasSolutions ? ' with Solutions' : '';
  const withPdf = !paper.hasPdf ? '' : paper.hasSolutions && !paper.hasSolvedPdf ? ' PDF & Solutions' : ` PDF${solutions}`;
  return {
    title: fitTitle(`${name}${withPdf || solutions}`, `${name}${solutions}`, name),
    description: [
      `${name}${solutions.toLowerCase()}.`,
      paper.hasPdf ? 'Read it online or download the PDF.' : 'Read it online.',
      paper.questionCount > 0 ? `Practise all ${paper.questionCount} questions as a timed test, free on TaiyariBook.` : 'Free on TaiyariBook.',
    ].join(' '),
  };
}

/** The page that lists every year of one exam. */
export function archiveText(examName: string, paperYears: number[]): PageText {
  const exam = examSearchName(examName);
  const from = Math.min(...paperYears);
  const to = Math.max(...paperYears);
  const range = paperYears.length === 0 ? '' : from === to ? ` (${from})` : ` (${from}–${to})`;
  return {
    title: paperYears.length
      ? fitTitle(`${exam} Previous Year Papers with Solutions${range}`, `${exam} Previous Year Question Papers`)
      : `${exam} Previous Year Questions with Answers`,
    description: `${exam} previous year questions with answers and explanations${range ? `, plus full question papers from ${from === to ? from : `${from} to ${to}`}` : ''}. Practise by year and subject, free on TaiyariBook.`,
  };
}

/** One exam, one year. */
export function yearText(examName: string, year: number, paperCount: number, hasPdf: boolean): PageText {
  const exam = examSearchName(examName);
  const papers = paperCount === 0 ? '' : ` & ${hasPdf ? 'Paper PDF' : 'Full Paper'}${paperCount > 1 ? 's' : ''}`;
  return {
    title: `${exam} ${year} PYQs: Solved Questions${papers}`,
    description: `${exam} ${year} previous year questions with answers and explanations.${paperCount ? ` Open the full ${year} question paper${paperCount > 1 ? 's' : ''}${hasPdf ? ' or download the PDF' : ''}.` : ''} Free on TaiyariBook.`,
  };
}

export function subjectText(examName: string, subject: string, stage: string | null, questionCount: number): PageText {
  const exam = examSearchName(examName);
  const stageShort = stageShortName(stage);
  const at = stageShort ? ` (${stageShort})` : '';
  if (questionCount === 0) {
    return {
      title: fitTitle(
        `${exam} ${subject} Syllabus: ${stageShort ? `${stageShort} ` : ''}Topics List`,
        `${exam} ${subject} Syllabus`
      ),
      description: `${subject} syllabus for ${exam}${at}: the full list of topics to study, chapter by chapter. Free on TaiyariBook.`,
    };
  }
  return {
    title: fitTitle(`${exam} ${subject} PYQs & Chapter-wise Questions`, `${exam} ${subject} PYQs & Questions`),
    description: `${subject} for ${exam}${at}: ${questionCount.toLocaleString('en-IN')} chapter-wise and previous year questions with answers. Pick a topic and practise free on TaiyariBook.`,
  };
}

export function topicText(examName: string, subject: string, topic: string, questionCount: number, pyqCount: number): PageText {
  const exam = examSearchName(examName);
  const kind = pyqCount === 0 ? 'Questions' : pyqCount === questionCount ? 'PYQs' : 'PYQs & Questions';
  return {
    title: fitTitle(`${topic}: ${exam} ${kind} with Answers`, `${topic}: ${exam} ${kind}`),
    description: `Practise ${questionCount > 1 ? `${questionCount} ` : ''}${topic} questions for ${exam} ${subject}${pyqCount ? ', including previous year questions' : ''}, with answers and explanations. Free on TaiyariBook.`,
  };
}

/** The library of all papers. Names only the exams that have a paper. */
export function libraryText(examNames: string[]): PageText {
  const exams = examNames.length > 1 ? `${examNames.slice(0, -1).join(', ')} & ${examNames[examNames.length - 1]}` : examNames[0] ?? '';
  return {
    title: fitTitle(`${exams} Previous Year Question Papers with Solutions`.trim(), `${exams} Previous Year Question Papers`.trim(), 'Previous Year Question Papers with Solutions'),
    description: `Free ${exams} previous year question papers, year by year. Read them online, check the solutions, download PDFs or take a paper as a timed test.`.replace(/\s+/g, ' '),
  };
}
