/** Facts about a live form that several parts of the site must agree on. */

import type { LiveFormDocument } from '../types.ts';

const TEST_CATEGORIES = ['CUET', 'NEET'];

/**
 * True for an entrance test, which leads to a college seat and not to a job. It has no posts to
 * count, and search engines must not be told that it is a job opening.
 * Outside CUET and NEET, the admin marks one by writing "No posts" under Vacancies.
 */
export function isAdmissionTest(form: { category?: string | null; vacancies?: string | number | null }): boolean {
  const vacancies = String(form.vacancies ?? '').trim();
  return /^no posts?$/i.test(vacancies) || (TEST_CATEGORIES.includes(form.category ?? '') && !/\d/.test(vacancies));
}

/** "21 to 28 years", or "Up to 27 years" when the notice sets no lower limit. Empty without any limit. */
export function ageRange(form: { age_min?: number | null; age_max?: number | null }): string {
  const min = Number(form.age_min) || 0;
  const max = Number(form.age_max) || 0;
  if (min && max) return `${min} to ${max} years`;
  if (max) return `Up to ${max} years`;
  return min ? `${min} years or more` : '';
}

/**
 * Whether the page can show a document in its own viewer. The security policy of the site only
 * allows frames and images from its own storage, so a file on another website would stay blank.
 */
export function canShowInViewer(doc: Pick<LiveFormDocument, 'url' | 'download_url' | 'storage_path'>): boolean {
  if (doc.storage_path) return true;
  const url = (doc.url || doc.download_url || '').trim();
  return /^\/(?!\/)/.test(url) || url.includes('/storage/v1/object/');
}
