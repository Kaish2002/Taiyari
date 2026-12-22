'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bookmark, CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { loadPracticeQuestions } from '@/lib/taxonomy';
import { randomizeQuestionsOptions } from '@/lib/utils/randomizeOptions';
import { formatSecondsToTime } from '@/lib/utils/formatters';
import { fetchSolutions, type QuestionSolution } from '@/lib/practice/solutions';
import { getPracticePlan, type PracticeScope } from '@/lib/practice/practicePlan';
import { recordPracticeAttempts, type PracticeAttemptInput } from '@/lib/practice/recordPracticeAttempts';
import {
  afterAnswer,
  drillSecondsPerQuestion,
  likelyNext,
  pickNext,
  startState,
  type Level,
  type LevelState,
  type NextQuestion,
  type PracticePlan,
} from '@/lib/practice/adaptive';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { ReportQuestionButton } from '@/components/questions/ReportQuestionButton';
import { PracticeSummary } from './PracticeSummary';
import { Solution } from './Solution';

export interface PracticeSettings {
  /** practice: solution after every question. drill: timed, solutions at the end. */
  mode: 'practice' | 'drill';
  scope: PracticeScope;
  examName: string;
  examSlug: string;
  title: string;
  /** Number of questions; practice without one goes on until the student stops. */
  count?: number;
  /** Keep to one difficulty instead of adapting. */
  only?: Level | null;
  /** Ask this question first (links from bookmarks and the home page). */
  firstQuestionId?: string;
}

/** One question of the session with the student's answer. */
export interface PracticeItem {
  question: any;
  meta: NextQuestion;
  selected: string | null;
  seconds: number;
  /** Checked or passed: the answer cannot change any more. */
  isDone: boolean;
  solution: QuestionSolution | null;
}

interface PracticeSessionProps {
  settings: PracticeSettings;
  studentId: string | null;
  asGuest: boolean;
  initialLanguage: 'en' | 'hi';
  /** Called once, after the first answer is saved. */
  onFirstSaved: () => void;
  onExit: () => void;
  onRestart: () => void;
  onPracticeTopic: (topic: { id: string; sectionId: string }) => void;
}

const LEVEL_NAMES: Record<Level, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

