import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { ExamTheme } from './examThemes';

export interface ComingSoonItem {
  icon: React.ElementType;
  title: string;
  body: string;
}

interface ExamComingSoonStripProps {
  theme: ExamTheme;
  title: string;
  description: string;
  items: ComingSoonItem[];
}

/** One compact, honest notice for practice features that are still being prepared. */
export const ExamComingSoonStrip: React.FC<ExamComingSoonStripProps> = ({ theme, title, description, items }) => {
  return (
    <section className={`rounded-2xl p-4 ring-1 sm:p-6 ${theme.stripBg} ${theme.stripRing}`}>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-md">
          <span className={`inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ring-1 ${theme.stripBadge}`}>
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
            </span>
            Coming soon
          </span>
          <h2 className="mt-2 font-display text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">{title}</h2>
          <p className="mt-1 text-sm text-slate-600">{description}</p>
        </div>

        <div className={`grid flex-1 grid-cols-1 gap-3 lg:max-w-2xl ${items.length > 2 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
          {items.map(({ icon: Icon, title: itemTitle, body }) => (
            <div key={itemTitle} className="flex gap-3 rounded-xl bg-white/80 p-3.5 ring-1 ring-slate-200/80">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${theme.stripIcon}`}>
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">{itemTitle}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-200/70 pt-4 text-xs">
        <span className="text-slate-500">Meanwhile:</span>
        <Link href="/live-forms" className={`inline-flex items-center gap-1 font-semibold ${theme.stripLink}`}>
          Live application forms <ArrowRight className="h-3 w-3" />
        </Link>
        <Link href="/results" className={`inline-flex items-center gap-1 font-semibold ${theme.stripLink}`}>
          Latest results <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </section>
  );
};

export default ExamComingSoonStrip;
