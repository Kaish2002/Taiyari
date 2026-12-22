/**
 * Turns a submitted mock test attempt into the figures the result page shows.
 *
 * Input is what get_attempt_result_insights() returns. Everything here is pure
 * so it can be tested without a database. Nothing is invented: a figure that
 * cannot be worked out from the attempt (rank before 20 students, a topic the
 * question has no tag for) comes back as null and the page leaves it out.
 */

/** A question counts as slow once the student spent this long on it. */
export const SLOW_SECONDS = 90;

export type Outcome = 'correct' | 'wrong' | 'skipped';

export interface ResultOption {
  id?: string;
  option_key: string;
  option_text: string | null;
  option_text_hi?: string | null;
  option_image?: string | null;
}

export interface ResultQuestionInput {
  id: string;
  order: number;
  section_name: string;
  marks: number | string;
  negative_marks: number | string;
  question_text: string | null;
  question_text_hi?: string | null;
  question_image?: string | null;
  explanation: string | null;
  explanation_hi?: string | null;
  explanation_image?: string | null;
  correct_option: string | null;
  difficulty?: string | null;
  subject_name?: string | null;
  /** Section and topic in the exam's own list, which practice links use. */
  section_id?: string | null;
  exam_topic_id?: string | null;
  topic_id?: string | null;
  topic_name?: string | null;
  selected_option: string | null;
  time_spent_seconds: number | null;
  marked_for_review: boolean | null;
  cohort_correct_pct?: number | null;
  cohort_avg_correct_seconds?: number | null;
  options: ResultOption[];
}

export interface CohortInput {
  size: number;
  min_size: number;
  rank: number | null;
  percentile: number | null;
  average_score: number | null;
  topper_score: number | null;
  topper_section_scores: Record<string, { score?: number | string }> | null;
}

export interface ResultQuestion extends Omit<ResultQuestionInput, 'marks' | 'negative_marks'> {
  /** 1-based number across the whole test, in test order. */
  number: number;
  marks: number;
  negative_marks: number;
  outcome: Outcome;
  /** Marks this question added to the score (+marks, −negative or 0). */
  delta: number;
  slow: boolean;
}

export interface SectionResult {
  name: string;
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  /** null when nothing in the section was attempted. */
  accuracy: number | null;
  score: number;
  maxMarks: number;
  timeSeconds: number;
  topperScore: number | null;
  questions: ResultQuestion[];
}

export interface WeakTopic {
  key: string;
  topicName: string;
  sectionName: string;
  sectionId: string | null;
  topicId: string | null;
  wrong: number;
  skipped: number;
  avgSeconds: number;
}

export interface ResultAnalysis {
  questions: ResultQuestion[];
  sections: SectionResult[];
  totals: {
    questions: number;
    correct: number;
    wrong: number;
    skipped: number;
    attempted: number;
    marked: number;
    slow: number;
    score: number;
    maxMarks: number;
    /** Marks from right answers. */
    earned: number;
    /** Marks taken away by negative marking (a positive number). */
    negative: number;
    /** Marks that skipped questions were worth. */
    skippedMarks: number;
    /** Marks that wrongly answered questions were worth (not counting the negative). */
    wrongMarks: number;
    /** Skipped questions the student had spent SLOW_SECONDS or more on. */
    slowSkipped: number;
    /** null when nothing was attempted. */
    accuracy: number | null;
    timeSeconds: number;
  };
  /** Chance of being right above which a guess gains marks on average; null when marking is mixed. */
  guessBreakEven: number | null;
  weakTopics: WeakTopic[];
  /** Section that lost the most marks, if any marks were lost. */
  costliestSection: SectionResult | null;
  headline: string;
}

const num = (v: number | string | null | undefined, fallback = 0): number => {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : fallback;
};

export const round2 = (n: number) => Math.round(n * 100) / 100;

/** "119.00", "27.5" style: keeps at most two decimals and drops trailing zeros past one. */
export function formatMarks(n: number, fixed = false): string {
  if (fixed) return round2(n).toFixed(2);
  const r = round2(n);
  return Number.isInteger(r) ? r.toFixed(0) : String(r);
}

