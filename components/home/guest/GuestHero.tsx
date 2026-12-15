'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  ArrowRight,
  ShieldCheck,
  MonitorCheck,
  BellRing,
  BadgeIndianRupee,
  Clock,
  Flag,
  CalendarClock,
} from 'lucide-react';
import { Exam, LiveForm } from '@/lib/types';
import { useAuth } from '@/lib/context/AuthContext';
import { calculateFormDeadline } from '@/lib/utils/deadlineHelper';

interface GuestHeroProps {
  exams: Exam[];
  liveForms: LiveForm[];
  onBrowseAllExams: () => void;
}

const POPULAR_EXAMS: { name: string; slug: string }[] = [
  { name: 'SSC CGL', slug: 'ssc-cgl' },
  { name: 'SSC CHSL', slug: 'ssc-chsl' },
  { name: 'RRB NTPC', slug: 'rrb-ntpc' },
  { name: 'IBPS PO', slug: 'ibps-po' },
  { name: 'UPSC CSE', slug: 'upsc' },
  { name: 'NEET UG', slug: 'neet' },
  { name: 'CUET UG', slug: 'cuet' },
];

const TRUST_POINTS = [
  { icon: ShieldCheck, label: 'PYQs checked against official answer keys' },
  { icon: MonitorCheck, label: 'CBT interface like SSC, TCS & IBPS' },
  { icon: BadgeIndianRupee, label: 'Core practice free for everyone' },
];

// Palette states shown in the product preview (mirrors the real CBT legend)
const PREVIEW_PALETTE: ('answered' | 'not-answered' | 'review' | 'current' | 'idle')[] = [
  'answered', 'answered', 'not-answered', 'answered', 'review',
  'answered', 'current', 'idle', 'idle', 'idle',
  'idle', 'idle', 'idle', 'idle', 'idle',
];

const paletteClass: Record<(typeof PREVIEW_PALETTE)[number], string> = {
  answered: 'bg-emerald-500 text-white border-emerald-600',
  'not-answered': 'bg-rose-500 text-white border-rose-600',
  review: 'bg-violet-500 text-white border-violet-600',
  current: 'bg-white text-brand-700 border-brand-500 ring-2 ring-brand-200',
  idle: 'bg-slate-100 text-slate-500 border-slate-200',
};

