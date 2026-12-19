import React from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpenText, ScrollText } from 'lucide-react';

interface UPSCCTAProps {
  onJump: (id: string) => void;
}

export const UPSCCTA: React.FC<UPSCCTAProps> = ({ onJump }) => {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-maroon-900 via-maroon-950 to-stone-950 p-6 text-amber-50 sm:p-10">
      <div aria-hidden className="tb-paper absolute inset-0 opacity-40" />
      <div aria-hidden className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300">Begin with the basics</p>
          <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">Read the syllabus before the books.</h2>
          <p className="mt-2 text-sm leading-relaxed text-amber-100/80">
            Toppers start by knowing exactly what is asked. Go through the GS syllabus paper by paper, then look at how
            the cut-offs have moved over the years.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:min-w-[460px]">
          <button
            type="button"
            onClick={() => onJump('syllabus-section')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-maroon-950 transition hover:bg-amber-300"
          >
            <BookOpenText className="h-4 w-4" />
            Syllabus
          </button>
          <button
            type="button"
            onClick={() => onJump('cutoffs-section')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-bold text-white ring-1 ring-white/20 transition hover:bg-white/15"
          >
            <ScrollText className="h-4 w-4" />
            Cut-offs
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

export default UPSCCTA;
