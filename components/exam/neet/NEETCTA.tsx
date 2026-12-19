import React from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Stethoscope } from 'lucide-react';

interface NEETCTAProps {
  onJump: (id: string) => void;
}

export const NEETCTA: React.FC<NEETCTAProps> = ({ onJump }) => {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-700 via-teal-800 to-slate-900 p-6 text-white sm:p-10">
      <div aria-hidden className="tb-plus-grid absolute inset-0 opacity-25" />
      <div aria-hidden className="tb-drift absolute -right-16 -top-16 h-64 w-64 rounded-full bg-cyan-400/25 blur-3xl" />
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-200">Your NEET plan</p>
          <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">NCERT first. Then everything else.</h2>
          <p className="mt-2 text-sm leading-relaxed text-teal-100/85">
            Most NEET questions come straight from NCERT Class 11 and 12. Go chapter by chapter, Biology first — it is half
            the paper.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:min-w-[460px]">
          <button
            type="button"
            onClick={() => onJump('subject-prep-section')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-teal-900 transition hover:bg-teal-50"
          >
            <BookOpen className="h-4 w-4" />
            Chapters
          </button>
          <button
            type="button"
            onClick={() => onJump('official-info-section')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-bold text-white ring-1 ring-white/20 transition hover:bg-white/15"
          >
            <Stethoscope className="h-4 w-4" />
            Pattern
          </button>
          <Link
            href="/live-forms"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-bold text-white ring-1 ring-white/20 transition hover:bg-white/15"
          >
            Live forms
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default NEETCTA;
