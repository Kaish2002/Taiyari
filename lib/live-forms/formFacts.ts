/** Facts about a live form that several parts of the site must agree on. */

import type { LiveForm, LiveFormDocument } from '../types.ts';

const TEST_CATEGORIES = ['CUET', 'NEET'];

/**
 * True for a test that is not a job opening: an entrance test, or an eligibility test such as
 * UPTET. It has no posts to count, and search engines must not be told that it is a job.
 * Outside CUET and NEET, the admin marks one by writing "No posts" under Vacancies.
 */
export function isAdmissionTest(form: { category?: string | null; vacancies?: string | number | null }): boolean {
  const vacancies = String(form.vacancies ?? '').trim();
  return /^no posts?$/i.test(vacancies) || (TEST_CATEGORIES.includes(form.category ?? '') && !/\d/.test(vacancies));
}

/** "UPSC" from "Union Public Service Commission (UPSC)". The full name when it has no short form. */
export function shortOrganization(organization: string): string {
  return /\(([^)]{2,14})\)/.exec(organization)?.[1] ?? organization;
}

/** What such a test leads to, in one word for the card. Null for a job opening. */
export function testLeadsTo(form: { title?: string | null; category?: string | null; vacancies?: string | number | null }): 'Admission' | 'Certificate' | null {
  if (!isAdmissionTest(form)) return null;
  return /\b(?:[A-Z]{0,4}TET|NET|eligibility test)\b/i.test(form.title ?? '') ? 'Certificate' : 'Admission';
}

/** "Graduate", "12th pass" etc, read from the qualification text. */
export function qualificationShort(form: Pick<LiveForm, 'qualification' | 'educational_qualification' | 'eligibility'>): string | null {
  const text = (form.qualification || form.eligibility || form.educational_qualification || '').toLowerCase();
  if (!text.trim()) return null;
  if (/post ?graduat|master|m\.tech|m\.sc|m\.com|\bm\.a\b|\bmba\b/.test(text)) return 'Post graduate';
  if (/bachelor|graduat|degree|b\.tech|b\.e\b|b\.sc|b\.com|\bb\.a\b/.test(text)) return 'Graduate';
  if (/diploma|polytechnic|\biti\b/.test(text)) return 'Diploma / ITI';
  if (/12th|10\+2|intermediate|senior secondary/.test(text)) return '12th pass';
  if (/10th|matric|secondary school/.test(text)) return '10th pass';
  return null;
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
