'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, BellRing, Trophy, ChevronRight } from 'lucide-react';
import { LiveForm } from '@/lib/types';
import { calculateFormDeadline, formatIndianDate } from '@/lib/utils/deadlineHelper';
import { getLatestDeclaredResults } from '@/lib/data/resultsData';

interface SarkariUpdatesProps {
  liveForms: LiveForm[];
}

const MONO_COLORS: Record<string, string> = {
  SSC: 'bg-indigo-600',
  IBPS: 'bg-emerald-600',
  SBI: 'bg-sky-700',
  RBI: 'bg-teal-700',
  RRB: 'bg-blue-600',
  UPSC: 'bg-amber-600',
  BPSC: 'bg-orange-600',
  NTA: 'bg-cyan-700',
};

/** Short code for a recruiting body, e.g. "Staff Selection Commission" -> "SSC". */
function orgCode(text: string): string {
  const known = text.match(/\b(SSC|IBPS|SBI|RBI|RRB|UPSC|BPSC|UPPSC|NTA|NABARD|DSSSB|KVS)\b/i);
  if (known) return known[1].toUpperCase();
  const lower = text.toLowerCase();
  if (lower.includes('staff selection')) return 'SSC';
  if (lower.includes('railway')) return 'RRB';
  if (lower.includes('banking personnel')) return 'IBPS';
  if (lower.includes('union public')) return 'UPSC';
  const initials = text
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w) && !['Of', 'And', 'The', 'For'].includes(w))
    .map((w) => w[0])
    .join('');
  return (initials || text.slice(0, 3)).slice(0, 4).toUpperCase();
}

function Monogram({ code }: { code: string }) {
  return (
    <span
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[11px] font-extrabold tracking-tight text-white ${
        MONO_COLORS[code] || 'bg-slate-700'
      }`}
      aria-hidden="true"
    >
      {code}
    </span>
  );
}

/**
 * Two compact update panels side by side (the job-alert pattern used by Adda247 / Testbook):
 * open applications on the left, latest results on the right.
 */
export function SarkariUpdates({ liveForms }: SarkariUpdatesProps) {
  const closingSoon = useMemo(
    () =>
      liveForms
        .map((form) => ({ form, info: calculateFormDeadline(form.application_start_date, form.application_last_date) }))
        .filter(({ info }) => info.isOpen || info.isUpcoming)
        .sort((a, b) => (a.info.isOpen !== b.info.isOpen ? (a.info.isOpen ? -1 : 1) : a.info.daysRemaining - b.info.daysRemaining))
        .slice(0, 4),
    [liveForms]
  );

  const results = useMemo(() => getLatestDeclaredResults(4), []);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-labelledby="updates-heading">
      <div data-reveal className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
        <h2 id="updates-heading" className="font-display text-2xl sm:text-[2.1rem] font-extrabold tracking-tight text-slate-900">
          Latest sarkari updates
        </h2>
        <p className="mt-2 text-sm sm:text-base text-slate-500">Verified forms and results with links to the official portals.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* Applications closing soon */}
        <div data-reveal className="rounded-3xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <h3 className="flex items-center gap-2.5 font-display text-lg font-bold text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                <BellRing className="h-4 w-4" />
              </span>
              Closing soon
            </h3>
            <Link href="/live-forms" className="inline-flex items-center gap-1 text-sm font-semibold text-rose-700 hover:text-rose-800">
              All forms <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {closingSoon.length > 0 ? (
            <ul className="divide-y divide-slate-100">
              {closingSoon.map(({ form, info }) => {
                const vacancies = form.vacancies_count || form.vacancies;
                const urgent = info.isOpen && info.daysRemaining <= 3;
                return (
                  <li key={form.id}>
                    <Link href={`/live-forms/${form.slug}`} className="group flex items-center gap-3.5 px-5 py-3.5 hover:bg-slate-50/80 transition-colors">
                      <Monogram code={orgCode(form.organization || form.title)} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-semibold text-slate-900 group-hover:text-rose-700">{form.title}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          Last date {formatIndianDate(form.application_last_date)}
                          {vacancies ? ` • ${Number(vacancies).toLocaleString('en-IN')} posts` : ''}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          urgent ? 'bg-rose-600 text-white' : info.isOpen ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {info.isUpcoming ? `Opens in ${info.daysRemaining}d` : info.daysRemaining <= 0 ? 'Last day' : `${info.daysRemaining}d left`}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="px-5 py-8 text-center">
              <p className="text-sm text-slate-500">Track all central and state recruitments in one place.</p>
              <Link href="/live-forms" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-rose-700">
                Open live forms <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>

        {/* Latest results */}
        <div data-reveal style={{ '--d': '120ms' } as React.CSSProperties} className="rounded-3xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <h3 className="flex items-center gap-2.5 font-display text-lg font-bold text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <Trophy className="h-4 w-4" />
              </span>
              Results declared
            </h3>
            <Link href="/results" className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800">
              All results <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {results.map((r) => (
              <li key={r.id}>
                <Link href={r.resultUrl} className="group flex items-center gap-3.5 px-5 py-3.5 hover:bg-slate-50/80 transition-colors">
                  <Monogram code={orgCode(r.examName)} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold text-slate-900 group-hover:text-emerald-700">{r.resultTitle}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {r.stage} • {r.declaredDateFormatted}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                    {r.cutoffUrl ? 'Cut-off out' : 'Declared'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export default SarkariUpdates;
