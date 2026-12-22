'use client';

import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, XCircle } from 'lucide-react';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { ReportQuestionButton } from '@/components/questions/ReportQuestionButton';
import { formatDuration, formatMarks } from '@/lib/mock-tests/resultAnalysis';
import { ReviewImage } from './ReviewImage';
import { labelFor, type ReviewAnalysis, type ReviewQuestion } from './types';

export type ReviewFilter = 'wrong' | 'skipped' | 'slow' | 'flagged' | 'correct' | 'all';

export function matchesFilter(q: ReviewQuestion, f: ReviewFilter) {
  switch (f) {
    case 'wrong': return q.outcome === 'wrong';
    case 'skipped': return q.outcome === 'skipped';
    case 'correct': return q.outcome === 'correct';
    case 'slow': return q.slow;
    case 'flagged': return Boolean(q.marked_for_review);
    default: return true;
  }
}

function OutcomeTag({ q }: { q: ReviewQuestion }) {
  if (q.outcome === 'correct') return <span className="text-[13px] font-bold text-emerald-700">Right · +{formatMarks(q.marks)}</span>;
  if (q.outcome === 'wrong') {
    return <span className="text-[13px] font-bold text-orange-700">Wrong · {q.negative_marks ? `−${formatMarks(q.negative_marks)}` : '0'}</span>;
  }
  return <span className="text-[13px] font-bold text-slate-600">Skipped · 0</span>;
}

function QuestionCard({ q, testTitle, inHindi, open, onToggle }: { q: ReviewQuestion; testTitle: string; inHindi: boolean; open: boolean; onToggle: () => void }) {
  const say = (en: string | null, hi?: string | null) => (inHindi && hi?.trim() ? hi : en || '');
  const tag = (
    <span className="rounded-lg bg-brand-50 px-2.5 py-0.5 text-[13px] font-bold text-brand-800">
      Q{q.number} · {q.section_name}
    </span>
  );
  const time = formatDuration(q.time_spent_seconds ?? 0);

  return (
    <li id={`review-${q.id}`} className="scroll-mt-24 rounded-2xl border border-slate-200">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full flex-wrap items-center gap-3 rounded-2xl px-4 py-3.5 text-left hover:bg-slate-50 sm:px-5"
      >
        {tag}
        {!open && (
          <span className="min-w-0 flex-[1_1_260px] truncate text-sm text-slate-700">
            {(q.question_text || '').replace(/<[^>]+>/g, '').replace(/\$+/g, '').slice(0, 160)}
          </span>
        )}
        {open && (
          <span className="flex flex-1 flex-wrap items-center gap-2 text-[13px] text-slate-500">
            {q.topic_name && <span>{q.topic_name}</span>}
            {q.difficulty && <span className="capitalize">· {q.difficulty}</span>}
            <span className={`rounded-lg px-2 py-0.5 font-semibold ${q.slow ? 'bg-orange-50 text-orange-800' : 'bg-slate-100 text-slate-600'}`}>{time}</span>
            {q.marked_for_review && <span className="rounded-lg bg-brand-50 px-2 py-0.5 font-semibold text-brand-700">Flagged</span>}
          </span>
        )}
        {!open && <span className="text-[13px] text-slate-500">{time}</span>}
        <OutcomeTag q={q} />
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div className="flex flex-col gap-3.5 px-4 pb-5 sm:px-5">
          <div className="text-base font-medium leading-relaxed text-slate-900">
            <MathRenderer content={say(q.question_text, q.question_text_hi)} />
            <ReviewImage src={q.question_image} alt={`Picture for question ${q.number}`} />
          </div>
          <ul className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            {q.options.map((o) => {
              const key = o.canonical_key || o.option_key;
              const isCorrect = key === q.correct_option;
              const isMine = key === q.selected_option;
              const style = isCorrect
                ? 'border-2 border-emerald-700 bg-emerald-50 text-emerald-950 font-semibold'
                : isMine
                  ? 'border-2 border-orange-400 bg-orange-50 text-orange-950 font-semibold'
                  : 'border border-slate-200 bg-slate-50 text-slate-700';
              return (
                <li key={o.id || key} className={`flex items-start justify-between gap-3 rounded-xl px-3.5 py-3 ${style}`}>
                  <span className="flex gap-2">
                    <span className="font-bold">{o.display_label || o.option_key}.</span>
                    <span>
                      <MathRenderer content={say(o.option_text, o.option_text_hi)} />
                      <ReviewImage src={o.option_image} alt={`Option ${o.display_label || o.option_key}`} />
                    </span>
                  </span>
                  {isCorrect && (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs"><CheckCircle2 className="h-4 w-4" aria-hidden="true" />{isMine ? 'Your answer · correct' : 'Correct'}</span>
                  )}
                  {isMine && !isCorrect && (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs"><XCircle className="h-4 w-4" aria-hidden="true" />Your answer</span>
                  )}
                </li>
              );
            })}
          </ul>
          {q.outcome === 'skipped' && q.correct_option && (
            <p className="text-[13px] text-slate-600">You skipped this. The answer is {labelFor(q, q.correct_option)}.</p>
          )}
          {q.explanation || q.explanation_image ? (
            <div className="rounded-xl bg-slate-100 p-4">
              <p className="text-[13px] font-bold text-brand-800">Solution</p>
              <div className="mt-1 text-sm leading-relaxed text-slate-800">
                <MathRenderer content={say(q.explanation, q.explanation_hi)} />
                <ReviewImage src={q.explanation_image} alt="Solution" />
              </div>
            </div>
          ) : (
            <p className="text-[13px] text-slate-500">No written solution for this question yet.</p>
          )}
          {(q.cohort_correct_pct !== null && q.cohort_correct_pct !== undefined) && (
            <p className="text-[13px] text-slate-600">
              {q.cohort_correct_pct}% of students got this right
              {q.cohort_avg_correct_seconds ? ` · they took ${formatDuration(Number(q.cohort_avg_correct_seconds))} on average` : ''}
            </p>
          )}
          <div>
            <ReportQuestionButton questionId={q.id} position={q.number} seenIn={testTitle} />
          </div>
        </div>
      )}
    </li>
  );
}

