/** The student's results for the dashboard, worked out from their stored answers and tests. */

export interface SubjectResult {
  name: string;
  answered: number;
  right: number;
  percent: number;
}

export interface TopicResult extends SubjectResult {
  id: string | null;
  examId: string | null;
}

export interface TestResult {
  id: string;
  kind: 'mock' | 'set';
  title: string;
  exam: string | null;
  /** When it was handed in. */
  date: string;
  marks: number;
  maxMarks: number | null;
  percent: number;
  seconds: number;
  href: string;
}

/** A subject or topic below this is weak; from STRONG_FROM on it is strong. */
export const WEAK_BELOW = 65;
const STRONG_FROM = 75;
const TOPICS_SHOWN = 4;

export const percentOf = (right: number, answered: number): number => (answered > 0 ? Math.round((right / answered) * 100) : 0);

/** Supabase returns a joined row as an object or as a list with one object. */
const one = (value: any): any => (Array.isArray(value) ? value[0] : value) ?? null;

type Tally = { name: string; answered: number; right: number; id?: string | null; examId?: string | null };

function addTo(tallies: Map<string, Tally>, key: string, about: Omit<Tally, 'answered' | 'right'>, answered: number, right: number): void {
  const tally = tallies.get(key) ?? { ...about, answered: 0, right: 0 };
  tally.answered += answered;
  tally.right += right;
  tallies.set(key, tally);
}

/**
 * Accuracy by subject and by topic. The view `user_topic_mastery` covers answers with a topic of
 * the older list. Answers without one are counted here, by the section and topic of their question.
 */
export function studyResults(mastery: readonly any[], answers: readonly any[]): { subjects: SubjectResult[]; weak: TopicResult[]; strong: TopicResult[] } {
  const subjects = new Map<string, Tally>();
  const topics = new Map<string, Tally>();

  for (const row of mastery) {
    const answered = row.total_attempts || 0;
    const right = row.correct_attempts || 0;
    const subject = one(row.subject)?.name || 'General';
    const topic = one(row.topic);
    const id = topic?.id || row.topic_id || null;
    addTo(subjects, subject, { name: subject }, answered, right);
    if (topic?.name) addTo(topics, String(id || topic.name), { name: topic.name, id, examId: row.exam_id ?? null }, answered, right);
  }
  for (const answer of answers) {
    if (answer.topic_id) continue;
    const question = one(answer.question);
    const subject = one(question?.section)?.name || one(question?.subject)?.name || 'General';
    const topic = one(question?.exam_topic) || one(question?.topic);
    const right = answer.is_correct ? 1 : 0;
    addTo(subjects, subject, { name: subject }, 1, right);
    if (topic?.name) addTo(topics, String(topic.id || topic.name), { name: topic.name, id: topic.id ?? null, examId: answer.exam_id ?? null }, 1, right);
  }

  const results = Array.from(topics.values(), (t): TopicResult => ({ name: t.name, id: t.id ?? null, examId: t.examId ?? null, answered: t.answered, right: t.right, percent: percentOf(t.right, t.answered) }));
  const wrong = (t: TopicResult) => t.answered - t.right;
  return {
    // The weakest first: that is where the next marks are
    subjects: Array.from(subjects.values(), (s) => ({ name: s.name, answered: s.answered, right: s.right, percent: percentOf(s.right, s.answered) }))
      .filter((s) => s.answered > 0)
      .sort((a, b) => a.percent - b.percent || b.answered - a.answered),
    weak: results.filter((t) => t.percent < WEAK_BELOW && wrong(t) > 0).sort((a, b) => wrong(b) - wrong(a)).slice(0, TOPICS_SHOWN),
    strong: results.filter((t) => t.percent >= STRONG_FROM && t.answered > 0).sort((a, b) => b.percent - a.percent).slice(0, TOPICS_SHOWN),
  };
}

/** Mock tests that were handed in, and finished practice sets. The newest comes first. */
export function testResults(attempts: readonly any[], sets: readonly any[]): TestResult[] {
  const mocks = attempts
    .filter((a) => a.status === 'submitted' || a.status === 'timed_out')
    .map((a): TestResult => {
      const test = one(a.mock_test);
      return {
        id: a.id,
        kind: 'mock',
        title: test?.title || 'Mock test',
        exam: one(test?.exam)?.name ?? null,
        date: a.submitted_at || a.created_at,
        marks: Number(a.score || 0),
        maxMarks: Number(test?.total_marks) || null,
        percent: Math.round(Number(a.accuracy || 0)),
        seconds: Number(a.time_taken_seconds) || 0,
        href: `/mock-tests/${a.test_id}/result/${a.id}`,
      };
    });
  const practice = sets.map((s): TestResult => {
    const set = one(s.practice_set);
    return {
      id: s.id,
      kind: 'set',
      title: set?.title || 'Practice set',
      exam: one(set?.exam)?.name ?? null,
      date: s.submitted_at || s.created_at,
      marks: Number(s.score || 0),
      maxMarks: Number(s.max_marks) || null,
      percent: Math.round(Number(s.accuracy || 0)),
      seconds: Number(s.time_taken_seconds) || 0,
      href: `/practice-sets/${set?.slug || s.practice_set_id}`,
    };
  });
  return [...mocks, ...practice].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

/** All questions so far. The stored summary counts more than the 500 answers that the dashboard loads. */
export function overallResult(summary: any, answers: readonly any[]): { answered: number; percent: number } {
  if (summary?.total_questions_attempted > 0) {
    return { answered: summary.total_questions_attempted, percent: Math.round(Number(summary.overall_accuracy || 0)) };
  }
  // Answers inside a test belong to that test's own result
  const own = answers.filter((a) => !a.attempt_id);
  return { answered: own.length, percent: percentOf(own.filter((a) => a.is_correct).length, own.length) };
}

/** "45 min" or "3 h 20 min". Less than a minute counts as one. */
export function studyTime(seconds: number): string {
  const minutes = seconds > 0 ? Math.max(1, Math.round(seconds / 60)) : 0;
  if (minutes < 60) return `${minutes} min`;
  return minutes % 60 === 0 ? `${minutes / 60} h` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
