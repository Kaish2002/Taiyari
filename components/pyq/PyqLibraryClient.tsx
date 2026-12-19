'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpenCheck,
  CalendarDays,
  Clock,
  Download,
  Eye,
  FileText,
  KeyRound,
  Layers,
  PlayCircle,
  Search,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';
import { LAUNCHED_HUBS, launchedHubFor } from '@/lib/exams/launchedExams';
import {
  buildLibrarySections,
  paperSessionLabel,
  searchPapers,
  type LibraryExam,
  type LibraryPaper,
  type LibrarySection,
} from '@/lib/pyq/library';

type HubFilter = 'all' | (typeof LAUNCHED_HUBS)[number]['key'];

const HUB_ACCENT: Record<string, { chip: string; dot: string; badge: string }> = {
  ssc: { chip: 'bg-navy-900 text-white', dot: 'bg-saffron-500', badge: 'bg-saffron-50 text-saffron-800 ring-saffron-200' },
  upsc: { chip: 'bg-maroon-800 text-white', dot: 'bg-amber-500', badge: 'bg-maroon-50 text-maroon-800 ring-maroon-200' },
  neet: { chip: 'bg-teal-700 text-white', dot: 'bg-teal-400', badge: 'bg-teal-50 text-teal-800 ring-teal-200' },
};
const DEFAULT_ACCENT = { chip: 'bg-slate-900 text-white', dot: 'bg-slate-400', badge: 'bg-slate-50 text-slate-700 ring-slate-200' };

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

  const years = useMemo(() => new Set(papers.map((p) => p.year)), [papers]);
  const keyCount = useMemo(() => papers.filter((p) => p.has_answer_key || p.question_count > 0).length, [papers]);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div aria-hidden className="tb-plus-grid absolute inset-0 opacity-[0.07]" />
        <div aria-hidden className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-500/30 blur-3xl tb-drift" />
        <div aria-hidden className="absolute -bottom-32 left-10 h-72 w-72 rounded-full bg-saffron-500/20 blur-3xl tb-drift" />
        <div className="relative mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14 lg:px-8">
          <nav className="mb-6 text-xs font-semibold text-white/60">
            <Link href="/" className="hover:text-white">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-white/90">Previous year papers</span>
          </nav>
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-saffron-200 ring-1 ring-white/15">
            <BookOpenCheck className="h-3.5 w-3.5" /> PYQ library
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-3xl font-extrabold leading-tight sm:text-5xl">
            Previous year papers, <span className="text-saffron-300">year by year</span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
            View a paper online, download the PDF, check the answer key or attempt it live against the clock.
          </p>

          <dl className="mt-8 grid max-w-xl grid-cols-3 gap-3">
            {[
              { label: 'Papers', value: papers.length },
              { label: 'Years', value: years.size },
              { label: 'Answer keys', value: keyCount },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl bg-white/[0.06] px-4 py-3 ring-1 ring-white/10">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-white/55">{s.label}</dt>
                <dd className="mt-1 font-display text-2xl font-extrabold">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Search */}
      <div className="relative z-10 mx-auto -mt-12 max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-white p-4 shadow-xl shadow-navy-950/10 ring-1 ring-slate-200 sm:p-5">
          <label htmlFor="pyq-search" className="sr-only">Search papers by exam or conducting body</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              id="pyq-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by exam, commission or university — e.g. CGL 2024, UPSC, NTA"
              className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-12 pr-12 text-sm font-medium text-slate-900 outline-none transition focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100 sm:text-base"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pb-1">
            <div className="flex gap-2 overflow-x-auto" role="tablist" aria-label="Filter by exam">
            {([{ key: 'all', name: 'All exams' }, ...LAUNCHED_HUBS] as { key: HubFilter; name: string }[]).map((h) => {
              const active = hub === h.key;
              const accent = h.key === 'all' ? DEFAULT_ACCENT : HUB_ACCENT[h.key] ?? DEFAULT_ACCENT;
              return (
                <button
                  key={h.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setHub(h.key)}
                  className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                    active ? accent.chip + ' shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {h.name}
                </button>
              );
            })}
            </div>
            <div className="flex items-center gap-2 text-xs font-bold">
              <Link href="/practice-sets" className="rounded-xl bg-emerald-50 px-3 py-1.5 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100">
                Practice Sets →
              </Link>
              <Link href="/pyqs/practice" className="rounded-xl bg-brand-50 px-3 py-1.5 text-brand-700 ring-1 ring-brand-200 hover:bg-brand-100">
                Topic Drills →
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {papers.length === 0 ? (
          <EmptyLibrary />
        ) : sections.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <Search className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 font-display text-lg font-bold text-slate-900">No papers match “{query || 'this filter'}”</p>
            <p className="mt-1 text-sm text-slate-500">Try the exam name (CGL, CHSL, Prelims), the commission, or a year.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setHub('all');
              }}
              className="mt-5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              Clear search
            </button>
          </div>
        ) : (
          sections.map((s, i) => (
            <LibrarySectionBlock
              key={`${s.kind}-${s.exam?.id ?? i}`}
              section={s}
              isSearching={isSearching}
              resultCount={filtered.length}
            />
          ))
        )}
      </div>
    </div>
  );
}

