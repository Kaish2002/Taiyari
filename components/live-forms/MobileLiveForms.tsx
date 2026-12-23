'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { ArrowDownWideNarrow, FileSearch, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import type { LiveForm } from '@/lib/types';
import { filterForms, sortForms, type CatalogFilters } from '@/lib/live-forms/catalogFilters';
import { splitByPriority } from '@/lib/live-forms/priorityForms';
import { getCategoryLook } from './liveFormUi';
import { MobileFormRow } from './MobileFormRow';

const TABS = [
  { id: 'open', label: 'Open' },
  { id: 'closing_soon', label: 'Closing' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'closed', label: 'Closed' },
];

const ALL_QUALIFICATIONS = 'All Qualifications';
const DEFAULT_SORT = 'deadline_soonest';

const QUALIFICATIONS = [
  { value: ALL_QUALIFICATIONS, label: 'Any' },
  { value: '10th Pass', label: '10th pass' },
  { value: '12th Pass', label: '12th pass' },
  { value: 'Diploma', label: 'Diploma / ITI' },
  { value: 'Graduate', label: 'Graduate' },
  { value: 'Post Graduate', label: 'Post graduate' },
];

const SORTS = [
  { value: DEFAULT_SORT, label: 'Last date' },
  { value: 'newest', label: 'Newly added' },
  { value: 'most_vacancies', label: 'Most posts' },
  { value: 'exam_date', label: 'Exam date' },
  { value: 'alphabetical', label: 'A to Z' },
];

