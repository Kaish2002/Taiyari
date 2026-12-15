import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BarChart3, Calendar, CheckCircle2, ChevronRight, ExternalLink, ListOrdered, Star, Trophy } from 'lucide-react';
import { examResultsData, getLatestDeclaredResults } from '@/lib/data/resultsData';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Latest Declared Examination Results, Cut-off Marks & Merit Lists',
  description:
    'Check official declared competitive exam results, category-wise cut-off percentiles, scorecards, and roll-number wise qualified candidate merit lists for SSC, Banking, Railways, and UPSC on TaiyariBook.',
  canonicalPath: '/results',
  keywords: [
    'Government Exam Results 2026',
    'Sarkari Result',
    'SSC CGL Result',
    'IBPS PO Prelims Result',
    'RRB NTPC CBT 1 Result',
    'Cut-off Marks and Merit List',
  ],
});

const ORG_TONES = [
  'from-teal-500 to-emerald-600',
  'from-indigo-500 to-blue-600',
  'from-amber-500 to-orange-600',
  'from-violet-500 to-purple-600',
  'from-rose-500 to-pink-600',
  'from-sky-500 to-cyan-600',
];

function monogram(name: string): string {
  const first = name.split(/\s+/)[0] || name;
  return first.replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase() || 'EX';
}

function ActionChip({ href, label, icon: Icon, primary }: { href: string; label: string; icon: React.ComponentType<{ className?: string }>; primary?: boolean }) {
  const external = /^https?:/.test(href);
  const cls = `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
    primary ? 'bg-slate-900 text-white hover:bg-brand-700' : 'bg-slate-100 text-slate-700 hover:bg-brand-50 hover:text-brand-700'
  }`;
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls}><Icon className="w-3.5 h-3.5" />{label}</a>
  ) : (
    <Link href={href} className={cls}><Icon className="w-3.5 h-3.5" />{label}</Link>
  );
}