export function PracticeSession({ settings, studentId, asGuest, initialLanguage, onFirstSaved, onExit, onRestart, onPracticeTopic }: PracticeSessionProps) {
  const { mode, scope, only, count } = settings;
  const isDrill = mode === 'drill';

  const [items, setItems] = useState<PracticeItem[]>([]);
  const [status, setStatus] = useState<'loading' | 'open' | 'finished' | 'empty' | 'failed'>('loading');
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState<LevelState>(startState('easy'));
  const [notice, setNotice] = useState('');
  const [language, setLanguage] = useState(initialLanguage);
  const [bookmarks, setBookmarks] = useState<Set<string>>(new Set());
  const [secondsLeft, setSecondsLeft] = useState(count ? count * drillSecondsPerQuestion(settings.examSlug) : 0);
  const [ranOut, setRanOut] = useState(false);

  const plan = useRef<PracticePlan | null>(null);
  const cache = useRef(new Map<string, any>());
  const used = useRef(new Set<string>());
  const unsaved = useRef<PracticeAttemptInput[]>([]);
  const hasSaved = useRef(false);
  const openedAt = useRef(Date.now());
  const card = useRef<HTMLDivElement>(null);

  const load = useCallback(async (ids: string[]) => {
    const missing = ids.filter((id) => !cache.current.has(id));
    if (missing.length === 0) return;
    // Shuffled once, so the options stay in place while the student looks at them
    const loaded = randomizeQuestionsOptions(await loadPracticeQuestions(missing), `practice_${Date.now()}`);
    loaded.forEach((q: any) => cache.current.set(q.id, q));
  }, []);

  /** Shows the next question for this level. False when there is none left. */
  const showNext = useCallback(
    async (state: LevelState): Promise<boolean> => {
      let isFresh = false;
      for (;;) {
        const next = pickNext(plan.current!, state, used.current, only);
        if (!next) {
          if (isFresh) return false;
          // The queues hold a limited number of questions: ask for the next ones
          plan.current = await getPracticePlan(scope, asGuest);
          isFresh = true;
          continue;
        }
        await load([next.id]);
        used.current.add(next.id);
        const question = cache.current.get(next.id);
        if (!question) continue; // taken offline a moment ago
        setItems((prev) => [...prev, { question, meta: next, selected: null, seconds: 0, isDone: false, solution: null }]);
        openedAt.current = Date.now();
        load(likelyNext(plan.current!, state, used.current, only)).catch(() => undefined);
        return true;
      }
    },
    [asGuest, load, only, scope]
  );

  const start = useCallback(async () => {
    setStatus('loading');
    setItems([]);
    used.current = new Set();
    try {
      plan.current = await getPracticePlan(scope, asGuest);
      const state = startState(only || plan.current.start_level);
      setLevel(state);
      const first = settings.firstQuestionId;
      if (first) {
        await load([first]);
        const question = cache.current.get(first);
        if (question) {
          used.current.add(first);
          const meta = { id: first, level: (question.difficulty as Level) || 'medium', isReview: false };
          setItems([{ question, meta, selected: null, seconds: 0, isDone: false, solution: null }]);
          openedAt.current = Date.now();
          setStatus('open');
          return;
        }
      }
      setStatus((await showNext(state)) ? 'open' : 'empty');
    } catch (err) {
      console.error('Practice could not start:', err);
      setStatus('failed');
    }
  }, [asGuest, load, only, scope, settings.firstQuestionId, showNext]);

  const hasStarted = useRef(false);
  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    start();
  }, [start]);

  useEffect(() => {
    if (!studentId) return;
    supabase.from('bookmarks').select('content_id').eq('user_id', studentId).eq('content_type', 'question')
      .then(({ data }) => setBookmarks(new Set((data || []).map((b) => b.content_id))));
  }, [studentId]);

  const save = async (attempts: PracticeAttemptInput[]) => {
    if (!studentId && !asGuest) return;
    const batch = [...unsaved.current, ...attempts];
    unsaved.current = [];
    if (batch.length === 0) return;
    const result = await recordPracticeAttempts(batch, asGuest);
    // Kept and sent again with the next answer
    if (!result) unsaved.current = [...batch, ...unsaved.current];
    else if (result.saved > 0 && !hasSaved.current) {
      hasSaved.current = true;
      onFirstSaved();
    }
  };

  const current = items[items.length - 1];
  const position = items.length;

  const finish = async (list: PracticeItem[] = items) => {
    setIsBusy(true);
    setError(null);
    try {
      // A question that was opened but not answered is not part of practice; in a drill it was skipped
      const kept = list.filter((i) => i.isDone || isDrill);
      if (kept.length === 0) return onExit();
      const missing = kept.filter((i) => !i.solution).map((i) => i.question.id);
      const solutions = missing.length > 0 ? await fetchSolutions(missing) : {};
      setItems(kept.map((i) => ({ ...i, isDone: true, solution: i.solution || solutions[i.question.id] || null })));
      setStatus('finished');
      save([]);
      window.scrollTo({ top: 0 });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsBusy(false);
    }
  };

  /** Locks the current answer, asks the server whether it is right and works out the level. */
  const settle = async (item: PracticeItem): Promise<{ item: PracticeItem; state: LevelState }> => {
    const seconds = Math.max(1, Math.round((Date.now() - openedAt.current) / 1000));
    if (!item.selected) return { item: { ...item, seconds, isDone: true }, state: level };

    let solution: QuestionSolution | null = null;
    try {
      solution = (await fetchSolutions([item.question.id]))[item.question.id] || null;
    } catch (err) {
      // A drill goes on at the same level and gets the answers at the end
      if (!isDrill) throw err;
    }
    save([{
      questionId: item.question.id,
      selectedOption: item.selected,
      timeSpentSeconds: seconds,
      source: item.question.is_pyq ? 'pyq' : isDrill ? 'drill' : 'practice',
    }]);
    const state =
      solution && !only
        ? afterAnswer(level, { isCorrect: solution.correct_option === item.selected, seconds, question: item.meta })
        : level;
    if (state.level !== level.level) {
      const isUp = state.level === 'hard' || (state.level === 'medium' && level.level === 'easy');
      setNotice(isUp ? `Level up: ${LEVEL_NAMES[state.level]} questions` : `Now ${LEVEL_NAMES[state.level].toLowerCase()} questions`);
    } else {
      setNotice('');
    }
    setLevel(state);
    return { item: { ...item, seconds, isDone: true, solution }, state };
  };

  const replaceCurrent = (item: PracticeItem) => setItems((prev) => [...prev.slice(0, -1), item]);

  const check = async () => {
    if (!current?.selected || isBusy) return;
    setIsBusy(true);
    setError(null);
    try {
      replaceCurrent((await settle(current)).item);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsBusy(false);
    }
  };

  const next = async () => {
    if (!current || isBusy) return;
    setIsBusy(true);
    setError(null);
    try {
      let state = level;
      let list = items;
      if (!current.isDone) {
        const settled = await settle(current);
        state = settled.state;
        list = [...items.slice(0, -1), settled.item];
        setItems(list);
      }
      if ((count && list.length >= count) || !(await showNext(state))) return await finish(list);
      card.current?.focus({ preventScroll: true });
      card.current?.scrollIntoView({ block: 'nearest' });
    } catch (err: any) {
      setError(err.message || 'The next question could not be loaded. Check your internet and try again.');
    } finally {
      setIsBusy(false);
    }
  };

  // Drill clock, from the time of day so that a sleeping phone does not stop it
  const endsAt = useRef(0);
  useEffect(() => {
    if (!isDrill || status !== 'open') return;
    if (!endsAt.current) endsAt.current = Date.now() + secondsLeft * 1000;
    const timer = setInterval(() => setSecondsLeft(Math.max(0, Math.round((endsAt.current - Date.now()) / 1000))), 500);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDrill, status]);

  useEffect(() => {
    if (!isDrill || status !== 'open' || secondsLeft > 0 || ranOut || isBusy) return;
    setRanOut(true);
    // An option that was chosen in time still counts
    if (current && !current.isDone) settle(current).then(({ item }) => finish([...items.slice(0, -1), item]));
    else finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, status, isBusy]);

  const toggleBookmark = async (question: any) => {
    if (!studentId) return;
    const isSaved = bookmarks.has(question.id);
    setBookmarks((prev) => {
      const copy = new Set(prev);
      if (isSaved) copy.delete(question.id);
      else copy.add(question.id);
      return copy;
    });
    if (isSaved) await supabase.from('bookmarks').delete().eq('user_id', studentId).eq('content_id', question.id);
    else {
      await supabase.from('bookmarks').insert({
        user_id: studentId,
        content_type: 'question',
        content_id: question.id,
        metadata: { title: question.question_text?.slice(0, 80), subject: question.section?.name, exam: settings.examName },
      });
    }
  };

  if (status === 'loading') {
    return (
      <div role="status" className="flex flex-col items-center gap-3 rounded-3xl border border-slate-200 bg-white p-16 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-brand-600" aria-hidden="true" />
        <p className="text-sm font-semibold text-slate-600">Choosing questions for you...</p>
      </div>
    );
  }

  if (status === 'empty' || status === 'failed') {
    return (
      <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-10 text-center">
        <h2 className="font-display text-xl font-bold text-slate-900">
          {status === 'empty' ? 'No questions here yet' : 'Practice could not start'}
        </h2>
        <p className="text-sm text-slate-600">
          {status === 'empty' ? 'Choose another topic, or the whole subject.' : 'Check your internet and try again.'}
        </p>
        <div className="flex justify-center gap-2">
          {status === 'failed' && (
            <button type="button" onClick={start} className="min-h-11 rounded-xl bg-brand-600 px-5 text-sm font-bold text-white">Try again</button>
          )}
          <button type="button" onClick={onExit} className="min-h-11 rounded-xl border border-slate-300 px-5 text-sm font-bold text-slate-800">Choose something else</button>
        </div>
      </div>
    );
  }

  if (status === 'finished') {
    return (
      <PracticeSummary
        items={items}
        title={settings.title}
        isDrill={isDrill}
        ranOut={ranOut}
        isSaved={Boolean(studentId) || asGuest}
        reached={only ? null : LEVEL_NAMES[level.level]}
        language={language}
        onRestart={onRestart}
        onExit={onExit}
        onPracticeTopic={onPracticeTopic}
      />
    );
  }

  const q = current.question;
  const isChecked = current.isDone && Boolean(current.solution) && !isDrill;
  const isRight = isChecked && current.selected === current.solution!.correct_option;
  const inHindi = (en?: string | null, hi?: string | null) => (language === 'hi' && hi?.trim() ? hi : en) || '';
  const place = [q.section?.name, q.exam_topic?.name || q.topic?.name].filter(Boolean).join(' · ');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div>
          <p className="text-sm font-bold text-slate-900">
            Question {position}{count ? ` of ${count}` : ''}
          </p>
          <p aria-live="polite" className="text-sm text-slate-600">
            {isDrill ? settings.examName : notice || `${LEVEL_NAMES[only || level.level]} level`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isDrill && (
            <span className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-bold tabular-nums ${secondsLeft <= 60 ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-800'}`}>
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Time left</span>
              {formatSecondsToTime(secondsLeft)}
            </span>
          )}
          <div role="group" aria-label="Language" className="flex rounded-xl bg-slate-100 p-1">
            {(['en', 'hi'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                aria-pressed={language === lang}
                onClick={() => setLanguage(lang)}
                className={`min-h-8 rounded-lg px-3 text-sm font-semibold ${language === lang ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
              >
                {lang === 'en' ? 'English' : 'हिंदी'}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              if (!isDrill || window.confirm('Finish the drill now? You will see your result and the solutions.')) finish();
            }}
            className="min-h-10 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            Finish
          </button>
        </div>
      </div>

      {error && <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">{error}</p>}

      <div ref={card} tabIndex={-1} className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 outline-none sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
            {q.is_pyq && (
              <span className="rounded-lg bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">PYQ{q.year ? ` ${q.year}` : ''}</span>
            )}
            {current.meta.isReview && (
              <span className="rounded-lg bg-brand-50 px-2 py-0.5 font-semibold text-brand-700">You missed this before</span>
            )}
            {place && <span>{place}</span>}
          </div>
          <div className="flex items-center gap-2">
            {studentId && (
              <button
                type="button"
                aria-pressed={bookmarks.has(q.id)}
                onClick={() => toggleBookmark(q)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <Bookmark className={`h-3.5 w-3.5 ${bookmarks.has(q.id) ? 'fill-amber-500 text-amber-500' : ''}`} aria-hidden="true" />
                {bookmarks.has(q.id) ? 'Saved' : 'Save'}
              </button>
            )}
            <ReportQuestionButton questionId={q.id} position={position} seenIn={settings.title} />
          </div>
        </div>

        {language === 'hi' && !q.question_text_hi?.trim() && (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">इस प्रश्न का हिंदी अनुवाद उपलब्ध नहीं है।</p>
        )}

        <div className="text-base font-semibold leading-relaxed text-slate-900 sm:text-lg">
          <MathRenderer text={inHindi(q.question_text, q.question_text_hi)} />
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {q.question_image && <img src={q.question_image} alt={`Picture for question ${position}`} className="max-h-72 max-w-full rounded-2xl border border-slate-200 bg-white object-contain" />}

        <div role="radiogroup" aria-label={`Options for question ${position}`} className="space-y-3">
          {(q.options || []).map((opt: any) => {
            const value = opt.canonical_key || opt.option_key;
            const isSelected = current.selected === value;
            const isCorrect = isChecked && value === current.solution!.correct_option;
            const style = isCorrect
              ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
              : isChecked && isSelected
                ? 'border-rose-400 bg-rose-50 text-rose-950'
                : isSelected
                  ? 'border-brand-600 bg-brand-50 text-brand-950'
                  : 'border-slate-200 bg-white text-slate-800 enabled:hover:border-brand-400';
            return (
              <button
                key={opt.id || value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={current.isDone || isBusy}
                onClick={() => replaceCurrent({ ...current, selected: value })}
                className={`flex w-full items-start gap-3 rounded-2xl border-2 p-4 text-left ${style}`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm font-bold text-slate-700">{opt.display_label || opt.option_key}</span>
                <span className="min-w-0 flex-1 space-y-2 pt-0.5 text-sm">
                  <MathRenderer text={inHindi(opt.option_text, opt.option_text_hi)} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {opt.option_image && <img src={opt.option_image} alt={`Option ${opt.display_label || opt.option_key}`} className="max-h-28 max-w-full rounded-lg bg-white object-contain" />}
                </span>
                {isCorrect && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" aria-label="Correct answer" />}
                {isChecked && isSelected && !isCorrect && <XCircle className="h-5 w-5 shrink-0 text-rose-600" aria-label="Your answer, wrong" />}
              </button>
            );
          })}
        </div>

        {isChecked && (
          <div role="status" className={`space-y-2 rounded-2xl p-5 ${isRight ? 'bg-emerald-50' : 'bg-rose-50'}`}>
            <p className={`text-base font-bold ${isRight ? 'text-emerald-900' : 'text-rose-900'}`}>{isRight ? 'Correct' : 'Not correct'}</p>
            <Solution solution={current.solution!} language={language} />
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
          {!current.isDone && (
            <button type="button" disabled={isBusy || Boolean(current.selected && isDrill)} onClick={next} className="min-h-12 rounded-xl border border-slate-300 px-5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40">
              Skip
            </button>
          )}
          {!isDrill && !current.isDone ? (
            <button type="button" disabled={!current.selected || isBusy} onClick={check} className="min-h-12 rounded-xl bg-brand-600 px-6 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-40">
              {isBusy ? 'Checking...' : 'Check answer'}
            </button>
          ) : (
            <button type="button" disabled={isBusy || (isDrill && !current.selected)} onClick={next} className="min-h-12 rounded-xl bg-brand-600 px-6 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-40">
              {isBusy ? 'Loading...' : count && position >= count ? 'See result' : 'Next question'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