function ChoiceGroup({ legend, name, options, value, onChange }: {
  legend: string;
  name: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset>
      <legend className="text-[13px] font-bold text-slate-900">{legend}</legend>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value}>
            <input type="radio" name={name} checked={value === option.value} onChange={() => onChange(option.value)} className="peer sr-only" />
            <span className="flex h-10 items-center rounded-full border border-slate-300 px-4 text-[13px] font-semibold text-slate-700 peer-checked:border-brand-600 peer-checked:bg-brand-600 peer-checked:text-white peer-focus-visible:ring-4 peer-focus-visible:ring-brand-500/30">{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface MobileLiveFormsProps {
  forms: LiveForm[];
  loading: boolean;
  /** Category names in the order the filter shows them. */
  categories: string[];
  filters: CatalogFilters;
  onFilter: (change: Partial<CatalogFilters>) => void;
  sortBy: string;
  onSort: (sortBy: string) => void;
  onReset: () => void;
  priorityIds: string[];
  savedIds: Set<string>;
  onToggleBookmark: (form: LiveForm) => void;
}

/** The Live Forms list on a phone: one short header, then rows that open on tap. */
export function MobileLiveForms({ forms, loading, categories, filters, onFilter, sortBy, onSort, onReset, priorityIds, savedIds, onToggleBookmark }: MobileLiveFormsProps) {
  const sheet = useRef<HTMLDialogElement>(null);

  const shown = useMemo(() => sortForms(filterForms(forms, filters, priorityIds), sortBy), [forms, filters, priorityIds, sortBy]);
  const { top, rest } = useMemo(() => splitByPriority(shown, priorityIds), [shown, priorityIds]);

  // Each count follows the other choices, so a search also shows which tab holds the match.
  const tabCounts = useMemo(() => Object.fromEntries(TABS.map((tab) => [tab.id, filterForms(forms, { ...filters, status: tab.id }).length])), [forms, filters]);
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const form of filterForms(forms, { ...filters, category: 'All' }, priorityIds)) counts.set(form.category, (counts.get(form.category) ?? 0) + 1);
    return counts;
  }, [forms, filters, priorityIds]);
  // The categories with the most forms come first, and "Other" last. The order stays the same in every tab.
  const usedCategories = useMemo(() => {
    const size = (name: string) => (name === 'Other' ? -1 : forms.filter((form) => form.category === name).length);
    return categories
      .filter((name) => categoryCounts.has(name) || name === filters.category)
      .sort((a, b) => size(b) - size(a));
  }, [categories, categoryCounts, filters.category, forms]);

  const qualification = QUALIFICATIONS.find((q) => q.value === filters.qualification);
  const hasQualification = filters.qualification !== ALL_QUALIFICATIONS;
  const activeCount = Number(hasQualification) + Number(sortBy !== DEFAULT_SORT);
  // In the plain view the tab already says how many forms there are.
  const hasHeading = top.length > 0 || activeCount > 0;
  const otherTabs = TABS.filter((tab) => tab.id !== filters.status && tabCounts[tab.id] > 0);

  const lockPage = (isLocked: boolean) => { document.documentElement.style.overflow = isLocked ? 'hidden' : ''; };
  const openSheet = () => { sheet.current?.showModal(); lockPage(true); };
  const closeSheet = () => sheet.current?.close();
  useEffect(() => () => lockPage(false), []);

  const rows = (list: LiveForm[]) => list.map((form) => <MobileFormRow key={form.id} form={form} isSaved={savedIds.has(form.id)} onToggleBookmark={onToggleBookmark} />);
  const listCls = 'divide-y divide-slate-100 overflow-hidden rounded-2xl border bg-white';

  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-slate-900">
      <section className="bg-gradient-to-br from-brand-950 via-brand-900 to-indigo-800 px-4 pb-3 pt-3.5 text-white">
        <h1 className="font-display text-xl font-extrabold tracking-tight">Live government forms</h1>

        <div className="mt-3 flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              enterKeyHint="search"
              aria-label="Search forms"
              placeholder="Search exam or post"
              value={filters.query}
              onChange={(e) => onFilter({ query: e.target.value })}
              className="h-11 w-full appearance-none rounded-xl bg-white pl-10 pr-10 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-saffron-300/40 [&::-webkit-search-cancel-button]:hidden"
            />
            {filters.query && (
              <button type="button" onClick={() => onFilter({ query: '' })} aria-label="Clear search" className="absolute right-0 top-0 flex h-11 w-10 items-center justify-center text-slate-400"><X className="h-4 w-4" /></button>
            )}
          </div>
          <button type="button" onClick={openSheet} aria-haspopup="dialog" aria-label={activeCount ? `Filter and sort, ${activeCount} active` : 'Filter and sort'} className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/20 active:bg-white/25">
            <SlidersHorizontal className="h-5 w-5" />
            {activeCount > 0 && <span aria-hidden className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-saffron-400 text-[11px] font-extrabold text-slate-900">{activeCount}</span>}
          </button>
        </div>

        <div role="group" aria-label="Show" className="mt-2.5 flex rounded-xl bg-white/10 p-1">
          {TABS.map((tab) => {
            const isActive = filters.status === tab.id;
            return (
              <button key={tab.id} type="button" aria-pressed={isActive} onClick={() => onFilter({ status: tab.id })} className={`flex h-9 flex-auto items-center justify-center gap-1 rounded-lg px-1.5 text-[13px] font-semibold transition-colors max-[359px]:px-1 max-[359px]:text-xs ${isActive ? 'bg-white text-brand-800 shadow-sm' : 'text-white/80'}`}>
                {tab.label}
                <span className={`text-xs tabular-nums ${isActive ? 'text-brand-600' : 'text-white/60'}`}>{tabCounts[tab.id]}</span>
              </button>
            );
          })}
        </div>
      </section>

      {usedCategories.length > 1 && (
        <div role="group" aria-label="Category" className="flex gap-1.5 overflow-x-auto px-4 pt-3 scrollbar-none">
          {['All', ...usedCategories].map((name) => {
            const isActive = filters.category === name;
            const look = name === 'All' ? null : getCategoryLook(name);
            return (
              <button key={name} type="button" aria-pressed={isActive} onClick={() => onFilter({ category: name })} className={`flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-semibold ${isActive ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700'}`}>
                {look && <look.icon aria-hidden className={`h-3.5 w-3.5 ${isActive ? 'text-saffron-300' : look.text}`} />}
                {name.replace('Government', 'Govt')}
                {look && <span className={isActive ? 'text-white/70' : 'text-slate-400'}>{categoryCounts.get(name) ?? 0}</span>}
              </button>
            );
          })}
        </div>
      )}

      <main className="space-y-4 px-3 pt-3">
        {loading ? (
          <div aria-label="Loading forms" className={`${listCls} border-slate-200`}>
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-3 px-3 py-2.5">
                <div className="h-11 w-11 animate-pulse rounded-lg bg-slate-100" />
                <div className="flex-1 space-y-2"><div className="h-3.5 w-4/5 animate-pulse rounded bg-slate-100" /><div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" /></div>
              </div>
            ))}
          </div>
        ) : shown.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <FileSearch aria-hidden className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-bold text-slate-900">{filters.query ? `No match for "${filters.query}" here` : 'No forms here right now'}</p>
            {otherTabs.length > 0 && (
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {otherTabs.map((tab) => (
                  <button key={tab.id} type="button" onClick={() => onFilter({ status: tab.id })} className="h-10 rounded-full border border-slate-300 bg-white px-4 text-[13px] font-semibold text-slate-700">{tabCounts[tab.id]} in {tab.label}</button>
                ))}
              </div>
            )}
            <button type="button" onClick={onReset} className="mt-4 h-10 px-4 text-[13px] font-bold text-brand-700">Show all open forms</button>
          </div>
        ) : (
          <>
            {top.length > 0 && (
              <section aria-labelledby="top-forms">
                <h2 id="top-forms" className="flex items-center gap-1.5 px-1 pb-2 text-[13px] font-bold text-slate-900"><Star aria-hidden className="h-4 w-4 fill-saffron-400 text-saffron-500" /> Top forms</h2>
                <ul className={`${listCls} border-saffron-300`}>{rows(top)}</ul>
              </section>
            )}
            {rest.length > 0 && (
              <section aria-labelledby="other-forms">
                <div className={hasHeading ? 'flex items-center justify-between gap-2 px-1 pb-2' : 'sr-only'}>
                  <h2 id="other-forms" className="flex min-w-0 items-center gap-2 text-[13px] font-bold text-slate-900">
                    {rest.length} {top.length > 0 ? 'more ' : ''}{rest.length === 1 ? 'form' : 'forms'}
                    {hasQualification && (
                      <button type="button" onClick={() => onFilter({ qualification: ALL_QUALIFICATIONS })} aria-label={`Remove the ${qualification?.label} filter`} className="-my-1.5 flex h-8 items-center gap-1 rounded-full bg-brand-50 pl-3 pr-2 text-xs font-semibold text-brand-700">
                        {qualification?.label} <X aria-hidden className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </h2>
                  {hasHeading && (
                    <button type="button" onClick={openSheet} aria-haspopup="dialog" className="-my-2 -mr-1 flex h-9 shrink-0 items-center gap-1 px-1 text-xs font-semibold text-slate-500">
                      <ArrowDownWideNarrow aria-hidden className="h-3.5 w-3.5" /> {SORTS.find((s) => s.value === sortBy)?.label}
                    </button>
                  )}
                </div>
                <ul className={`${listCls} border-slate-200`}>{rows(rest)}</ul>
              </section>
            )}
          </>
        )}
      </main>

      {/* A native dialog keeps the focus inside, closes on Escape and covers the bottom bar */}
      <dialog ref={sheet} aria-labelledby="filter-title" onClose={() => lockPage(false)} onClick={(e) => { if (e.target === e.currentTarget) closeSheet(); }} className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none rounded-t-3xl bg-white p-0 text-slate-900 backdrop:bg-slate-950/50">
        <div className="space-y-5 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4">
          <div className="flex items-center justify-between">
            <h2 id="filter-title" className="font-display text-lg font-extrabold">Filter and sort</h2>
            <button type="button" onClick={closeSheet} aria-label="Close" className="-mr-2 flex h-10 w-10 items-center justify-center rounded-full text-slate-500 active:bg-slate-100"><X className="h-5 w-5" /></button>
          </div>
          <ChoiceGroup legend="Qualification" name="qualification" options={QUALIFICATIONS} value={filters.qualification} onChange={(value) => onFilter({ qualification: value })} />
          <ChoiceGroup legend="Sort by" name="sort" options={SORTS} value={sortBy} onChange={onSort} />
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={() => { onFilter({ qualification: ALL_QUALIFICATIONS }); onSort(DEFAULT_SORT); }} disabled={activeCount === 0} className="h-12 rounded-xl px-5 text-sm font-bold text-slate-600 disabled:opacity-40">Clear</button>
            <button type="button" onClick={closeSheet} className="h-12 flex-1 rounded-xl bg-brand-600 text-sm font-bold text-white active:bg-brand-700">Show {shown.length} {shown.length === 1 ? 'form' : 'forms'}</button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
