import React from 'react';
import { formatClock, formatDuration, formatMarks, type TimeAnalysis } from '@/lib/mock-tests/resultAnalysis';

function overText(over: number) {
  if (Math.abs(over) < 30) return { text: 'On budget', className: 'text-slate-600' };
  return over > 0
    ? { text: `${formatClock(over)} over`, className: 'font-semibold text-orange-700' }
    : { text: `${formatClock(-over)} under`, className: 'font-semibold text-emerald-700' };
}

export function TimeAnalysisCard({
  time,
  durationMinutes,
  onOpen,
}: {
  time: TimeAnalysis;
  durationMinutes: number | null;
  onOpen: (questionId: string) => void;
}) {
  const hasBudget = time.sections.some((s) => s.budgetSeconds !== null);
  // One scale for every row so bars compare across sections.
  const scale = Math.max(1, ...time.sections.map((s) => Math.max(s.usedSeconds, s.budgetSeconds ?? 0)));
  const unproductivePct = time.totalSeconds ? Math.round((time.unproductiveSeconds / time.totalSeconds) * 100) : 0;

  return (
    <div className="flex flex-wrap gap-5">
      <section aria-labelledby="time-title" className="flex min-w-0 flex-[999_1_560px] flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="time-title" className="font-display text-lg font-bold text-slate-900">Time analysis</h2>
          {hasBudget && durationMinutes && (
            <p className="text-[13px] text-slate-500">
              Budget: {durationMinutes} minutes shared by each section&apos;s number of questions
            </p>
          )}
        </div>
        <ul className="flex flex-col gap-4">
          {time.sections.map((s) => {
            const over = s.overSeconds === null ? null : overText(s.overSeconds);
            const usedPct = (s.usedSeconds / scale) * 100;
            const budgetPct = s.budgetSeconds === null ? null : (s.budgetSeconds / scale) * 100;
            const isOver = s.overSeconds !== null && s.overSeconds >= 30;
            return (
              <li key={s.name} className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
                  <span className="font-semibold text-slate-900">{s.name}</span>
                  <span className="text-slate-600">
                    <span className="font-semibold text-slate-900">{formatClock(s.usedSeconds)}</span>
                    {s.budgetSeconds !== null && <> used of {formatClock(s.budgetSeconds)}</>}
                    {over && <span className={`ml-2 ${over.className}`}>{over.text}</span>}
                  </span>
                </div>
                <div className="relative h-3 rounded-full bg-slate-100" aria-hidden="true">
                  <div
                    className={`absolute inset-y-0 left-0 rounded-full ${isOver ? 'bg-orange-400' : 'bg-brand-600'}`}
                    style={{ width: `${usedPct}%` }}
                  />
                  {budgetPct !== null && (
                    <div className="absolute -top-1 h-5 w-[3px] rounded bg-slate-900" style={{ left: `calc(${budgetPct}% - 1.5px)` }} />
                  )}
                </div>
                {s.marksPerMinute !== null && (
                  <p className="text-xs text-slate-500">{formatMarks(s.marksPerMinute)} marks per minute</p>
                )}
              </li>
            );
          })}
        </ul>
        {hasBudget && (
          <p className="flex items-center gap-2 text-xs text-slate-500" aria-hidden="true">
            <span className="inline-block h-3.5 w-[3px] rounded bg-slate-900" /> Budget
            <span className="ml-3 inline-block h-2.5 w-5 rounded-full bg-orange-400" /> Over budget
          </p>
        )}
      </section>

      <section aria-labelledby="time-spent-title" className="flex flex-[1_1_300px] flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 id="time-spent-title" className="font-display text-lg font-bold text-slate-900">Time that earned nothing</h2>
        <div>
          <p className="font-display text-3xl font-extrabold text-orange-700">{formatClock(time.unproductiveSeconds)}</p>
          <p className="text-[13px] text-slate-600">{unproductivePct}% of your time went on questions you got wrong or skipped</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-emerald-50 px-3.5 py-3 text-emerald-800">
            <p className="text-xs font-semibold">Avg on right answers</p>
            <p className="font-display text-xl font-extrabold">{time.avgCorrectSeconds === null ? '—' : formatDuration(time.avgCorrectSeconds)}</p>
          </div>
          <div className="rounded-2xl bg-orange-50 px-3.5 py-3 text-orange-800">
            <p className="text-xs font-semibold">Avg on wrong answers</p>
            <p className="font-display text-xl font-extrabold">{time.avgWrongSeconds === null ? '—' : formatDuration(time.avgWrongSeconds)}</p>
          </div>
        </div>
        {time.timeSinks.length > 0 && (
          <div className="flex flex-col gap-2 border-t border-slate-200 pt-3.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Biggest time sinks</p>
            <ul className="flex flex-col gap-1">
              {time.timeSinks.map((q) => (
                <li key={q.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(q.id)}
                    className="flex min-h-10 w-full items-center justify-between gap-3 rounded-lg px-2 text-left text-sm hover:bg-slate-50"
                  >
                    <span className="text-slate-800">
                      <span className="font-semibold">Q{q.number}</span> · {q.section_name} · {q.outcome === 'wrong' ? 'wrong' : 'skipped'}
                    </span>
                    <span className="font-bold text-orange-700">{formatDuration(q.time_spent_seconds ?? 0)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