/** 58:12 style for minutes and seconds, 1:02:05 past an hour. */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(sec).padStart(2, '0')}`;
}

/** "2m 34s", "41s". */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
}

/** "1 in 5" when the break-even chance is a whole fraction, else "21%". */
export function formatChance(p: number): string {
  if (p <= 0) return 'any chance';
  const inv = 1 / p;
  if (Math.abs(inv - Math.round(inv)) < 1e-9) return `1 in ${Math.round(inv)}`;
  return `${Math.round(p * 100)}%`;
}

function outcomeOf(q: ResultQuestionInput): Outcome {
  if (!q.selected_option) return 'skipped';
  return q.selected_option === q.correct_option ? 'correct' : 'wrong';
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function buildHeadline(
  totals: ResultAnalysis['totals'],
  costliest: SectionResult | null,
  previousScore: number | null,
): string {
  const parts: string[] = [];

  if (previousScore !== null) {
    const diff = round2(totals.score - previousScore);
    if (diff > 0) parts.push(`Up ${formatMarks(diff)} marks on your last attempt.`);
    else if (diff < 0) parts.push(`Down ${formatMarks(-diff)} marks on your last attempt.`);
    else parts.push('Same score as your last attempt.');
  }

  if (totals.attempted === 0) {
    parts.push('You did not answer any questions, so there is nothing to score yet.');
    return parts.join(' ');
  }

  if (totals.score >= totals.maxMarks) {
    parts.push('Full marks. Every question right.');
    return parts.join(' ');
  }

  const skipBit =
    totals.skipped > 0
      ? `${plural(totals.skipped, 'skipped question')} left ${formatMarks(totals.skippedMarks)} marks on the table`
      : '';

  if (costliest) {
    parts.push(`${costliest.name} cost you the most${skipBit ? `, and ${skipBit}` : ''}.`);
  } else if (skipBit) {
    parts.push(`${skipBit[0].toUpperCase()}${skipBit.slice(1)}.`);
  }

  return parts.join(' ');
}

/**
 * Questions as the student sees them numbered: section by section, in the test's own order.
 * The exam screen and the result both use this, so question 7 is the same one in both.
 */
export function inTestOrder<T extends { section_name: string; order: number }>(questions: T[], sectionOrder: string[] = []): T[] {
  const start = new Map<string, number>();
  for (const q of questions) start.set(q.section_name, Math.min(start.get(q.section_name) ?? Infinity, num(q.order)));
  const rank = (name: string) => (sectionOrder.includes(name) ? sectionOrder.indexOf(name) : sectionOrder.length);
  return [...questions].sort(
    (a, b) =>
      rank(a.section_name) - rank(b.section_name) ||
      (a.section_name === b.section_name
        ? num(a.order) - num(b.order)
        : start.get(a.section_name)! - start.get(b.section_name)! || a.section_name.localeCompare(b.section_name))
  );
}

/** Section names from mock_tests.sections_config, in the test's order. */
export const sectionNames = (config: unknown): string[] =>
  Array.isArray(config) ? config.map((s) => s?.name).filter(Boolean) : [];

export function analyseAttempt(input: {
  questions: ResultQuestionInput[];
  /** Section names in the test's own order (mock_tests.sections_config). */
  sectionOrder?: string[];
  cohort?: CohortInput | null;
  previousScore?: number | null;
  /** The server's graded score; used as the score when given. */
  serverScore?: number | null;
}): ResultAnalysis {
  const sorted = inTestOrder(input.questions, input.sectionOrder);

  const questions: ResultQuestion[] = sorted.map((q, i) => {
    const marks = num(q.marks, 1);
    const negative = num(q.negative_marks, 0);
    const outcome = outcomeOf(q);
    const time = num(q.time_spent_seconds);
    return {
      ...q,
      number: i + 1,
      marks,
      negative_marks: negative,
      outcome,
      delta: outcome === 'correct' ? marks : outcome === 'wrong' ? -negative : 0,
      slow: time >= SLOW_SECONDS,
      time_spent_seconds: time,
    };
  });

  const topperSections = input.cohort?.topper_section_scores ?? null;
  const sectionMap = new Map<string, SectionResult>();
  for (const q of questions) {
    let s = sectionMap.get(q.section_name);
    if (!s) {
      const topper = topperSections?.[q.section_name]?.score;
      s = {
        name: q.section_name,
        total: 0,
        correct: 0,
        wrong: 0,
        skipped: 0,
        accuracy: null,
        score: 0,
        maxMarks: 0,
        timeSeconds: 0,
        topperScore: topper === undefined || topper === null ? null : num(topper),
        questions: [],
      };
      sectionMap.set(q.section_name, s);
    }
    s.total += 1;
    s.maxMarks += q.marks;
    s.timeSeconds += num(q.time_spent_seconds);
    s.score += q.delta;
    if (q.outcome === 'correct') s.correct += 1;
    else if (q.outcome === 'wrong') s.wrong += 1;
    else s.skipped += 1;
    s.questions.push(q);
  }
  const sections = [...sectionMap.values()].map((s) => ({
    ...s,
    score: round2(s.score),
    maxMarks: round2(s.maxMarks),
    accuracy: s.correct + s.wrong > 0 ? Math.round((s.correct / (s.correct + s.wrong)) * 100) : null,
  }));

  let earned = 0;
  let negative = 0;
  let skippedMarks = 0;
  let wrongMarks = 0;
  for (const q of questions) {
    if (q.outcome === 'correct') earned += q.marks;
    else if (q.outcome === 'wrong') {
      negative += q.negative_marks;
      wrongMarks += q.marks;
    } else skippedMarks += q.marks;
  }

  const correct = questions.filter((q) => q.outcome === 'correct').length;
  const wrong = questions.filter((q) => q.outcome === 'wrong').length;
  const attempted = correct + wrong;
  const computedScore = round2(earned - negative);
  const serverScore = input.serverScore;

  const totals: ResultAnalysis['totals'] = {
    questions: questions.length,
    correct,
    wrong,
    skipped: questions.length - attempted,
    attempted,
    marked: questions.filter((q) => q.marked_for_review).length,
    slow: questions.filter((q) => q.slow).length,
    score: serverScore === null || serverScore === undefined ? computedScore : round2(num(serverScore)),
    maxMarks: round2(questions.reduce((sum, q) => sum + q.marks, 0)),
    earned: round2(earned),
    negative: round2(negative),
    skippedMarks: round2(skippedMarks),
    wrongMarks: round2(wrongMarks),
    slowSkipped: questions.filter((q) => q.outcome === 'skipped' && q.slow).length,
    accuracy: attempted > 0 ? Math.round((correct / attempted) * 100) : null,
    timeSeconds: questions.reduce((sum, q) => sum + num(q.time_spent_seconds), 0),
  };

  // Break-even chance for a guess: p·m − (1−p)·n > 0  ⇔  p > n / (m + n).
  const schemes = new Set(questions.map((q) => `${q.marks}|${q.negative_marks}`));
  let guessBreakEven: number | null = null;
  if (schemes.size === 1 && questions.length > 0) {
    const { marks, negative_marks } = questions[0];
    guessBreakEven = marks + negative_marks > 0 ? negative_marks / (marks + negative_marks) : null;
  }

  // Topics with the most wrong (then skipped) answers. Untagged questions are left out.
  const topicMap = new Map<string, WeakTopic & { seconds: number; count: number }>();
  for (const q of questions) {
    if (q.outcome === 'correct' || !q.topic_name) continue;
    const key = `${q.section_name}::${q.topic_id ?? q.topic_name}`;
    let t = topicMap.get(key);
    if (!t) {
      t = { key, topicName: q.topic_name, sectionName: q.section_name, sectionId: q.section_id ?? null, topicId: q.exam_topic_id ?? null, wrong: 0, skipped: 0, avgSeconds: 0, seconds: 0, count: 0 };
      topicMap.set(key, t);
    }
    if (q.outcome === 'wrong') t.wrong += 1;
    else t.skipped += 1;
    t.seconds += num(q.time_spent_seconds);
    t.count += 1;
  }
  const weakTopics: WeakTopic[] = [...topicMap.values()]
    .sort((a, b) => b.wrong - a.wrong || b.skipped - a.skipped || a.topicName.localeCompare(b.topicName))
    .slice(0, 3)
    .map(({ seconds, count, ...t }) => ({ ...t, avgSeconds: count ? Math.round(seconds / count) : 0 }));

  let costliestSection: SectionResult | null = null;
  for (const s of sections) {
    const lost = s.maxMarks - s.score;
    if (lost > 0 && (!costliestSection || lost > costliestSection.maxMarks - costliestSection.score)) {
      costliestSection = s;
    }
  }
  // With one section, "X cost you the most" says nothing.
  const headlineSection = sections.length > 1 ? costliestSection : null;

  const previousScore =
    input.previousScore === null || input.previousScore === undefined ? null : num(input.previousScore);

  return {
    questions,
    sections,
    totals,
    guessBreakEven,
    weakTopics,
    costliestSection,
    headline: buildHeadline(totals, headlineSection, previousScore),
  };
}

export interface SectionTime {
  name: string;
  usedSeconds: number;
  /** Fair share of the test's duration by question count; null when the test has no duration. */
  budgetSeconds: number | null;
  /** used − budget; positive means over budget. */
  overSeconds: number | null;
  marksPerMinute: number | null;
}

export interface TimeAnalysis {
  sections: SectionTime[];
  /** Average time on questions answered right / wrong; null when there were none. */
  avgCorrectSeconds: number | null;
  avgWrongSeconds: number | null;
  /** Time spent on questions that earned nothing (wrong or skipped). */
  unproductiveSeconds: number;
  totalSeconds: number;
  /** Wrong or skipped questions that took the longest, longest first. */
  timeSinks: ResultQuestion[];
}

/**
 * Where the time went. The budget splits the test's duration across sections by
 * their share of questions, which is how the exam itself paces them when no
 * section has its own timer.
 */
export function analyseTime(analysis: Pick<ResultAnalysis, 'sections' | 'questions'>, durationMinutes: number | null): TimeAnalysis {
  const totalQuestions = analysis.questions.length;
  const durationSeconds = durationMinutes && durationMinutes > 0 ? durationMinutes * 60 : null;

  const sections: SectionTime[] = analysis.sections.map((s) => {
    const budget = durationSeconds && totalQuestions ? Math.round((durationSeconds * s.total) / totalQuestions) : null;
    return {
      name: s.name,
      usedSeconds: s.timeSeconds,
      budgetSeconds: budget,
      overSeconds: budget === null ? null : s.timeSeconds - budget,
      marksPerMinute: s.timeSeconds > 0 ? round2(s.score / (s.timeSeconds / 60)) : null,
    };
  });

  const avg = (qs: ResultQuestion[]) =>
    qs.length ? Math.round(qs.reduce((n, q) => n + num(q.time_spent_seconds), 0) / qs.length) : null;
  const right = analysis.questions.filter((q) => q.outcome === 'correct');
  const notRight = analysis.questions.filter((q) => q.outcome !== 'correct');

  return {
    sections,
    avgCorrectSeconds: avg(right),
    avgWrongSeconds: avg(analysis.questions.filter((q) => q.outcome === 'wrong')),
    unproductiveSeconds: notRight.reduce((n, q) => n + num(q.time_spent_seconds), 0),
    totalSeconds: analysis.questions.reduce((n, q) => n + num(q.time_spent_seconds), 0),
    timeSinks: notRight
      .filter((q) => num(q.time_spent_seconds) >= SLOW_SECONDS)
      .sort((a, b) => num(b.time_spent_seconds) - num(a.time_spent_seconds) || a.number - b.number)
      .slice(0, 3),
  };
}
