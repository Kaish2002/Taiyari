import type { LiveForm } from '../types.ts';
import { extractDateOnly } from '../utils/deadlineHelper.ts';
import { qualificationShort } from './formFacts.ts';
import { formatVacanciesDisplay, getLiveFormLifecycleStatus } from './liveFormsService.ts';

/* Filtering and sorting of the public Live Forms list, shared by the desktop and the phone view. */

export interface CatalogFilters {
  /** 'open', 'closing_soon', 'upcoming', 'closed' or 'all' */
  status: string;
  category: string;
  qualification: string;
  query: string;
}

/** The filter options and the qualification that the card shows for each. */
const QUALIFICATION_LABELS: Record<string, string> = {
  '10th Pass': '10th pass',
  '12th Pass': '12th pass',
  Diploma: 'Diploma / ITI',
  Graduate: 'Graduate',
  'Post Graduate': 'Post graduate',
};

function matchesStatus(form: LiveForm, status: string, isPriority: boolean): boolean {
  const info = getLiveFormLifecycleStatus(form);
  // A priority form that has not opened yet still shows on the first tab: the admin put it there on purpose.
  if (status === 'open') return info.isOpen || (isPriority && info.isUpcoming);
  if (status === 'closing_soon') return info.isClosingSoon;
  if (status === 'upcoming') return info.isUpcoming;
  if (status === 'closed') return info.isClosed || info.isCorrectionWindow;
  return true;
}

export function filterForms(forms: LiveForm[], filters: CatalogFilters, priorityIds: string[] = []): LiveForm[] {
  const needle = filters.query.trim().toLowerCase();
  const wanted = QUALIFICATION_LABELS[filters.qualification];
  return forms.filter(
    (form) =>
      matchesStatus(form, filters.status, priorityIds.includes(form.id)) &&
      (filters.category === 'All' || form.category === filters.category) &&
      (!wanted || qualificationShort(form) === wanted) &&
      (!needle || [form.title, form.organization, form.category, form.eligibility, form.qualification].some((text) => (text || '').toLowerCase().includes(needle)))
  );
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/**
 * A sortable number for an exam date typed as text, such as "13 and 14 March 2027" or "April 2027".
 * A month without a day comes after the dated exams of that month, and text without a date comes last.
 */
export function examDateOrder(examDate?: string | null): number {
  const iso = extractDateOnly(examDate);
  if (iso) return Number(iso.replaceAll('-', ''));
  const match = /(?:(\d{1,2})\D{1,8}(?:\d{1,2}\s+)?)?\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{4})/i.exec(examDate || '');
  if (!match) return Number.POSITIVE_INFINITY;
  const month = MONTHS.indexOf(match[2].toLowerCase()) + 1;
  return Number(match[3]) * 10000 + month * 100 + (match[1] ? Number(match[1]) : 99);
}

export function sortForms(forms: LiveForm[], sortBy: string): LiveForm[] {
  const posts = (form: LiveForm) => formatVacanciesDisplay(form.vacancies ?? form.vacancies_count).count ?? 0;
  const compare: Record<string, (a: LiveForm, b: LiveForm) => number> = {
    deadline_soonest: (a, b) => {
      const first = getLiveFormLifecycleStatus(a);
      const second = getLiveFormLifecycleStatus(b);
      if (first.isClosed !== second.isClosed) return first.isClosed ? 1 : -1;
      // The title decides on the same day, so the admin panel counts the forms like the page
      return first.daysRemaining - second.daysRemaining || a.title.localeCompare(b.title);
    },
    newest: (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    most_vacancies: (a, b) => posts(b) - posts(a),
    exam_date: (a, b) => {
      const first = examDateOrder(a.exam_date);
      const second = examDateOrder(b.exam_date);
      return first === second ? 0 : first < second ? -1 : 1;
    },
    alphabetical: (a, b) => a.title.localeCompare(b.title),
  };
  return compare[sortBy] ? [...forms].sort(compare[sortBy]) : [...forms];
}
