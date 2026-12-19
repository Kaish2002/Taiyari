import React from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Landmark, Scale, Sparkles, Stethoscope } from 'lucide-react';
import type { Exam } from '@/lib/types';

interface ExamHubsLandingProps {
  /** Launched exams from the database (SSC sub-exams etc.). */
  exams: Exam[];
}

const HUBS = [
  {
    key: 'ssc',
    href: '/exams/ssc',
    icon: Landmark,
    eyebrow: 'Staff Selection Commission',
    title: 'SSC Exams',
    body: 'CGL, CHSL, MTS, GD, CPO, JE, Stenographer, JHT and Selection Posts — patterns, syllabus, cut-offs and posts.',
    facts: ['9 exams', '10th / 12th / Graduate', 'CBT'],
    card: 'from-indigo-950 via-indigo-900 to-slate-900',
    glow: 'bg-orange-400/30',
    chip: 'bg-white/10 text-indigo-100 ring-white/15',
    accent: 'text-orange-300',
    stripe: 'from-orange-400 via-white to-emerald-500',
  },
  {
    key: 'upsc',
    href: '/exams/upsc',
    icon: Scale,
    eyebrow: 'Union Public Service Commission',
    title: 'UPSC Civil Services',
    body: 'IAS, IPS, IFS — Prelims, Mains and Interview with the full GS syllabus, optional subjects and cut-off trends.',
    facts: ['3 stages', 'Graduate', 'Prelims · Mains'],
    card: 'from-maroon-950 via-maroon-900 to-stone-900',
    glow: 'bg-amber-400/30',
    chip: 'bg-white/10 text-amber-100 ring-white/15',
    accent: 'text-amber-300',
    stripe: 'from-amber-300 via-amber-500 to-amber-300',
  },
  {
    key: 'neet',
    href: '/exams/neet',
    icon: Stethoscope,
    eyebrow: 'National Eligibility cum Entrance Test',
    title: 'NEET UG',
    body: 'MBBS, BDS and AYUSH admissions — Physics, Chemistry and Biology syllabus, 720-mark pattern and cut-offs.',
    facts: ['180 Qs · 720 marks', '12th PCB', 'Pen & paper'],
    card: 'from-teal-950 via-teal-900 to-slate-900',
    glow: 'bg-cyan-400/30',
    chip: 'bg-white/10 text-teal-100 ring-white/15',
    accent: 'text-cyan-300',
    stripe: 'from-teal-300 via-cyan-400 to-emerald-300',
  },
] as const;

export function ExamHubsLanding({ exams }: ExamHubsLandingProps) {
  const sscExams = exams.filter((e) => /^ssc-/.test(e.slug));

  return (
    <div className="bg-slate-50/60 pb-24">
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#eef2ff_1px,transparent_1px),linear-gradient(to_bottom,#eef2ff_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_80%_70%_at_50%_0%,#000_60%,transparent_100%)]"
        />
        <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-6 lg:px-8 lg:pb-14 lg:pt-12">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 ring-1 ring-brand-100">
            <Sparkles className="h-3.5 w-3.5" /> Exam hubs
          </span>
          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Pick your exam
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            We are building deep, exam-specific preparation one exam at a time. SSC, UPSC and NEET are live — more exams
            are on the way.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-10 px-4 pt-8 sm:px-6 lg:px-8 lg:pt-12">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {HUBS.map((hub, i) => {
            const Icon = hub.icon;
            return (
              <Link
                key={hub.key}
                href={hub.href}
                data-reveal
                style={{ transitionDelay: `${i * 80}ms` }}
                className={`tb-shine group relative flex min-h-[300px] flex-col overflow-hidden rounded-3xl bg-gradient-to-br ${hub.card} p-6 text-white shadow-xl shadow-slate-900/10 transition hover:-translate-y-1 hover:shadow-2xl`}
              >
                <span aria-hidden className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${hub.stripe}`} />
                <span aria-hidden className={`tb-drift pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full ${hub.glow} blur-3xl`} />
                <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                  <Icon className={`h-6 w-6 ${hub.accent}`} strokeWidth={1.75} />
                </span>
                <p className={`relative mt-5 text-[11px] font-bold uppercase tracking-wider ${hub.accent}`}>{hub.eyebrow}</p>
                <h2 className="relative mt-1 font-display text-2xl font-extrabold tracking-tight">{hub.title}</h2>
                <p className="relative mt-2 text-sm leading-relaxed text-white/75">{hub.body}</p>
                <div className="relative mt-4 flex flex-wrap gap-1.5">
                  {hub.facts.map((f) => (
                    <span key={f} className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${hub.chip}`}>
                      {f}
                    </span>
                  ))}
                </div>
                <span className="relative mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-bold">
                  Open hub
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            );
          })}
        </div>

        {sscExams.length > 0 && (
          <section data-reveal className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:p-6">
            <h2 className="font-display text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">SSC exam pages</h2>
            <p className="mt-1 text-sm text-slate-600">Jump straight to an individual SSC exam.</p>
            <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {sscExams.map((exam) => (
                <li key={exam.id}>
                  <Link
                    href={`/exams/${exam.slug}`}
                    className="group flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-3 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 transition hover:bg-indigo-50 hover:text-indigo-800 hover:ring-indigo-200"
                  >
                    <span className="min-w-0 truncate">{exam.name}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-indigo-600" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="text-center text-xs text-slate-500">
          Preparing for something else? Banking, Railways, Defence, CUET and more will be added one by one.
        </p>
      </div>
    </div>
  );
}

export default ExamHubsLanding;
