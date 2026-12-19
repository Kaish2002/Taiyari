'use client';

import React from 'react';
import Link from 'next/link';
import { Activity, ArrowRight, Atom, ChevronRight, FlaskConical, HeartPulse, Leaf, Microscope, Stethoscope } from 'lucide-react';

interface NEETHeroProps {
  onJump: (sectionId: string) => void;
}

const SUBJECTS = [
  { name: 'Physics', icon: Atom, qs: 45, tint: 'bg-sky-50 text-sky-700 ring-sky-100' },
  { name: 'Chemistry', icon: FlaskConical, qs: 45, tint: 'bg-amber-50 text-amber-700 ring-amber-100' },
  { name: 'Botany', icon: Leaf, qs: 45, tint: 'bg-emerald-50 text-emerald-700 ring-emerald-100' },
  { name: 'Zoology', icon: Microscope, qs: 45, tint: 'bg-rose-50 text-rose-700 ring-rose-100' },
];

const VITALS = [
  { label: 'Questions', value: '180' },
  { label: 'Max marks', value: '720' },
  { label: 'Duration', value: '3 hrs' },
  { label: 'Marking', value: '+4 / −1' },
];

/** Animated ECG trace (decorative). */
function EcgLine({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 600 80" preserveAspectRatio="none" aria-hidden className={className} fill="none">
      <path
        className="tb-ecg"
        d="M0 40 H120 L135 40 L145 18 L155 62 L165 8 L178 70 L188 40 H300 L315 40 L325 22 L335 58 L345 12 L358 66 L368 40 H600"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** DNA double helix line art (decorative). */
function Helix({ className }: { className?: string }) {
  const rungs = Array.from({ length: 14 }, (_, i) => i);
  return (
    <svg viewBox="0 0 80 280" aria-hidden className={className} fill="none" stroke="currentColor">
      <path d="M10 0 C70 35, 70 35, 10 70 S-50 105, 10 140 S70 175, 10 210 S-50 245, 10 280" strokeWidth="2" transform="translate(30 0)" />
      <path d="M70 0 C10 35, 10 35, 70 70 S130 105, 70 140 S10 175, 70 210 S130 245, 70 280" strokeWidth="2" transform="translate(-30 0)" />
      {rungs.map((i) => (
        <line key={i} x1="18" x2="62" y1={10 + i * 20} y2={10 + i * 20} strokeWidth="1" strokeDasharray="2 3" />
      ))}
    </svg>
  );
}

export const NEETHero: React.FC<NEETHeroProps> = ({ onJump }) => {
  return (
    <section className="relative overflow-hidden border-b border-teal-100 bg-gradient-to-b from-teal-50/80 via-white to-white">
      <div aria-hidden className="tb-plus-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_75%_65%_at_30%_10%,#000_55%,transparent_100%)]" />
      <div aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-400 via-cyan-400 to-emerald-400" />
      <Helix className="tb-float pointer-events-none absolute right-6 top-10 hidden h-72 w-20 text-teal-500/20 lg:block" />
      <div aria-hidden className="tb-drift pointer-events-none absolute -right-24 top-24 h-72 w-72 rounded-full bg-cyan-200/40 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-7 sm:px-6 sm:pt-9 lg:px-8 lg:pb-14 lg:pt-12">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-teal-800">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <Link href="/exams" className="hover:text-teal-800">Exams</Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <span className="font-semibold text-teal-900">NEET UG</span>
        </nav>

        <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:mt-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <span className="tb-rise inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-teal-700 shadow-sm ring-1 ring-teal-100">
              <HeartPulse className="h-3.5 w-3.5 text-rose-500" />
              Medical entrance · MBBS, BDS, AYUSH
            </span>

            <h1
              className="tb-rise mt-4 font-display text-[2.15rem] font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl"
              style={{ '--d': '60ms' } as React.CSSProperties}
            >
              NEET UG{' '}
              <span className="bg-gradient-to-r from-teal-600 via-cyan-500 to-emerald-500 bg-clip-text text-transparent">2026</span>
            </h1>

            <EcgLine className="tb-rise mt-3 h-10 w-full max-w-md text-rose-500/80" />

            <p
              className="tb-rise mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base"
              style={{ '--d': '120ms' } as React.CSSProperties}
            >
              Everything for the National Eligibility cum Entrance Test in one place — eligibility, the 720-mark pattern,
              NCERT-wise chapters for Physics, Chemistry and Biology, and previous years&apos; cut-offs.
            </p>

            <div className="tb-rise mt-6 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3" style={{ '--d': '180ms' } as React.CSSProperties}>
              <button
                type="button"
                onClick={() => onJump('subject-prep-section')}
                className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-teal-600/25 transition hover:bg-teal-700 sm:col-span-1"
              >
                Explore chapters
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onJump('official-info-section')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-slate-800 ring-1 ring-teal-100 transition hover:ring-teal-300"
              >
                <Stethoscope className="h-4 w-4 text-teal-600" />
                Pattern
              </button>
              <button
                type="button"
                onClick={() => onJump('cutoff-section')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-slate-800 ring-1 ring-teal-100 transition hover:ring-teal-300"
              >
                <Activity className="h-4 w-4 text-rose-500" />
                Cut-offs
              </button>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
              {SUBJECTS.map(({ name, icon: Icon, qs, tint }, i) => (
                <div
                  key={name}
                  className="tb-rise flex items-center gap-2.5 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200/70"
                  style={{ '--d': `${240 + i * 60}ms` } as React.CSSProperties}
                >
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${tint}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900">{name}</p>
                    <p className="text-[11px] text-slate-500">{qs} questions</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <aside className="tb-rise lg:col-span-5" style={{ '--d': '200ms' } as React.CSSProperties}>
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-700 via-teal-800 to-slate-900 p-5 text-white shadow-2xl shadow-teal-900/20 sm:p-6">
              <div aria-hidden className="tb-plus-grid absolute inset-0 opacity-30" />
              <div className="relative flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-200">Exam vitals</p>
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-teal-100">
                  <svg viewBox="0 0 10 10" className="h-2.5 w-2.5" aria-hidden>
                    <circle className="tb-pulse-dot" cx="5" cy="5" r="3" fill="#fb7185" />
                  </svg>
                  Conducted by NTA
                </span>
              </div>
              <dl className="relative mt-4 grid grid-cols-2 gap-2.5">
                {VITALS.map((v) => (
                  <div key={v.label} className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-teal-200">{v.label}</dt>
                    <dd className="mt-1 font-display text-2xl font-extrabold">{v.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="relative mt-4 text-xs leading-relaxed text-teal-100/80">
                Pen-and-paper (OMR) test in 13 languages. All 180 questions are compulsory.
              </p>
              <Link
                href="/live-forms"
                className="relative mt-5 flex items-center justify-between rounded-xl bg-white px-4 py-3 text-sm font-bold text-teal-900 transition hover:bg-teal-50"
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

export default NEETHero;
