/** Supabase sends at most this many rows per request, whatever limit is asked for. */
export const ROWS_PER_REQUEST = 1000;

/** A page with fewer questions than this is too thin to offer to Google. */
export const MIN_QUESTIONS_TO_LIST = 5;

type PageResult<T> = { data: T[] | null; error: { message: string } | null; count?: number | null };

/** Every row of a query. `getPage` must use a fixed order and return the exact count. */
export async function fetchAllRows<T>(getPage: (from: number, to: number) => PromiseLike<PageResult<T>>): Promise<T[]> {
  const read = async (from: number) => {
    const res = await getPage(from, from + ROWS_PER_REQUEST - 1);
    if (res.error) throw new Error(res.error.message);
    return res;
  };
  const first = await read(0);
  const starts: number[] = [];
  for (let from = ROWS_PER_REQUEST; from < (first.count ?? 0); from += ROWS_PER_REQUEST) starts.push(from);
  const rest = await Promise.all(starts.map(read));
  return [first, ...rest].flatMap((page) => page.data ?? []);
}

export interface QuestionRow {
  exam_id: string | null;
  section_id: string | null;
  exam_topic_id: string | null;
  subject_id: string | null;
  topic_id: string | null;
  year: number | null;
  is_pyq: boolean | null;
}

/** How many questions each section, topic and year of an exam has, keyed "exam:id". */
export interface QuestionCounts {
  sections: Record<string, number>;
  topics: Record<string, number>;
  pyqYears: Record<string, number>;
}

export const emptyCounts = (): QuestionCounts => ({ sections: {}, topics: {}, pyqYears: {} });

export function countQuestions(rows: QuestionRow[]): QuestionCounts {
  const counts = emptyCounts();
  const add = (to: Record<string, number>, exam: string, id: string | number) => {
    const key = `${exam}:${id}`;
    to[key] = (to[key] ?? 0) + 1;
  };
  for (const q of rows) {
    if (!q.exam_id) continue;
    // Older questions still point at the subjects and topics tables
    const section = q.section_id ?? q.subject_id;
    const topic = q.exam_topic_id ?? q.topic_id;
    if (section) add(counts.sections, q.exam_id, section);
    if (topic) add(counts.topics, q.exam_id, topic);
    if (q.is_pyq && q.year) add(counts.pyqYears, q.exam_id, q.year);
  }
  return counts;
}

/** The years an exam has enough previous year questions for. */
export function pyqYearsOf(counts: QuestionCounts, examId: string): number[] {
  const prefix = `${examId}:`;
  return Object.entries(counts.pyqYears)
    .filter(([key, n]) => key.startsWith(prefix) && n >= MIN_QUESTIONS_TO_LIST)
    .map(([key]) => Number(key.slice(prefix.length)));
}
