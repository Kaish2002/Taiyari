'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  FileText,
  MonitorCheck,
  BellRing,
  Target,
  Newspaper,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
} from 'lucide-react';

interface FeatureShowcaseProps {
  onPractice: (intent: 'practice' | 'pyqs' | 'mocks') => void;
}

/**
 * Three "pillar" cards with a small product visual each (the Testbook / Unacademy pattern),
 * then a slim row of secondary shortcuts. Short copy, no status badges.
 */
export function FeatureShowcase({ onPractice }: FeatureShowcaseProps) {
  const shortcuts = [
    { label: 'Topic-wise practice', icon: Target, tint: 'text-teal-600 bg-teal-50', onClick: () => onPractice('practice') },
    { label: 'Daily current affairs', icon: Newspaper, tint: 'text-sky-600 bg-sky-50', href: '/current-affairs' },
    { label: 'Notes & PDFs', icon: BookOpen, tint: 'text-violet-600 bg-violet-50', href: '/study-material' },
    { label: 'Age calculator', icon: Calculator, tint: 'text-amber-600 bg-amber-50', href: '/age-calculator' },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-labelledby="features-heading">
      <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
        <h2 id="features-heading" className="font-display text-2xl sm:text-[2.1rem] font-extrabold tracking-tight text-slate-900">
          Practise the way the exam is set
        </h2>
        <p className="mt-2 text-sm sm:text-base text-slate-500">Real questions, the real interface, and every deadline in front of you.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        {/* PYQs */}
        <button
          type="button"
          onClick={() => onPractice('pyqs')}
          className="group flex flex-col overflow-hidden rounded-3xl bg-indigo-50 text-left ring-1 ring-indigo-100 transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-900/10"
        >
          <div className="p-6 pb-0">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30">
              <FileText className="h-6 w-6" strokeWidth={1.75} />
            </span>
            <h3 className="mt-5 font-display text-xl font-bold text-slate-900">Shift-wise PYQs</h3>
            <p className="mt-1 text-sm text-slate-600">Checked against the final answer key, with full solutions.</p>
          </div>
          <div className="mt-6 flex-1 px-6">
            <div className="rounded-t-2xl bg-white p-4 shadow-sm ring-1 ring-indigo-100">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-indigo-700">SSC CGL • Polity</span>
                <span className="inline-flex items-center gap-1 text-emerald-600"><CheckCircle2 className="h-3.5 w-3.5" /> Verified</span>
              </div>
              <p className="mt-3 text-[13px] font-medium text-slate-700">Which article of the Constitution deals with the Finance Commission?</p>
              <div className="mt-3 grid grid-cols-2 gap-1.5 text-xs">
                {['Art. 270', 'Art. 280', 'Art. 300', 'Art. 324'].map((o, i) => (
                  <span key={o} className={`rounded-lg px-2.5 py-1.5 ring-1 ${i === 1 ? 'bg-emerald-50 text-emerald-700 ring-emerald-200 font-semibold' : 'text-slate-500 ring-slate-200'}`}>
                    {o}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <span className="flex items-center justify-between bg-white px-6 py-4 text-sm font-semibold text-indigo-700 border-t border-indigo-100">
            Solve PYQs <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </button>

        {/* Mock tests */}
        <button
          type="button"
          onClick={() => onPractice('mocks')}
          className="group flex flex-col overflow-hidden rounded-3xl bg-amber-50 text-left ring-1 ring-amber-100 transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-amber-900/10"
        >
          <div className="p-6 pb-0">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg shadow-amber-500/30">
              <MonitorCheck className="h-6 w-6" strokeWidth={1.75} />
            </span>
            <h3 className="mt-5 font-display text-xl font-bold text-slate-900">Real CBT mock tests</h3>
            <p className="mt-1 text-sm text-slate-600">Section timers, palette and negative marking. Rank and accuracy after.</p>
          </div>
          <div className="mt-6 flex-1 px-6">
            <div className="rounded-t-2xl bg-white p-4 shadow-sm ring-1 ring-amber-100">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500">Your result</span>
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                  <Clock className="h-3 w-3 text-amber-300" /> 60:00
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[
                  { k: 'Score', v: '142.5' },
                  { k: 'Accuracy', v: '86%' },
                  { k: 'Percentile', v: '94.2' },
                ].map((s) => (
                  <div key={s.k} className="rounded-xl bg-amber-50/70 py-2">
                    <p className="font-display text-base font-extrabold text-slate-900">{s.v}</p>
                    <p className="text-[10px] font-medium text-slate-500">{s.k}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3 space-y-1.5">
                {[
                  { s: 'Quant', w: '82%' },
                  { s: 'Reasoning', w: '91%' },
                ].map((r) => (
                  <div key={r.s} className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="w-16">{r.s}</span>
                    <span className="h-1.5 flex-1 rounded-full bg-slate-100">
                      <span className="block h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500" style={{ width: r.w }} />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <span className="flex items-center justify-between bg-white px-6 py-4 text-sm font-semibold text-amber-700 border-t border-amber-100">
            Take a mock <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </button>

        {/* Live forms */}
        <Link
          href="/live-forms"
          className="group flex flex-col overflow-hidden rounded-3xl bg-rose-50 ring-1 ring-rose-100 transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-rose-900/10"
        >
          <div className="p-6 pb-0">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-lg shadow-rose-500/30">
              <BellRing className="h-6 w-6" strokeWidth={1.75} />
            </span>
            <h3 className="mt-5 font-display text-xl font-bold text-slate-900">Live forms tracker</h3>
            <p className="mt-1 text-sm text-slate-600">Every open recruitment with eligibility and the official link.</p>
          </div>
          <div className="mt-6 flex-1 px-6">
            <div className="rounded-t-2xl bg-white p-4 shadow-sm ring-1 ring-rose-100 space-y-2.5">
              {[
                { t: 'Eligibility checked', d: 'Age 18–32 • Graduate' },
                { t: 'Application fee', d: '₹100 • Free for SC/ST/Women' },
                { t: 'Reminder set', d: '3 days before last date' },
              ].map((r) => (
                <div key={r.t} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                  <div>
                    <p className="text-[13px] font-semibold text-slate-800">{r.t}</p>
                    <p className="text-[11px] text-slate-500">{r.d}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <span className="flex items-center justify-between bg-white px-6 py-4 text-sm font-semibold text-rose-700 border-t border-rose-100">
            See open forms <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </Link>
      </div>

      {/* Secondary shortcuts */}
      <div className="mt-4 sm:mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
        {shortcuts.map((s) => {
          const Icon = s.icon;
          const inner = (
            <>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${s.tint}`}>
                <Icon className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <span className="flex-1 text-sm font-semibold text-slate-800">{s.label}</span>
              <ArrowRight className="hidden sm:block h-4 w-4 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-slate-600" />
            </>
          );
          const cls = 'group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left hover:border-slate-300 hover:shadow-md transition-all';
          return s.href ? (
            <Link key={s.label} href={s.href} className={cls}>{inner}</Link>
          ) : (
            <button key={s.label} type="button" onClick={s.onClick} className={cls}>{inner}</button>
          );
        })}
      </div>
    </section>
  );
}

export default FeatureShowcase;
