import { launchedHubFor } from '../exams/launchedExams.ts';

/** Today's study tasks. Every task leads to something that is open on the website now. */

export type TaskKind = 'practice' | 'topic' | 'mistakes' | 'mock' | 'paper' | 'news' | 'quiz' | 'notes' | 'forms';

export interface PlanTask {
  /** The same all day, because the tick is stored under it. */
  id: string;
  kind: TaskKind;
  title: string;
  detail: string;
  minutes: number;
  href: string;
  isDone: boolean;
}

export interface PlanInput {
  /** YYYY-MM-DD in India. */
  date: string;
  /** The first exam on the student's card. */
  exam: { name: string; slug: string } | null;
  /** How much students can open for that exam. */
  open: { questions: number; papers: number; mocks: number };
  answeredToday: number;
  /** Earlier mistakes that come back today. */
  dueCount: number;
  weakTopic: { id: string | null; name: string; percent: number; examId: string | null } | null;
  mistakeCount: number;
  hadMockThisWeek: boolean;
  /** The newest published article. */
  article: { title: string; slug: string } | null;
  didQuizToday: boolean;
  /** Government forms with their last date within 3 days, the same as on the "Closing" tab of Live Forms. */
  closingForms: number;
  /** Those that the student saved, the first last date first. */
  savedClosing: readonly { title: string; daysLeft: number }[];
  /** Ids of the tasks that the student ticked today. */
  doneIds: ReadonlySet<string>;
}

/** These pages still say "Coming soon". Set one to true when it opens, and the plan offers it. */
const IS_OPEN = { quiz: false, notes: false };

/** Practice opened with ?mode=today asks this many questions. */
const DAILY_QUESTIONS = 10;

/** Today's date in India, wherever the student is. */
export function getEffectivePlanDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** The practice page, set to one topic. */
export function topicHref(topic: { id: string | null; examId: string | null }): string {
  const params = new URLSearchParams({ mode: 'adaptive' });
  if (topic.examId) params.set('exam', topic.examId);
  if (topic.id) params.set('topic', topic.id);
  return `/pyqs/practice?${params}`;
}

/** Someone who only wants a medical seat has no use for government job forms. */
export const wantsJobForms = (exam: { slug: string } | null): boolean => launchedHubFor(exam)?.key !== 'neet';

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const closesIn = (days: number) => (days <= 0 ? 'closes today' : days === 1 ? 'closes tomorrow' : `closes in ${days} days`);

export function buildDailyPlan(input: PlanInput): PlanTask[] {
  const { exam, open, weakTopic, savedClosing } = input;
  const tasks: PlanTask[] = [];
  const add = (kind: TaskKind, task: Omit<PlanTask, 'id' | 'kind' | 'isDone'>, isDone = false) => {
    const id = `${kind}_${input.date}`;
    tasks.push({ id, kind, ...task, isDone: isDone || input.doneIds.has(id) });
  };

  if (exam && open.questions > 0) {
    const left = DAILY_QUESTIONS - input.answeredToday;
    add('practice', {
      title: `Today's ${DAILY_QUESTIONS} questions`,
      detail:
        left > 0 && left < DAILY_QUESTIONS ? `${left} more to go`
        : input.dueCount > 0 ? 'New ones and old mistakes'
        : weakTopic ? 'Your weak topics come first'
        : `Mixed questions for ${exam.name}`,
      minutes: 15,
      href: '/pyqs/practice?mode=today',
    }, left <= 0);

    if (weakTopic) {
      add('topic', { title: `Practise ${weakTopic.name}`, detail: `${weakTopic.percent}% right so far`, minutes: 20, href: topicHref(weakTopic) });
    } else if (input.mistakeCount >= 3) {
      add('mistakes', { title: `Read ${Math.min(input.mistakeCount, 5)} old mistakes again`, detail: 'With their solutions, further down', minutes: 10, href: '#mistakes' });
    }
  }

  if (exam && open.mocks > 0 && !input.hadMockThisWeek) {
    add('mock', { title: "This week's mock test", detail: 'Real timer, negative marking', minutes: 60, href: '/mock-tests' });
  } else if (exam && open.papers > 0) {
    add('paper', { title: '20 questions from a past paper', detail: `${count(open.papers, `${exam.name} paper`)} ${open.papers === 1 ? 'is' : 'are'} open`, minutes: 25, href: `/exams/${exam.slug}/pyq` });
  }

  if (input.article) {
    add('news', { title: 'Read the news of the day', detail: input.article.title, minutes: 10, href: `/current-affairs/${input.article.slug}` });
  }
  if (IS_OPEN.quiz) {
    add('quiz', { title: 'Daily quiz', detail: '10 questions on the news', minutes: 10, href: `/current-affairs/quiz?date=${input.date}` }, input.didQuizToday);
  }
  if (IS_OPEN.notes) {
    add('notes', { title: 'Go through your notes', detail: 'Formula sheets and short summaries', minutes: 10, href: '/study-material' });
  }

  const [first] = savedClosing;
  if (wantsJobForms(exam) && input.closingForms > 0) {
    add('forms', {
      title: `${count(input.closingForms, 'form')} closing soon`,
      detail: !first ? 'Last dates within 3 days' : savedClosing.length === 1 ? `You saved one of them. It ${closesIn(first.daysLeft)}.` : `You saved ${savedClosing.length} of them. The first ${closesIn(first.daysLeft)}.`,
      minutes: 5,
      href: '/live-forms',
    });
  } else if (first) {
    add('forms', { title: `A form you saved ${closesIn(first.daysLeft)}`, detail: first.title, minutes: 5, href: '/live-forms' });
  }

  return tasks;
}
