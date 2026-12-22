'use client';

import React, { useMemo, useState } from 'react';
import { formatTimeFriendly } from '@/lib/utils/formatters';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { ReportQuestionButton } from '@/components/questions/ReportQuestionButton';
import { summarizePractice } from '@/lib/practice/summary';
import type { PracticeItem } from './PracticeSession';
import { Solution } from './Solution';

interface PracticeSummaryProps {
  items: PracticeItem[];
  title: string;
  isDrill: boolean;
  ranOut: boolean;
  /** The answers were saved, so mistakes will come back. */
  isSaved: boolean;
  /** Level at the end, when the session adapted. */
  reached: string | null;
  language: 'en' | 'hi';
  onRestart: () => void;
  onExit: () => void;
  onPracticeTopic: (topic: { id: string; sectionId: string }) => void;
}

const outcomeOf = (item: PracticeItem) =>
  !item.selected ? 'skipped' : !item.solution ? 'unknown' : item.selected === item.solution.correct_option ? 'right' : 'wrong';

const OUTCOMES = {
  right: { label: 'Right', style: 'bg-emerald-50 text-emerald-800' },
  wrong: { label: 'Wrong', style: 'bg-rose-50 text-rose-800' },
  skipped: { label: 'Skipped', style: 'bg-slate-100 text-slate-700' },
  unknown: { label: 'Not checked', style: 'bg-slate-100 text-slate-700' },
};