export function GuestHero({ exams, liveForms, onBrowseAllExams }: GuestHeroProps) {
  const router = useRouter();
  const { openAuthModal } = useAuth();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return exams
      .filter((e) =>
        [e.name, e.short_name, e.short_code, e.slug, e.category?.name]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [query, exams]);

  const nextDeadline = useMemo(() => {
    for (const form of liveForms) {
      const info = calculateFormDeadline(form.application_start_date, form.application_last_date);
      if (info.isOpen) return { form, info };
    }
    return null;
  }, [liveForms]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (suggestions[0]) {
      router.push(`/exams/${suggestions[0].slug}`);
    } else {
      onBrowseAllExams();
    }
  };

  return (
    <section className="relative overflow-hidden bg-white border-b border-slate-200/80">
      {/* Background: soft grid + brand glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_right,#eef2ff_1px,transparent_1px),linear-gradient(to_bottom,#eef2ff_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000_60%,transparent_100%)]"
      />
      <div aria-hidden="true" className="tb-drift absolute -top-40 right-[-10%] h-[520px] w-[520px] rounded-full bg-brand-200/40 blur-3xl" />
      <div aria-hidden="true" className="tb-drift absolute top-40 left-[-12%] h-[360px] w-[360px] rounded-full bg-saffron-100/70 blur-3xl [animation-delay:-9s]" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-10 sm:pt-14 sm:pb-16 lg:pt-20 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* LEFT: Value proposition + exam search */}
          <div data-reveal className="lg:col-span-7 space-y-6 sm:space-y-7">
            <Link
              href="/live-forms"
              className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 pl-1.5 pr-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
            >
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                Live
              </span>
              <span>Track every open government form in one place</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <h1 className="font-display text-[2.1rem] leading-[1.1] sm:text-5xl lg:text-[3.6rem] font-extrabold tracking-tight text-slate-900">
              Your <span className="tb-gradient-text bg-gradient-to-r from-brand-600 via-violet-500 to-brand-600 bg-clip-text text-transparent">sarkari exam</span> preparation,{' '}
              <span className="relative whitespace-nowrap">
                <span className="relative z-10">all in one place</span>
                <span aria-hidden="true" className="absolute inset-x-0 bottom-1 sm:bottom-2 h-3 sm:h-4 bg-saffron-300/70 -z-0 rounded-sm" />
              </span>
            </h1>

            <p className="max-w-xl text-base sm:text-lg leading-relaxed text-slate-600">
              Solve verified shift-wise PYQs, take mock tests in the real CBT interface, and never miss a form deadline.
              Built for SSC, Banking, Railways, UPSC, NEET and CUET aspirants.
            </p>

            {/* Exam search (goal-first entry, like the leading platforms) */}
            <div className="max-w-xl space-y-3">
              <form onSubmit={submitSearch} className="relative" role="search">
                <label htmlFor="hero-exam-search" className="sr-only">
                  Search your exam
                </label>
                <div className="flex items-center gap-2 rounded-2xl border border-slate-300 bg-white p-1.5 pl-4 shadow-lg shadow-slate-900/5 focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100 transition">
                  <Search className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
                  <input
                    id="hero-exam-search"
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setTimeout(() => setFocused(false), 150)}
                    placeholder="Which exam are you preparing for?"
                    autoComplete="off"
                    className="min-w-0 flex-1 bg-transparent py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 sm:px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
                  >
                    <span className="hidden sm:inline">Find exam</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                {focused && suggestions.length > 0 && (
                  <ul className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl">
                    {suggestions.map((exam) => (
                      <li key={exam.id}>
                        <Link
                          href={`/exams/${exam.slug}`}
                          className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-brand-50"
                        >
                          <span className="font-semibold text-slate-800">{exam.name}</span>
                          <span className="text-xs text-slate-400">{exam.category?.name || exam.conducting_body}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </form>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-500 mr-1">Popular:</span>
                {POPULAR_EXAMS.map((exam) => (
                  <Link
                    key={exam.slug}
                    href={`/exams/${exam.slug}`}
                    className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50 transition-colors"
                  >
                    {exam.name}
                  </Link>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  openAuthModal({
                    title: 'Start preparing for free',
                    subtitle: 'Create your account to save progress and get a plan for your exam.',
                  })
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-saffron-500 px-6 py-3.5 text-[15px] font-bold text-slate-950 shadow-md shadow-saffron-500/30 hover:bg-saffron-400 transition-colors"
              >
                Start preparing free
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                href="/pyqs"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-[15px] font-semibold text-slate-800 hover:border-slate-400 hover:bg-slate-50 transition-colors"
              >
                Try a PYQ, no sign-up
              </Link>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              {TRUST_POINTS.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-start gap-2 text-[13px] leading-snug text-slate-600">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* RIGHT: Product preview (what a mock test looks like) */}
          <div data-reveal style={{ '--d': '150ms' } as React.CSSProperties} className="lg:col-span-5 relative hidden md:block" aria-hidden="true">
            <div className="tb-float relative mx-auto max-w-md">
              <div className="rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-brand-900/10 overflow-hidden">
                {/* Test header */}
                <div className="flex items-center justify-between bg-slate-900 px-5 py-3 text-white">
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">Mock test • Tier 1</p>
                    <p className="text-sm font-semibold">SSC CGL Full Length Test</p>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 font-mono text-sm font-semibold">
                    <Clock className="h-4 w-4 text-saffron-300" />
                    42:18
                  </div>
                </div>
                {/* Section tabs */}
                <div className="flex gap-1 border-b border-slate-100 px-4 pt-3 text-[11px] font-semibold">
                  {['Reasoning', 'GK', 'Quant', 'English'].map((s, i) => (
                    <span
                      key={s}
                      className={`rounded-t-lg px-3 py-1.5 ${i === 2 ? 'bg-brand-50 text-brand-700 border-b-2 border-brand-600' : 'text-slate-500'}`}
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-5 gap-4 p-5">
                  {/* Question */}
                  <div className="col-span-3 space-y-3">
                    <p className="text-[11px] font-semibold text-slate-500">Question 7 • +2 / −0.5</p>
                    <p className="text-[13px] font-medium leading-relaxed text-slate-800">
                      A shopkeeper marks an item 40% above cost and gives a 25% discount. What is his profit percent?
                    </p>
                    <div className="space-y-1.5">
                      {['3%', '5%', '8%', '10%'].map((opt, i) => (
                        <div
                          key={opt}
                          className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                            i === 1 ? 'border-brand-500 bg-brand-50 font-semibold text-brand-800' : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          <span
                            className={`h-3.5 w-3.5 rounded-full border-2 ${i === 1 ? 'border-brand-600 bg-brand-600' : 'border-slate-300'}`}
                          />
                          {opt}
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Palette */}
                  <div className="col-span-2 space-y-2">
                    <p className="text-[11px] font-semibold text-slate-500">Question palette</p>
                    <div className="grid grid-cols-5 gap-1">
                      {PREVIEW_PALETTE.map((state, i) => (
                        <span
                          key={i}
                          className={`flex aspect-square items-center justify-center rounded-md border text-[10px] font-bold ${paletteClass[state]}`}
                        >
                          {i + 1}
                        </span>
                      ))}
                    </div>
                    <div className="space-y-1 pt-1 text-[10px] text-slate-500">
                      <p className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-emerald-500" /> Answered</p>
                      <p className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-rose-500" /> Not answered</p>
                      <p className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-violet-500" /> Marked for review</p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-5 py-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <Flag className="h-3.5 w-3.5" /> Mark for review
                  </span>
                  <span className="rounded-lg bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white">Save & next</span>
                </div>
              </div>

              {/* Floating: next deadline (real data when available) */}
              <div className="tb-float-delayed absolute -left-10 -bottom-8 w-64 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-rose-600">
                  <BellRing className="h-3.5 w-3.5" /> Deadline alert
                </div>
                <p className="mt-1.5 text-sm font-semibold text-slate-900 line-clamp-1">
                  {nextDeadline ? nextDeadline.form.title : 'Get alerts before forms close'}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                  <CalendarClock className="h-3.5 w-3.5" />
                  {nextDeadline ? nextDeadline.info.timeRemainingText : 'Central & state recruitments'}
                </p>
              </div>

              {/* Floating: accuracy chip */}
              <div className="tb-float-delayed absolute -right-6 -bottom-14 rounded-2xl [animation-delay:-2.5s] border border-emerald-200 bg-white px-4 py-3 shadow-lg">
                <p className="text-[11px] font-medium text-slate-500">Instant analysis</p>
                <p className="font-display text-lg font-extrabold text-emerald-600">Rank, accuracy & time</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default GuestHero;
