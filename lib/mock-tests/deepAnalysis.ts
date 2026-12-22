/**
 * Results by topic and difficulty, and what kind of mistakes were made. Pure.
 *
 * Mistake types are read from answers and times by the fixed rules below, never guessed at:
 * when an attempt has no times, a wrong answer is not called rushed.
 */
import type { ResultQuestion } from './resultAnalysis.ts';

type Question = Omit<ResultQuestion, 'options'>;

export interface GroupResult {
  key: string;
  name: string;
  sectionName: string;
  /** Ids in the exam's own topic list, for a practice link. Null when the question has none. */
  sectionId: string | null;
  topicId: string | null;
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  /** Marks this group added to the score. */
  score: number;
  maxMarks: number;
  avgSeconds: number;
}

function group(questions: Question[], describe: (q: Question) => Pick<GroupResult, 'key' | 'name'> | null): GroupResult[] {
  const groups = new Map<string, GroupResult & { seconds: number }>();
  for (const q of questions) {
    const about = describe(q);
    if (!about) continue;
    let g = groups.get(about.key);
    if (!g) {
      g = {
        ...about, sectionName: q.section_name, sectionId: q.section_id ?? null, topicId: q.exam_topic_id ?? null,
        total: 0, correct: 0, wrong: 0, skipped: 0, score: 0, maxMarks: 0, avgSeconds: 0, seconds: 0,
      };
      groups.set(about.key, g);
    }
    g.total += 1;
    g[q.outcome] += 1;
    g.score += q.delta;
    g.maxMarks += q.marks;
    g.seconds += q.time_spent_seconds ?? 0;
  }
  return [...groups.values()].map(({ seconds, ...g }) => ({
    ...g,
    score: Math.round(g.score * 100) / 100,
    maxMarks: Math.round(g.maxMarks * 100) / 100,
    avgSeconds: Math.round(seconds / g.total),
  }));
}

/** Topics, the one that lost the most marks first. Questions without a topic are left out. */
export function byTopic(questions: Question[]): GroupResult[] {
  return group(questions, (q) => (q.topic_name ? { key: `${q.section_name}::${q.exam_topic_id ?? q.topic_id ?? q.topic_name}`, name: q.topic_name } : null)).sort(
    (a, b) => b.maxMarks - b.score - (a.maxMarks - a.score) || a.name.localeCompare(b.name)
  );
}

const LEVELS = ['easy', 'medium', 'hard'];

export function byDifficulty(questions: Question[]): GroupResult[] {
  return group(questions, (q) => {
    const level = q.difficulty?.toLowerCase();
    return level && LEVELS.includes(level) ? { key: level, name: level[0].toUpperCase() + level.slice(1) } : null;
  }).sort((a, b) => LEVELS.indexOf(a.key) - LEVELS.indexOf(b.key));
}

export interface Mistakes {
  /** Wrong within quickSeconds, or wrong on an easy question. */
  careless: Question[];
  /** Any other wrong answer. */
  didNotKnow: Question[];
  /** Read, then left without an answer. */
  leftBlank: Question[];
  /** Never opened, or only passed by. */
  notReached: Question[];
  /** Right, but over the slow limit. */
  slowCorrect: Question[];
  quickSeconds: number;
  /** The time was used up, so what was not reached is a matter of time. */
  ranOutOfTime: boolean;
}

/** Under this many seconds a question was passed by, not read. */
const READ_SECONDS = 5;

export function analyseMistakes(questions: Question[], durationMinutes: number | null, timeTakenSeconds: number): Mistakes {
  const perQuestion = durationMinutes && questions.length ? (durationMinutes * 60) / questions.length : 60;
  // A quarter of a question's fair share of the time, within sensible limits
  const quickSeconds = Math.min(20, Math.max(5, Math.round(perQuestion / 4)));
  const seconds = (q: Question) => q.time_spent_seconds ?? 0;
  const hasTimes = questions.some((q) => seconds(q) > 0);
  const wrong = questions.filter((q) => q.outcome === 'wrong');
  const skipped = questions.filter((q) => q.outcome === 'skipped');
  const isCareless = (q: Question) => q.difficulty?.toLowerCase() === 'easy' || (hasTimes && seconds(q) < quickSeconds);
  return {
    careless: wrong.filter(isCareless),
    didNotKnow: wrong.filter((q) => !isCareless(q)),
    leftBlank: skipped.filter((q) => seconds(q) >= READ_SECONDS),
    notReached: skipped.filter((q) => seconds(q) < READ_SECONDS),
    slowCorrect: questions.filter((q) => q.outcome === 'correct' && q.slow),
    quickSeconds,
    ranOutOfTime: Boolean(durationMinutes && timeTakenSeconds >= durationMinutes * 60 * 0.98),
  };
}

/** A ten-question drill of one topic, or null when the topic is not in the exam's list. */
export function drillHref(examSlug: string | null, topic: Pick<GroupResult, 'sectionId' | 'topicId'>): string | null {
  if (!examSlug || !topic.topicId) return null;
  const params = new URLSearchParams({ exam: examSlug });
  if (topic.sectionId) params.set('subject', topic.sectionId);
  params.set('topic', topic.topicId);
  params.set('mode', 'drill');
  params.set('count', '10');
  return `/pyqs/practice?${params}`;
}
