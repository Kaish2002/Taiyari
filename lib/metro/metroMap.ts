/* The metro map of an exam: subjects are lines, chapters are stops, and a student's answers move them along. */

import { percentOf } from '../dashboard/results.ts';
import { lineName } from './labels.ts';

export interface Stop {
  id: string;
  name: string;
  /** Questions that students can practise now. */
  questions: number;
  /** Different questions of those that were answered at least once. */
  solved: number;
  /** All answers, a question that was answered twice counts twice. */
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
  /** Different questions of this exam that were answered, also those without a chapter. */
  solved: number;
  /** Every answer for this exam, also those without a chapter. */
  answered: number;
  right: number;
  seconds: number;
}

/** closed: nothing to practise yet. open: not started. done: every question was answered. */
export type StopState = 'closed' | 'open' | 'started' | 'done';

/** The map moves on to the next chapter after this many questions, with at least this share right. */
export const MOVE_ON_AFTER = 10;
export const MOVE_ON_PERCENT = 60;

const COLORS = ['#38bdf8', '#fbbf24', '#34d399', '#f472b6', '#a78bfa', '#fb923c', '#2dd4bf', '#facc15'];
/** Optional subjects are a choice of one, and the language papers only have to be passed. */
const NOT_ON_THE_MAP = ['optional-subject', 'compulsory-language-papers'];

interface SectionRow { id: string; name: string; slug: string; stage_id: string | null; display_order: number | null }
interface StageRow { id: string; code: string | null; display_order: number | null }
interface TopicRow { id: string; name: string; section_id: string; parent_topic_id: string | null; display_order: number | null; questions: number }
interface AnswerRow { questionId: string; topicId: string | null; isRight: boolean; seconds: number; /** Whether the question can still be practised. */ isLive: boolean }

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
  const stops = new Map(chapters.map((chapter): [string, Stop] => [chapter.id, { id: chapter.id, name: chapter.name, questions: 0, solved: 0, answered: 0, right: 0, seconds: 0, isTicked: input.ticked.has(chapter.id) }]));

  for (const topic of input.topics) {
    const stop = stops.get(chapterOf.get(topic.id)!);
    if (stop) stop.questions += topic.questions;
  }
  const total = { solved: 0, answered: 0, right: 0, seconds: 0 };
  const seen = new Set<string>();
  for (const answer of input.answers) {
    const stop = answer.topicId ? stops.get(chapterOf.get(answer.topicId) ?? '') : undefined;
    const isNew = !seen.has(answer.questionId);
    seen.add(answer.questionId);
    for (const sum of stop ? [total, stop] : [total]) {
      // A question that went offline is no longer in the bank, so it can't fill the circle
      if (isNew && (sum === total || answer.isLive)) sum.solved += 1;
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

export function stopState(stop: Stop, isWritten = false): StopState {
  if (isWritten) return stop.isTicked ? 'done' : 'open';
  if (stop.answered === 0) return stop.questions > 0 ? 'open' : 'closed';
  return stop.questions > 0 && stop.solved >= stop.questions ? 'done' : 'started';
}

export interface Progress { done: number; total: number }

/** How much of a chapter is done: its questions, or the tick of a written one. */
export const stopProgress = (stop: Stop, isWritten = false): Progress =>
  isWritten ? { done: stop.isTicked ? 1 : 0, total: 1 } : { done: Math.min(stop.solved, stop.questions), total: stop.questions };

/** How much of a subject, or of a whole stage, is done. */
export const progressOf = (stops: readonly Stop[], isWritten = false): Progress =>
  stops.map((stop) => stopProgress(stop, isWritten)).reduce((sum, { done, total }) => ({ done: sum.done + done, total: sum.total + total }), { done: 0, total: 0 });

/** "0%", "<1%", "34%". It only says 100% when nothing is left. */
export function percentText({ done, total }: Progress): string {
  if (done === 0 || total === 0) return '0%';
  if (done >= total) return '100%';
  const percent = Math.floor((done / total) * 100);
  return percent === 0 ? '<1%' : `${percent}%`;
}

const count = (n: number) => n.toLocaleString('en-IN');

/** "4 of 426 solved, 50% right" */
export const stopNumbers = (stop: Stop): string =>
  `${stop.questions > 0 ? `${count(Math.min(stop.solved, stop.questions))} of ${count(stop.questions)}` : count(stop.answered)} solved, ${percentOf(stop.right, stop.answered)}% right`;

/** Enough is right for now, so the map goes on to another chapter. */
const canMoveOn = (stop: Stop) => stop.solved >= Math.min(MOVE_ON_AFTER, stop.questions) && percentOf(stop.right, stop.answered) >= MOVE_ON_PERCENT;

/**
 * Where to go next: the weakest chapter that was started, then the first new one. When every
 * chapter goes well, the one with the most left to do. Null when nothing can be practised, or
 * when every question was answered.
 */
export function nextStop(stage: Stage): { line: Line; stop: Stop } | null {
  const all = stage.lines.flatMap((line) => line.stops.map((stop) => ({ line, stop, state: stopState(stop, stage.isWritten) })));
  const firstOpen = all.find(({ state }) => state === 'open') ?? null;
  if (stage.isWritten) return firstOpen;
  const lowest = (items: typeof all, value: (stop: Stop) => number) => items.reduce((low, item) => (value(item.stop) < value(low.stop) ? item : low));
  const started = all.filter(({ stop, state }) => state === 'started' && stop.questions > 0);
  const weak = started.filter(({ stop }) => !canMoveOn(stop));
  if (weak.length > 0) return lowest(weak, (stop) => percentOf(stop.right, stop.answered));
  return firstOpen ?? (started.length > 0 ? lowest(started, (stop) => stop.solved / stop.questions) : null);
}