export default function ResultsIndexPage() {
  const declaredResults = getLatestDeclaredResults(10);
  const upcoming = examResultsData.filter((r) => r.status === 'upcoming');
  const featured = declaredResults.find((r) => r.isFeatured) || declaredResults[0];
  const rest = declaredResults.filter((r) => r !== featured);

  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Results', url: '/results' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <div className="min-h-screen bg-slate-50 pb-16">
        {/* HERO */}
        <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-indigo-800 text-white">
          <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-saffron-400/20 blur-3xl tb-drift" />
          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-20 sm:pt-8 sm:pb-24">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] sm:text-xs text-white/60">
              <Link href="/" className="hover:text-white">Home</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="text-white font-semibold">Results</span>
            </nav>
            <div className="mt-5 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
              <div className="max-w-2xl space-y-3">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 ring-1 ring-white/15 text-xs font-semibold">
                  <Trophy className="w-3.5 h-3.5 text-saffron-300" /> Results, cut-offs and merit lists
                </span>
                <h1 className="font-display text-[28px] sm:text-4xl lg:text-[44px] font-extrabold tracking-tight leading-[1.1]">
                  Latest <span className="text-saffron-300">exam results</span> in one place
                </h1>
                <p className="text-sm sm:text-base text-white/70">
                  Check your result, the category-wise cut-off and the merit list, with direct links to the official scorecard.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:w-[360px]">
                {[
                  { v: declaredResults.length, l: 'Declared' },
                  { v: declaredResults.filter((r) => r.cutoffUrl).length, l: 'With cut-off' },
                  { v: upcoming.length, l: 'Awaited' },
                ].map((st) => (
                  <div key={st.l} className="rounded-2xl bg-white/[0.07] ring-1 ring-white/10 p-3 sm:p-4">
                    <div className="font-display text-2xl sm:text-3xl font-extrabold">{st.v}</div>
                    <div className="text-[11px] sm:text-xs text-white/65">{st.l}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-14 sm:-mt-16 grid lg:grid-cols-[minmax(0,1fr)_320px] gap-5 sm:gap-6 items-start">
          <div className="space-y-4 min-w-0">
            {/* FEATURED */}
            {featured && (
              <article className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-white ring-1 ring-slate-200/90 shadow-xl shadow-slate-900/10">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-saffron-400 via-orange-500 to-rose-500" />
                <div className="p-5 sm:p-6">
                  <div className="flex items-start gap-4">
                    <span className="hidden sm:flex w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white font-display font-extrabold text-sm items-center justify-center shrink-0 shadow-md">{monogram(featured.examName)}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-saffron-100 text-saffron-800"><Star className="w-3 h-3" /> Latest</span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700"><CheckCircle2 className="w-3 h-3" /> Declared {featured.declaredDateFormatted}</span>
                      </div>
                      <h2 className="mt-2 font-display text-xl sm:text-2xl font-extrabold text-slate-900">{featured.resultTitle}</h2>
                      <p className="mt-1 text-xs font-semibold text-slate-500">{featured.stage}</p>
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-3">{featured.description}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <ActionChip href={featured.resultUrl} label="View result" icon={ArrowRight} primary />
                    {featured.cutoffUrl && <ActionChip href={featured.cutoffUrl} label="Cut-off" icon={BarChart3} />}
                    {featured.meritListUrl && <ActionChip href={featured.meritListUrl} label="Merit list" icon={ListOrdered} />}
                    {featured.scorecardUrl && <ActionChip href={featured.scorecardUrl} label="Scorecard" icon={ExternalLink} />}
                  </div>
                </div>
              </article>
            )}

            {/* LIST */}
            <div className="flex items-center justify-between pt-2">
              <h2 className="font-display text-lg font-bold text-slate-900">All declared results</h2>
              <span className="text-xs font-semibold text-slate-500">Newest first</span>
            </div>
            {rest.map((result, i) => (
              <article key={result.id} className="group rounded-2xl bg-white ring-1 ring-slate-200/90 hover:ring-brand-200 hover:shadow-lg hover:shadow-slate-900/5 transition-all">
                <div className="p-4 sm:p-5 flex gap-3 sm:gap-4">
                  <span className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br ${ORG_TONES[(i + 1) % ORG_TONES.length]} text-white font-display font-extrabold text-[11px] sm:text-xs flex items-center justify-center shrink-0 shadow-sm`}>
                    {monogram(result.examName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold text-slate-500">
                      <span className="inline-flex items-center gap-1 text-emerald-700"><CheckCircle2 className="w-3 h-3" /> Declared</span>
                      <span className="inline-flex items-center gap-1"><Calendar className="w-3 h-3" /> {result.declaredDateFormatted}</span>
                    </div>
                    <h3 className="mt-1 text-[15px] sm:text-base font-bold text-slate-900 group-hover:text-brand-700 transition-colors">
                      <Link href={result.resultUrl}>{result.resultTitle}</Link>
                    </h3>
                    <p className="text-xs text-slate-500">{result.stage}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <ActionChip href={result.resultUrl} label="Result" icon={ArrowRight} primary />
                      {result.cutoffUrl && <ActionChip href={result.cutoffUrl} label="Cut-off" icon={BarChart3} />}
                      {result.meritListUrl && <ActionChip href={result.meritListUrl} label="Merit list" icon={ListOrdered} />}
                      {result.officialUrl && <ActionChip href={result.officialUrl} label="Official" icon={ExternalLink} />}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* SIDEBAR */}
          <aside className="space-y-4 lg:sticky lg:top-24">
            <div className="rounded-2xl bg-white ring-1 ring-slate-200/90 p-5">
              <h2 className="font-display text-base font-bold text-slate-900">How to check your result</h2>
              <ol className="mt-3 space-y-3">
                {[
                  'Open the result and go to the official link.',
                  'Log in with your registration number and date of birth.',
                  'Download the scorecard and check your marks.',
                  'Compare with your category cut-off below.',
                ].map((t, i) => (
                  <li key={t} className="flex gap-3 text-[13px] text-slate-600">
                    <span className="w-6 h-6 rounded-lg bg-amber-100 text-amber-800 text-[11px] font-black flex items-center justify-center shrink-0">{i + 1}</span>
                    {t}
                  </li>
                ))}
              </ol>
            </div>

            {upcoming.length > 0 && (
              <div className="rounded-2xl bg-white ring-1 ring-slate-200/90 p-5">
                <h2 className="font-display text-base font-bold text-slate-900">Results awaited</h2>
                <ul className="mt-3 space-y-2">
                  {upcoming.map((u) => (
                    <li key={u.id} className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="font-semibold text-slate-700 truncate">{u.resultTitle}</span>
                      <span className="shrink-0 px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold uppercase text-slate-500">Awaited</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Link href="/live-forms" className="group block rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 p-5 text-white shadow-lg shadow-rose-500/20">
              <div className="text-[11px] font-bold uppercase tracking-wider text-white/80">Next step</div>
              <div className="mt-1 font-display text-lg font-extrabold">Apply for the next exam</div>
              <p className="mt-1 text-sm text-white/85">See open government forms with dates and fees.</p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold">Open live forms <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" /></span>
            </Link>
          </aside>
        </div>
      </div>
    </>
  );
}
