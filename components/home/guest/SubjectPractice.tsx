'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Calculator, Puzzle, Languages, Globe2, BookOpenCheck, ChevronRight } from 'lucide-react';

interface SubjectPracticeProps {
  subjects: { id?: string; name: string; slug?: string; topicNames: string[] }[];
  title?: string;
  description?: string;
  /** Builds the drill link for a subject (and optionally one of its topics). */
  hrefFor?: (subjectKey: string, topic?: string) => string;
}

const defaultHref = (subjectKey: string) => `/pyqs/practice?mode=subject&subject=${subjectKey}`;

type Theme = { icon: React.ElementType; tile: string; band: string; ink: string; btn: string; tagline: string };

const THEMES: { match: RegExp; theme: Theme }[] = [
  {
    match: /quant|math|aptitude|numer/i,
    theme: {
      icon: Calculator,
      tile: 'from-indigo-500 to-blue-600',
      band: 'from-indigo-50 to-blue-50',
      ink: 'text-indigo-700',
      btn: 'bg-indigo-600 hover:bg-indigo-700',
      tagline: 'Arithmetic, algebra & DI',
    },
  },
  {
    match: /reason|intelligence|logic/i,
    theme: {
      icon: Puzzle,
      tile: 'from-violet-500 to-fuchsia-600',
      band: 'from-violet-50 to-fuchsia-50',
      ink: 'text-violet-700',
      btn: 'bg-violet-600 hover:bg-violet-700',
      tagline: 'Verbal & non-verbal logic',
    },
  },
  {
    match: /english|language|comprehension|hindi/i,
    theme: {
      icon: Languages,
      tile: 'from-emerald-500 to-teal-600',
      band: 'from-emerald-50 to-teal-50',
      ink: 'text-emerald-700',
      btn: 'bg-emerald-600 hover:bg-emerald-700',
      tagline: 'Grammar, vocab & reading',
    },
  },
  {
    match: /general|awareness|gk|gs|studies|science/i,
    theme: {
      icon: Globe2,
      tile: 'from-amber-400 to-orange-500',
      band: 'from-amber-50 to-orange-50',
      ink: 'text-amber-700',
      btn: 'bg-amber-500 hover:bg-amber-600',
      tagline: 'Polity, history & economy',
    },
  },
];

const DEFAULT_THEME: Theme = {
  icon: BookOpenCheck,
  tile: 'from-sky-500 to-cyan-600',
  band: 'from-sky-50 to-cyan-50',
  ink: 'text-sky-700',
  btn: 'bg-sky-600 hover:bg-sky-700',
  tagline: 'Chapter-wise practice',
};

const themeFor = (name: string) => THEMES.find((t) => t.match.test(name))?.theme || DEFAULT_THEME;

export function SubjectPractice({
  subjects,
  title = 'Strengthen every section',
  description = 'Topic-wise drills for the four sections that decide your score.',
  hrefFor = defaultHref,
}: SubjectPracticeProps) {
  if (subjects.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-labelledby="subjects-heading">
      <div data-reveal className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
        <h2 id="subjects-heading" className="font-display text-2xl sm:text-[2.1rem] font-extrabold tracking-tight text-slate-900">
          {title}
        </h2>
        <p className="mt-2 text-sm sm:text-base text-slate-500">
          {description}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {subjects.slice(0, 4).map((subject, i) => {
          const t = themeFor(subject.name);
          const Icon = t.icon;
          const subjectKey = encodeURIComponent(subject.slug || subject.name);
          return (
            <div
              key={subject.slug || subject.name}
              data-reveal
              style={{ '--d': `${i * 70}ms` } as React.CSSProperties}
              className="tb-shine group flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/[0.06]"
            >
              {/* Header band */}
              <div className={`relative bg-gradient-to-br ${t.band} px-5 pt-5 pb-6`}>
                <Icon aria-hidden="true" className={`absolute right-3 top-3 h-20 w-20 ${t.ink} opacity-[0.08]`} strokeWidth={1.5} />
                <span className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${t.tile} text-white shadow-lg`}>
                  <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold leading-tight text-slate-900">{subject.name}</h3>
                <p className={`mt-0.5 text-xs font-medium ${t.ink}`}>{t.tagline}</p>
              </div>

              {/* Topics as a clickable list */}
              <ul className="flex-1 px-3 py-2">
                {subject.topicNames.slice(0, 3).map((topic) => (
                  <li key={topic}>
                    <Link
                      href={hrefFor(subjectKey, topic)}
                      className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <span className="truncate">{topic}</span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="px-5 pb-5">
                <Link
                  href={hrefFor(subjectKey)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold text-white transition-colors ${t.btn}`}
                >
                  Start drill <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default SubjectPractice;
