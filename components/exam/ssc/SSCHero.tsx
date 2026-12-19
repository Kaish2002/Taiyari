'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Building2,
  ChevronRight,
  ClipboardList,
  FileBarChart,
  GraduationCap,
  Monitor,
  Trophy,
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
  { exam: 'SSC CGL', level: 'Graduate', detail: 'Tier-I 200 marks · Tier-II 390 marks' },
  { exam: 'SSC CHSL', level: '12th pass', detail: 'Tier-I 200 marks · Tier-II 360 marks' },
  { exam: 'SSC MTS', level: '10th pass', detail: 'Session-I qualifying · Session-II 150 marks' },
  { exam: 'SSC GD', level: '10th pass', detail: '80 Qs · 160 marks · PET/PST' },
];

export const SSCHero: React.FC<SSCHeroProps> = ({ onJump }) => {
  return (
    <section className="relative overflow-hidden border-b border-slate-200 bg-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#eef2ff_1px,transparent_1px),linear-gradient(to_bottom,#eef2ff_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_80%_70%_at_50%_0%,#000_60%,transparent_100%)]"
      />
      <div aria-hidden className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-brand-100/60 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pb-14 lg:pt-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-slate-900">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <Link href="/exams" className="hover:text-slate-900">Exams</Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="font-semibold text-slate-900">SSC</span>
        </nav>

        <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:mt-8 lg:grid-cols-12 lg:gap-12">
          {/* Left: title & actions */}
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 ring-1 ring-brand-100">
              <BadgeCheck className="h-3.5 w-3.5" />
              Central Government recruitment
            </span>

            <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
              SSC Exams <span className="tb-gradient-text">2026</span>
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              One place for every Staff Selection Commission exam — CGL, CHSL, MTS, GD, CPO, JE, Stenographer,
              JHT and Selection Posts. Compare patterns, read the syllabus, check past cut-offs and pick the right exam
              for your qualification.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
              <button
                type="button"
                onClick={() => onJump('ssc-exams')}
                className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-brand-600/20 transition hover:bg-brand-700 sm:col-span-1"
              >
                Choose your exam
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onJump('ssc-syllabus-section')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-slate-800 ring-1 ring-slate-200 transition hover:ring-slate-300"
              >
                <BookOpen className="h-4 w-4 text-brand-600" />
                Syllabus
              </button>
              <button
                type="button"
                onClick={() => onJump('ssc-cutoffs-section')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-slate-800 ring-1 ring-slate-200 transition hover:ring-slate-300"
              >
                <FileBarChart className="h-4 w-4 text-brand-600" />
                Cut-offs
              </button>
            </div>

            <dl className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {QUICK_FACTS.map(({ icon: Icon, label, value }) => (
                <div key={label} className="rounded-2xl bg-white/80 p-3 ring-1 ring-slate-200 backdrop-blur">
                  <Icon className="h-4 w-4 text-brand-600" />
                  <dt className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
                  <dd className="mt-0.5 text-xs font-bold leading-snug text-slate-900 sm:text-sm">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Right: at-a-glance card */}
          <aside className="lg:col-span-5">
            <div className="rounded-3xl bg-white p-5 shadow-xl shadow-slate-200/60 ring-1 ring-slate-200 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-base font-extrabold tracking-tight text-slate-900">
                  Most popular SSC exams
                </h2>
                <Trophy className="h-5 w-5 text-saffron-500" />
              </div>
              <ul className="mt-4 divide-y divide-slate-100">
                {AT_A_GLANCE.map((row) => (
                  <li key={row.exam} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">{row.exam}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{row.detail}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                      {row.level}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <Link
                  href="/live-forms"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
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
