import React from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Layers } from 'lucide-react';

interface SSCCTAProps {
  onJump: (id: string) => void;
}

export const SSCCTA: React.FC<SSCCTAProps> = ({ onJump }) => {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-slate-900 p-6 text-white sm:p-10">
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-brand-500/25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-saffron-400/15 blur-3xl" />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl">
          <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            Not sure which SSC exam fits you?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Start from your qualification: 10th pass can aim for MTS and GD, 12th pass for CHSL and Stenographer, and
            graduates for CGL and CPO. Then follow the syllabus and keep an eye on live forms.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:w-auto lg:min-w-[460px]">
          <button
            type="button"
            onClick={() => onJump('ssc-compare')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-slate-900 transition hover:bg-slate-100"
          >
            <Layers className="h-4 w-4 text-brand-600" />
            Compare
          </button>
          <button
            type="button"
            onClick={() => onJump('ssc-syllabus-section')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-bold text-white ring-1 ring-white/20 transition hover:bg-white/15"
          >
            <BookOpen className="h-4 w-4" />
            Syllabus
          </button>
          <Link
            href="/live-forms"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-saffron-400 px-4 py-3 text-sm font-bold text-slate-900 transition hover:bg-saffron-500"
          >
            Live forms
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default SSCCTA;
