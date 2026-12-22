'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/lib/context/AuthContext';
import { claimGuest, isGuest } from '@/lib/guest/guestClient';
import { getAttemptResult } from '@/lib/mock-tests/attemptApi';
import { SaveGuestResult } from '@/components/guest/SaveGuestResult';
import { randomizeQuestionsOptions } from '@/lib/utils/randomizeOptions';
import {
  analyseAttempt,
  analyseTime,
  type CohortInput,
  type ResultQuestionInput,
} from '@/lib/mock-tests/resultAnalysis';
import { ResultHero } from '@/components/mock-tests/result/ResultHero';
import { AnswerSplit, SectionBreakdown } from '@/components/mock-tests/result/ResultBreakdown';
import { TimeAnalysisCard } from '@/components/mock-tests/result/TimeAnalysisCard';
import { QuestionMap } from '@/components/mock-tests/result/QuestionMap';
import { NextSteps } from '@/components/mock-tests/result/NextSteps';
import { AnswerReview, matchesFilter, type ReviewFilter } from '@/components/mock-tests/result/AnswerReview';
import type { ResultMeta, ReviewAnalysis, ReviewQuestion } from '@/components/mock-tests/result/types';

interface Loaded {
  meta: ResultMeta;
  analysis: ReviewAnalysis;
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; data: Loaded };

