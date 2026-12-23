'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import type { TestResult } from '@/lib/dashboard/results';
import { dateParts } from '@/components/live-forms/liveFormUi';
import { getEffectivePlanDate } from '@/lib/utils/dailyStudyPlan';
import { StubBites } from './TodaysPlan';

const SHOWN = 3;
const IN_CHART = 8;

/** The day in India, for the stub of a ticket. */
const dayOf = (test: TestResult) => dateParts(getEffectivePlanDate(new Date(test.date)));
const dayText = (test: TestResult) => `${dayOf(test)?.day} ${dayOf(test)?.month}`;
const marksOf = (test: TestResult) => `${Number(test.marks.toFixed(2))}${test.maxMarks ? ` of ${test.maxMarks}` : ''} marks`;

/** The last tests like the number grid of an answer sheet: one column per test, one bubble for every 10% right. */
function AccuracyGrid({ tests }: { tests: TestResult[] }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const last = tests[tests.length - 1];
  const active = tests.find((test) => test.id === activeId) ?? last;

  return (
    <figure className="rounded-[18px] bg-white px-4 pb-3 pt-3.5 sm:px-5">
      <figcaption>
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-bold">Answers right in your last {tests.length} tests</span>
          <span className="font-display text-2xl font-extrabold leading-none">{active.percent}%</span>
        </span>
        <span className="mt-1 line-clamp-2 text-[13px] leading-snug text-slate-600">{dayText(active)}, {active.title}</span>
      </figcaption>
      <ol className="mt-3 flex justify-between" onPointerLeave={() => setActiveId(null)}>
        {tests.map((test) => {
          const filled = Math.round(test.percent / 10);
          const isActive = test.id === active.id;
          return (
            <li key={test.id} className="flex-1">
              <Link
                href={test.href}
                aria-label={`${test.title}, ${test.percent}% right, ${marksOf(test)}`}
                onPointerEnter={() => setActiveId(test.id)}
                onFocus={() => setActiveId(test.id)}
                onBlur={() => setActiveId(null)}
                className={`flex flex-col items-center gap-1 rounded-lg py-1.5 ${isActive ? 'bg-brand-50' : ''}`}
              >
                {Array.from({ length: 10 }, (_, i) => (
                  <span key={i} aria-hidden className={`h-[11px] w-[11px] rounded-full border-[1.5px] ${10 - i <= filled ? (isActive ? 'border-brand-700 bg-brand-700' : 'border-brand-500 bg-brand-500') : 'border-slate-300'}`} />
                ))}
              </Link>
            </li>
          );
        })}
      </ol>
      <p aria-hidden className="flex justify-between text-xs text-slate-600"><span>{dayText(tests[0])}</span><span>{dayText(last)}</span></p>
    </figure>
  );
}

export function TestsTaken({ tests }: { tests: TestResult[] }) {
  const [isLong, setIsLong] = useState(false);
  if (tests.length === 0) return null;
  const shown = isLong ? tests : tests.slice(0, SHOWN);

  return (
    <section aria-labelledby="tests-title" className="space-y-2.5">
      <h2 id="tests-title" className="font-display text-xl font-extrabold tracking-tight sm:text-2xl">Your tests</h2>
      {tests.length > 1 && <AccuracyGrid tests={tests.slice(0, IN_CHART).reverse()} />}
      <ul className="space-y-2.5">
        {shown.map((test) => {
          const day = dayOf(test);
          return (
            <li key={test.id}>
              <Link href={test.href} className="group relative flex min-h-[72px] overflow-hidden rounded-[14px] bg-white active:bg-slate-50">
                <span className={`flex w-[62px] shrink-0 flex-col items-center justify-center border-r-2 border-dashed border-white text-white ${test.kind === 'mock' ? 'bg-violet-700' : 'bg-brand-600'}`}>
                  <span className="font-display text-2xl font-extrabold leading-none">{day?.day}</span>
                  <span className="mt-1 text-xs font-bold leading-none">{day?.month}</span>
                </span>
                <span className="flex min-w-0 flex-1 flex-col justify-center py-2.5 pl-3.5">
                  <span className="line-clamp-2 font-display text-[15px] font-extrabold leading-[1.25] group-hover:text-brand-700">{test.title}</span>
                  <span className="mt-0.5 text-[13px] leading-4 text-slate-600">{marksOf(test)}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1 pl-2 pr-2.5 font-display text-lg font-extrabold">
                  {test.percent}% <ChevronRight aria-hidden className="h-4 w-4 text-slate-500" />
                </span>
                <StubBites />
              </Link>
            </li>
          );
        })}
      </ul>
      {tests.length > shown.length && (
        <button type="button" onClick={() => setIsLong(true)} className="h-11 w-full rounded-xl text-sm font-bold text-brand-700 hover:bg-brand-200">Show all {tests.length} tests</button>
      )}
    </section>
  );
}
