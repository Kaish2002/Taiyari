'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpenCheck,
  ChevronRight,
  Compass,
  Download,
  FileText,
  GraduationCap,
  KeyRound,
  Layers,
  ListChecks,
  Search,
  Sparkles,
  Target,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';
import { LAUNCHED_HUBS, launchedHubFor } from '@/lib/exams/launchedExams';
import {
  buildLibrarySections,
  searchPapers,
  showsYearHeadings,
  type LibraryExam,
  type LibraryPaper,
  type LibrarySection,
} from '@/lib/pyq/library';
import { EXAM_THEMES } from '@/lib/pyq/examTheme';
import { ExamMotif } from './ExamCover';
import { PaperCard } from './PaperCard';
import { PyqLibraryHero } from './PyqLibraryHero';

type HubFilter = 'all' | (typeof LAUNCHED_HUBS)[number]['key'];

interface PyqLibraryClientProps {
  papers: LibraryPaper[];
  exams: LibraryExam[];
  initialQuery?: string;
}

export function PyqLibraryClient({ papers, exams, initialQuery = '' }: PyqLibraryClientProps) {
  const { user, profile } = useAuth();
  const [query, setQuery] = useState(initialQuery);
  const [hub, setHub] = useState<HubFilter>('all');

  const targetExamIds = user ? profile?.target_exams ?? [] : [];

  const filtered = useMemo(() => {
    const byHub = hub === 'all' ? papers : papers.filter((p) => launchedHubFor(p.exam)?.key === hub);
    return searchPapers(byHub, query);
  }, [papers, hub, query]);

  const isSearching = query.trim() !== '' || hub !== 'all';

  const sections = useMemo(
    () =>
      isSearching
        ? filtered.length > 0
          ? [{ kind: 'rest' as const, papers: filtered, years: [] }]
          : []
        : buildLibrarySections(filtered, { targetExamIds, exams }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filtered, isSearching, exams, targetExamIds.join('|')]
  );

  const pickedHub = LAUNCHED_HUBS.find((h) => h.key === hub);

  const papersRef = useRef<HTMLElement>(null);
  // Focus goes along, so a phone's keyboard closes and the Tab key carries on from the papers
  const showPapers = () => {
    papersRef.current?.scrollIntoView();
    papersRef.current?.focus({ preventScroll: true });
  };
  const clearFilters = () => {
    setQuery('');
    setHub('all');
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PyqLibraryHero
        papers={papers}
        query={query}
        onQueryChange={setQuery}
        matchCount={isSearching ? filtered.length : null}
        onShowPapers={showPapers}
      />

      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <section
          ref={papersRef}
          tabIndex={-1}
          aria-label="Papers"
          className="scroll-mt-20 space-y-8 outline-none sm:scroll-mt-24 lg:scroll-mt-28"
        >
          {papers.length > 0 && (
            // On phones the row runs to the screen's edge, so a button that does not fit is not cut off short of it
            <div role="group" aria-label="Filter by exam" className="-mx-4 -my-1 flex gap-1.5 overflow-x-auto px-4 py-1 sm:-mx-1 sm:gap-2 sm:px-1">
              {([{ key: 'all', name: 'All exams' }, ...LAUNCHED_HUBS] as { key: HubFilter; name: string }[]).map((h) => {
                const active = hub === h.key;
                return (
                  <button
                    key={h.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setHub(h.key)}
                    className={`min-h-11 shrink-0 rounded-full px-3 text-[13px] font-bold transition sm:px-5 ${
                      active
                        ? `${EXAM_THEMES[h.key === 'all' ? 'other' : h.key].tab} shadow-sm`
                        : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {h.name}
                  </button>
                );
              })}
            </div>
          )}

          {pickedHub && <HubBanner hub={pickedHub} />}

          {papers.length === 0 ? (
            <EmptyLibrary />
          ) : sections.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <Search className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-3 break-words font-display text-lg font-bold text-slate-900">
                {query.trim() ? `No papers match “${query.trim()}”` : `No ${pickedHub?.name} papers yet`}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {query.trim()
                  ? 'Try the exam name (CGL, CHSL, Prelims), the commission, or a year.'
                  : 'We’re adding them. New papers show up here as soon as they are ready.'}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 min-h-11 rounded-xl bg-slate-900 px-5 text-sm font-bold text-white hover:bg-slate-800"
              >
                Show all papers
              </button>
            </div>
          ) : (
            sections.map((s, i) => (
              <LibrarySectionBlock
                key={`${s.kind}-${s.exam?.id ?? i}`}
                section={s}
                isSearching={isSearching}
                resultCount={filtered.length}
                query={query.trim()}
                onClear={clearFilters}
              />
            ))
          )}
        </section>

        {papers.length > 0 && <WhatYouGet />}
        <NextSteps />
      </div>
    </div>
  );
}

/** "NEET UG", not "NEET UG 2026": the papers are from many years. */
const examLabel = (exam: LibraryExam | undefined) => exam?.short_code || exam?.name;

function sectionHeading(section: LibrarySection, isSearching: boolean, resultCount: number, query: string) {
  if (isSearching) {
    const searchedFor = query ? ` for “${query}”` : '';
    return { icon: Search, eyebrow: 'Search results', title: `${resultCount} paper${resultCount === 1 ? '' : 's'} found${searchedFor}` };
  }
  switch (section.kind) {
    case 'target':
      return { icon: Target, eyebrow: 'Your exam', title: `${examLabel(section.exam) ?? 'Your exam'} papers, year by year` };
    case 'related':
      return { icon: Layers, eyebrow: 'Related exams', title: `Papers from exams like ${examLabel(section.exam) ?? 'yours'}` };
    case 'latest':
      return { icon: Sparkles, eyebrow: 'Just added', title: 'Latest papers' };
    default:
      return { icon: FileText, eyebrow: 'Library', title: 'All other papers' };
  }
}

function SectionHead({
  icon: Icon,
  eyebrow,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-5 flex items-end justify-between gap-4">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600">
          <Icon className="h-3.5 w-3.5" /> {eyebrow}
        </p>
        <h2 className="mt-1 font-display text-xl font-extrabold text-slate-900 sm:text-2xl">{title}</h2>
      </div>
      {children}
    </header>
  );
}

function LibrarySectionBlock({
  section,
  isSearching,
  resultCount,
  query,
  onClear,
}: {
  section: LibrarySection;
  isSearching: boolean;
  resultCount: number;
  query: string;
  onClear: () => void;
}) {
  const { icon, eyebrow, title } = sectionHeading(section, isSearching, resultCount, query);
  const yearWise = !isSearching && showsYearHeadings(section);

  return (
    <section aria-label={title}>
      <SectionHead icon={icon} eyebrow={eyebrow} title={title}>
        {isSearching ? (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-bold text-slate-700 hover:bg-slate-200"
          >
            <X className="h-4 w-4" /> Clear
          </button>
        ) : (
          section.papers.length > 0 && (
            <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
              {section.papers.length} paper{section.papers.length === 1 ? '' : 's'}
            </span>
          )
        )}
      </SectionHead>

      {section.kind === 'target' && section.papers.length === 0 ? (
        <div className="rounded-2xl bg-amber-50 px-5 py-4 text-sm text-amber-900 ring-1 ring-amber-200">
          Papers for <strong>{examLabel(section.exam)}</strong> aren’t in the library yet. We’re adding them.
        </div>
      ) : yearWise ? (
        <div className="space-y-8">
          {section.years.map((group) => (
            <div key={group.year}>
              <div className="mb-3 flex items-center gap-3">
                <span className="rounded-lg bg-navy-900 px-2.5 py-1 font-display text-sm font-extrabold text-white">{group.year}</span>
                <span className="h-px flex-1 bg-slate-200" />
              </div>
              <PaperGrid papers={group.papers} />
            </div>
          ))}
        </div>
      ) : (
        <PaperGrid papers={section.papers} />
      )}
    </section>
  );
}

function PaperGrid({ papers }: { papers: LibraryPaper[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {papers.map((p) => (
        <PaperCard key={p.id} paper={p} />
      ))}
    </div>
  );
}

const PAPER_FEATURES = [
  {
    icon: KeyRound,
    title: 'Question paper and solutions',
    text: 'Try the question paper first, then open the version with solutions to check yourself.',
  },
  {
    icon: Download,
    title: 'Read online or download',
    text: 'Open a paper on your phone or laptop, or save the PDF to revise offline.',
  },
  {
    icon: Timer,
    title: 'Practise at exam pace',
    text: 'Each card shows the time limit and the marking scheme, so you can time yourself.',
  },
];

function WhatYouGet() {
  return (
    <section>
      <SectionHead icon={ListChecks} eyebrow="What you get" title="Built for real exam practice" />
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {PAPER_FEATURES.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200/80">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
              <Icon className="h-5 w-5" />
            </span>
            <h3 className="mt-3 text-sm font-bold text-slate-900">{title}</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-slate-500">{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

const NEXT_STEPS = [
  { href: '/exams', label: 'Exam hubs', note: 'Syllabus, pattern and cut-offs', icon: GraduationCap, tile: 'from-brand-500 to-indigo-600' },
  { href: '/results', label: 'Results & cut-offs', note: 'Latest declared results', icon: Trophy, tile: 'from-amber-500 to-orange-600' },
  { href: '/pyqs/practice', label: 'Topic drills', note: 'Practise one topic at a time', icon: Target, tile: 'from-sky-500 to-blue-600' },
  { href: '/practice-sets', label: 'Practice sets', note: 'Short sets by subject and topic', icon: Layers, tile: 'from-emerald-500 to-teal-600' },
];

function NextSteps() {
  return (
    <section>
      <SectionHead icon={Compass} eyebrow="Next step" title="Keep preparing" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {NEXT_STEPS.map(({ href, label, note, icon: Icon, tile }) => (
          <Link
            key={href}
            href={href}
            className="group rounded-2xl bg-white p-4 ring-1 ring-slate-200/80 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/5 hover:ring-brand-200"
          >
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm ${tile}`}>
              <Icon className="h-5 w-5" />
            </span>
            <span className="mt-3 flex items-center gap-1 text-sm font-bold text-slate-900">
              {label}
              <ChevronRight className="h-4 w-4 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-brand-600" />
            </span>
            <span className="mt-0.5 block text-xs text-slate-500">{note}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Shown above the papers when one exam is picked. */
function HubBanner({ hub }: { hub: (typeof LAUNCHED_HUBS)[number] }) {
  return (
    <div className={`relative overflow-hidden rounded-3xl px-5 py-5 text-white sm:px-7 ${EXAM_THEMES[hub.key].cover}`}>
      {/* Left of the button, so the drawing is not hidden behind it */}
      <ExamMotif theme={hub.key} className="hidden sm:block sm:right-56" />
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className={`text-xs font-bold uppercase tracking-wider ${EXAM_THEMES[hub.key].accent}`}>{hub.conductingBody}</p>
          <p className="mt-1 font-display text-2xl font-extrabold">{hub.name} papers</p>
          <p className="mt-1 text-sm text-white/85">{hub.exams}</p>
        </div>
        <Link href={hub.href} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white px-4 text-sm font-bold text-slate-900 hover:bg-slate-100">
          Open {hub.name} hub <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}

function EmptyLibrary() {
  return (
    <div className="rounded-3xl bg-white px-6 py-14 text-center ring-1 ring-slate-200">
      <BookOpenCheck className="mx-auto h-10 w-10 text-brand-500" />
      <p className="mt-4 font-display text-xl font-extrabold text-slate-900">Papers are being added</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
        We’re verifying previous year papers and answer keys for SSC, UPSC and NEET. They’ll appear here year by year.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {LAUNCHED_HUBS.map((h) => (
          <Link
            key={h.key}
            href={h.href}
            className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200"
          >
            Explore {h.name}
          </Link>
        ))}
      </div>
    </div>
  );
}