function sectionHeading(section: LibrarySection, isSearching: boolean, resultCount: number) {
  if (isSearching) {
    return { icon: Search, eyebrow: 'Search results', title: `${resultCount} paper${resultCount === 1 ? '' : 's'} found` };
  }
  switch (section.kind) {
    case 'target':
      return { icon: Target, eyebrow: 'Your exam', title: `${section.exam?.name ?? 'Your exam'} — year-wise papers` };
    case 'related':
      return { icon: Layers, eyebrow: 'Related exams', title: `Papers from exams like ${section.exam?.name ?? 'yours'}` };
    case 'latest':
      return { icon: Sparkles, eyebrow: 'Just added', title: 'Latest papers' };
    default:
      return { icon: FileText, eyebrow: 'Library', title: 'All other papers' };
  }
}

function LibrarySectionBlock({
  section,
  isSearching,
  resultCount,
}: {
  section: LibrarySection;
  isSearching: boolean;
  resultCount: number;
}) {
  const { icon: Icon, eyebrow, title } = sectionHeading(section, isSearching, resultCount);
  const yearWise = section.kind === 'target' && !isSearching;

  return (
    <section aria-label={title}>
      <header className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600">
            <Icon className="h-3.5 w-3.5" /> {eyebrow}
          </p>
          <h2 className="mt-1 font-display text-xl font-extrabold text-slate-900 sm:text-2xl">{title}</h2>
        </div>
        {section.papers.length > 0 && (
          <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
            {section.papers.length} paper{section.papers.length === 1 ? '' : 's'}
          </span>
        )}
      </header>

      {section.kind === 'target' && section.papers.length === 0 ? (
        <div className="rounded-2xl bg-amber-50 px-5 py-4 text-sm text-amber-900 ring-1 ring-amber-200">
          Papers for <strong>{section.exam?.name}</strong> aren’t in the library yet. We’re adding them — meanwhile, practise with
          related exams below.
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

function PaperCard({ paper }: { paper: LibraryPaper }) {
  const hub = launchedHubFor(paper.exam);
  const accent = (hub && HUB_ACCENT[hub.key]) || DEFAULT_ACCENT;
  const session = paperSessionLabel(paper);
  const hasQuestions = paper.question_count > 0;
  const questionTotal = paper.total_questions || paper.question_count;
  const downloadHref = `/api/pyq/download/${paper.id}`;

  return (
    <article className="group flex flex-col rounded-2xl bg-white p-5 ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/5 hover:ring-slate-300">
      <div className="flex items-start justify-between gap-3">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${accent.badge}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${accent.dot}`} />
          {paper.exam.short_code || paper.exam.name}
        </span>
        <span className="font-display text-lg font-extrabold text-slate-300 group-hover:text-slate-400">{paper.year}</span>
      </div>

      <h3 className="mt-3 line-clamp-2 font-display text-base font-bold leading-snug text-slate-900">{paper.title}</h3>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-slate-500">
        {session && (
          <li className="inline-flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5" /> {session}
          </li>
        )}
        {questionTotal > 0 && (
          <li className="inline-flex items-center gap-1">
            <FileText className="h-3.5 w-3.5" /> {questionTotal} Qs
          </li>
        )}
        {paper.duration_minutes ? (
          <li className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> {paper.duration_minutes} min
          </li>
        ) : null}
        {paper.has_answer_key && (
          <li className="inline-flex items-center gap-1 text-emerald-700">
            <KeyRound className="h-3.5 w-3.5" /> Official key
          </li>
        )}
      </ul>

      <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
        <PaperAction
          href={hasQuestions ? `/pyqs/${paper.slug}` : paper.has_pdf ? downloadHref : null}
          external={!hasQuestions && paper.has_pdf}
          icon={Eye}
          label="View"
        />
        <PaperAction href={paper.has_pdf ? downloadHref : null} download icon={Download} label="Download" />
        <PaperAction
          href={hasQuestions ? `/pyqs/${paper.slug}/attempt` : null}
          icon={PlayCircle}
          label="Attempt live"
          primary
        />
        <PaperAction
          href={hasQuestions ? `/pyqs/${paper.slug}#answer-key` : paper.has_answer_key && paper.has_pdf ? downloadHref : null}
          external={!hasQuestions}
          icon={KeyRound}
          label="Answer key"
        />
      </div>
    </article>
  );
}

function PaperAction({
  href,
  icon: Icon,
  label,
  primary = false,
  download = false,
  external = false,
}: {
  href: string | null;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  primary?: boolean;
  download?: boolean;
  external?: boolean;
}) {
  const base = 'inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition';
  if (!href) {
    return (
      <span className={`${base} cursor-not-allowed bg-slate-50 text-slate-300`} title="Coming soon for this paper" aria-disabled="true">
        <Icon className="h-3.5 w-3.5" /> {label}
      </span>
    );
  }
  const tone = primary
    ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 hover:bg-brand-700'
    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900';
  if (download || external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={`${base} ${tone}`}>
        <Icon className="h-3.5 w-3.5" /> {label}
      </a>
    );
  }
  return (
    <Link href={href} className={`${base} ${tone}`}>
      <Icon className="h-3.5 w-3.5" /> {label}
    </Link>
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