export function PracticeSummary({ items, title, isDrill, ranOut, isSaved, reached, language, onRestart, onExit, onPracticeTopic }: PracticeSummaryProps) {
  const summary = useMemo(
    () =>
      summarizePractice(
        items.map((i) => ({
          outcome: outcomeOf(i),
          seconds: i.seconds,
          topicId: i.question.exam_topic?.id || null,
          topicName: i.question.exam_topic?.name || i.question.topic?.name || null,
          sectionId: i.question.section?.id || null,
        }))
      ),
    [items]
  );
  const [filter, setFilter] = useState<'wrong' | 'skipped' | 'right' | 'all'>(summary.wrong ? 'wrong' : 'all');
  const shown = items.map((item, index) => ({ item, number: index + 1 })).filter(({ item }) => filter === 'all' || outcomeOf(item) === filter);
  const weakest = summary.topics.find((t) => t.id && t.sectionId && t.answered >= 2 && t.right / t.answered < 0.6);

  const stats = [
    { label: 'Right', value: `${summary.right} of ${items.length}` },
    { label: 'Accuracy', value: summary.answered ? `${Math.round((summary.right / summary.answered) * 100)}%` : '–' },
    { label: 'Time per question', value: formatTimeFriendly(summary.averageSeconds) },
    ...(reached ? [{ label: 'Level reached', value: reached }] : []),
  ];

  return (
    <div className="space-y-5">
      <section aria-labelledby="summary-title" className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
        <div>
          <h2 id="summary-title" className="font-display text-2xl font-bold text-slate-900">
            {ranOut ? 'Time is up' : isDrill ? 'Drill finished' : 'Practice finished'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{title}</p>
        </div>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl bg-slate-50 p-4">
              <dt className="text-sm text-slate-600">{s.label}</dt>
              <dd className="mt-1 font-display text-xl font-bold text-slate-900">{s.value}</dd>
            </div>
          ))}
        </dl>
        {isSaved && summary.wrong > 0 && (
          <p className="text-sm text-slate-700">
            The {summary.wrong === 1 ? 'question' : `${summary.wrong} questions`} you missed will come back tomorrow, then after 3 and 7 days.
          </p>
        )}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {weakest && (
            <button type="button" onClick={() => onPracticeTopic({ id: weakest.id!, sectionId: weakest.sectionId! })} className="min-h-12 rounded-xl bg-brand-600 px-5 text-sm font-bold text-white hover:bg-brand-700">
              Practise {weakest.name}
            </button>
          )}
          <button type="button" onClick={onRestart} className={`min-h-12 rounded-xl px-5 text-sm font-bold ${weakest ? 'border border-slate-300 text-slate-800 hover:bg-slate-50' : 'bg-brand-600 text-white hover:bg-brand-700'}`}>
            {isDrill ? 'New drill' : 'More questions'}
          </button>
          <button type="button" onClick={onExit} className="min-h-12 rounded-xl border border-slate-300 px-5 text-sm font-bold text-slate-800 hover:bg-slate-50">
            Choose something else
          </button>
        </div>
      </section>

      {summary.topics.length > 1 && (
        <section aria-labelledby="topics-title" className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
          <h3 id="topics-title" className="font-display text-lg font-bold text-slate-900">By topic</h3>
          <ul className="mt-3 divide-y divide-slate-100">
            {summary.topics.map((t) => (
              <li key={t.id || t.name} className="flex items-center justify-between gap-4 py-3 text-sm">
                <span className="min-w-0 text-slate-800">{t.name}</span>
                <span className="shrink-0 font-semibold tabular-nums text-slate-900">{t.right} of {t.answered} right</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="review-title" className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id="review-title" className="font-display text-lg font-bold text-slate-900">Answers and solutions</h3>
          <div role="group" aria-label="Show questions" className="flex flex-wrap gap-1.5">
            {([['wrong', summary.wrong], ['skipped', summary.skipped], ['right', summary.right], ['all', items.length]] as const).map(([id, n]) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
                className={`min-h-10 rounded-full px-4 text-sm font-semibold capitalize ${filter === id ? 'bg-slate-900 text-white' : 'border border-slate-300 text-slate-700'}`}
              >
                {id} {n}
              </button>
            ))}
          </div>
        </div>
        {shown.length === 0 && <p className="text-sm text-slate-600">No questions here.</p>}
        <ol className="space-y-3">
          {shown.map(({ item, number }) => {
            const q = item.question;
            const outcome = OUTCOMES[outcomeOf(item)];
            const text = (en?: string, hi?: string | null) => (language === 'hi' && hi?.trim() ? hi : en) || '';
            return (
              <li key={q.id} className="space-y-3 rounded-2xl border border-slate-200 p-5">
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-bold text-slate-900">Q{number}</span>
                  <span className={`rounded-lg px-2 py-0.5 font-semibold ${outcome.style}`}>{outcome.label}</span>
                  <span className="text-slate-600">{formatTimeFriendly(item.seconds)}</span>
                </p>
                <div className="text-sm font-semibold leading-relaxed text-slate-900"><MathRenderer text={text(q.question_text, q.question_text_hi)} /></div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {q.question_image && <img src={q.question_image} alt={`Picture for question ${number}`} className="max-h-60 max-w-full rounded-xl object-contain" />}
                <ul className="grid gap-2 sm:grid-cols-2">
                  {(q.options || []).map((opt: any) => {
                    const value = opt.canonical_key || opt.option_key;
                    const isCorrect = value === item.solution?.correct_option;
                    const isMine = value === item.selected;
                    return (
                      <li key={opt.id || value} className={`rounded-xl border p-3 text-sm ${isCorrect ? 'border-emerald-600 bg-emerald-50' : isMine ? 'border-rose-400 bg-rose-50' : 'border-slate-200'}`}>
                        <span className="flex gap-2">
                          <span className="font-bold">{opt.display_label || opt.option_key}.</span>
                          <MathRenderer text={text(opt.option_text, opt.option_text_hi)} />
                        </span>
                        {(isCorrect || isMine) && (
                          <span className="mt-1 block text-xs font-semibold">{isCorrect ? (isMine ? 'Your answer, correct' : 'Correct answer') : 'Your answer'}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
                {item.solution && <div className="rounded-xl bg-slate-50 p-4"><Solution solution={item.solution} language={language} /></div>}
                <ReportQuestionButton questionId={q.id} position={number} seenIn={title} />
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
