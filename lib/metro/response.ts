import type { MetroMap } from './metroMap.ts';

/** What GET /api/user/metro sends. */
export interface MetroResponse {
  map: MetroMap;
  /** The newest published past papers of the exam. */
  papers: { title: string; slug: string; year: number }[];
  /** The newest published mock tests of the exam. */
  mocks: { id: string; title: string; duration_minutes: number }[];
  /** A mock test that is still running. */
  running: { title: string; href: string; deadline: string | null } | null;
}
