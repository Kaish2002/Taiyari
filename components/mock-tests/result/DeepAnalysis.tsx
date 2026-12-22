'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { byDifficulty, byTopic, drillHref, type GroupResult, type Mistakes } from '@/lib/mock-tests/deepAnalysis';
import { formatDuration, formatMarks, SLOW_SECONDS } from '@/lib/mock-tests/resultAnalysis';
import type { ReviewAnalysis } from './types';

const card = 'rounded-3xl border border-slate-200 bg-white p-5 sm:p-6';
const TOPICS_FIRST_SHOWN = 6;

function SplitBar({ g }: { g: GroupResult }) {
  return (
    <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
      {g.correct > 0 && <span className="bg-emerald-700" style={{ flex: g.correct }} />}
      {g.wrong > 0 && <span className="bg-orange-400" style={{ flex: g.wrong }} />}
      {g.skipped > 0 && <span className="bg-slate-300" style={{ flex: g.skipped }} />}
    </div>
  );
}

const inWords = (g: GroupResult) =>
  [`${g.correct} right`, g.wrong ? `${g.wrong} wrong` : null, g.skipped ? `${g.skipped} skipped` : null, `${formatDuration(g.avgSeconds)} each`]
    .filter(Boolean)
    .join(', ');

/** How each mistake came about. The numbers open the question in the review below. */
export function MistakeTypes({ mistakes, onOpen }: { mistakes: Mistakes; onOpen: (questionId: string) => void }) {
  const groups = [
    {
      title: 'Careless',
      note: `Wrong on an easy question, or answered in under ${mistakes.quickSeconds} seconds. Read these again slowly.`,
      items: mistakes.careless,
      className: 'bg-orange-50 text-orange-900',
    },
    { title: 'Did not know', note: 'Wrong after taking your time. Study the topic before you try it again.', items: mistakes.didNotKnow, className: 'bg-rose-50 text-rose-900' },
    { title: 'Read but left blank', note: 'You opened these and gave no answer.', items: mistakes.leftBlank, className: 'bg-slate-100 text-slate-800' },
    {
      title: mistakes.ranOutOfTime ? 'Ran out of time' : 'Not opened',
      note: mistakes.ranOutOfTime ? 'The clock stopped before you got to these.' : 'You had time left but did not look at these.',
      items: mistakes.notReached,
      className: 'bg-slate-100 text-slate-800',
    },
    { title: 'Right but slow', note: `Correct, but over ${SLOW_SECONDS} seconds each. Look for a shorter method.`, items: mistakes.slowCorrect, className: 'bg-emerald-50 text-emerald-900' },
  ].filter((g) => g.items.length > 0);
  if (groups.length === 0) return null;

  return (
    <section aria-labelledby="mistakes-title" className={`${card} space-y-4`}>
      <h2 id="mistakes-title" className="font-display text-lg font-bold text-slate-900">What went wrong</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {groups.map((g) => (
          <li key={g.title} className={`space-y-2 rounded-2xl p-4 ${g.className}`}>
            <p className="flex items-baseline justify-between gap-2">
              <span className="font-bold">{g.title}</span>
              <span className="font-display text-2xl font-extrabold">{g.items.length}</span>
            </p>
            <p className="text-sm">{g.note}</p>
            <div className="flex flex-wrap gap-1.5">
              {g.items.slice(0, 12).map((q) => (
                <button key={q.id} type="button" onClick={() => onOpen(q.id)} aria-label={`Open question ${q.number}`} className="min-h-10 min-w-10 rounded-lg bg-white px-2 text-sm font-bold text-slate-900 ring-1 ring-slate-300 hover:ring-slate-500">
                  {q.number}
                </button>
              ))}
              {g.items.length > 12 && <span className="self-center text-sm">and {g.items.length - 12} more</span>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TopicBreakdown({ analysis, examSlug }: { analysis: ReviewAnalysis; examSlug: string | null }) {
  const [showsAll, setShowsAll] = useState(false);
  const topics = byTopic(analysis.questions);
  const levels = byDifficulty(analysis.questions);
  const shown = showsAll ? topics : topics.slice(0, TOPICS_FIRST_SHOWN);

  return (
    <div className="flex flex-wrap gap-5">
      {topics.length > 0 && (
        <section aria-labelledby="topics-title" className={`${card} flex min-w-0 flex-[999_1_520px] flex-col gap-4`}>
          <div>
            <h2 id="topics-title" className="font-display text-lg font-bold text-slate-900">Topic by topic</h2>
            <p className="text-sm text-slate-600">The topics that lost you the most marks come first.</p>
          </div>
          <ul className="divide-y divide-slate-100">
            {shown.map((t) => {
              const href = drillHref(examSlug, t);
              return (
                <li key={t.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                  <div className="min-w-0 flex-[1_1_240px] space-y-1.5">
                    <p className="flex justify-between gap-3 text-sm">
                      <span className="font-semibold text-slate-900">{t.name}</span>
                      <span className="shrink-0 font-bold text-slate-900">{formatMarks(t.score)} of {formatMarks(t.maxMarks)}</span>
                    </p>
                    <SplitBar g={t} />
                    <p className="text-xs text-slate-600">{t.sectionName !== t.name ? `${t.sectionName}: ` : ''}{inWords(t)}</p>
                  </div>
                  {href && t.correct < t.total && (
                    <Link href={href} aria-label={`Practise ${t.name}`} className="inline-flex min-h-11 items-center rounded-xl bg-brand-50 px-4 text-sm font-semibold text-brand-800 hover:bg-brand-100">
                      Practise
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
          {topics.length > TOPICS_FIRST_SHOWN && (
            <button type="button" onClick={() => setShowsAll(!showsAll)} className="min-h-11 self-start rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-800">
              {showsAll ? 'Show fewer' : `Show all ${topics.length} topics`}
            </button>
          )}
        </section>
      )}
      {levels.length > 0 && (
        <section aria-labelledby="levels-title" className={`${card} flex flex-[1_1_280px] flex-col gap-4`}>
          <h2 id="levels-title" className="font-display text-lg font-bold text-slate-900">By difficulty</h2>
          <ul className="space-y-4">
            {levels.map((l) => (
              <li key={l.key} className="space-y-1.5">
                <p className="flex justify-between text-sm">
                  <span className="font-semibold text-slate-900">{l.name}</span>
                  <span className="font-bold text-slate-900">{l.correct} of {l.total} right</span>
                </p>
                <SplitBar g={l} />
                <p className="text-xs text-slate-600">{inWords(l)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
