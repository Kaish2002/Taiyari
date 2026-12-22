'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  KeyRound,
  ListChecks,
  PlayCircle,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { ReportQuestionButton } from '@/components/questions/ReportQuestionButton';
import {
  attemptDurationSeconds,
  formatClock,
  scoreAttempt,
  type AttemptQuestion,
} from '@/lib/pyq/attempt';

interface PyqLiveAttemptProps {
  title: string;
  examName: string;
  paperSlug: string;
  durationMinutes: number | null;
  /** Exam marking scheme used for unset marks, e.g. "SSC CGL Tier 1". */
  schemeLabel?: string | null;
  questions: AttemptQuestion[];
}

/** Question / option / explanation figure. Signed storage URLs, so a plain img. */
function QImage({ src, alt, small = false }: { src: string | null; alt: string; small?: boolean }) {
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={`mt-3 h-auto max-w-full rounded-xl bg-white ring-1 ring-slate-200 ${small ? 'max-h-40' : 'max-h-[420px]'} object-contain`}
    />
  );
}

type Phase = 'intro' | 'running' | 'done';

export function PyqLiveAttempt({ title, examName, paperSlug, durationMinutes, schemeLabel, questions }: PyqLiveAttemptProps) {
  const total = attemptDurationSeconds(durationMinutes, questions.length);
  const [phase, setPhase] = useState<Phase>('intro');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [remaining, setRemaining] = useState(total);
  const [confirming, setConfirming] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const endsAt = useRef<number>(0);

  const submit = useCallback(() => {
    setConfirming(false);
    setPhase('done');
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    if (phase !== 'running') return;
    const tick = () => {
      const left = Math.round((endsAt.current - Date.now()) / 1000);
      setRemaining(Math.max(0, left));
      if (left <= 0) submit();
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [phase, submit]);

  // Warn before leaving mid-attempt.
  useEffect(() => {
    if (phase !== 'running') return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [phase]);

  const start = () => {
    endsAt.current = Date.now() + total * 1000;
    setAnswers({});
    setFlagged({});
    setIndex(0);
    setRemaining(total);
    setPhase('running');
    window.scrollTo({ top: 0 });
  };

  const result = useMemo(() => scoreAttempt(questions, answers), [questions, answers]);
  const answeredCount = Object.keys(answers).length;
  const marking = useMemo(() => {
    const marks = new Set(questions.map((q) => q.marks));
    const negs = new Set(questions.map((q) => q.negative));
    const m = marks.size === 1 ? `+${[...marks][0]}` : 'Per question';
    const n = negs.size === 1 ? ([...negs][0] ? `−${[...negs][0]}` : 'No negative') : 'varies';
    return `${m} / ${n}`;
  }, [questions]);

  if (phase === 'intro') {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl">
          <Link href="/pyqs" className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-900">
            <ArrowLeft className="h-3.5 w-3.5" /> All papers
          </Link>
          <div className="mt-4 overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200">
            <div className="bg-navy-950 px-6 py-7 text-white sm:px-8">
              <p className="text-xs font-bold uppercase tracking-wider text-saffron-300">Attempt live · {examName}</p>
              <h1 className="mt-2 font-display text-2xl font-extrabold leading-tight sm:text-3xl">{title}</h1>
            </div>
            <dl className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100 text-center">
              {[
                { label: 'Questions', value: questions.length },
                { label: 'Time', value: formatClock(total) },
                { label: 'Marking', value: marking },
              ].map((s) => (
                <div key={s.label} className="px-3 py-4">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{s.label}</dt>
                  <dd className="mt-1 font-display text-base font-extrabold text-slate-900 sm:text-lg">{s.value}</dd>
                </div>
              ))}
            </dl>
            <ul className="space-y-2 px-6 py-6 text-sm text-slate-600 sm:px-8">
              <li>• The timer starts when you press Start and the paper submits itself when time runs out.</li>
              <li>• Move freely between questions, flag ones to revisit, and change answers until you submit.</li>
              <li>• After submitting you’ll see your score, the answer key and explanations.</li>
              {schemeLabel && <li>• Marking follows the standard {schemeLabel} scheme.</li>}
              <li className="text-slate-400">• This practice attempt isn’t saved to your profile yet.</li>
            </ul>
            <div className="flex flex-wrap gap-3 px-6 pb-7 sm:px-8">
              <button
                type="button"
                onClick={start}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-brand-600/30 hover:bg-brand-700"
              >
                <PlayCircle className="h-4 w-4" /> Start attempt
              </button>
              <Link
                href={`/pyqs/${paperSlug}`}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                View paper instead
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200">
            <div className="bg-navy-950 px-6 py-7 text-white sm:px-8">
              <p className="text-xs font-bold uppercase tracking-wider text-saffron-300">Result · {examName}</p>
              <h1 className="mt-2 font-display text-2xl font-extrabold">{title}</h1>
              <p className="mt-4 font-display text-4xl font-extrabold">
                {result.score}
                <span className="text-lg font-bold text-white/50"> / {result.maxScore}</span>
              </p>
              <p className="mt-1 text-sm text-white/60">Time used {formatClock(total - remaining)}</p>
            </div>
            <dl className="grid grid-cols-2 gap-px bg-slate-100 sm:grid-cols-4">
              {[
                { label: 'Correct', value: result.correct, tone: 'text-emerald-600' },
                { label: 'Wrong', value: result.wrong, tone: 'text-rose-600' },
                { label: 'Skipped', value: result.skipped, tone: 'text-slate-500' },
                { label: 'Accuracy', value: `${result.accuracy}%`, tone: 'text-brand-600' },
              ].map((s) => (
                <div key={s.label} className="bg-white px-4 py-4 text-center">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{s.label}</dt>
                  <dd className={`mt-1 font-display text-2xl font-extrabold ${s.tone}`}>{s.value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-3 px-6 py-5 sm:px-8">
              <button
                type="button"
                onClick={start}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-700"
              >
                <RotateCcw className="h-4 w-4" /> Try again
              </button>
              <Link
                href={`/pyqs/${paperSlug}#answer-key`}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
              >
                <KeyRound className="h-4 w-4" /> Answer key
              </Link>
              <Link
                href="/pyqs"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
              >
                More papers
              </Link>
            </div>
          </div>

          <h2 className="mb-4 mt-10 font-display text-lg font-extrabold text-slate-900">Review</h2>
          <ol className="space-y-4">
            {questions.map((q) => {
              const mine = answers[q.id];
              const ok = mine && mine === q.correct;
              return (
                <li key={q.id} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                        !mine ? 'bg-slate-100 text-slate-500' : ok ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {q.number}
                    </span>
                    <div className="min-w-0 flex-1 text-sm text-slate-800">
                      <MathRenderer content={q.text} />
                      <QImage src={q.image} alt={`Question ${q.number} figure`} />
                      <ul className="mt-3 space-y-1.5">
                        {q.options.map((o) => {
                          const isCorrect = o.key === q.correct;
                          const isMine = o.key === mine;
                          return (
                            <li
                              key={o.key}
                              className={`flex items-start gap-2 rounded-lg px-3 py-2 text-[13px] ring-1 ${
                                isCorrect
                                  ? 'bg-emerald-50 ring-emerald-200'
                                  : isMine
                                    ? 'bg-rose-50 ring-rose-200'
                                    : 'bg-white ring-slate-100'
                              }`}
                            >
                              <span className="font-bold text-slate-500">{o.key}.</span>
                              <span className="flex-1">
                                <MathRenderer content={o.text} />
                                <QImage src={o.image} alt={`Option ${o.key}`} small />
                              </span>
                              {isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />}
                              {isMine && !isCorrect && <XCircle className="h-4 w-4 shrink-0 text-rose-600" />}
                            </li>
                          );
                        })}
                      </ul>
                      {q.explanation && (
                        <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-[13px] text-slate-600">
                          <span className="font-bold text-slate-700">Explanation: </span>
                          <MathRenderer content={q.explanation} />
                          <QImage src={q.explanationImage} alt={`Explanation for question ${q.number}`} />
                        </div>
                      )}
                      {!q.explanation && q.explanationImage && (
                        <QImage src={q.explanationImage} alt={`Explanation for question ${q.number}`} />
                      )}
                      <div className="mt-3">
                        <ReportQuestionButton questionId={q.id} position={q.number} seenIn={title} />
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    );
  }

  const q = questions[index];
  const lowTime = remaining <= 60;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top bar */}
      <div className="sticky top-14 z-30 border-b border-slate-200 bg-white/95 backdrop-blur sm:top-16 lg:top-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-slate-500">{examName}</p>
            <p className="truncate font-display text-sm font-extrabold text-slate-900">{title}</p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 font-mono text-sm font-bold tabular-nums ${
                lowTime ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' : 'bg-slate-100 text-slate-800'
              }`}
              aria-live="polite"
            >
              <Clock className="h-4 w-4" /> {formatClock(remaining)}
            </span>
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-xs font-bold text-white hover:bg-brand-700 sm:px-4"
            >
              <Send className="h-4 w-4" /> Submit
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_280px]">
        {/* Question */}
        <div className="rounded-3xl bg-white p-5 ring-1 ring-slate-200 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Question {index + 1} of {questions.length}
            </p>
            <button
              type="button"
              onClick={() => setFlagged((f) => ({ ...f, [q.id]: !f[q.id] }))}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                flagged[q.id] ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
            >
              <Flag className="h-3.5 w-3.5" /> {flagged[q.id] ? 'Flagged' : 'Flag'}
            </button>
          </div>
          <div className="mt-4 text-base leading-relaxed text-slate-900">
            <MathRenderer content={q.text} />
            <QImage src={q.image} alt={`Question ${index + 1} figure`} />
          </div>
          <div className="mt-6 space-y-2.5" role="radiogroup" aria-label={`Options for question ${index + 1}`}>
            {q.options.map((o) => {
              const selected = answers[q.id] === o.key;
              return (
                <button
                  key={o.key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setAnswers((a) => ({ ...a, [q.id]: o.key }))}
                  className={`flex w-full items-start gap-3 rounded-2xl px-4 py-3 text-left text-sm transition ${
                    selected
                      ? 'bg-brand-50 text-brand-900 ring-2 ring-brand-500'
                      : 'bg-white text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300'
                  }`}
                >
                  <span
                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                      selected ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {o.key}
                  </span>
                  <span className="flex-1 pt-0.5">
                    <MathRenderer content={o.text} />
                    <QImage src={o.image} alt={`Option ${o.key}`} small />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={() =>
                setAnswers((a) => {
                  const next = { ...a };
                  delete next[q.id];
                  return next;
                })
              }
              disabled={!answers[q.id]}
              className="text-xs font-bold text-slate-500 hover:text-slate-900 disabled:opacity-40"
            >
              Clear answer
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIndex((i) => Math.max(0, i - 1))}
                disabled={index === 0}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" /> Previous
              </button>
              {index < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setIndex((i) => Math.min(questions.length - 1, i + 1))}
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
                >
                  Next <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirming(true)}
                  className="inline-flex items-center gap-1 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-700"
                >
                  Finish <Send className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Palette */}
        <aside className="lg:sticky lg:top-40 lg:self-start">
          <button
            type="button"
            onClick={() => setShowPalette((s) => !s)}
            className="mb-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-700 ring-1 ring-slate-200 lg:hidden"
          >
            <ListChecks className="h-4 w-4" /> {showPalette ? 'Hide' : 'Show'} question palette ({answeredCount}/{questions.length})
          </button>
          <div className={`${showPalette ? 'block' : 'hidden'} rounded-3xl bg-white p-5 ring-1 ring-slate-200 lg:block`}>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Answered {answeredCount} / {questions.length}
            </p>
            <div className="mt-4 grid grid-cols-6 gap-2">
              {questions.map((item, i) => {
                const answered = Boolean(answers[item.id]);
                const isFlagged = flagged[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setIndex(i);
                      setShowPalette(false);
                    }}
                    aria-label={`Question ${i + 1}${answered ? ', answered' : ''}${isFlagged ? ', flagged' : ''}`}
                    className={`relative h-9 rounded-lg text-xs font-bold transition ${
                      i === index ? 'ring-2 ring-slate-900 ring-offset-1' : ''
                    } ${answered ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                  >
                    {i + 1}
                    {isFlagged && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white" />}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-3 text-[11px] font-medium text-slate-500">
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-emerald-500" /> Answered</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-slate-200" /> Not answered</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Flagged</span>
            </div>
          </div>
        </aside>
      </div>

      {confirming && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 sm:items-center" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
            <p className="font-display text-lg font-extrabold text-slate-900">Submit the paper?</p>
            <p className="mt-2 text-sm text-slate-600">
              You’ve answered {answeredCount} of {questions.length} questions
              {questions.length - answeredCount > 0 ? `; ${questions.length - answeredCount} left blank` : ''}. Time left{' '}
              {formatClock(remaining)}.
            </p>
            <div className="mt-6 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="flex-1 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                Keep going
              </button>
              <button
                type="button"
                onClick={submit}
                className="flex-1 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
