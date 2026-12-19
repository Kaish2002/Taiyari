import React from 'react';
import { formatClock, formatMarks } from '@/lib/mock-tests/resultAnalysis';
import type { ResultMeta, ReviewAnalysis } from './types';

interface Marker {
  key: string;
  label: string;
  value: number;
  className: string;
  textClassName: string;
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-2xl bg-brand-900 p-4">
      <p className="text-xs font-semibold text-brand-200">{label}</p>
      <p className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">{value}</p>
      <p className="mt-0.5 text-xs text-brand-200">{note}</p>
    </div>
  );
}

export function ResultHero({ analysis, meta }: { analysis: ReviewAnalysis; meta: ResultMeta }) {
  const { totals } = analysis;
  const max = totals.maxMarks || 1;
  const pct = (v: number) => `${Math.min(100, Math.max(0, (v / max) * 100))}%`;
  const cohort = meta.cohort;
  const hasCohort = Boolean(cohort && cohort.rank !== null && cohort.percentile !== null);

  const diff = meta.previousScore === null ? null : Math.round((totals.score - meta.previousScore) * 100) / 100;

  const markers: Marker[] = [];
  if (cohort?.average_score !== null && cohort?.average_score !== undefined) {
    markers.push({ key: 'avg', label: `Average ${formatMarks(Number(cohort.average_score))}`, value: Number(cohort.average_score), className: 'bg-white', textClassName: 'text-white' });
  }
  if (cohort?.topper_score !== null && cohort?.topper_score !== undefined) {
    markers.push({ key: 'top', label: `Topper ${formatMarks(Number(cohort.topper_score))}`, value: Number(cohort.topper_score), className: 'bg-emerald-300', textClassName: 'text-emerald-300' });
  }

  const perQuestion = totals.questions ? Math.round(meta.timeTakenSeconds / totals.questions) : 0;
  const others = cohort ? Math.max(0, cohort.size - 1) : 0;
  const ahead = cohort && cohort.rank !== null ? Math.max(0, cohort.size - cohort.rank) : 0;

  return (
    <section aria-labelledby="result-headline" className="flex flex-wrap gap-8 rounded-3xl bg-brand-950 p-6 text-white sm:p-8">
      <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-4">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-200">Your score</p>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-2">
          <span className="font-display text-6xl font-extrabold leading-none tracking-tight sm:text-7xl">
            {formatMarks(totals.score, true)}
          </span>
          <span className="text-xl font-semibold text-brand-300">/ {formatMarks(totals.maxMarks)}</span>
          {diff !== null && diff !== 0 && (
            <span
              className={`rounded-full bg-brand-900 px-3 py-1 text-xs font-bold ${diff > 0 ? 'text-emerald-300' : 'text-orange-300'}`}
            >
              {diff > 0 ? '+' : '−'}
              {formatMarks(Math.abs(diff))} vs last attempt
            </span>
          )}
          {meta.timedOut && (
            <span className="rounded-full bg-brand-900 px-3 py-1 text-xs font-bold text-saffron-300">Submitted when time ran out</span>
          )}
        </div>
        <h1 id="result-headline" className="font-display text-lg font-bold leading-snug sm:text-[22px]">
          {analysis.headline}
        </h1>

        {totals.maxMarks > 0 && (
          <div className="pt-1">
            <div className="relative h-3 rounded-full bg-brand-900" aria-hidden="true">
              <div className="absolute inset-y-0 left-0 rounded-full bg-saffron-400" style={{ width: pct(Math.max(0, totals.score)) }} />
              {markers.map((m) => (
                <div key={m.key} className={`absolute -top-1.5 h-6 w-[3px] rounded ${m.className}`} style={{ left: pct(m.value) }} />
              ))}
            </div>
            <p className="sr-only">
              You scored {formatMarks(totals.score)} of {formatMarks(totals.maxMarks)}.
              {markers.map((m) => ` ${m.label}.`).join('')}
            </p>
            <div className="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs" aria-hidden="true">
              <span className="font-bold text-saffron-200">You {formatMarks(totals.score)}</span>
              {markers.map((m) => (
                <span key={m.key} className={`font-semibold ${m.textClassName}`}>{m.label}</span>
              ))}
              <span className="text-brand-200">Max {formatMarks(totals.maxMarks)}</span>
            </div>
          </div>
        )}
      </div>

      <div className="grid flex-[1_1_300px] grid-cols-2 content-start gap-3">
        {hasCohort && cohort ? (
          <>
            <Stat label="Rank" value={String(cohort.rank)} note={`of ${cohort.size.toLocaleString('en-IN')} who took it`} />
            <Stat label="Percentile" value={String(cohort.percentile)} note={`ahead of ${ahead.toLocaleString('en-IN')} ${ahead === 1 ? 'student' : 'students'}`} />
          </>
        ) : (
          <div className="col-span-2 rounded-2xl bg-brand-900 p-4">
            <p className="text-xs font-semibold text-brand-200">Rank and percentile</p>
            <p className="mt-1 text-sm font-semibold text-white">
              Shown once {cohort?.min_size ?? 20} students have taken this mock.
            </p>
            <p className="mt-0.5 text-xs text-brand-200">
              {others === 0 ? 'You are the first so far.' : `${others} other ${others === 1 ? 'student has' : 'students have'} so far.`}
            </p>
          </div>
        )}
        <Stat
          label="Accuracy"
          value={totals.accuracy === null ? '—' : `${totals.accuracy}%`}
          note={`${totals.correct} right of ${totals.attempted} tried`}
        />
        <Stat
          label="Time used"
          value={formatClock(meta.timeTakenSeconds)}
          note={`${meta.durationMinutes ? `of ${meta.durationMinutes} min · ` : ''}${perQuestion}s per question`}
        />
      </div>
    </section>
  );
}