function formatSubmitted(iso: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

const btn = 'inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold transition-colors';

export default function MockTestResultPage() {
  const params = useParams();
  const testId = params?.testId as string;
  const attemptId = params?.attemptId as string;

  const { profile, loading: authLoading, openAuthModal } = useAuth();
  const profileId = profile?.id;
  const [guestShareKey, setGuestShareKey] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [filter, setFilter] = useState<ReviewFilter>('wrong');
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    setState({ kind: 'loading' });
    try {
      const shareKey = new URLSearchParams(window.location.search).get('key');
      // Just signed in: the result has to reach the account before it can be opened there
      if (profileId && isGuest()) await claimGuest().catch(() => false);
      const guest = !profileId && isGuest();
      const [testRes, result] = await Promise.all([
        supabase.from('mock_tests').select('id, title, duration_minutes, sections_config, exam:exams(name, slug)').eq('id', testId).single(),
        getAttemptResult(attemptId, { shareKey, guest }).catch((err: Error) => err),
      ]);

      if (result instanceof Error || !result?.insights) {
        const msg = result instanceof Error ? result.message : '';
        setState({
          kind: 'error',
          message: /not been submitted/i.test(msg)
            ? 'This attempt has not been submitted yet. Finish the test to see your result.'
            : /denied|not found|no_guest|authentication/i.test(msg)
              ? 'We could not find this result here. Open it with your private link, or sign in to the account it was saved to.'
              : 'Your result could not be loaded. Check your connection and try again.',
        });
        return;
      }

      const insights = result.insights as {
        cohort: CohortInput | null;
        previous_attempt: { score: number | string | null } | null;
        questions: ResultQuestionInput[];
      };
      const test = testRes.data as any;
      const attempt = result.attempt;
      setGuestShareKey(guest && !shareKey ? attempt?.share_key || null : null);
      const exam = Array.isArray(test?.exam) ? test.exam[0] : test?.exam;
      const sectionOrder: string[] = Array.isArray(test?.sections_config)
        ? test.sections_config.map((s: any) => s?.name).filter(Boolean)
        : [];
      const previousScore =
        insights.previous_attempt?.score === null || insights.previous_attempt?.score === undefined
          ? null
          : Number(insights.previous_attempt.score);

      const base = analyseAttempt({
        questions: insights.questions,
        sectionOrder,
        cohort: insights.cohort,
        previousScore,
        serverScore: attempt?.score ?? null,
      });
      // Same seed as the attempt page, so options carry the A–D labels the student saw.
      const labelled = randomizeQuestionsOptions(base.questions, attemptId) as unknown as ReviewQuestion[];
      const byId = new Map(labelled.map((q) => [q.id, q]));
      const analysis: ReviewAnalysis = {
        ...base,
        questions: labelled,
        sections: base.sections.map((s) => ({ ...s, questions: s.questions.map((q) => byId.get(q.id) ?? q) })),
      } as ReviewAnalysis;

      const timeTaken = Number(attempt?.time_taken_seconds) || base.totals.timeSeconds;

      setState({
        kind: 'ready',
        data: {
          analysis,
          meta: {
            testId,
            title: test?.title || 'Mock test',
            examName: exam?.name ?? null,
            examSlug: exam?.slug ?? null,
            durationMinutes: test?.duration_minutes ?? null,
            timeTakenSeconds: timeTaken,
            submittedAt: attempt?.submitted_at ?? null,
            timedOut: attempt?.status === 'timed_out',
            previousScore,
            cohort: insights.cohort,
          },
        },
      });

      // Open the first question of the default filter; fall back to all when it has none.
      const firstWrong = analysis.questions.find((q) => q.outcome === 'wrong');
      if (firstWrong) setOpenIds(new Set([firstWrong.id]));
      else setFilter(analysis.totals.skipped ? 'skipped' : 'all');

      if (
        (analysis.totals.accuracy ?? 0) >= 75 &&
        typeof window !== 'undefined' &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 }, disableForReducedMotion: true });
      }
    } catch (err) {
      console.error('Result load failed:', err);
      setState({ kind: 'error', message: 'Your result could not be loaded. Check your connection and try again.' });
    }
  }, [attemptId, testId, profileId]);

  useEffect(() => {
    if (testId && attemptId && !authLoading) load();
  }, [attemptId, testId, load, authLoading]);

  const data = state.kind === 'ready' ? state.data : null;
  const time = useMemo(
    () => (data ? analyseTime(data.analysis, data.meta.durationMinutes) : null),
    [data],
  );

  const toggle = useCallback((id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  /** From the map or a time sink: show the question in review, opened, and scroll to it. */
  const openQuestion = useCallback(
    (id: string) => {
      const q = data?.analysis.questions.find((x) => x.id === id);
      if (!q) return;
      if (!matchesFilter(q, filter)) setFilter('all');
      setOpenIds((prev) => new Set(prev).add(id));
      requestAnimationFrame(() => {
        const el = document.getElementById(`review-${id}`);
        if (!el) return;
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        el.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
      });
    },
    [data, filter],
  );

  if (state.kind === 'loading') {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-24 text-center" role="status">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-brand-600 border-t-transparent motion-reduce:animate-none" />
        <p className="text-sm font-semibold text-slate-500">Working out your result…</p>
      </div>
    );
  }

  if (state.kind === 'error') {
    return (
      <div className="mx-auto max-w-md space-y-4 px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Result not available</h1>
        <p className="text-sm text-slate-600">{state.message}</p>
        <div className="flex justify-center gap-2">
          <button type="button" onClick={load} className={`${btn} border border-slate-300 bg-white text-slate-900`}>Try again</button>
          <Link href={`/mock-tests/${testId}`} className={`${btn} bg-brand-600 text-white`}>Back to the test</Link>
        </div>
      </div>
    );
  }

  const { meta, analysis } = state.data;
  const submitted = formatSubmitted(meta.submittedAt);
  const hasQuestions = analysis.questions.length > 0;

  return (
    <div className="bg-slate-50">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pb-28 pt-6 sm:px-6 sm:pb-16 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[13px] text-slate-600">
            <p className="font-semibold text-slate-900">{[meta.examName, meta.title].filter(Boolean).join(' · ')}</p>
            {submitted && <p>Submitted {submitted}</p>}
          </div>
          <div className="hidden flex-wrap gap-2 sm:flex">
            <a href="#review" className={`${btn} border border-slate-300 bg-white text-slate-900 hover:bg-slate-50`}>Review answers</a>
            <Link href={`/mock-tests/${meta.testId}`} className={`${btn} border border-slate-300 bg-white text-slate-900 hover:bg-slate-50`}>Reattempt</Link>
            <Link href="/mock-tests" className={`${btn} bg-brand-600 text-white hover:bg-brand-700`}>Next mock</Link>
          </div>
        </div>

        <ResultHero analysis={analysis} meta={meta} />

        {guestShareKey && (
          <SaveGuestResult
            url={`/mock-tests/${meta.testId}/result/${attemptId}?key=${guestShareKey}`}
            onSignUp={() =>
              openAuthModal({
                title: 'Save your result',
                subtitle: 'Everything you did as a guest moves to your account.',
                redirectUrl: `/mock-tests/${meta.testId}/result/${attemptId}`,
              })
            }
          />
        )}

        {hasQuestions && (
          <>
            <AnswerSplit analysis={analysis} />
            <SectionBreakdown analysis={analysis} />
            {time && time.totalSeconds > 0 && (
              <TimeAnalysisCard time={time} durationMinutes={meta.durationMinutes} onOpen={openQuestion} />
            )}
            <QuestionMap analysis={analysis} onOpen={openQuestion} />
            <NextSteps analysis={analysis} examSlug={meta.examSlug} />
            <AnswerReview testTitle={meta.title} analysis={analysis} filter={filter} onFilter={setFilter} openIds={openIds} onToggle={toggle} />
          </>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-slate-200 bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:hidden">
        <a href="#review" className={`${btn} flex-1 justify-center border border-slate-300 text-slate-900`}>Review answers</a>
        <Link href="/mock-tests" className={`${btn} flex-1 justify-center bg-brand-600 text-white`}>Next mock</Link>
      </div>
    </div>
  );
}
