'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, BarChart3, Clock, Flag, MonitorCheck, ShieldCheck, Timer } from 'lucide-react';
import { MockTest } from '@/lib/types';

interface MemberSpotlightProps {
  examLabel: string;
  examSlug: string;
  hasTarget: boolean;
  /** The first mock test for the user's exam, when one is published. */
  featuredMock: MockTest | null;
  mockCount: number;
}

const PALETTE = ['a', 'a', 'n', 'a', 'r', 'a', 'a', 'n', 'v', 'a', 'a', 'r', 'n', 'n', 'n'] as const;
const paletteClass: Record<(typeof PALETTE)[number], string> = {
  a: 'bg-emerald-500 text-white border-emerald-500',
  r: 'bg-rose-500 text-white border-rose-500',
  v: 'bg-violet-500 text-white border-violet-500',
  n: 'bg-white text-slate-400 border-slate-200',
};

/** Exam-day practice banner for signed-in users (replaces the CMS carousel here). */
export function MemberSpotlight({ examLabel, examSlug, hasTarget, featuredMock, mockCount }: MemberSpotlightProps) {
  const hasMock = !!featuredMock;
  const title = hasMock ? featuredMock!.title : hasTarget ? `${examLabel} mock tests` : 'Full-length mock tests';
  const ctaHref = hasMock ? `/mock-tests/${featuredMock!.id}` : hasTarget && examSlug ? `/mock-tests?exam=${examSlug}` : '/mock-tests';

  const facts = [
    { icon: Timer, label: 'Duration', value: hasMock ? `${featuredMock!.duration_minutes} min` : 'Real timing' },
    { icon: BarChart3, label: 'Marks', value: hasMock ? `${featuredMock!.total_marks}` : 'Official pattern' },
    {
      icon: Flag,
      label: 'Negative',
      value: hasMock && featuredMock!.default_negative_marks ? `−${featuredMock!.default_negative_marks}` : hasMock ? 'None' : 'As per exam',
    },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-labelledby="spotlight-heading">
      <div
        data-reveal
        className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-brand-50/60 to-violet-50 p-6 sm:p-10"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_right,#e0e7ff_1px,transparent_1px),linear-gradient(to_bottom,#e0e7ff_1px,transparent_1px)] bg-[size:36px_36px] opacity-60 [mask-image:radial-gradient(ellipse_60%_80%_at_100%_50%,#000,transparent)]"
        />
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-100">
              <MonitorCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Exam-day practice{hasTarget ? ` · ${examLabel}` : ''}
            </span>
            <h2 id="spotlight-heading" className="mt-4 font-display text-2xl sm:text-[2.1rem] leading-tight font-extrabold tracking-tight text-slate-900">
              {title}
            </h2>
            <p className="mt-2 max-w-xl text-sm sm:text-base leading-relaxed text-slate-600">
              Sit a full paper in the same CBT interface you will see in the exam hall, with section timers, a question
              palette and negative marking. Get your score, accuracy and rank the moment you submit.
            </p>

            <dl className="mt-6 grid grid-cols-3 max-w-md divide-x divide-slate-200 rounded-2xl bg-white/80 ring-1 ring-slate-200">
              {facts.map(({ icon: Icon, label, value }) => (
                <div key={label} className="px-4 py-3">
                  <dt className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {label}
                  </dt>
                  <dd className="mt-0.5 font-display text-base font-bold text-slate-900">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <Link
                href={ctaHref}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-brand-600/25 hover:bg-brand-700 transition-colors"
              >
                {hasMock ? 'Start this mock' : 'Browse mock tests'} <ArrowRight className="h-4 w-4" />
              </Link>
              {mockCount > 1 && (
                <Link
                  href={hasTarget && examSlug ? `/mock-tests?exam=${examSlug}` : '/mock-tests'}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
                >
                  All {mockCount} mock tests
                </Link>
              )}
            </div>
          </div>

          {/* Compact CBT preview */}
          <div className="lg:col-span-5 hidden md:block" aria-hidden="true">
            <div className="mx-auto max-w-sm rounded-2xl border border-slate-200 bg-white shadow-xl shadow-brand-900/10 overflow-hidden">
              <div className="flex items-center justify-between bg-slate-900 px-4 py-2.5 text-white">
                <p className="text-xs font-semibold truncate">{hasMock ? featuredMock!.title : `${examLabel} · Full mock`}</p>
                <span className="flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 font-mono text-xs font-semibold">
                  <Clock className="h-3.5 w-3.5 text-saffron-300" /> 38:42
                </span>
              </div>
              <div className="grid grid-cols-5 gap-3 p-4">
                <div className="col-span-3 space-y-2">
                  <div className="h-2.5 w-24 rounded bg-slate-200" />
                  <div className="h-2.5 w-full rounded bg-slate-100" />
                  <div className="h-2.5 w-5/6 rounded bg-slate-100" />
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 ${i === 2 ? 'border-brand-500 bg-brand-50' : 'border-slate-200'}`}
                    >
                      <span className={`h-3 w-3 rounded-full border-2 ${i === 2 ? 'border-brand-600 bg-brand-600' : 'border-slate-300'}`} />
                      <span className={`h-2 rounded ${i === 2 ? 'w-16 bg-brand-200' : 'w-12 bg-slate-100'}`} />
                    </div>
                  ))}
                </div>
                <div className="col-span-2">
                  <div className="grid grid-cols-5 gap-1">
                    {PALETTE.map((state, i) => (
                      <span key={i} className={`flex aspect-square items-center justify-center rounded border text-[9px] font-bold ${paletteClass[state]}`}>
                        {i + 1}
                      </span>
                    ))}
                  </div>
                  <p className="mt-3 flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                    <ShieldCheck className="h-3 w-3" /> Auto-saved
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default MemberSpotlight;
