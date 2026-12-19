import React from 'react';
import { formatChance, formatClock, formatMarks, SLOW_SECONDS } from '@/lib/mock-tests/resultAnalysis';
import type { ReviewAnalysis } from './types';

const card = 'rounded-3xl border border-slate-200 bg-white p-5 sm:p-6';

function Tile({ label, value, note, tone }: { label: string; value: string; note?: string; tone: 'green' | 'orange' | 'slate' | 'brand' }) {
  const tones = {
    green: 'bg-emerald-50 text-emerald-800',
    orange: 'bg-orange-50 text-orange-800',
    slate: 'bg-slate-100 text-slate-700',
    brand: 'bg-brand-50 text-brand-800',
  } as const;
  return (
    <div className={`rounded-2xl px-4 py-3.5 ${tones[tone]}`}>
      <p className="text-[13px] font-semibold">{label}</p>
      <p className="mt-0.5 font-display text-2xl font-extrabold">{value}</p>
      {note && <p className="mt-0.5 text-xs">{note}</p>}
    </div>
  );
}

export function AnswerSplit({ analysis }: { analysis: ReviewAnalysis }) {
  const { totals, guessBreakEven } = analysis;
  const schemes = analysis.questions[0];
  const segments = [
    { key: 'correct', n: totals.correct, label: `${totals.correct} right`, className: 'bg-emerald-700 text-white' },
    { key: 'wrong', n: totals.wrong, label: `${totals.wrong} wrong`, className: 'bg-orange-400 text-orange-950' },
    { key: 'skipped', n: totals.skipped, label: `${totals.skipped} skipped`, className: 'bg-slate-200 text-slate-700' },
  ].filter((s) => s.n > 0);

  return (
    <section aria-labelledby="split-title" className={`${card} flex flex-col gap-4`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="split-title" className="font-display text-lg font-bold text-slate-900">
          How your {totals.questions} questions went
        </h2>
        {guessBreakEven !== null && schemes && (
          <p className="text-[13px] text-slate-500">
            +{formatMarks(schemes.marks)} for right · −{formatMarks(schemes.negative_marks)} for wrong · 0 for skipped
          </p>
        )}
      </div>
      <div className="flex h-10 gap-[3px] overflow-hidden rounded-xl text-sm font-bold">
        {segments.map((s) => (
          <div
            key={s.key}
            className={`flex min-w-0 items-center overflow-hidden whitespace-nowrap px-2.5 ${s.className}`}
            style={{ flex: s.n }}
            title={s.label}
          >
            <span className="truncate sm:hidden">{s.n}</span>
            <span className="hidden truncate sm:inline">{s.n / totals.questions > 0.12 ? s.label : s.n}</span>
          </div>
        ))}
      </div>
      <p className="-mt-2 flex gap-4 text-xs text-slate-600 sm:hidden" aria-hidden="true">
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-emerald-700" />Right</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-orange-400" />Wrong</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-slate-200" />Skipped</span>
      </p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile tone="green" label="Marks earned" value={`+${formatMarks(totals.earned)}`} />
        <Tile tone="orange" label="Lost to negative marking" value={totals.negative ? `−${formatMarks(totals.negative)}` : '0'} />
        <Tile tone="slate" label="Left on the table (skipped)" value={formatMarks(totals.skippedMarks)} />
        {guessBreakEven !== null ? (
          guessBreakEven === 0 ? (
            <Tile tone="brand" label="Negative marking" value="None" note="A guess can only gain marks here" />
          ) : (
            <Tile
              tone="brand"
              label="Guessing pays off above"
              value={formatChance(guessBreakEven)}
              note="chance of being right, on average"
            />
          )
        ) : (
          <Tile tone="brand" label="Flagged for review" value={String(totals.marked)} />
        )}
      </div>
    </section>
  );
}

function accuracyBar(acc: number | null) {
  if (acc === null) return 'bg-slate-300';
  if (acc >= 85) return 'bg-emerald-700';
  if (acc >= 70) return 'bg-brand-600';
  return 'bg-orange-400';
}

export function SectionBreakdown({ analysis }: { analysis: ReviewAnalysis }) {
  const { sections, totals } = analysis;
  const hasTopper = sections.some((s) => s.topperScore !== null);
  const totalTime = sections.reduce((n, s) => n + s.timeSeconds, 0);
  const slowest = totalTime > 0 ? [...sections].sort((a, b) => b.timeSeconds - a.timeSeconds)[0] : null;
  const attemptedSections = sections.filter((s) => s.accuracy !== null);
  const leastAccurate = attemptedSections.length > 1
    ? [...attemptedSections].sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0))[0]
    : null;

  const lost = Math.max(0, totals.maxMarks - totals.score);
  const wrongLost = totals.wrongMarks + totals.negative;
  const gaps = hasTopper
    ? sections
        .filter((s) => s.topperScore !== null)
        .map((s) => ({ name: s.name, gap: (s.topperScore ?? 0) - s.score }))
        .filter((g) => g.gap > 0)
        .sort((a, b) => b.gap - a.gap)
        .slice(0, 3)
    : sections
        .map((s) => ({ name: s.name, gap: s.maxMarks - s.score }))
        .filter((g) => g.gap > 0)
        .sort((a, b) => b.gap - a.gap)
        .slice(0, 3);

  const th = 'px-3 py-3 text-xs font-semibold text-slate-600 bg-slate-50 border-b border-slate-200';
  const td = 'px-3 py-3 border-b border-slate-100';

  return (
    <div className="flex flex-wrap gap-5">
      <section aria-labelledby="sections-title" className={`${card} flex min-w-0 flex-[999_1_600px] flex-col gap-3.5`}>
        <h2 id="sections-title" className="font-display text-lg font-bold text-slate-900">Section by section</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-separate border-spacing-0 overflow-hidden rounded-2xl border border-slate-200 text-left text-sm">
            <thead>
              <tr>
                <th scope="col" className={th}>Section</th>
                <th scope="col" className={`${th} text-right`}>Right / wrong</th>
                <th scope="col" className={th}>Accuracy</th>
                <th scope="col" className={`${th} text-right`}>Time</th>
                <th scope="col" className={`${th} text-right`}>Score</th>
                {hasTopper && <th scope="col" className={`${th} text-right`}>Topper</th>}
              </tr>
            </thead>
            <tbody>
              {sections.map((s) => (
                <tr key={s.name}>
                  <th scope="row" className={`${td} font-semibold text-slate-900`}>{s.name}</th>
                  <td className={`${td} text-right text-slate-700`}>{s.correct} / {s.wrong}</td>
                  <td className={td}>
                    <div className="flex items-center gap-2">
                      <div className="h-2 flex-1 rounded-full bg-slate-200">
                        <div className={`h-2 rounded-full ${accuracyBar(s.accuracy)}`} style={{ width: `${s.accuracy ?? 0}%` }} />
                      </div>
                      <span className="w-10 font-semibold text-slate-800">{s.accuracy === null ? '—' : `${s.accuracy}%`}</span>
                    </div>
                  </td>
                  <td className={`${td} text-right ${slowest?.name === s.name && sections.length > 1 ? 'font-semibold text-orange-700' : 'text-slate-700'}`}>
                    {formatClock(s.timeSeconds)}
                  </td>
                  <td className={`${td} text-right font-bold text-slate-900`}>
                    {formatMarks(s.score)} <span className="font-medium text-slate-500">/{formatMarks(s.maxMarks)}</span>
                  </td>
                  {hasTopper && (
                    <td className={`${td} text-right text-slate-500`}>{s.topperScore === null ? '—' : formatMarks(s.topperScore)}</td>
                  )}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" className="border-t-2 border-slate-300 px-3 py-3 font-bold text-slate-900">Total</th>
                <td className="border-t-2 border-slate-300 px-3 py-3 text-right font-semibold">{totals.correct} / {totals.wrong}</td>
                <td className="border-t-2 border-slate-300 px-3 py-3 font-semibold">{totals.accuracy === null ? '—' : `${totals.accuracy}%`}</td>
                <td className="border-t-2 border-slate-300 px-3 py-3 text-right font-semibold">{formatClock(totalTime)}</td>
                <td className="border-t-2 border-slate-300 px-3 py-3 text-right font-extrabold">
                  {formatMarks(totals.score)} <span className="font-medium text-slate-500">/{formatMarks(totals.maxMarks)}</span>
                </td>
                {hasTopper && <td className="border-t-2 border-slate-300 px-3 py-3"><br /></td>}
              </tr>
            </tfoot>
          </table>
        </div>
        {sections.length > 1 && slowest && (
          <p className="text-[13px] text-slate-500">
            {slowest.name} took {Math.round(slowest.timeSeconds / 60)} minutes, {Math.round((slowest.timeSeconds / totalTime) * 100)}% of your time, for {formatMarks(slowest.score)} marks.
            {leastAccurate && leastAccurate.name !== slowest.name && ` ${leastAccurate.name} had your lowest accuracy.`}
          </p>
        )}
      </section>

      <section aria-labelledby="lost-title" className={`${card} flex flex-[1_1_300px] flex-col gap-4`}>
        <h2 id="lost-title" className="font-display text-lg font-bold text-slate-900">
          {lost > 0 ? `Where the ${formatMarks(lost)} marks went` : 'No marks lost'}
        </h2>
        {lost > 0 && (
          <div className="flex flex-col gap-3">
            <div>
              <div className="flex justify-between text-sm">
                <span className="font-semibold text-slate-800">Wrong answers</span>
                <span className="font-bold text-orange-700">{formatMarks(wrongLost)}</span>
              </div>
              <div className="mt-1.5 h-2.5 rounded-full bg-slate-100">
                <div className="h-2.5 rounded-full bg-orange-400" style={{ width: `${(wrongLost / lost) * 100}%` }} />
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {formatMarks(totals.wrongMarks)} not earned + {formatMarks(totals.negative)} negative
              </p>
            </div>
            <div>
              <div className="flex justify-between text-sm">
                <span className="font-semibold text-slate-800">Skipped questions</span>
                <span className="font-bold text-slate-700">{formatMarks(totals.skippedMarks)}</span>
              </div>
              <div className="mt-1.5 h-2.5 rounded-full bg-slate-100">
                <div className="h-2.5 rounded-full bg-slate-400" style={{ width: `${(totals.skippedMarks / lost) * 100}%` }} />
              </div>
              {totals.slowSkipped > 0 && (
                <p className="mt-1 text-xs text-slate-500">
                  {totals.slowSkipped} of these you spent {SLOW_SECONDS}s+ on, then left
                </p>
              )}
            </div>
          </div>
        )}
        {gaps.length > 0 && (
          <div className="flex flex-col gap-2.5 border-t border-slate-200 pt-3.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {hasTopper ? 'Biggest gaps vs topper' : 'Marks lost by section'}
            </p>
            {gaps.map((g) => (
              <div key={g.name} className="flex justify-between text-sm">
                <span className="text-slate-700">{g.name}</span>
                <span className="font-bold text-slate-900">−{formatMarks(g.gap)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