export function AnswerReview({
  testTitle,
  analysis,
  filter,
  onFilter,
  openIds,
  onToggle,
}: {
  testTitle: string;
  analysis: ReviewAnalysis;
  filter: ReviewFilter;
  onFilter: (f: ReviewFilter) => void;
  openIds: Set<string>;
  onToggle: (id: string) => void;
}) {
  const { totals, questions } = analysis;
  const [inHindi, setInHindi] = useState(false);
  const hasHindi = questions.some((q) => q.question_text_hi?.trim());
  const tabs: { id: ReviewFilter; label: string; count: number }[] = [
    { id: 'wrong', label: 'Wrong', count: totals.wrong },
    { id: 'skipped', label: 'Skipped', count: totals.skipped },
    { id: 'slow', label: 'Slow', count: totals.slow },
    { id: 'flagged', label: 'Flagged', count: totals.marked },
    { id: 'correct', label: 'Right', count: totals.correct },
    { id: 'all', label: 'All', count: totals.questions },
  ];
  const shown = questions.filter((q) => matchesFilter(q, filter));

  return (
    <section id="review" aria-labelledby="review-title" className="scroll-mt-20 flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="review-title" className="font-display text-lg font-bold text-slate-900">Review answers</h2>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show questions">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onFilter(t.id)}
              aria-pressed={filter === t.id}
              className={`min-h-10 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${
                filter === t.id ? 'bg-brand-950 text-white' : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {t.label} {t.count}
            </button>
          ))}
          {hasHindi && (
            <button type="button" onClick={() => setInHindi(!inHindi)} className="min-h-10 rounded-full border border-slate-300 bg-white px-3.5 text-[13px] font-semibold text-slate-700">
              {inHindi ? 'English' : 'हिंदी'}
            </button>
          )}
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="rounded-2xl bg-slate-50 p-5 text-center text-sm text-slate-600">No questions here.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {shown.map((q) => (
            <QuestionCard key={q.id} q={q} testTitle={testTitle} inHindi={inHindi} open={openIds.has(q.id)} onToggle={() => onToggle(q.id)} />
          ))}
        </ul>
      )}
    </section>
  );
}
