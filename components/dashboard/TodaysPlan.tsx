'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Play } from 'lucide-react';
import type { PlanTask, TaskKind } from '@/lib/utils/dailyStudyPlan';

const STUBS: Record<TaskKind, string> = {
  practice: 'bg-brand-600',
  topic: 'bg-rose-700',
  mistakes: 'bg-rose-700',
  mock: 'bg-violet-700',
  paper: 'bg-sky-700',
  news: 'bg-teal-700',
  quiz: 'bg-fuchsia-700',
  notes: 'bg-slate-700',
  forms: 'bg-orange-700',
};

/** Round bites where the stub tears off, in the colour of the page. */
export function StubBites() {
  return (
    <>
      <span aria-hidden className="absolute -top-[7px] left-[54px] h-3.5 w-3.5 rounded-full bg-brand-100" />
      <span aria-hidden className="absolute -bottom-[7px] left-[54px] h-3.5 w-3.5 rounded-full bg-brand-100" />
    </>
  );
}

function TaskTicket({ task, onToggle }: { task: PlanTask; onToggle: (task: PlanTask) => void }) {
  return (
    <li className="group relative flex min-h-[76px] overflow-hidden rounded-[14px] bg-white has-[a:active]:bg-slate-50">
      <span className={`flex w-[62px] shrink-0 flex-col items-center justify-center border-r-2 border-dashed border-white text-white transition-colors ${task.isDone ? 'bg-emerald-700' : STUBS[task.kind]}`}>
        {task.isDone ? <Check aria-hidden strokeWidth={3} className="h-6 w-6" /> : <span className="font-display text-2xl font-extrabold leading-none">{task.minutes}</span>}
        <span className="mt-1 text-xs font-bold leading-none">{task.isDone ? 'Done' : 'min'}</span>
      </span>
      <div className="flex min-w-0 flex-1 flex-col justify-center py-2.5 pl-3.5">
        <h3 className={`line-clamp-2 font-display text-base font-extrabold leading-[1.25] sm:text-lg ${task.isDone ? 'text-slate-600' : 'text-slate-900 group-hover:text-brand-700'}`}>
          <Link href={task.href} className="outline-none after:absolute after:inset-0 after:rounded-[14px] focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:-outline-offset-[3px] focus-visible:after:outline-brand-600">{task.title}</Link>
        </h3>
        <p className="mt-0.5 line-clamp-2 text-[13px] leading-[1.35] text-slate-600 sm:text-sm">{task.detail}</p>
      </div>
      {/* Filled in like a bubble on the answer sheet */}
      <button type="button" role="checkbox" aria-checked={task.isDone} aria-label={`Done: ${task.title}`} onClick={() => onToggle(task)} className="relative z-10 flex w-[60px] shrink-0 items-center justify-center rounded-r-[14px]">
        <span className={`h-7 w-7 rounded-full border-2 transition-[box-shadow,border-color] duration-200 ${task.isDone ? 'border-brand-950 shadow-[inset_0_0_0_14px_theme(colors.brand.950)]' : 'border-slate-400 hover:border-brand-950'}`} />
      </button>
      <StubBites />
    </li>
  );
}

/** Whole minutes until the deadline, counted down while the page is open. Null without a deadline. */
function useMinutesLeft(deadline: string | null): number | null {
  const left = () => (deadline ? Math.ceil((new Date(deadline).getTime() - Date.now()) / 60_000) : null);
  const [minutes, setMinutes] = useState(left);
  useEffect(() => {
    const timer = setInterval(() => setMinutes(left()), 15_000);
    return () => clearInterval(timer);
  }, [deadline]);
  return minutes;
}

export function RunningTest({ title, href, deadline }: { title: string; href: string; deadline: string | null }) {
  const minutes = useMinutesLeft(deadline);
  if (minutes !== null && minutes <= 0) return null;
  return (
    <section aria-label="Test in progress" className="relative flex min-h-[84px] overflow-hidden rounded-[14px] bg-white">
      <span className="flex w-[62px] shrink-0 flex-col items-center justify-center border-r-2 border-dashed border-white bg-saffron-400 text-slate-900">
        {minutes === null ? <Play aria-hidden className="h-6 w-6 fill-slate-900" /> : (
          <>
            <span className="font-display text-2xl font-extrabold leading-none">{minutes}</span>
            <span className="mt-1 text-xs font-bold leading-none">min left</span>
          </>
        )}
      </span>
      <div className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-3.5 pr-3">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-base font-extrabold leading-tight sm:text-lg">Test still running</h2>
          <p className="mt-0.5 line-clamp-2 text-[13px] leading-[1.35] text-slate-600 sm:text-sm">{title}</p>
        </div>
        <Link href={href} className="flex h-11 shrink-0 items-center rounded-xl bg-brand-950 px-4 text-sm font-bold text-white hover:bg-brand-900">Resume</Link>
      </div>
      <StubBites />
    </section>
  );
}

interface TodaysPlanProps {
  tasks: PlanTask[];
  /** Name of the student's first exam. Null when they chose none. */
  examName: string | null;
  hasQuestions: boolean;
  onToggle: (task: PlanTask) => void;
  onChooseExam: () => void;
}

export function TodaysPlan({ tasks, examName, hasQuestions, onToggle, onChooseExam }: TodaysPlanProps) {
  const open = tasks.filter((task) => !task.isDone);
  const minutes = open.reduce((sum, task) => sum + task.minutes, 0);
  const isAllDone = tasks.length > 0 && open.length === 0;

  return (
    <section aria-labelledby="plan-title">
      <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
        <h2 id="plan-title" className="font-display text-xl font-extrabold tracking-tight sm:text-2xl">Today&apos;s plan</h2>
        <p role="status" className="text-sm font-semibold text-slate-700">
          {isAllDone ? (
            <span className="tb-stamp mr-1 inline-block rounded-lg border-2 border-current bg-white px-2.5 py-1.5 font-display text-[15px] font-extrabold leading-none text-emerald-700 outline outline-[1.5px] outline-offset-2 outline-current">All done</span>
          ) : tasks.length > 1 && (
            <>{open.length < tasks.length && `${tasks.length - open.length} of ${tasks.length} done, `}{minutes} min{open.length < tasks.length ? ' left' : ''}</>
          )}
        </p>
      </div>
      <ul className="space-y-2.5">
        {tasks.map((task) => <TaskTicket key={task.id} task={task} onToggle={onToggle} />)}
        {!hasQuestions && (
          <li className="flex min-h-[60px] items-center justify-between gap-3 rounded-[14px] border-2 border-dashed border-brand-300 px-4 py-3 text-sm leading-snug text-slate-700">
            {examName ? `${examName} questions are not open yet. They join your plan as soon as they are.` : (
              <>
                Choose your exam, and your practice joins the plan.
                <button type="button" onClick={onChooseExam} className="h-11 shrink-0 rounded-xl bg-brand-950 px-4 font-bold text-white hover:bg-brand-900">Choose</button>
              </>
            )}
          </li>
        )}
      </ul>
    </section>
  );
}
