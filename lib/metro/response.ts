import type { LaunchedHub } from '../exams/launchedExams.ts';
import type { MetroMap } from './metroMap.ts';

/** What GET /api/user/metro sends. */
export interface MetroResponse {
  map: MetroMap;
  /** The newest published past papers of the exam. */
  papers: { title: string; slug: string; year: number; questions: number; solved: number }[];
  /** All published past papers of the exam. */
  paperCount: number;
  /** The newest published mock tests of the exam. */
  mocks: { id: string; title: string; duration_minutes: number }[];
  /** What the student has saved, of every exam. */
  saved: number;
  /** The other launched exams, by their hub, with the questions that can be practised. */
  otherExams: { key: LaunchedHub['key']; questions: number }[];
  /** A mock test that is still running. */
  running: { title: string; href: string; deadline: string | null } | null;
}
