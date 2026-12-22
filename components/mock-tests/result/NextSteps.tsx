'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { formatDuration, SLOW_SECONDS } from '@/lib/mock-tests/resultAnalysis';
import { drillHref } from '@/lib/mock-tests/deepAnalysis';
import { ReviewImage } from './ReviewImage';
import type { ReviewAnalysis, ReviewQuestion } from './types';

function RetryDrill({ items, onExit }: { items: ReviewQuestion[]; onExit: () => void }) {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [gotRight, setGotRight] = useState(0);
  const [done, setDone] = useState(false);
  const q = items[index];

  if (done || !q) {
    return (
      <section aria-live="polite" className="flex flex-col items-center gap-3 rounded-3xl border-2 border-saffron-400 bg-white p-6 text-center">
        <h2 className="font-display text-xl font-bold text-slate-900">Drill finished</h2>
        <p className="text-sm text-slate-600">You got {gotRight} of {items.length} right this time.</p>
        <button type="button" onClick={onExit} className="min-h-11 rounded-xl bg-slate-900 px-5 text-sm font-bold text-white">
          Back to your result
        </button>
      </section>
    );
  }

  const next = () => {
    if (index < items.length - 1) {
      setIndex(index + 1);
      setChoice(null);
      setChecked(false);
    } else {
      setDone(true);
    }
  };

  return (
    <section aria-label="Retry drill" className="flex flex-col gap-5 rounded-3xl border-2 border-saffron-400 bg-white p-5 shadow-lg sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-saffron-400 px-3 py-1 text-xs font-black text-slate-950">
            {index + 1} of {items.length}
          </span>
          <span className="text-xs font-semibold text-slate-500">Q{q.number} · {q.section_name}</span>
        </div>
        <button type="button" onClick={onExit} className="min-h-10 px-2 text-xs font-bold text-slate-500 hover:text-slate-800">
          Exit drill
        </button>
      </div>
      <div className="text-base font-medium text-slate-900">
        <MathRenderer content={q.question_text || ''} />
        <ReviewImage src={q.question_image} alt={`Picture for question ${q.number}`} />
      </div>
      <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Options">
        {q.options.map((o) => {
          const key = o.canonical_key || o.option_key;
          const selected = choice === key;
          const correct = key === q.correct_option;
          let style = 'border-slate-200 bg-white hover:border-saffron-400 text-slate-800';
          if (checked && correct) style = 'border-emerald-700 bg-emerald-50 text-emerald-950 font-semibold';
          else if (checked && selected) style = 'border-orange-400 bg-orange-50 text-orange-950 font-semibold';
          else if (selected) style = 'border-saffron-500 bg-saffron-50 text-slate-900 font-semibold';
          return (
            <button
              key={o.id || key}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={checked}
              onClick={() => setChoice(key)}
              className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left text-sm transition-colors ${style}`}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-bold">{o.display_label || o.option_key}</span>
              <span className="flex-1 pt-0.5"><MathRenderer content={o.option_text || ''} /><ReviewImage src={o.option_image} alt={`Option ${o.display_label || o.option_key}`} /></span>
            </button>
          );
        })}
      </div>
      {!checked ? (
        <button
          type="button"
          disabled={!choice}
          onClick={() => {
            setChecked(true);
            if (choice === q.correct_option) setGotRight((n) => n + 1);
          }}
          className="min-h-11 self-start rounded-xl bg-saffron-400 px-6 text-sm font-bold text-slate-950 disabled:opacity-40"
        >
          Check answer
        </button>
      ) : (
        <div className="flex flex-col gap-3" aria-live="polite">
          <p className={`text-sm font-bold ${choice === q.correct_option ? 'text-emerald-700' : 'text-orange-700'}`}>
            {choice === q.correct_option ? 'Right this time.' : 'Still wrong. Read the solution below.'}
          </p>
          {(q.explanation || q.explanation_image) && (
            <div className="rounded-xl bg-slate-100 p-4 text-sm text-slate-800">
              <p className="mb-1 text-[13px] font-bold text-brand-800">Solution</p>
              <MathRenderer content={q.explanation || ''} />
              <ReviewImage src={q.explanation_image} alt="Solution" />
            </div>
          )}
          <button type="button" onClick={next} className="min-h-11 self-end rounded-xl bg-brand-600 px-6 text-sm font-bold text-white">
            {index < items.length - 1 ? 'Next question' : 'Finish drill'}
          </button>
        </div>
      )}
    </section>
  );
}

export function NextSteps({ analysis, examSlug }: { analysis: ReviewAnalysis; examSlug: string | null }) {
  const [drilling, setDrilling] = useState(false);
  const wrong = analysis.questions.filter((q) => q.outcome === 'wrong');
  const slowSkipped = analysis.questions.filter((q) => q.outcome === 'skipped' && q.slow);
  const drillItems = [...wrong, ...slowSkipped];
  const practiceHref = examSlug ? `/pyqs/practice?exam=${encodeURIComponent(examSlug)}` : '/pyqs/practice';

  if (drilling) return <RetryDrill items={drillItems} onExit={() => setDrilling(false)} />;
  if (analysis.weakTopics.length === 0 && drillItems.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-5">
      {analysis.weakTopics.length > 0 && (
        <section aria-labelledby="fix-title" className="flex min-w-0 flex-[999_1_520px] flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 id="fix-title" className="font-display text-lg font-bold text-slate-900">
            Fix {analysis.weakTopics.length === 1 ? 'this topic' : `these ${analysis.weakTopics.length === 2 ? 'two' : 'three'} topics`} first
          </h2>
          <ul className="flex flex-col gap-2.5">
            {analysis.weakTopics.map((t) => (
              <li key={t.key} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3.5">
                <div className="flex-[1_1_220px]">
                  <p className="text-[15px] font-semibold text-slate-900">{t.topicName} · {t.sectionName}</p>
                  <p className="text-[13px] text-slate-500">
                    {[t.wrong ? `${t.wrong} wrong` : null, t.skipped ? `${t.skipped} skipped` : null].filter(Boolean).join(', ')}
                    {' · '}avg {formatDuration(t.avgSeconds)} per question
                  </p>
                </div>
                <Link href={drillHref(examSlug, t) || practiceHref} aria-label={`Practise ${t.topicName}`} className="inline-flex min-h-11 items-center rounded-xl bg-brand-50 px-3.5 text-sm font-semibold text-brand-800 hover:bg-brand-100">
                  {drillHref(examSlug, t) ? 'Start a 10-question drill' : 'Practise'}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {drillItems.length > 0 && (
        <section aria-labelledby="retry-title" className="flex flex-[1_1_300px] flex-col justify-between gap-3 rounded-3xl border border-saffron-200 bg-saffron-50 p-5 sm:p-6">
          <div>
            <h2 id="retry-title" className="font-display text-lg font-bold text-saffron-900">
              Retry your {wrong.length ? `${wrong.length} ${wrong.length === 1 ? 'mistake' : 'mistakes'}` : 'slow skips'}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-saffron-900">
              Answer them again without the timer and check each one against its solution.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDrilling(true)}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 text-[15px] font-bold text-white hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Start retry drill
          </button>
          {wrong.length > 0 && slowSkipped.length > 0 && (
            <p className="text-[13px] text-saffron-900">
              Plus {slowSkipped.length} {slowSkipped.length === 1 ? 'question' : 'questions'} you spent {SLOW_SECONDS}s+ on and skipped
            </p>
          )}
        </section>
      )}
    </div>
  );
}
