'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpenText, CalendarDays, ChevronRight, Landmark, Scale, ScrollText, Users } from 'lucide-react';

interface UPSCHeroProps {
  onJump: (sectionId: string) => void;
}

const STAGES = [
  {
    step: 'I',
    name: 'Preliminary',
    detail: 'GS Paper I (200) · CSAT qualifying at 33%',
    note: 'Objective · screening only',
  },
  {
    step: 'II',
    name: 'Mains',
    detail: 'Essay · GS I–IV · Optional (2 papers) = 1750',
    note: 'Descriptive · + 2 qualifying language papers',
  },
  {
    step: 'III',
    name: 'Personality Test',
    detail: 'Interview board — 275 marks',
    note: 'Final merit out of 2025',
  },
];

const FACTS = [
  { icon: Landmark, label: 'Services', value: 'IAS, IPS, IFS & 20+' },
  { icon: Users, label: 'Eligibility', value: 'Graduate, 21–32 yrs' },
  { icon: ScrollText, label: 'Merit total', value: '2025 marks' },
  { icon: CalendarDays, label: 'Cycle', value: 'Once a year' },
];

/** Decorative seal: concentric rings with a dotted band (line art). */
function Seal({ className }: { className?: string }) {
  const ticks = Array.from({ length: 48 }, (_, i) => (i * 360) / 48);
  return (
    <svg viewBox="0 0 200 200" aria-hidden className={className} fill="none" stroke="currentColor">
      <circle cx="100" cy="100" r="96" strokeWidth="1.5" />
      <circle cx="100" cy="100" r="86" strokeWidth="0.75" />
      <circle cx="100" cy="100" r="60" strokeWidth="1" strokeDasharray="1 5" />
      {ticks.map((deg) => (
        <line
          key={deg}
          x1={100 + 86 * Math.cos((deg * Math.PI) / 180)}
          y1={100 + 86 * Math.sin((deg * Math.PI) / 180)}
          x2={100 + 96 * Math.cos((deg * Math.PI) / 180)}
          y2={100 + 96 * Math.sin((deg * Math.PI) / 180)}
          strokeWidth="1"
        />
      ))}
    </svg>
  );
}

/** Decorative colonnade line art. */
function Columns({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 160" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="1.2">
      <path d="M10 40 L160 6 L310 40 Z" />
      <line x1="10" y1="48" x2="310" y2="48" />
      {[30, 80, 130, 180, 230, 280].map((x) => (
        <g key={x}>
          <rect x={x - 8} y="52" width="16" height="6" />
          <line x1={x - 5} y1="58" x2={x - 5} y2="140" />
          <line x1={x} y1="58" x2={x} y2="140" />
          <line x1={x + 5} y1="58" x2={x + 5} y2="140" />
          <rect x={x - 9} y="140" width="18" height="6" />
        </g>
      ))}
      <line x1="4" y1="152" x2="316" y2="152" />
    </svg>
  );
}

