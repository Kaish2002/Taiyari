'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, CloudOff, Grid3X3, X } from 'lucide-react';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { formatSecondsToTime } from '@/lib/utils/formatters';
import {
  addTime,
  countStatuses,
  emptyAnswer,
  nextUnanswered,
  statusOf,
  type ExamAnswers,
  type ExamQuestion,
  type ExamStatus,
  type SavedExam,
} from '@/lib/exam/examState';

interface ExamScreenProps {
  title: string;
  candidate: string;
  questions: ExamQuestion[];
  initialAnswers: ExamAnswers;
  /** Time of day, in milliseconds, at which the test ends. */
  endsAt: number;
  /** The copy on this device is kept under this name. */
  storageKey: string;
  /** Keeps a copy on the server. Its failure never stops the test. */
  onSave?: (answers: ExamAnswers) => Promise<unknown>;
  /** Hands in the test. When it fails, the screen stays open. */
  onSubmit: (answers: ExamAnswers, isTimeUp: boolean) => Promise<void>;
}

const STATUS_STYLE: Record<ExamStatus, { label: string; className: string }> = {
  answered: { label: 'Answered', className: 'bg-emerald-700 text-white' },
  not_answered: { label: 'Not answered', className: 'bg-rose-600 text-white' },
  not_visited: { label: 'Not visited', className: 'border border-slate-300 bg-white text-slate-700' },
  marked_for_review: { label: 'Marked for review', className: 'bg-violet-700 text-white' },
  answered_and_marked: { label: 'Answered and marked', className: 'bg-violet-700 text-white ring-2 ring-inset ring-emerald-400' },
};
const LEGEND: ExamStatus[] = ['answered', 'not_answered', 'not_visited', 'marked_for_review', 'answered_and_marked'];

const TEXT_SIZES = [
  { label: 'Small text', question: 'text-sm sm:text-base', option: 'text-sm', sample: 'text-xs' },
  { label: 'Medium text', question: 'text-base sm:text-lg', option: 'text-sm sm:text-base', sample: 'text-sm' },
  { label: 'Large text', question: 'text-xl sm:text-2xl', option: 'text-lg sm:text-xl', sample: 'text-lg' },
];
const SIZE_KEY = 'taiyari_exam_text_size';
const SAVE_AFTER_MS = 4000;

const deviceStorage = {
  read(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  write(key: string, value: string) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Private window or full storage: the copy on the server is still there
    }
  },
};

export function readDeviceCopy(storageKey: string): SavedExam | null {
  try {
    return JSON.parse(deviceStorage.read(storageKey) || 'null');
  } catch {
    return null;
  }
}

