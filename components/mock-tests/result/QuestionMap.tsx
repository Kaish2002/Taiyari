import React from 'react';
import { formatClock, SLOW_SECONDS, type Outcome } from '@/lib/mock-tests/resultAnalysis';
import type { ReviewAnalysis } from './types';

const cellStyle: Record<Outcome, string> = {
  correct: 'bg-emerald-700 text-white hover:bg-emerald-800',
  wrong: 'bg-orange-400 text-orange-950 hover:bg-orange-500',
  skipped: 'bg-slate-200 text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-300',
};

const outcomeWord: Record<Outcome, string> = { correct: 'right', wrong: 'wrong', skipped: 'skipped' };

export function QuestionMap({ analysis, onOpen }: { analysis: ReviewAnalysis; onOpen: (questionId: string) => void }) {
  return (
    <section aria-labelledby="map-title" className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="map-title" className="font-display text-lg font-bold text-slate-900">Question map</h2>
          <p className="text-[13px] text-slate-500">Tap any square to open that question with its solution</p>
        </div>
        <div className="flex flex-wrap gap-3.5 text-[13px] text-slate-700" aria-hidden="true">
          <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-emerald-700" />Right</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-orange-400" />Wrong</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-slate-200 ring-1 ring-inset ring-slate-300" />Skipped</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand-950" />Took over {SLOW_SECONDS}s</span>
        </div>
      </div>
      <div className="flex flex-col gap-4">
        {analysis.sections.map((s) => {
          const avg = s.total ? Math.round(s.timeSeconds / s.total) : 0;
          return (
            <div key={s.name} className="flex flex-col gap-2 xl:flex-row xl:items-center xl:gap-4">
              <div className="xl:w-40 xl:shrink-0">
                <p className="text-sm font-semibold text-slate-900">{s.name}</p>
                <p className="text-xs text-slate-500">{formatClock(s.timeSeconds)} · {avg}s per question</p>
              </div>
              <ul className="grid min-w-0 flex-1 grid-cols-10 gap-1 sm:grid-cols-[repeat(13,minmax(0,1fr))] xl:grid-cols-[repeat(25,minmax(0,1fr))]">
                {s.questions.map((q) => (
                  <li key={q.id}>
                    <button
                      type="button"
                      onClick={() => onOpen(q.id)}
                      aria-label={`Question ${q.number}, ${outcomeWord[q.outcome]}${q.slow ? `, took over ${SLOW_SECONDS} seconds` : ''}`}
                      className={`relative flex h-8 w-full items-center justify-center rounded-md text-[11px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${cellStyle[q.outcome]}`}
                    >
                      {q.number}
                      {q.slow && (
                        <span className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-brand-950 ring-[1.5px] ring-white" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
