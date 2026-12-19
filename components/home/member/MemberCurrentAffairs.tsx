'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, BrainCircuit, CalendarDays, ChevronRight, Newspaper } from 'lucide-react';
import { CurrentAffairsItem } from '@/lib/types';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';

interface MemberCurrentAffairsProps {
  items: CurrentAffairsItem[];
  examLabel?: string;
}

const CATEGORY_TONES: { match: RegExp; chip: string; panel: string }[] = [
  { match: /econ|bank|finance|budget|rbi/i, chip: 'bg-emerald-50 text-emerald-700 ring-emerald-100', panel: 'from-emerald-500 to-teal-600' },
  { match: /sport/i, chip: 'bg-orange-50 text-orange-700 ring-orange-100', panel: 'from-orange-400 to-rose-500' },
  { match: /polit|polity|govern|law|parliament/i, chip: 'bg-indigo-50 text-indigo-700 ring-indigo-100', panel: 'from-indigo-500 to-violet-600' },
  { match: /inter|world|global|foreign/i, chip: 'bg-sky-50 text-sky-700 ring-sky-100', panel: 'from-sky-500 to-blue-600' },
  { match: /sci|tech|space|defen/i, chip: 'bg-violet-50 text-violet-700 ring-violet-100', panel: 'from-violet-500 to-fuchsia-600' },
];
const DEFAULT_TONE = { chip: 'bg-slate-100 text-slate-700 ring-slate-200', panel: 'from-slate-600 to-slate-800' };
const toneFor = (category?: string | null) => CATEGORY_TONES.find((t) => t.match.test(category || '')) || DEFAULT_TONE;

export function MemberCurrentAffairs({ items, examLabel }: MemberCurrentAffairsProps) {
  if (items.length === 0) return null;
  const [lead, ...rest] = items;
  const leadTone = toneFor(lead.category);
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-labelledby="member-ca-heading">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-brand-600">
            <CalendarDays className="h-4 w-4" aria-hidden="true" /> {today}
          </p>
          <h2 id="member-ca-heading" className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Current affairs briefing
          </h2>
          <p className="mt-1 text-sm sm:text-base text-slate-500">
            The news that matters for {examLabel || 'your exam'}, with key facts you can revise in minutes.
          </p>
        </div>
        <Link href="/current-affairs" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">
          All updates <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Lead story */}
        <Link
          href={`/current-affairs/${lead.slug}`}
          data-reveal
          className="group lg:col-span-7 flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white transition-all hover:shadow-xl hover:shadow-slate-900/[0.06]"
        >
          {lead.thumbnail_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={lead.thumbnail_url} alt="" className="h-48 sm:h-56 w-full object-cover" loading="lazy" />
          ) : (
            <div className={`relative h-40 sm:h-48 bg-gradient-to-br ${leadTone.panel}`}>
              <Newspaper aria-hidden="true" className="absolute right-6 bottom-4 h-24 w-24 text-white/15" strokeWidth={1.25} />
              <span className="absolute left-6 bottom-5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                Top story
              </span>
            </div>
          )}
          <div className="flex flex-1 flex-col p-6">
            <div className="flex items-center gap-2 text-[11px] font-semibold">
              <span className={`rounded-md px-2 py-0.5 ring-1 ${leadTone.chip}`}>{lead.category}</span>
              <span className="text-slate-400">{formatIndianDate(lead.published_date)}</span>
            </div>
            <h3 className="mt-3 font-display text-xl font-bold leading-snug text-slate-900 group-hover:text-brand-700">{lead.title}</h3>
            {lead.summary && <p className="mt-2 text-sm leading-relaxed text-slate-600 line-clamp-3">{lead.summary}</p>}
            {lead.key_takeaways && lead.key_takeaways.length > 0 && (
              <ul className="mt-4 space-y-1.5">
                {lead.key_takeaways.slice(0, 2).map((k) => (
                  <li key={k} className="flex items-start gap-2 text-sm text-slate-700">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                    <span className="line-clamp-1">{k}</span>
                  </li>
                ))}
              </ul>
            )}
            <span className="mt-auto pt-5 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
              Read the briefing <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </div>
        </Link>

        {/* More stories + quiz */}
        <div className="lg:col-span-5 flex flex-col gap-4 sm:gap-5">
          {rest.length > 0 && (
            <ul data-reveal className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200 bg-white">
              {rest.slice(0, 4).map((ca) => {
                const tone = toneFor(ca.category);
                return (
                  <li key={ca.id}>
                    <Link href={`/current-affairs/${ca.slug}`} className="group flex items-start gap-3 px-5 py-4 hover:bg-slate-50">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-[11px] font-semibold">
                          <span className={`rounded-md px-2 py-0.5 ring-1 ${tone.chip}`}>{ca.category}</span>
                          <span className="text-slate-400">{formatIndianDate(ca.published_date)}</span>
                        </div>
                        <p className="mt-1.5 text-sm font-semibold leading-snug text-slate-900 line-clamp-2 group-hover:text-brand-700">{ca.title}</p>
                      </div>
                      <ChevronRight className="mt-6 h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-600" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          <Link
            href="/current-affairs/quiz"
            data-reveal
            className="group flex items-center gap-4 rounded-3xl bg-slate-900 p-5 text-white transition-colors hover:bg-slate-800"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-saffron-400 text-slate-950">
              <BrainCircuit className="h-6 w-6" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-base font-bold">Today&apos;s current affairs quiz</span>
              <span className="block text-xs text-slate-300">Quick MCQs on today&apos;s news. Counts towards your streak.</span>
            </span>
            <ArrowRight className="h-5 w-5 text-saffron-300 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

export default MemberCurrentAffairs;
