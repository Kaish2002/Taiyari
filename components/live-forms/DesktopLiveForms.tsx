'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, FileSearch, Search, Star, X } from 'lucide-react';
import type { LiveForm } from '@/lib/types';
import { ALL_CATEGORIES, ALL_QUALIFICATIONS, DEFAULT_SORT, QUALIFICATIONS, SORTS, TABS, useCatalogView, type CatalogViewProps, type Choice } from './catalogView';
import { categoryIcon, TopFormTicket, WideTicket } from './FormTickets';
import { getCategoryLook } from './liveFormUi';

const frame = 'mx-auto max-w-7xl px-6 lg:px-8';

/** The priority forms, a few at a time. The arrows are for a mouse, a finger can swipe. */
function TopForms({ forms }: { forms: LiveForm[] }) {
  const row = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ isStart: true, isEnd: true });
  const measure = () => {
    const el = row.current;
    if (el) setEdges({ isStart: el.scrollLeft < 8, isEnd: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  };
  // Another tab or filter brings other tickets, so the row starts at its first one again.
  useEffect(() => {
    row.current?.scrollTo({ left: 0 });
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [forms]);
  const move = (direction: 1 | -1) => row.current?.scrollBy({ left: direction * row.current.clientWidth, behavior: 'smooth' });
  const arrow = 'flex h-10 w-10 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-35 disabled:hover:bg-white/15';

  return (
    <section aria-labelledby="top-forms" className="mt-5">
      <div className="flex h-10 items-center justify-between">
        <h2 id="top-forms" className="flex items-center gap-2 font-display text-lg font-bold"><Star aria-hidden className="h-5 w-5 fill-saffron-300 text-saffron-300" /> Top forms</h2>
        {!(edges.isStart && edges.isEnd) && (
          <div className="flex gap-2">
            <button type="button" onClick={() => move(-1)} disabled={edges.isStart} aria-label="Earlier top forms" className={arrow}><ArrowLeft className="h-5 w-5" /></button>
            <button type="button" onClick={() => move(1)} disabled={edges.isEnd} aria-label="More top forms" className={arrow}><ArrowRight className="h-5 w-5" /></button>
          </div>
        )}
      </div>
      <ul ref={row} onScroll={measure} className="mt-2.5 flex snap-x snap-mandatory gap-4 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {forms.map((form) => <TopFormTicket key={form.id} form={form} />)}
      </ul>
    </section>
  );
}

function Select({ label, choices, value, onChange }: { label: string; choices: Choice[]; value: string; onChange: (value: string) => void }) {
  return (
    <label className="relative flex h-11 items-center rounded-full bg-white pl-4 text-sm focus-within:ring-4 focus-within:ring-brand-500/30">
      <span className="text-slate-600">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-full cursor-pointer appearance-none bg-transparent pl-1.5 pr-9 font-bold text-brand-900 focus:outline-none">
        {choices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3.5 h-4 w-4 text-brand-900" />
    </label>
  );
}

interface DesktopLiveFormsProps extends CatalogViewProps {
  onReport: (form: LiveForm) => void;
}

/** The Live Forms page on tablets and PCs: priority forms as tickets on top, then every form as a wide ticket. */
export function DesktopLiveForms(props: DesktopLiveFormsProps) {
  const { loading, filters, onFilter, sortBy, onSort, onReset, savedIds, onToggleBookmark, onReport } = props;
  const { list, top, tabCounts, categoryChoices, title, tabName, otherTabs } = useCatalogView(props);
  const isFiltered = filters.query !== '' || filters.category !== ALL_CATEGORIES || filters.qualification !== ALL_QUALIFICATIONS || sortBy !== DEFAULT_SORT;

  return (
    <div className="min-h-screen bg-brand-100 pb-16 text-slate-900 max-lg:-mb-16">
      <section className="relative bg-brand-950 pb-9 pt-7 text-white">
        <div className={frame}>
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
                <h1 className="font-display text-[42px] font-extrabold leading-none tracking-tight">{title}<span className="sr-only">, live government forms</span></h1>
                {filters.status === 'open' && tabCounts.closing_soon > 0 && (
                  <button type="button" onClick={() => onFilter({ status: 'closing_soon' })} className="tb-stamp rounded-lg border-2 border-current px-3 py-2 font-display text-[15px] font-extrabold leading-none text-saffron-300 outline outline-[1.5px] outline-offset-2 outline-current hover:bg-white/10">
                    {tabCounts.closing_soon} {tabCounts.closing_soon === 1 ? 'closes' : 'close'} within 3 days
                  </button>
                )}
              </div>
              <p className="mt-3 text-[15px] text-white/75">Last dates, fees and apply links, checked against the official notices.</p>
            </div>
            <div className="relative w-full lg:w-[400px]">
              <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                aria-label="Search forms"
                placeholder="Search by exam, post or board"
                value={filters.query}
                onChange={(e) => onFilter({ query: e.target.value })}
                className="h-12 w-full appearance-none rounded-full bg-white pl-12 pr-12 text-[15px] text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-4 focus:ring-saffron-300/50 [&::-webkit-search-cancel-button]:hidden"
              />
              {filters.query && <button type="button" onClick={() => onFilter({ query: '' })} aria-label="Clear search" className="absolute right-0 top-0 flex h-12 w-12 items-center justify-center text-slate-500 hover:text-slate-900"><X className="h-4 w-4" /></button>}
            </div>
          </div>
          {top.length > 0 && <TopForms forms={top} />}
        </div>
        {/* The band ends like a torn ticket */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-2 bg-[radial-gradient(circle_5px_at_9px_100%,theme(colors.brand.100)_94%,transparent)] bg-[length:18px_100%] bg-repeat-x" />
      </section>

      <main className={`${frame} pt-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
            {TABS.map((tab) => {
              const isActive = filters.status === tab.id;
              return (
                <button key={tab.id} type="button" aria-pressed={isActive} onClick={() => onFilter({ status: tab.id })} className={`h-11 rounded-full px-5 text-[15px] font-bold ${isActive ? 'bg-brand-950 text-white' : 'bg-white text-brand-900 hover:bg-brand-50'}`}>
                  {tab.label} {tabCounts[tab.id]}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isFiltered && <button type="button" onClick={onReset} className="h-11 px-3 text-sm font-bold text-brand-800 hover:underline">Clear all</button>}
            <Select label="Needs" choices={QUALIFICATIONS} value={filters.qualification} onChange={(qualification) => onFilter({ qualification })} />
            <Select label="Sort by" choices={SORTS} value={sortBy} onChange={onSort} />
          </div>
        </div>

        {/* Small tickets in the colours of the stubs below */}
        <div role="group" aria-label="Category" className="mt-3 flex flex-wrap gap-2">
          {categoryChoices.map((choice) => {
            const isActive = filters.category === choice.value;
            const Icon = choice.value === ALL_CATEGORIES ? null : categoryIcon(choice.value);
            return (
              <button key={choice.value} type="button" aria-pressed={isActive} onClick={() => onFilter({ category: choice.value })} className={`flex h-10 items-stretch overflow-hidden rounded-[10px] text-sm font-semibold ${isActive ? 'bg-brand-950 text-white' : 'bg-white text-slate-800 hover:bg-brand-50'}`}>
                {Icon && <span className={`flex w-9 items-center justify-center border-r-2 border-dashed border-white text-white ${getCategoryLook(choice.value).solid}`}><Icon aria-hidden className="h-4 w-4" /></span>}
                <span className="flex items-center gap-1.5 px-3">{choice.label} <span className={isActive ? 'text-white/70' : 'text-slate-500'}>{choice.count}</span></span>
              </button>
            );
          })}
        </div>

        <h2 className="sr-only">All forms in this view</h2>
        {loading ? (
          <div aria-label="Loading forms" className="mt-6 grid gap-4 xl:grid-cols-2">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex h-[152px] animate-pulse overflow-hidden rounded-2xl bg-white">
                <div className="w-[88px] bg-brand-200" />
                <div className="flex-1 space-y-3 p-6"><div className="h-4 w-1/3 rounded bg-slate-100" /><div className="h-5 w-3/4 rounded bg-slate-200" /><div className="h-4 w-1/2 rounded bg-slate-100" /></div>
              </div>
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="px-6 py-20 text-center">
            <FileSearch aria-hidden className="mx-auto h-12 w-12 text-brand-400" />
            <p className="mt-4 font-bold">{filters.query ? `No ${tabName} form matches "${filters.query}"` : `No ${tabName} forms here right now`}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {otherTabs.map((tab) => <button key={tab.id} type="button" onClick={() => onFilter({ status: tab.id })} className="h-11 rounded-full bg-white px-5 text-sm font-bold text-brand-900 hover:bg-brand-50">{tabCounts[tab.id]} in {tab.label}</button>)}
              <button type="button" onClick={onReset} className="h-11 px-4 text-sm font-bold text-brand-800 hover:underline">Show all open forms</button>
            </div>
          </div>
        ) : (
          <ul className="mt-5 grid gap-4 xl:grid-cols-2">
            {list.map((form) => <WideTicket key={form.id} form={form} isSaved={savedIds.has(form.id)} onToggleBookmark={onToggleBookmark} onReport={onReport} />)}
          </ul>
        )}
      </main>
    </div>
  );
}
