'use client';

import React, { useEffect, useRef, useState } from 'react';
import { FileSearch, Search, SlidersHorizontal, X } from 'lucide-react';
import { ALL_CATEGORIES, ALL_QUALIFICATIONS, DEFAULT_SORT, QUALIFICATIONS, SORTS, TABS, useCatalogView, type CatalogViewProps, type Choice } from './catalogView';
import { FormTicket, TopFormTicket } from './FormTickets';

function ChoiceGroup({ legend, name, choices, value, onChange }: {
  legend: string;
  name: string;
  choices: Choice[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset>
      <legend className="text-[13px] font-bold text-slate-900">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {choices.map((choice) => (
          <label key={choice.value}>
            <input type="radio" name={name} checked={value === choice.value} onChange={() => onChange(choice.value)} className="peer sr-only" />
            <span className="flex h-9 items-center gap-1.5 rounded-full border border-slate-300 px-3.5 text-[13px] font-semibold text-slate-700 peer-checked:border-brand-950 peer-checked:bg-brand-950 peer-checked:text-white peer-focus-visible:ring-4 peer-focus-visible:ring-brand-500/30">
              {choice.label}
              {choice.count !== undefined && <span className="font-medium opacity-70">{choice.count}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const roundButton = 'relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white active:bg-white/25';

/** The Live Forms page on a phone: priority forms as tickets to swipe, then every form as a ticket to tear open. */
export function MobileLiveForms(props: CatalogViewProps) {
  const { loading, filters, onFilter, sortBy, onSort, onReset, savedIds, onToggleBookmark } = props;
  const { list, top, tabCounts, categoryChoices, title, tabName, otherTabs } = useCatalogView(props);
  const panel = useRef<HTMLDialogElement>(null);
  const topRow = useRef<HTMLUListElement>(null);
  const [isSearching, setIsSearching] = useState(filters.query !== '');

  const labelOf = (choices: Choice[], value: string) => choices.find((choice) => choice.value === value)?.label ?? value;
  const active = [
    filters.category !== ALL_CATEGORIES && { label: labelOf(categoryChoices, filters.category), clear: () => onFilter({ category: ALL_CATEGORIES }) },
    filters.qualification !== ALL_QUALIFICATIONS && { label: labelOf(QUALIFICATIONS, filters.qualification), clear: () => onFilter({ qualification: ALL_QUALIFICATIONS }) },
    sortBy !== DEFAULT_SORT && { label: `Sorted by ${labelOf(SORTS, sortBy).toLowerCase()}`, clear: () => onSort(DEFAULT_SORT) },
  ].filter((item) => item !== false);

  // Another tab or filter brings other tickets, so the row starts at its first one again.
  useEffect(() => { topRow.current?.scrollTo({ left: 0 }); }, [filters]);

  const lockPage = (isLocked: boolean) => { document.documentElement.style.overflow = isLocked ? 'hidden' : ''; };
  const openPanel = () => { panel.current?.showModal(); lockPage(true); };
  const closePanel = () => panel.current?.close();
  useEffect(() => () => lockPage(false), []);

  const closeSearch = () => { onFilter({ query: '' }); setIsSearching(false); };

  return (
    // The layout keeps 4rem free under every page. The negative margin carries the colour down to the footer.
    <div className="-mb-16 min-h-screen bg-brand-100 pb-10 text-slate-900">
      <section className={`bg-brand-950 pt-3 text-white ${top.length > 0 ? 'pb-[18px]' : 'pb-3'}`}>
        <div className="flex items-center gap-2 px-4">
          <h1 className={isSearching ? 'sr-only' : 'min-w-0 flex-1 font-display text-2xl font-extrabold tracking-tight'}>
            {title}
            <span className="sr-only">, live government forms</span>
          </h1>
          {isSearching ? (
            <div className="relative min-w-0 flex-1">
              <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                autoFocus
                enterKeyHint="search"
                aria-label="Search forms"
                placeholder="Search exam or post"
                value={filters.query}
                onChange={(e) => onFilter({ query: e.target.value })}
                className="h-11 w-full appearance-none rounded-full bg-white pl-10 pr-11 text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-4 focus:ring-saffron-300/50 [&::-webkit-search-cancel-button]:hidden"
              />
              <button type="button" onClick={closeSearch} aria-label="Close search" className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-slate-500"><X className="h-4 w-4" /></button>
            </div>
          ) : (
            <button type="button" onClick={() => setIsSearching(true)} aria-label="Search forms" className={roundButton}><Search className="h-5 w-5" /></button>
          )}
          <button type="button" onClick={openPanel} aria-haspopup="dialog" aria-label={active.length ? `Filter and sort, ${active.length} active` : 'Filter and sort'} className={roundButton}>
            <SlidersHorizontal className="h-5 w-5" />
            {active.length > 0 && <span aria-hidden className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-saffron-400 text-[11px] font-extrabold text-slate-900">{active.length}</span>}
          </button>
        </div>

        {top.length > 0 && (
          <>
            <h2 className="sr-only">Top forms</h2>
            <ul ref={topRow} className="mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 scrollbar-none">
              {top.map((form) => <TopFormTicket key={form.id} form={form} />)}
            </ul>
          </>
        )}
      </section>

      <div role="group" aria-label="Show" className="flex gap-1.5 px-3 pt-3 max-[359px]:gap-1">
        {TABS.map((tab) => {
          const isActive = filters.status === tab.id;
          return (
            <button key={tab.id} type="button" aria-pressed={isActive} onClick={() => onFilter({ status: tab.id })} className={`h-10 flex-auto whitespace-nowrap rounded-full px-2 text-[13px] font-bold max-[359px]:px-1 max-[359px]:text-xs ${isActive ? 'bg-brand-950 text-white' : 'bg-white text-brand-900'}`}>
              {tab.label} {tabCounts[tab.id]}
            </button>
          );
        })}
      </div>

      <main className="px-3 pt-3">
        {active.length > 0 && (
          <div role="group" aria-label="Active filters" className="flex flex-wrap gap-1.5 pb-3">
            {active.map((item) => (
              <button key={item.label} type="button" onClick={item.clear} aria-label={`Remove: ${item.label}`} className="flex h-9 items-center gap-1 rounded-full border-2 border-dashed border-brand-300 bg-white pl-3 pr-2 text-xs font-bold text-brand-900">
                {item.label} <X aria-hidden className="h-4 w-4" />
              </button>
            ))}
          </div>
        )}

        <h2 className="sr-only">All forms in this view</h2>
        {loading ? (
          <div aria-label="Loading forms" className="space-y-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex h-[72px] animate-pulse overflow-hidden rounded-[14px] bg-white">
                <div className="w-[62px] bg-brand-200" />
                <div className="flex-1 space-y-2 p-3.5"><div className="h-3.5 w-4/5 rounded bg-slate-200" /><div className="h-3 w-1/2 rounded bg-slate-100" /></div>
              </div>
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <FileSearch aria-hidden className="mx-auto h-10 w-10 text-brand-400" />
            <p className="mt-3 text-sm font-bold">{filters.query ? `No ${tabName} form matches "${filters.query}"` : `No ${tabName} forms here right now`}</p>
            {otherTabs.length > 0 && (
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {otherTabs.map((tab) => (
                  <button key={tab.id} type="button" onClick={() => onFilter({ status: tab.id })} className="h-10 rounded-full bg-white px-4 text-[13px] font-bold text-brand-900">{tabCounts[tab.id]} in {tab.label}</button>
                ))}
              </div>
            )}
            <button type="button" onClick={() => { onReset(); setIsSearching(false); }} className="mt-4 h-10 px-4 text-[13px] font-bold text-brand-700">Show all open forms</button>
          </div>
        ) : (
          <ul className="space-y-2">
            {list.map((form) => <FormTicket key={form.id} form={form} isSaved={savedIds.has(form.id)} onToggleBookmark={onToggleBookmark} />)}
          </ul>
        )}
      </main>

      {/* A native dialog keeps the focus inside, closes on Escape and covers the bottom bar */}
      <dialog ref={panel} aria-labelledby="filter-title" onClose={() => lockPage(false)} onClick={(e) => { if (e.target === e.currentTarget) closePanel(); }} className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[88dvh] w-full max-w-none flex-col rounded-t-3xl bg-white p-0 text-slate-900 backdrop:bg-slate-950/60 open:flex">
        <div className="flex shrink-0 items-center justify-between px-4 pb-1 pt-3">
          <h2 id="filter-title" className="font-display text-lg font-extrabold">Filter and sort</h2>
          <button type="button" onClick={closePanel} aria-label="Close" className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-slate-500 active:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain px-4 pb-3">
          <ChoiceGroup legend="Category" name="category" choices={categoryChoices} value={filters.category} onChange={(category) => onFilter({ category })} />
          <ChoiceGroup legend="Qualification" name="qualification" choices={QUALIFICATIONS} value={filters.qualification} onChange={(value) => onFilter({ qualification: value })} />
          <ChoiceGroup legend="Sort by" name="sort" choices={SORTS} value={sortBy} onChange={onSort} />
        </div>
        <div className="flex shrink-0 gap-2 border-t border-slate-200 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
          <button type="button" onClick={() => { onFilter({ category: ALL_CATEGORIES, qualification: ALL_QUALIFICATIONS }); onSort(DEFAULT_SORT); }} disabled={active.length === 0} className="h-12 rounded-xl px-5 text-sm font-bold text-slate-600 disabled:opacity-40">Clear</button>
          <button type="button" onClick={closePanel} className="h-12 flex-1 rounded-xl bg-brand-950 text-sm font-bold text-white active:opacity-90">Show {list.length} {list.length === 1 ? 'form' : 'forms'}</button>
        </div>
      </dialog>
    </div>
  );
}
