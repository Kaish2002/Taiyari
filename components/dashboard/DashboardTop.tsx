'use client';

import Link from 'next/link';
import { BookOpen, Clock, FileCheck, FileText, Flame, Pencil } from 'lucide-react';

const SHORTCUTS = [
  { href: '/pyqs/practice', label: 'Practice', icon: BookOpen, tone: 'text-brand-600' },
  { href: '/pyqs', label: 'Past papers', icon: FileText, tone: 'text-emerald-700' },
  { href: '/mock-tests', label: 'Mock tests', icon: Clock, tone: 'text-saffron-700' },
  { href: '/live-forms', label: 'Live forms', icon: FileCheck, tone: 'text-rose-600' },
];

interface DashboardTopProps {
  greeting: string;
  firstName: string;
  /** The exams of the student, and the same in short for a phone. */
  exams: string;
  examsShort: string;
  stage?: string;
  streak: number;
  onEdit: () => void;
}

/** The first thing after signing in: a ticket with the streak on its stub, and the four main ways to go on. */
export function DashboardTop({ greeting, firstName, exams, examsShort, stage, streak, onEdit }: DashboardTopProps) {
  return (
    <section className="relative bg-brand-950 pb-6 pt-4 sm:pb-9 sm:pt-7">
      <div className="mx-auto max-w-7xl space-y-3 px-4 sm:px-6 lg:flex lg:items-stretch lg:gap-4 lg:space-y-0 lg:px-8">
        <div className="relative flex min-h-[108px] overflow-hidden rounded-[18px] bg-white text-slate-900 lg:flex-1">
          <div className="flex w-[84px] shrink-0 flex-col items-center justify-center border-r-2 border-dashed border-white bg-saffron-400 sm:w-[108px]">
            <Flame aria-hidden className="h-5 w-5 fill-slate-900" />
            <span className="mt-0.5 font-display text-[30px] font-extrabold leading-none sm:text-4xl">{streak}</span>
            <span className="mt-1 text-xs font-bold leading-none">day streak</span>
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-center py-3 pl-4 pr-3 sm:pl-6">
            <h1 className="font-display text-xl font-extrabold leading-[1.2] tracking-tight [overflow-wrap:anywhere] sm:text-3xl">{greeting}, {firstName}</h1>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <p className="min-w-0 truncate text-sm font-semibold text-slate-600 sm:text-base">
                <span className="sm:hidden">{examsShort}</span><span className="hidden sm:inline">{exams}</span>{stage && `, ${stage}`}
              </p>
              <button type="button" onClick={onEdit} className="-my-1 flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-brand-50 px-3.5 text-[13px] font-bold text-brand-700 hover:bg-brand-100">
                <Pencil aria-hidden className="h-3.5 w-3.5" /> Edit
              </button>
            </div>
          </div>
          {/* Round bites where the stub tears off, in the colour behind the ticket */}
          <span aria-hidden className="absolute -top-2 left-[74px] h-4 w-4 rounded-full bg-brand-950 sm:left-[98px]" />
          <span aria-hidden className="absolute -bottom-2 left-[74px] h-4 w-4 rounded-full bg-brand-950 sm:left-[98px]" />
        </div>

        <nav aria-label="Shortcuts" className="grid grid-cols-4 gap-2 lg:w-[480px] lg:gap-3">
          {SHORTCUTS.map(({ href, label, icon: Icon, tone }) => (
            <Link key={href} href={href} className="flex h-[66px] flex-col items-center justify-center gap-1.5 rounded-[14px] bg-white text-xs font-bold text-slate-900 hover:bg-brand-50 max-[359px]:text-[11px] sm:text-sm lg:h-full">
              <Icon aria-hidden className={`h-5 w-5 sm:h-6 sm:w-6 ${tone}`} />
              <span className="whitespace-nowrap">{label}</span>
            </Link>
          ))}
        </nav>
      </div>
      {/* The band ends like a torn ticket */}
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-2 bg-[radial-gradient(circle_5px_at_9px_100%,theme(colors.brand.100)_94%,transparent)] bg-[length:18px_100%] bg-repeat-x" />
    </section>
  );
}
