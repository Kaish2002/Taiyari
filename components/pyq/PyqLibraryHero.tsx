'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ChevronRight, FileText, Search, Sparkles, X } from 'lucide-react';
import { examTheme, markingLabel } from '@/lib/pyq/examTheme';
import { compareLatest, paperSessionLabel, type LibraryPaper } from '@/lib/pyq/library';
import { EXAM_ICONS } from './ExamCover';

/** As many years as fit side by side on a phone. Older papers are still in the list and the search. */
const MAX_YEARS = 8;

interface PyqLibraryHeroProps {
  papers: LibraryPaper[];
  query: string;
  onQueryChange: (query: string) => void;
  /** Papers that match right now, or null while nothing is filtered. */
  matchCount: number | null;
  /** Takes the student down to the papers. */
  onShowPapers: () => void;
}

/** Top of the PYQ library. Same look as the Current Affairs page (SectionComingSoon), with real papers, years and a search in it. */
export function PyqLibraryHero({ papers, query, onQueryChange, matchCount, onShowPapers }: PyqLibraryHeroProps) {
  const newest = useMemo(() => [...papers].sort(compareLatest).slice(0, 3), [papers]);
  const years = useMemo(() => [...new Set(papers.map((p) => p.year))].sort((a, b) => b - a).slice(0, MAX_YEARS), [papers]);
  const pickedYear = years.find((year) => String(year) === query.trim());

  // A year is a ready-made search, so it shows in the box and can be cleared or added to there
  const pickYear = (year: number) => {
    if (year === pickedYear) {
      onQueryChange('');
      return;
    }
    onQueryChange(String(year));
    onShowPapers();
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-indigo-800 text-white">
      <div aria-hidden className="tb-drift pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-saffron-400/20 blur-3xl" />
      <div aria-hidden className="tb-drift pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-indigo-400/20 blur-3xl" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 py-8 sm:px-6 sm:py-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12 lg:px-8">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-br from-emerald-600 to-teal-700 px-2.5 py-1 text-[11px] font-bold shadow-sm">
              <FileText className="h-3.5 w-3.5" /> Previous year papers
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold ring-1 ring-white/15">
              <span className={`h-1.5 w-1.5 animate-pulse rounded-full ${papers.length > 0 ? 'bg-emerald-400' : 'bg-saffron-300'}`} />
              {papers.length > 0 ? `${papers.length} paper${papers.length === 1 ? '' : 's'} live` : 'Papers are being added'}
            </span>
          </div>
          <h1 className="text-balance font-display text-[28px] font-extrabold leading-[1.1] tracking-tight sm:text-[36px] lg:text-[44px]">
            Previous Year Question Papers &amp; Solutions
          </h1>
          <p className="max-w-xl text-pretty text-sm text-white/75 sm:text-base">
            Read a paper online, download the PDF or check the solutions.
          </p>

          {papers.length > 0 && (
            <>
              {years.length > 1 && (
                <div role="group" aria-label="Papers by year" className="flex max-w-xl gap-1.5 sm:gap-2">
                  {years.map((year) => {
                    const lit = pickedYear === undefined || pickedYear === year;
                    return (
                      <button
                        key={year}
                        type="button"
                        aria-pressed={pickedYear === year}
                        onClick={() => pickYear(year)}
                        className="group min-w-0 flex-1 rounded py-2.5 text-left"
                      >
                        <span
                          className={`block h-1.5 rounded-full transition-colors ${
                            lit ? 'bg-saffron-300 group-hover:bg-saffron-200' : 'bg-white/20 group-hover:bg-white/40'
                          }`}
                        />
                        <span className={`mt-1.5 block text-[11px] font-semibold group-hover:text-white ${lit ? 'text-white/80' : 'text-white/60'}`}>
                          {year}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <form
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  onShowPapers();
                }}
                className="flex max-w-md gap-1.5 rounded-2xl bg-white p-1.5 shadow-xl shadow-black/20 focus-within:ring-4 focus-within:ring-white/25"
              >
                <label htmlFor="pyq-search" className="sr-only">
                  Search papers by exam, conducting body or year
                </label>
                <div className="relative min-w-0 flex-1">
                  <input
                    id="pyq-search"
                    type="search"
                    value={query}
                    onChange={(e) => onQueryChange(e.target.value)}
                    placeholder="Try NEET 2024"
                    // 16px on phones, or iOS zooms the page in when the box is tapped
                    className="h-full w-full rounded-xl py-2.5 pl-3 pr-9 text-base text-slate-800 placeholder-slate-400 focus:outline-none sm:text-sm [&::-webkit-search-cancel-button]:hidden"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => onQueryChange('')}
                      aria-label="Clear search"
                      className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 px-4 py-2.5 text-sm font-bold text-white active:scale-[0.98]"
                >
                  <Search className="h-4 w-4" /> Search
                </button>
              </form>
              <p aria-live="polite" className="text-xs text-white/70">
                {matchCount === null
                  ? 'Free to read. No sign-in needed.'
                  : `${matchCount} paper${matchCount === 1 ? '' : 's'} found`}
              </p>
            </>
          )}
        </div>

        {/* On a phone the same papers are right below, so the card is only for wide screens */}
        {newest.length > 0 && <NewestPapers papers={newest} />}
      </div>
    </section>
  );
}

function NewestPapers({ papers }: { papers: LibraryPaper[] }) {
  return (
    <div className="relative hidden w-full max-w-md lg:block">
      <div aria-hidden className="absolute -inset-3 rounded-[28px] bg-white/10 blur-xl" />
      {/* Holds still while someone is about to click a paper */}
      <ul className="tb-float relative space-y-2 rounded-2xl bg-white p-3 text-slate-900 shadow-2xl shadow-black/30 ring-1 ring-white/20 focus-within:[animation-play-state:paused] hover:[animation-play-state:paused]">
        {papers.map((paper) => {
          const theme = examTheme(paper.exam.slug, paper.exam.category?.slug);
          const Icon = EXAM_ICONS[theme.key];
          const marking = markingLabel({ examSlug: paper.exam.slug, tier: paper.tier, shift: paper.shift, title: paper.title });
          const facts = [
            paperSessionLabel(paper),
            paper.duration_minutes ? `${paper.duration_minutes} min` : '',
            marking ? `${marking} marking` : '',
          ].filter(Boolean);
          return (
            <li key={paper.id}>
              <Link
                href={`/pyqs/${paper.slug}`}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 ring-1 ring-slate-100 transition hover:bg-slate-50 ${theme.ring}`}
              >
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white ${theme.cover}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-bold">{paper.title}</span>
                  {facts.length > 0 && <span className="mt-0.5 block truncate text-xs text-slate-500">{facts.join(' · ')}</span>}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-700" />
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="relative mt-3 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-white/70">
        <Sparkles className="h-3 w-3" /> Newest in the library
      </p>
    </div>
  );
}