export const UPSCHero: React.FC<UPSCHeroProps> = ({ onJump }) => {
  return (
    <section className="relative overflow-hidden border-b border-[#eadfcd] bg-[#fbf6ec]">
      <div aria-hidden className="tb-paper pointer-events-none absolute inset-0" />
      <div aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-maroon-800 via-amber-500 to-maroon-800" />
      <Seal className="tb-spin-slower pointer-events-none absolute -right-28 -top-28 h-[380px] w-[380px] text-amber-600/15 lg:-right-10 lg:-top-20 lg:h-[460px] lg:w-[460px]" />
      <Columns className="pointer-events-none absolute -bottom-2 left-1/2 hidden h-40 w-[520px] -translate-x-1/2 text-maroon-800/[0.06] lg:block" />

      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-7 sm:px-6 sm:pt-9 lg:px-8 lg:pb-16 lg:pt-12">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-stone-500">
          <Link href="/" className="hover:text-maroon-800">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <Link href="/exams" className="hover:text-maroon-800">Exams</Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <span className="font-semibold text-maroon-900">UPSC CSE</span>
        </nav>

        <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:mt-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <span className="tb-rise inline-flex items-center gap-2 rounded-full border border-amber-300/70 bg-amber-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-maroon-800">
              <Scale className="h-3.5 w-3.5 text-amber-600" />
              Union Public Service Commission
            </span>

            <h1
              className="tb-rise mt-4 text-[2.15rem] font-bold leading-[1.08] text-maroon-950 sm:text-5xl lg:text-[3.6rem]"
              style={{ '--d': '60ms' } as React.CSSProperties}
            >
              Civil Services{' '}
              <span className="block italic text-amber-700">Examination 2026</span>
            </h1>

            <div className="tb-rise mt-4 flex items-center gap-3" style={{ '--d': '100ms' } as React.CSSProperties}>
              <span className="h-px w-10 bg-amber-500" />
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-500">IAS · IPS · IFS</span>
            </div>

            <p
              className="tb-rise mt-4 max-w-xl text-sm leading-relaxed text-stone-700 sm:text-base"
              style={{ '--d': '140ms' } as React.CSSProperties}
            >
              The full map of India&apos;s toughest exam — Prelims and CSAT, the nine Mains papers, optional subjects, the
              complete GS syllabus and years of cut-off trends, laid out stage by stage.
            </p>

            <div className="tb-rise mt-6 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3" style={{ '--d': '200ms' } as React.CSSProperties}>
              <button
                type="button"
                onClick={() => onJump('upsc-stages')}
                className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-maroon-800 px-5 py-3 text-sm font-bold text-amber-50 shadow-lg shadow-maroon-900/20 transition hover:bg-maroon-900 sm:col-span-1"
              >
                Start with the stages
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onJump('syllabus-section')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-maroon-900 ring-1 ring-[#eadfcd] transition hover:ring-amber-400"
              >
                <BookOpenText className="h-4 w-4 text-amber-600" />
                Syllabus
              </button>
              <button
                type="button"
                onClick={() => onJump('cutoffs-section')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-maroon-900 ring-1 ring-[#eadfcd] transition hover:ring-amber-400"
              >
                <ScrollText className="h-4 w-4 text-amber-600" />
                Cut-offs
              </button>
            </div>

            <dl className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
              {FACTS.map(({ icon: Icon, label, value }, i) => (
                <div
                  key={label}
                  className="tb-rise rounded-2xl border border-[#eadfcd] bg-white/80 p-3"
                  style={{ '--d': `${260 + i * 60}ms` } as React.CSSProperties}
                >
                  <Icon className="h-4 w-4 text-maroon-700" />
                  <dt className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-stone-500">{label}</dt>
                  <dd className="mt-0.5 text-xs font-bold leading-snug text-stone-900 sm:text-sm">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <aside className="tb-rise lg:col-span-5" style={{ '--d': '220ms' } as React.CSSProperties}>
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-maroon-900 to-maroon-950 p-5 text-amber-50 shadow-2xl shadow-maroon-950/30 sm:p-6">
              <div aria-hidden className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300">The three stages</p>
              <ol className="mt-4 space-y-4">
                {STAGES.map((s, i) => (
                  <li key={s.step} className="relative flex gap-4">
                    {i < STAGES.length - 1 && (
                      <span aria-hidden className="absolute left-[17px] top-10 h-[calc(100%-12px)] w-px bg-amber-400/30" />
                    )}
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-amber-400/60 bg-maroon-800 font-serif text-sm font-bold text-amber-200">
                      {s.step}
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-lg font-bold leading-tight text-white">{s.name}</h2>
                      <p className="mt-0.5 text-sm text-amber-100/90">{s.detail}</p>
                      <p className="mt-0.5 text-xs text-amber-200/60">{s.note}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <Link
                href="/live-forms"
                className="mt-6 flex items-center justify-between rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-maroon-950 transition hover:bg-amber-300"
              >
                Check live notifications
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};

export default UPSCHero;
