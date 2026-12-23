import Link from 'next/link';
import { CircleCheck, Target } from 'lucide-react';
import type { SubjectResult, TopicResult } from '@/lib/dashboard/results';
import { topicHref } from '@/lib/utils/dailyStudyPlan';
import { AccuracyBubbles } from './Bubbles';

export interface MarksheetFact {
  label: string;
  value: string;
}

interface MarksheetProps {
  examName: string | null;
  percent: number;
  /** Questions, tests and time. Empty for a new student. */
  facts: MarksheetFact[];
  subjects: SubjectResult[];
  weak: TopicResult[];
  strong: TopicResult[];
  /** The subjects of the exam, printed on the blank sheet of a new student. */
  blankSubjects: string[];
  hasQuestions: boolean;
}

function TopicPill({ topic, canPractise }: { topic: TopicResult; canPractise: boolean }) {
  const look = 'flex h-10 items-center gap-1.5 rounded-full border-2 border-rose-200 px-3 text-[13px] font-bold text-slate-900';
  const text = <><span className="truncate">{topic.name}</span> <span className="text-rose-700">{topic.percent}%</span></>;
  return canPractise ? <Link href={topicHref(topic)} className={`${look} hover:border-rose-700`}>{text}</Link> : <span className={look}>{text}</span>;
}

/** The student's results as the marksheet that follows the admit card. It is blank before the first answer. */
export function Marksheet({ examName, percent, facts, subjects, weak, strong, blankSubjects, hasQuestions }: MarksheetProps) {
  const isBlank = subjects.length === 0 && facts.length === 0;

  return (
    <section aria-labelledby="marksheet-title" className="relative overflow-hidden rounded-[18px] bg-white">
      <div className="flex h-10 items-center justify-between gap-3 bg-brand-600 px-4 text-white sm:px-5">
        <h2 id="marksheet-title" className="font-display text-[15px] font-extrabold">Marksheet</h2>
        <span className="truncate text-[13px] font-semibold">{examName}</span>
      </div>

      <div className="px-4 pb-4 pt-3.5 sm:px-5 sm:pb-5">
        {!isBlank && (
          <div className="flex items-center gap-5 border-b border-slate-200 pb-3.5 max-[359px]:flex-col max-[359px]:items-stretch max-[359px]:gap-3">
            <p className="shrink-0">
              <span className="block font-display text-[42px] font-extrabold leading-none tracking-tight sm:text-5xl">{percent}%</span>
              <span className="mt-1 block text-[13px] text-slate-600">answers right</span>
            </p>
            <dl className="grid min-w-0 flex-1 grid-cols-[auto_1fr] gap-x-4 gap-y-2 sm:grid-cols-2">
              {facts.map((fact) => (
                <div key={fact.label} className="min-w-0">
                  <dt className="text-xs leading-4 text-slate-600">{fact.label}</dt>
                  <dd className="whitespace-nowrap font-display text-[15px] font-extrabold leading-5">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        {isBlank && (
          <ul className="grid grid-cols-2 gap-x-5 gap-y-4 py-1 max-[359px]:grid-cols-1">
            {blankSubjects.map((name) => (
              <li key={name}>
                <span className="block truncate text-[13px] font-bold leading-tight">{name}</span>
                <span className="mt-2 block"><AccuracyBubbles percent={0} isSmall /></span>
              </li>
            ))}
          </ul>
        )}
        <ul className="divide-y divide-slate-200">
          {subjects.map((subject) => (
            <li key={subject.name} className="py-3 last:pb-0">
              <div className="flex items-baseline justify-between gap-3 font-display font-extrabold leading-tight">
                <span className="min-w-0 text-[15px]">{subject.name}</span>
                <span className="text-lg">{subject.percent}%</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <AccuracyBubbles percent={subject.percent} />
                <span className="text-xs text-slate-600">{subject.right} of {subject.answered} right</span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {(isBlank || weak.length > 0 || strong.length > 0) && (
        <div className="relative flex flex-col gap-3.5 border-t-2 border-dashed border-slate-300 px-4 pb-4 pt-4 sm:px-5">
          {/* Round bites where the lower part tears off, in the colour of the page */}
          <span aria-hidden className="absolute -left-2.5 -top-[11px] h-5 w-5 rounded-full bg-brand-100" />
          <span aria-hidden className="absolute -right-2.5 -top-[11px] h-5 w-5 rounded-full bg-brand-100" />
          {isBlank && (
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm leading-snug text-slate-700">Your bubbles fill in as you practise.</p>
              {hasQuestions && <Link href="/pyqs/practice?mode=today" className="flex h-11 shrink-0 items-center rounded-xl bg-brand-950 px-4 text-sm font-bold text-white hover:bg-brand-900">Start</Link>}
            </div>
          )}
          {weak.length > 0 && (
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-bold"><Target aria-hidden className="h-4 w-4 text-rose-700" /> Practise first</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {weak.map((topic) => (
                  <li key={topic.id ?? topic.name} className="max-w-full">
                    <TopicPill topic={topic} canPractise={hasQuestions} />
                  </li>
                ))}
              </ul>
            </div>
          )}
          {strong.length > 0 && (
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-bold"><CircleCheck aria-hidden className="h-4 w-4 text-emerald-700" /> Strong topics</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">{strong.map((topic) => `${topic.name} ${topic.percent}%`).join(', ')}</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
