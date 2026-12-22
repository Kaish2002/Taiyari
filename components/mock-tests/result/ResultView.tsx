'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { analyseTime } from '@/lib/mock-tests/resultAnalysis';
import { analyseMistakes } from '@/lib/mock-tests/deepAnalysis';
import { ResultHero } from './ResultHero';
import { AnswerSplit, SectionBreakdown } from './ResultBreakdown';
import { TimeAnalysisCard } from './TimeAnalysisCard';
import { QuestionMap } from './QuestionMap';
import { NextSteps } from './NextSteps';
import { MistakeTypes, TopicBreakdown } from './DeepAnalysis';
import { AnswerReview, matchesFilter, type ReviewFilter } from './AnswerReview';
import type { ResultMeta, ReviewAnalysis } from './types';

/** The whole analysis of one finished test, for mock tests and timed PYQ papers. */
export function ResultView({ meta, analysis, afterScore }: { meta: ResultMeta; analysis: ReviewAnalysis; afterScore?: React.ReactNode }) {
  const firstWrong = analysis.questions.find((q) => q.outcome === 'wrong');
  const [filter, setFilter] = useState<ReviewFilter>(firstWrong ? 'wrong' : analysis.totals.skipped ? 'skipped' : 'all');
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set(firstWrong ? [firstWrong.id] : []));
  const time = useMemo(() => analyseTime(analysis, meta.durationMinutes), [analysis, meta.durationMinutes]);
  const mistakes = useMemo(
    () => analyseMistakes(analysis.questions, meta.durationMinutes, meta.timeTakenSeconds),
    [analysis, meta.durationMinutes, meta.timeTakenSeconds]
  );

  const toggle = useCallback((id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);

  /** Shows the question in the review, opened, and scrolls to it. */
  const openQuestion = (id: string) => {
    const q = analysis.questions.find((x) => x.id === id);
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
  };

  return (
    <>
      <ResultHero analysis={analysis} meta={meta} />
      {afterScore}
      {analysis.questions.length > 0 && (
        <>
          <AnswerSplit analysis={analysis} />
          <NextSteps analysis={analysis} examSlug={meta.examSlug} />
          <MistakeTypes mistakes={mistakes} onOpen={openQuestion} />
          <SectionBreakdown analysis={analysis} />
          <TopicBreakdown analysis={analysis} examSlug={meta.examSlug} />
          {time.totalSeconds > 0 && <TimeAnalysisCard time={time} durationMinutes={meta.durationMinutes} onOpen={openQuestion} />}
          <QuestionMap analysis={analysis} onOpen={openQuestion} />
          <AnswerReview testTitle={meta.title} analysis={analysis} filter={filter} onFilter={setFilter} openIds={openIds} onToggle={toggle} />
        </>
      )}
    </>
  );
}
