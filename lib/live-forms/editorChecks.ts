/**
 * What the admin editor checks before a live form is saved.
 * "draft" problems stop every save (the database cannot store the row),
 * "publish" problems only stop the form from going live, and warnings stop nothing.
 */

import type { LiveFormCategory, LiveFormDocument } from '../types.ts';
import { extractDateOnly, formatIndianDate, getIndianTodayDateString } from '../utils/deadlineHelper.ts';
import { isSafeUrl } from './liveFormSchema.ts';
import { slugify } from './formText.ts';

export type EditorSection =
  | 'basics' | 'dates' | 'eligibility' | 'selection' | 'links'
  | 'documents' | 'updates' | 'cutoffs' | 'guide' | 'quiz';

export interface EditorDraft {
  title: string;
  slug: string;
  organization: string;
  category: LiveFormCategory | '';
  description: string;
  vacancies: string;
  notificationDate: string;
  startDate: string;
  lastDate: string;
  feePaymentLastDate: string;
  correctionStart: string;
  correctionLast: string;
  examDate: string;
  eligibility: string;
  eduQual: string;
  ageMin: number | null;
  ageMax: number | null;
  ageAsOnDate: string;
  ageRelaxation: string;
  fee: string;
  selectionProcess: string;
  examPattern: string;
  requiredDocuments: string;
  website: string;
  applyUrl: string;
}

export const EMPTY_DRAFT: EditorDraft = {
  title: '', slug: '', organization: '', category: '', description: '', vacancies: '',
  notificationDate: '', startDate: '', lastDate: '', feePaymentLastDate: '', correctionStart: '', correctionLast: '', examDate: '',
  eligibility: '', eduQual: '', ageMin: null, ageMax: null, ageAsOnDate: '', ageRelaxation: '', fee: '',
  selectionProcess: '', examPattern: '', requiredDocuments: '', website: '', applyUrl: '',
};

export type IssueLevel = 'draft' | 'publish' | 'warning';

export interface EditorIssue {
  field: keyof EditorDraft | 'documents';
  section: EditorSection;
  level: IssueLevel;
  message: string;
}

const DAY = 86_400_000;
const LONG_WINDOW_DAYS = 120;

function toDay(value?: string | null): number | null {
  const iso = extractDateOnly(value);
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function daysBetween(from?: string | null, to?: string | null): number | null {
  const a = toDay(from);
  const b = toDay(to);
  return a === null || b === null ? null : Math.round((b - a) / DAY);
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Latest day that an exam date can mean: "December 2026" gives 31 December 2026. Null for other text. */
export function latestExamDay(value?: string | null): number | null {
  const exact = toDay(value);
  if (exact !== null) return exact;
  const m = String(value ?? '').match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{4})\b/i);
  if (!m) return null;
  return Date.UTC(Number(m[2]), MONTHS.indexOf(m[1].toLowerCase()) + 1, 0);
}

export function checkLiveForm(
  draft: EditorDraft,
  documents: Pick<LiveFormDocument, 'type' | 'url' | 'storage_path'>[] = [],
  today: string = getIndianTodayDateString()
): EditorIssue[] {
  const issues: EditorIssue[] = [];
  const add = (level: IssueLevel, section: EditorSection, field: EditorIssue['field'], message: string) =>
    issues.push({ level, section, field, message });

  // Basics
  if (!draft.title.trim()) add('draft', 'basics', 'title', 'Add the form title');
  else if (!draft.slug.trim() && !slugify(draft.title)) add('draft', 'basics', 'slug', 'Add a web address in English letters');
  if (!draft.organization.trim()) add('draft', 'basics', 'organization', 'Add the organisation');
  if (!draft.category) add('draft', 'basics', 'category', 'Choose a category');
  if (!draft.vacancies.trim()) add('warning', 'basics', 'vacancies', 'Vacancies are empty. The page will say "See notice"');

  // Dates
  const start = toDay(draft.startDate);
  const last = toDay(draft.lastDate);
  if (start === null) add('draft', 'dates', 'startDate', 'Add the date applications start');
  if (last === null) add('draft', 'dates', 'lastDate', 'Add the last date to apply');
  if (start !== null && last !== null) {
    const window = Math.round((last - start) / DAY);
    if (window < 0) add('publish', 'dates', 'lastDate', 'The last date is before the start date');
    else if (window > LONG_WINDOW_DAYS) add('warning', 'dates', 'lastDate', `Applications stay open for ${window} days. Check the year in the last date`);
    const todayDay = toDay(today);
    if (window >= 0 && todayDay !== null && last < todayDay) add('warning', 'dates', 'lastDate', 'The last date has passed, so the form will show as closed');
  }
  const notified = toDay(draft.notificationDate);
  if (notified !== null && start !== null && notified > start) add('warning', 'dates', 'notificationDate', 'The notification date is after applications start');
  const feeLast = toDay(draft.feePaymentLastDate);
  if (feeLast !== null && start !== null && feeLast < start) add('publish', 'dates', 'feePaymentLastDate', 'The fee date is before applications start');
  const corrStart = toDay(draft.correctionStart);
  const corrLast = toDay(draft.correctionLast);
  if (corrStart !== null && corrLast !== null && corrLast < corrStart) add('publish', 'dates', 'correctionLast', 'The correction window ends before it starts');
  const exam = latestExamDay(draft.examDate);
  if (exam !== null && last !== null && exam < last) add('warning', 'dates', 'examDate', `The exam is before the last date to apply (${formatIndianDate(draft.lastDate)})`);

  // Eligibility and fee
  if (!draft.eligibility.trim()) add('publish', 'eligibility', 'eligibility', 'Add who can apply');
  if (draft.ageMin && draft.ageMax && draft.ageMin > draft.ageMax) add('publish', 'eligibility', 'ageMax', 'Maximum age is lower than minimum age');
  if (!draft.fee.trim()) add('publish', 'eligibility', 'fee', 'Add the application fee');

  // Links. Unsafe addresses are never stored, not even in a draft.
  if (!draft.applyUrl.trim()) add('publish', 'links', 'applyUrl', 'Add the official application link');
  else if (!isSafeUrl(draft.applyUrl)) add('draft', 'links', 'applyUrl', 'The application link must start with https:// or http://');
  if (draft.website.trim() && !isSafeUrl(draft.website)) add('draft', 'links', 'website', 'The website must start with https:// or http://');

  // Documents
  const hasNotice = documents.some((d) => d.type === 'Official Notification' && (d.url || d.storage_path));
  if (!hasNotice) add('warning', 'documents', 'documents', 'No official notification PDF is attached');

  return issues;
}
