'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Building2,
  ChevronRight,
  ClipboardList,
  FileBarChart,
  GraduationCap,
  Monitor,
} from 'lucide-react';

interface SSCHeroProps {
  onJump: (sectionId: string) => void;
}

const QUICK_FACTS = [
  { icon: Building2, label: 'Conducted by', value: 'Staff Selection Commission' },
  { icon: Monitor, label: 'Exam mode', value: 'Computer-based (CBT)' },
  { icon: GraduationCap, label: 'Eligibility', value: '10th, 12th or Graduate' },
  { icon: ClipboardList, label: 'Major exams', value: '9 recruitment exams' },
];

const AT_A_GLANCE = [
  { exam: 'SSC CGL', level: 'Graduate', detail: 'Tier-I 200 marks · Tier-II 390 marks', dot: 'bg-orange-400' },
  { exam: 'SSC CHSL', level: '12th pass', detail: 'Tier-I 200 marks · Tier-II 360 marks', dot: 'bg-indigo-300' },
  { exam: 'SSC MTS', level: '10th pass', detail: 'Session-I qualifying · Session-II 150 marks', dot: 'bg-emerald-400' },
  { exam: 'SSC GD', level: '10th pass', detail: '80 Qs · 160 marks · PET/PST', dot: 'bg-sky-300' },
];

/** A 24-spoke wheel drawn as line art (decorative). */
function Wheel({ className }: { className?: string }) {
  const spokes = Array.from({ length: 24 }, (_, i) => (i * 360) / 24);
  return (
    <svg viewBox="0 0 200 200" aria-hidden className={className} fill="none" stroke="currentColor">
      <circle cx="100" cy="100" r="92" strokeWidth="2" />
      <circle cx="100" cy="100" r="78" strokeWidth="1" strokeDasharray="2 6" />
      <circle cx="100" cy="100" r="12" strokeWidth="2" />
      {spokes.map((deg) => (
        <line
          key={deg}
          x1="100"
          y1="100"
          x2={100 + 88 * Math.cos((deg * Math.PI) / 180)}
          y2={100 + 88 * Math.sin((deg * Math.PI) / 180)}
          strokeWidth="1.2"
        />
      ))}
    </svg>
  );
}

export const SSCHero: React.FC<SSCHeroProps> = ({ onJump }) => {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-indigo-950 via-[#1b1a4a] to-slate-950 text-white">
      {/* Tricolour edge */}
      <div aria-hidden className="absolute inset-x-0 top-0 flex h-1">
        <span className="flex-1 bg-orange-500" />
        <span className="flex-1 bg-white" />
        <span className="flex-1 bg-emerald-600" />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(129,140,248,0.18)_1px,transparent_1px)] [background-size:26px_26px] [mask-image:linear-gradient(to_bottom,#000,transparent_85%)]" />
      <Wheel className="tb-spin-slow pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] text-indigo-300/10 sm:-right-16 lg:right-[8%] lg:top-1/2 lg:-translate-y-1/2 lg:h-[520px] lg:w-[520px]" />
      <div aria-hidden className="tb-drift pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-orange-500/15 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-7 sm:px-6 sm:pt-9 lg:px-8 lg:pb-14 lg:pt-12">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-indigo-200/70">
          <Link href="/" className="hover:text-white">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <Link href="/exams" className="hover:text-white">Exams</Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <span className="font-semibold text-white">SSC</span>
        </nav>

        <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:mt-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <span className="tb-rise inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-orange-200 ring-1 ring-white/15 backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-400" />
              Central Government recruitment
            </span>

            <h1 className="tb-rise mt-4 font-display text-[2.1rem] font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl" style={{ '--d': '60ms' } as React.CSSProperties}>
              SSC Exams{' '}
              <span className="bg-gradient-to-r from-orange-300 via-amber-200 to-emerald-300 bg-clip-text text-transparent">2026</span>
            </h1>

            <p className="tb-rise mt-4 max-w-xl text-sm leading-relaxed text-indigo-100/80 sm:text-base" style={{ '--d': '120ms' } as React.CSSProperties}>
              Every Staff Selection Commission exam in one place — CGL, CHSL, MTS, GD, CPO, JE, Stenographer, JHT and
              Selection Posts. Compare patterns, read the syllabus, check past cut-offs and pick the right exam for your
              qualification.
            </p>

            <div className="tb-rise mt-6 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3" style={{ '--d': '180ms' } as React.CSSProperties}>
              <button
                type="button"
                onClick={() => onJump('ssc-exams')}
                className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-orange-500/25 transition hover:brightness-105 sm:col-span-1"
              >
                Choose your exam
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onJump('ssc-syllabus-section')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-bold text-white ring-1 ring-white/20 transition hover:bg-white/15"
              >
                <BookOpen className="h-4 w-4 text-orange-300" />
                Syllabus
              </button>
              <button
                type="button"
                onClick={() => onJump('ssc-cutoffs-section')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-bold text-white ring-1 ring-white/20 transition hover:bg-white/15"
              >
                <FileBarChart className="h-4 w-4 text-emerald-300" />
                Cut-offs
              </button>
            </div>

            <dl className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
              {QUICK_FACTS.map(({ icon: Icon, label, value }, i) => (
                <div
                  key={label}
                  className="tb-rise rounded-2xl bg-white/[0.06] p-3 ring-1 ring-white/10 backdrop-blur"
                  style={{ '--d': `${240 + i * 60}ms` } as React.CSSProperties}
                >
                  <Icon className="h-4 w-4 text-orange-300" />
                  <dt className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-indigo-200/70">{label}</dt>
                  <dd className="mt-0.5 text-xs font-bold leading-snug text-white sm:text-sm">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <aside className="tb-rise lg:col-span-5" style={{ '--d': '200ms' } as React.CSSProperties}>
            <div className="rounded-3xl bg-white p-5 text-slate-900 shadow-2xl shadow-black/30 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-base font-extrabold tracking-tight">Most popular SSC exams</h2>
                <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-orange-700 ring-1 ring-orange-200">
                  2026 cycle
                </span>
              </div>
              <ul className="mt-4 divide-y divide-slate-100">
                {AT_A_GLANCE.map((row) => (
                  <li key={row.exam} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="flex min-w-0 gap-3">
                      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${row.dot}`} />
                      <div className="min-w-0">
                        <p className="text-sm font-bold">{row.exam}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{row.detail}</p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-800">
                      {row.level}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <Link
                  href="/live-forms"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-950 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-900"
                >
                  Live forms
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => onJump('ssc-compare')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-800 ring-1 ring-slate-200 transition hover:bg-slate-100"
                >
                  Compare exams
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};

export default SSCHero;
