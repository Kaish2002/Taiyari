'use client';

import { useMemo } from 'react';
import type { LiveForm } from '@/lib/types';
import { filterForms, sortForms, type CatalogFilters } from '@/lib/live-forms/catalogFilters';
import { orderByRank, type FormRanks } from '@/lib/live-forms/formRanks';
import { canStayOnTop, splitByPriority } from '@/lib/live-forms/priorityForms';

/* What the phone view and the wide view of the Live Forms list have in common. */

export interface Choice {
  value: string;
  label: string;
  count?: number;
}

export const TABS = [
  { id: 'open', label: 'Open' },
  { id: 'closing_soon', label: 'Closing' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'closed', label: 'Closed' },
];

export const ALL_CATEGORIES = 'All';
export const ALL_QUALIFICATIONS = 'All Qualifications';
/** The order that the admin set with ranks. */
const RECOMMENDED = 'recommended';
const LAST_DATE = 'deadline_soonest';

export const QUALIFICATIONS: Choice[] = [
  { value: ALL_QUALIFICATIONS, label: 'Any' },
  { value: '10th Pass', label: '10th pass' },
  { value: '12th Pass', label: '12th pass' },
  { value: 'Diploma', label: 'Diploma / ITI' },
  { value: 'Graduate', label: 'Graduate' },
  { value: 'Post Graduate', label: 'Post graduate' },
];

const SORTS: Choice[] = [
  { value: LAST_DATE, label: 'Last date' },
  { value: 'newest', label: 'Newly added' },
  { value: 'most_vacancies', label: 'Most posts' },
  { value: 'exam_date', label: 'Exam date' },
  { value: 'alphabetical', label: 'A to Z' },
];

/** "31 forms open", "10 closing soon", "2 opening soon", "1 form closed". */
export function headline(status: string, count: number): string {
  if (status === 'closing_soon') return `${count} closing soon`;
  if (status === 'upcoming') return `${count} opening soon`;
  const forms = count === 1 ? '1 form' : `${count} forms`;
  return status === 'closed' ? `${forms} closed` : status === 'open' ? `${forms} open` : forms;
}

export interface CatalogViewProps {
  forms: LiveForm[];
  loading: boolean;
  /** Category names in the order the filter shows them. */
  categories: string[];
  filters: CatalogFilters;
  onFilter: (change: Partial<CatalogFilters>) => void;
  /** Null until the student picks an order. */
  sortBy: string | null;
  onSort: (sortBy: string | null) => void;
  onReset: () => void;
  priorityIds: string[];
  ranks: FormRanks;
  savedIds: Set<string>;
  onToggleBookmark: (form: LiveForm) => void;
}

export function useCatalogView({ forms, categories, filters, priorityIds, ranks, sortBy }: Pick<CatalogViewProps, 'forms' | 'categories' | 'filters' | 'priorityIds' | 'ranks' | 'sortBy'>) {
  const hasRanks = useMemo(() => forms.some((form) => form.id in ranks && canStayOnTop(form)), [forms, ranks]);
  const defaultSort = hasRanks ? RECOMMENDED : LAST_DATE;
  const sort = sortBy ?? defaultSort;
  // The list holds every match, so a priority form can also be found there by its date.
  const list = useMemo(
    () => (sort === RECOMMENDED ? filterForms(orderByRank(forms, ranks), filters) : sortForms(filterForms(forms, filters), sort)),
    [forms, ranks, filters, sort]
  );
  const top = useMemo(() => splitByPriority(filterForms(forms, filters, priorityIds), priorityIds).top, [forms, filters, priorityIds]);

  // Each count follows the other choices, so a search also shows which tab holds the match.
  const tabCounts = useMemo(() => Object.fromEntries(TABS.map((tab) => [tab.id, filterForms(forms, { ...filters, status: tab.id }).length])), [forms, filters]);
  const categoryChoices = useMemo<Choice[]>(() => {
    const matches = filterForms(forms, { ...filters, category: ALL_CATEGORIES });
    return [
      { value: ALL_CATEGORIES, label: 'All', count: matches.length },
      ...categories
        .map((name) => ({ value: name, label: name.replace('Government', 'Govt'), count: matches.filter((form) => form.category === name).length }))
        .filter((choice) => choice.count > 0 || choice.value === filters.category),
    ];
  }, [categories, filters, forms]);

  return {
    list,
    top,
    tabCounts,
    categoryChoices,
    sort,
    sorts: hasRanks ? [{ value: RECOMMENDED, label: 'Recommended' }, ...SORTS] : SORTS,
    isSorted: sort !== defaultSort,
    title: headline(filters.status, tabCounts[filters.status] ?? list.length),
    tabName: TABS.find((tab) => tab.id === filters.status)?.label.toLowerCase() ?? '',
    otherTabs: TABS.filter((tab) => tab.id !== filters.status && tabCounts[tab.id] > 0),
  };
}