export function ExamScreen({ title, candidate, questions, initialAnswers, endsAt, storageKey, onSave, onSubmit }: ExamScreenProps) {
  const [answers, setAnswers] = useState<ExamAnswers>(() => ({
    ...initialAnswers,
    [questions[0].id]: { ...(initialAnswers[questions[0].id] || emptyAnswer(questions[0].id)), isVisited: true },
  }));
  const [index, setIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(() => Math.max(0, Math.round((endsAt - Date.now()) / 1000)));
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [size, setSize] = useState(1);
  const [isOffline, setIsOffline] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const grid = useRef<HTMLDialogElement>(null);
  const confirm = useRef<HTMLDialogElement>(null);
  const questionTop = useRef<HTMLDivElement>(null);

  const q = questions[index];
  const answer = answers[q.id];
  const openedAt = useRef(Date.now());
  const live = useRef({ answers, questionId: q.id });
  live.current = { answers, questionId: q.id };

  const sections = useMemo(() => {
    const list: Array<{ name: string; items: number[] }> = [];
    questions.forEach((item, i) => {
      const section = list.find((s) => s.name === item.section);
      if (section) section.items.push(i);
      else list.push({ name: item.section, items: [i] });
    });
    return list;
  }, [questions]);
  const counts = useMemo(() => countStatuses(questions, answers), [questions, answers]);
  const answered = counts.answered + counts.answered_and_marked;
  const hasHindi = useMemo(() => questions.some((item) => item.textHi?.trim()), [questions]);

  /** Everything up to this moment, with the time on the open question. */
  const snapshot = useCallback(
    () => addTime(live.current.answers, live.current.questionId, (Date.now() - openedAt.current) / 1000),
    []
  );

  useEffect(() => {
    const stored = Number(deviceStorage.read(SIZE_KEY));
    if (TEXT_SIZES[stored] && deviceStorage.read(SIZE_KEY)) setSize(stored);
  }, []);

  // Device copy at once, server copy a few seconds after the last change
  useEffect(() => {
    deviceStorage.write(storageKey, JSON.stringify({ answers: snapshot(), savedAt: Date.now() }));
    if (!onSave) return;
    const timer = setTimeout(() => {
      onSave(snapshot()).then(() => setIsOffline(false)).catch(() => setIsOffline(true));
    }, SAVE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [answers, index, onSave, snapshot, storageKey]);

  // A phone may close the page without a word once it is in the background
  useEffect(() => {
    const store = () => {
      if (document.visibilityState !== 'hidden') return;
      deviceStorage.write(storageKey, JSON.stringify({ answers: snapshot(), savedAt: Date.now() }));
      onSave?.(snapshot()).catch(() => undefined);
    };
    const retry = () => onSave?.(snapshot()).then(() => setIsOffline(false)).catch(() => undefined);
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    document.addEventListener('visibilitychange', store);
    window.addEventListener('online', retry);
    window.addEventListener('beforeunload', warn);
    return () => {
      document.removeEventListener('visibilitychange', store);
      window.removeEventListener('online', retry);
      window.removeEventListener('beforeunload', warn);
    };
  }, [onSave, snapshot, storageKey]);

  const submit = useCallback(
    async (isTimeUp: boolean) => {
      setIsSubmitting(true);
      setSubmitError(null);
      try {
        await onSubmit(snapshot(), isTimeUp);
      } catch (err) {
        console.error('Test not submitted:', err);
        setSubmitError('Your test was not submitted. Check your internet and press Submit again. Your answers are safe on this device.');
        setIsSubmitting(false);
        if (!confirm.current?.open) confirm.current?.showModal();
      }
    },
    [onSubmit, snapshot]
  );

  // By the time of day, so a sleeping phone does not stop the clock
  const hasEnded = useRef(false);
  useEffect(() => {
    const tick = () => {
      const left = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0 && !hasEnded.current) {
        hasEnded.current = true;
        submit(true);
      }
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [endsAt, submit]);
  const isOver = secondsLeft === 0;

  const goTo = (target: number) => {
    if (target < 0 || target >= questions.length || isOver) return;
    const next = questions[target];
    const withTime = snapshot();
    setAnswers({ ...withTime, [next.id]: { ...(withTime[next.id] || emptyAnswer(next.id)), isVisited: true } });
    openedAt.current = Date.now();
    setIndex(target);
    grid.current?.close();
    confirm.current?.close();
    questionTop.current?.scrollTo({ top: 0 });
  };

  const change = (part: Partial<ExamAnswers[string]>) => {
    if (isOver) return;
    const changed = { ...live.current.answers, [q.id]: { ...(live.current.answers[q.id] || emptyAnswer(q.id)), isVisited: true, ...part } };
    // At once, so that moving on in the same click takes it along
    live.current.answers = changed;
    setAnswers(changed);
  };

  /** Like the real exam: "Save & next" takes the review mark off, "Mark for review" puts it on. */
  const passOn = (markedForReview: boolean) => {
    change({ markedForReview });
    if (index < questions.length - 1) goTo(index + 1);
    else confirm.current?.showModal();
  };

  const say = (en: string, hi?: string | null) => (language === 'hi' && hi?.trim() ? hi : en);
  const style = TEXT_SIZES[size];
  // Spoken once at these moments instead of every second
  const warning = secondsLeft === 0 ? 'Time is up.' : secondsLeft <= 60 ? 'Less than one minute left.' : secondsLeft <= 300 ? 'Less than five minutes left.' : '';

  const questionGrid = (
    <div className="space-y-5">
      {sections.map((section) => (
        <section key={section.name} aria-label={section.name}>
          <h3 className="mb-2 flex justify-between gap-2 text-sm font-bold text-slate-800">
            <span>{section.name}</span>
            <span className="shrink-0 font-semibold text-slate-600">
              {section.items.filter((i) => answers[questions[i].id]?.selectedOption).length} of {section.items.length}
            </span>
          </h3>
          <div className="grid grid-cols-6 gap-2 lg:grid-cols-5">
            {section.items.map((i) => {
              const status = statusOf(answers[questions[i].id]);
              return (
                <button
                  key={questions[i].id}
                  type="button"
                  aria-label={`Question ${i + 1}, ${STATUS_STYLE[status].label.toLowerCase()}`}
                  aria-current={i === index ? 'true' : undefined}
                  onClick={() => goTo(i)}
                  className={`h-11 rounded-xl text-sm font-bold ${STATUS_STYLE[status].className} ${i === index ? 'outline outline-[3px] outline-offset-2 outline-slate-900' : ''}`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );

  const legend = (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs text-slate-700">
      {LEGEND.map((status) => (
        <li key={status} className="flex items-center gap-2">
          <span className={`flex h-7 min-w-7 items-center justify-center rounded-lg px-1 font-bold ${STATUS_STYLE[status].className}`}>{counts[status]}</span>
          {STATUS_STYLE[status].label}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-50 text-slate-900">
      <header className="flex shrink-0 items-center justify-between gap-3 bg-slate-900 px-3 py-2 text-white sm:px-5">
        <div className="min-w-0">
          <h1 className="truncate text-sm font-bold sm:text-base">{title}</h1>
          <p className="truncate text-xs text-slate-300">{candidate}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-base font-bold tabular-nums ${secondsLeft <= 300 ? 'bg-rose-600' : 'bg-slate-800'}`}>
            <Clock className="hidden h-4 w-4 sm:block" aria-hidden="true" />
            <span className="sr-only">Time left</span>
            {formatSecondsToTime(secondsLeft)}
          </span>
          <button type="button" disabled={isSubmitting} onClick={() => confirm.current?.showModal()} className="min-h-11 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-60">
            {isSubmitting ? 'Submitting...' : 'Submit'}
          </button>
        </div>
      </header>
      <p aria-live="assertive" className="sr-only">{warning}</p>

      {sections.length > 1 && (
        <nav aria-label="Sections" className="flex shrink-0 gap-2 overflow-x-auto border-b border-slate-200 bg-white px-3 py-2 sm:px-5">
          {sections.map((section) => {
            const isOpen = section.name === q.section;
            return (
              <button
                key={section.name}
                type="button"
                aria-current={isOpen ? 'true' : undefined}
                onClick={() => goTo(section.items[0])}
                className={`min-h-10 shrink-0 rounded-xl px-4 text-sm font-semibold ${isOpen ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
              >
                {section.name}
              </button>
            );
          })}
        </nav>
      )}

      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2 sm:px-6">
            <button type="button" onClick={() => grid.current?.showModal()} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 px-3 text-sm font-bold lg:hidden">
              <Grid3X3 className="h-4 w-4" aria-hidden="true" />
              Question {index + 1} of {questions.length}
            </button>
            <p className="hidden text-base font-bold lg:block">Question {index + 1} of {questions.length}</p>
            <div className="flex items-center gap-2">
              <span className="hidden text-sm text-slate-600 sm:inline">+{q.marks} right, {q.negative ? `−${q.negative}` : '0'} wrong</span>
              {hasHindi && (
                <button type="button" onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')} className="min-h-10 rounded-xl border border-slate-300 px-3 text-sm font-semibold">
                  {language === 'en' ? 'हिंदी' : 'English'}
                </button>
              )}
              <div role="group" aria-label="Text size" className="flex rounded-xl border border-slate-300">
                {TEXT_SIZES.map((s, i) => (
                  <button
                    key={s.label}
                    type="button"
                    aria-label={s.label}
                    aria-pressed={size === i}
                    onClick={() => {
                      setSize(i);
                      deviceStorage.write(SIZE_KEY, String(i));
                    }}
                    className={`flex h-10 w-9 items-center justify-center font-bold first:rounded-l-xl last:rounded-r-xl ${s.sample} ${size === i ? 'bg-slate-900 text-white' : 'text-slate-700'}`}
                  >
                    A
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div ref={questionTop} className="min-h-0 flex-1 overflow-y-auto bg-white">
            <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-8">
              {language === 'hi' && !q.textHi?.trim() && (
                <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">इस प्रश्न का हिंदी अनुवाद उपलब्ध नहीं है।</p>
              )}
              <div className={`font-medium leading-relaxed ${style.question}`}>
                <MathRenderer content={say(q.text, q.textHi)} />
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {q.image && <img src={q.image} alt={`Picture for question ${index + 1}`} className="max-h-96 max-w-full rounded-xl border border-slate-200 object-contain" />}

              <div role="radiogroup" aria-label={`Options for question ${index + 1}`} className="space-y-3">
                {q.options.map((option) => {
                  const isSelected = answer?.selectedOption === option.key;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={isOver}
                      onClick={() => change({ selectedOption: option.key })}
                      className={`flex min-h-14 w-full items-start gap-3 rounded-2xl border-2 p-4 text-left ${isSelected ? 'border-brand-600 bg-brand-50' : 'border-slate-200 bg-white hover:border-slate-400'}`}
                    >
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${isSelected ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 text-slate-700'}`}>{option.label}</span>
                      <span className={`min-w-0 flex-1 space-y-2 pt-0.5 ${style.option}`}>
                        <MathRenderer content={say(option.text, option.textHi)} />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {option.image && <img src={option.image} alt={`Option ${option.label}`} className="max-h-40 max-w-full rounded-lg object-contain" />}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
                <button type="button" disabled={!answer?.selectedOption || isOver} onClick={() => change({ selectedOption: null })} className="min-h-11 rounded-xl px-3 text-sm font-semibold text-slate-700 underline disabled:text-slate-400 disabled:no-underline">
                  Clear answer
                </button>
                {isOffline && (
                  <p role="status" className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-800">
                    <CloudOff className="h-4 w-4" aria-hidden="true" /> No connection. Keep going, your answers are saved on this device.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 border-t border-slate-200 bg-white px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:justify-between sm:px-6">
            <button type="button" disabled={index === 0 || isOver} onClick={() => goTo(index - 1)} aria-label="Previous question" className="inline-flex min-h-12 items-center gap-1 rounded-xl border border-slate-300 px-3 text-sm font-bold text-slate-800 disabled:opacity-40 sm:px-5">
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              <span className="hidden sm:inline">Previous</span>
            </button>
            <div className="flex flex-1 gap-2 sm:flex-none">
              <button type="button" disabled={isOver} onClick={() => passOn(true)} className="min-h-12 flex-1 rounded-xl border-2 border-violet-700 px-3 text-sm font-bold text-violet-800 hover:bg-violet-50 disabled:opacity-40 sm:flex-none sm:px-5">
                Mark for review
              </button>
              <button type="button" disabled={isOver} onClick={() => passOn(false)} className="inline-flex min-h-12 flex-1 items-center justify-center gap-1 rounded-xl bg-brand-600 px-3 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-40 sm:flex-none sm:px-6">
                Save &amp; next
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <aside aria-label="All questions" className="hidden w-80 shrink-0 flex-col border-l border-slate-200 bg-slate-50 lg:flex">
          <div className="border-b border-slate-200 bg-white p-4">{legend}</div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">{questionGrid}</div>
        </aside>
      </div>

      {/* All questions, on phones */}
      <dialog
        ref={grid}
        aria-label="All questions"
        onClick={(e) => e.target === grid.current && grid.current?.close()}
        className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[80dvh] w-full max-w-none rounded-t-3xl bg-white p-0 text-slate-900 backdrop:bg-slate-900/60 lg:hidden"
      >
        <div className="flex max-h-[80dvh] flex-col">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <h2 className="text-base font-bold">All questions</h2>
            <button type="button" aria-label="Close" onClick={() => grid.current?.close()} className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-slate-100"><X className="h-5 w-5" aria-hidden="true" /></button>
          </div>
          <div className="space-y-5 overflow-y-auto p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            {legend}
            {questionGrid}
          </div>
        </div>
      </dialog>

      <dialog
        ref={confirm}
        aria-labelledby="submit-title"
        // After the time is up there is nothing to go back to
        onCancel={(e) => (isOver || isSubmitting) && e.preventDefault()}
        className="w-[min(28rem,calc(100vw-2rem))] rounded-3xl p-0 text-slate-900 backdrop:bg-slate-900/70"
      >
        <div className="space-y-5 p-6">
          <h2 id="submit-title" className="font-display text-xl font-bold">{isOver ? 'Time is up' : 'Submit the test?'}</h2>
          {submitError && <p role="alert" className="rounded-2xl bg-rose-50 p-4 text-sm font-semibold text-rose-800">{submitError}</p>}
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[
              ['Answered', answered],
              ['Not answered', questions.length - answered],
              ['For review', counts.marked_for_review + counts.answered_and_marked],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-slate-50 p-3">
                <dt className="text-xs text-slate-600">{label}</dt>
                <dd className="font-display text-xl font-bold">{value}</dd>
              </div>
            ))}
          </dl>
          {!isOver && <p className="text-sm text-slate-600">You cannot change your answers after this. {formatSecondsToTime(secondsLeft)} left.</p>}
          <div className="flex flex-col gap-2">
            <button type="button" disabled={isSubmitting} onClick={() => submit(isOver)} className="min-h-12 rounded-xl bg-emerald-700 px-5 text-base font-bold text-white hover:bg-emerald-800 disabled:opacity-60">
              {isSubmitting ? 'Submitting...' : 'Submit test'}
            </button>
            {!isOver && (
              <>
                {answered < questions.length && (
                  <button type="button" disabled={isSubmitting} onClick={() => goTo(nextUnanswered(questions, answers, index))} className="min-h-12 rounded-xl border border-slate-300 px-5 text-sm font-bold text-slate-800">
                    Go to the next unanswered question
                  </button>
                )}
                <button type="button" disabled={isSubmitting} onClick={() => confirm.current?.close()} className="min-h-12 rounded-xl px-5 text-sm font-bold text-slate-700">
                  Back to the test
                </button>
              </>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}
