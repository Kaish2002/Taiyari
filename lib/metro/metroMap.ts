/* The metro map of an exam: subjects are lines, chapters are stops, and a student's answers move them along. */

import { percentOf, studyTime } from '../dashboard/results.ts';
import { lineName } from './labels.ts';

export interface Stop {
  id: string;
  name: string;
  /** Questions that students can practise now. */
  questions: number;
  answered: number;
  right: number;
  seconds: number;
  /** Only for written papers, where the student says when a chapter is finished. */
  isTicked: boolean;
}

export interface Line {
  id: string;
  name: string;
  color: string;
  stops: Stop[];
}

export interface Stage {
  /** exam_stages.code, null for an exam with one stage. */
  code: string | null;
  /** Written papers have no questions with options, so their stops are ticked by hand. */
  isWritten: boolean;
  lines: Line[];
}

export interface MetroMap {
  stages: Stage[];
  /** Every answer for this exam, also those without a chapter. */
  answered: number;
  right: number;
  seconds: number;
}

/** closed: nothing to practise yet. open: not started. */
export type StopState = 'closed' | 'open' | 'started' | 'done';

/** A stop is done after this many answers, with at least this share right. */
export const DONE_AFTER = 10;
export const DONE_PERCENT = 60;

const COLORS = ['#38bdf8', '#fbbf24', '#34d399', '#f472b6', '#a78bfa', '#fb923c', '#2dd4bf', '#facc15'];
/** Optional subjects are a choice of one, and the language papers only have to be passed. */
const NOT_ON_THE_MAP = ['optional-subject', 'compulsory-language-papers'];

interface SectionRow { id: string; name: string; slug: string; stage_id: string | null; display_order: number | null }
interface StageRow { id: string; code: string | null; display_order: number | null }
interface TopicRow { id: string; name: string; section_id: string; parent_topic_id: string | null; display_order: number | null; questions: number }
interface AnswerRow { topicId: string | null; isRight: boolean; seconds: number }

const inOrder = <T extends { display_order: number | null; name?: string }>(rows: readonly T[]): T[] =>
  [...rows].sort((a, b) => (a.display_order ?? 999) - (b.display_order ?? 999) || (a.name ?? '').localeCompare(b.name ?? ''));

export function buildMetroMap(input: {
  sections: readonly SectionRow[];
  stages: readonly StageRow[];
  topics: readonly TopicRow[];
  answers: readonly AnswerRow[];
  ticked: ReadonlySet<string>;
  /** Codes of the stages with written papers. */
  writtenStages: readonly string[];
}): MetroMap {
  const chapters = input.topics.filter((topic) => !topic.parent_topic_id && !/^misc/i.test(topic.name));
  // A question may hang on a chapter or on a part of one
  const chapterOf = new Map(input.topics.map((topic) => [topic.id, topic.parent_topic_id ?? topic.id]));
  const stops = new Map(chapters.map((chapter): [string, Stop] => [chapter.id, { id: chapter.id, name: chapter.name, questions: 0, answered: 0, right: 0, seconds: 0, isTicked: input.ticked.has(chapter.id) }]));

  for (const topic of input.topics) {
    const stop = stops.get(chapterOf.get(topic.id)!);
    if (stop) stop.questions += topic.questions;
  }
  const total = { answered: 0, right: 0, seconds: 0 };
  for (const answer of input.answers) {
    const stop = answer.topicId ? stops.get(chapterOf.get(answer.topicId) ?? '') : undefined;
    for (const sum of stop ? [total, stop] : [total]) {
      sum.answered += 1;
      sum.right += answer.isRight ? 1 : 0;
      sum.seconds += answer.seconds;
    }
  }

  const linesOf = (stageId: string | null) =>
    inOrder(input.sections.filter((section) => section.stage_id === stageId && !NOT_ON_THE_MAP.includes(section.slug)))
      .map((section) => ({ section, stops: inOrder(chapters.filter((chapter) => chapter.section_id === section.id)).map((chapter) => stops.get(chapter.id)!) }))
      .filter((line) => line.stops.length > 0)
      .map(({ section, stops }, i): Line => ({ id: section.id, name: lineName(section), color: COLORS[i % COLORS.length], stops }));

  const stages = [{ id: null, code: null, display_order: null }, ...inOrder(input.stages)]
    .map((stage): Stage => ({ code: stage.code, isWritten: input.writtenStages.includes(stage.code ?? ''), lines: linesOf(stage.id) }))
    .filter((stage) => stage.lines.length > 0);
  return { stages, ...total };
}

const neededFor = (stop: Stop) => (stop.questions > 0 ? Math.min(DONE_AFTER, stop.questions) : DONE_AFTER);

export function stopState(stop: Stop, isWritten = false): StopState {
  if (isWritten) return stop.isTicked ? 'done' : 'open';
  if (stop.answered === 0) return stop.questions > 0 ? 'open' : 'closed';
  return stop.answered >= neededFor(stop) && percentOf(stop.right, stop.answered) >= DONE_PERCENT ? 'done' : 'started';
}

/** "4 solved, 50% right, 3 min" */
export const stopNumbers = (stop: Stop): string => `${stop.answered} solved, ${percentOf(stop.right, stop.answered)}% right, ${studyTime(stop.seconds)}`;

/** What is still missing to finish a stop. */
export function stopGoal(stop: Stop): string {
  const needed = neededFor(stop);
  if (stop.answered === 0) return `Answer ${needed} ${needed === 1 ? 'question' : 'questions'} and get ${Math.ceil((needed * DONE_PERCENT) / 100)} right to finish this stop.`;
  const soFar = `${stop.answered} solved so far, ${percentOf(stop.right, stop.answered)}% right.`;
  return stop.answered < needed ? `${soFar} Reach ${needed} with ${DONE_PERCENT}% right to finish this stop.` : `${soFar} Get to ${DONE_PERCENT}% to finish this stop.`;
}

/**
 * Where to go next: the weakest chapter that was started, otherwise the first one that was not.
 * Null when nothing can be practised, or when everything is done.
 */
export function nextStop(stage: Stage): { line: Line; stop: Stop } | null {
  const all = stage.lines.flatMap((line) => line.stops.map((stop) => ({ line, stop, state: stopState(stop, stage.isWritten) })));
  if (stage.isWritten) return all.find(({ state }) => state === 'open') ?? null;
  const started = all.filter(({ stop, state }) => state === 'started' && stop.questions > 0);
  if (started.length > 0) return started.reduce((weakest, item) => (percentOf(item.stop.right, item.stop.answered) < percentOf(weakest.stop.right, weakest.stop.answered) ? item : weakest));
  return all.find(({ state }) => state === 'open') ?? null;
}

export function stopsDone(stage: Stage): { done: number; total: number } {
  const stops = stage.lines.flatMap((line) => line.stops);
  return { done: stops.filter((stop) => stopState(stop, stage.isWritten) === 'done').length, total: stops.length };
}
