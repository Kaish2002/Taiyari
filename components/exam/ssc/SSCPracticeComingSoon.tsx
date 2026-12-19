import React from 'react';
import Link from 'next/link';
import { ArrowRight, FileText, Timer } from 'lucide-react';

/** One compact, honest notice for SSC PYQs and mock tests while they are being prepared. */
export const SSCPracticeComingSoon: React.FC = () => {
  const items = [
    {
      icon: FileText,
      title: 'Shift-wise PYQs',
      body: 'CGL, CHSL, MTS, GD, CPO and JE papers with answer keys and solutions.',
    },
    {
      icon: Timer,
      title: 'CBT mock tests',
      body: 'Full-length tests with the real timer, sections and negative marking.',
    },
  ];

  return (
    <section className="rounded-2xl bg-gradient-to-br from-brand-50 via-white to-saffron-50 p-4 ring-1 ring-brand-100 sm:p-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-md">
          <span className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-brand-700 ring-1 ring-brand-100">
            Coming soon
          </span>
          <h2 className="mt-2 font-display text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
            SSC practice is being prepared
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Every question is checked against the official answer key before it goes live.
          </p>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-2xl">
          {items.map(({ icon: Icon, title, body }) => (
            <div key={title} className="flex gap-3 rounded-xl bg-white/80 p-3.5 ring-1 ring-slate-200">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">{title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-brand-100/70 pt-4 text-xs">
        <span className="text-slate-500">Meanwhile:</span>
        <Link href="/live-forms" className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:text-brand-800">
          Live application forms <ArrowRight className="h-3 w-3" />
        </Link>
        <Link href="/results" className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:text-brand-800">
          Latest results <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </section>
  );
};

export default SSCPracticeComingSoon;
