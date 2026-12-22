'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Layers,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { recordPracticeAttempts, PracticeAttemptInput } from '@/lib/practice/recordPracticeAttempts';
import { fetchSolutions, withSolutions } from '@/lib/practice/solutions';
import { guestCall, isGuest } from '@/lib/guest/guestClient';
import { useAuth } from '@/lib/context/AuthContext';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { ReportQuestionButton } from '@/components/questions/ReportQuestionButton';
import { PublicPracticeSetItem } from './PracticeSetsCatalogClient';

export interface PlayerQuestionOption {
  id?: string;
  option_key: string;
  option_text: string;
  option_text_hi?: string | null;
  option_image?: string | null;
}

export interface PlayerQuestion {
  id: string;
  question_number?: number | null;
  question_text: string;
  question_text_hi?: string | null;
  question_image?: string | null;
  explanation?: string | null;
  explanation_hi?: string | null;
  explanation_image_path?: string | null;
  /** Missing until the student has answered. */
  correct_option?: string;
  difficulty?: string | null;
  year?: number | null;
  shift?: string | null;
  marks?: number | null;
  negative_marks?: number | null;
  is_pyq?: boolean | null;
  exam_id?: string | null;
  section_id?: string | null;
  exam_topic_id?: string | null;
  subject_id?: string | null;
  topic_id?: string | null;
  section?: { id: string; name: string } | null;
  exam_topic?: { id: string; name: string } | null;
  options: PlayerQuestionOption[];
}

interface AnswerState {
  selectedOption: string | null;
  isSubmitted: boolean;
}

interface Props {
  practiceSet: PublicPracticeSetItem;
  questions: PlayerQuestion[];
}

export function PracticeSetPlayerClient({ practiceSet, questions: unsolved }: Props) {
  const { profile, incrementStreak } = useAuth();

  // Answers are added when a question is checked or the set is finished
  const [questions, setQuestions] = useState(unsolved);
  const [isChecking, setIsChecking] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const asGuest = () => !profile?.id && isGuest();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, AnswerState>>({});
  const [isSubmittedAll, setIsSubmittedAll] = useState(false);
  const [language, setLanguage] = useState<'en' | 'hi'>(
    profile?.preferred_language === 'hi' ? 'hi' : 'en'
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'correct' | 'incorrect' | 'unattempted'>('all');
  const lastRecordedSecondRef = useRef(0);

  useEffect(() => {
    if (isSubmittedAll) return;
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isSubmittedAll]);

  const currentQuestion = questions[currentIndex];
  const currentAnswer = answers[currentIndex] || { selectedOption: null, isSubmitted: false };
  const showSolution = Boolean(currentAnswer.isSubmitted || isSubmittedAll);

  const positiveMark = Number(practiceSet.marks_per_question ?? 2);
  const negativeMark = Number(practiceSet.negative_marks ?? 0.5);

  const metrics = useMemo(() => {
    let attempted = 0;
    let correct = 0;
    let incorrect = 0;
    questions.forEach((q, idx) => {
      const sel = answers[idx]?.selectedOption;
      if (sel) {
        attempted++;
        if (sel === q.correct_option) correct++;
        else incorrect++;
      }
    });
    const skipped = questions.length - attempted;
    const score = correct * positiveMark - incorrect * negativeMark;
    const maxScore = questions.length * positiveMark;
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    return { attempted, correct, incorrect, skipped, score, maxScore, accuracy };
  }, [answers, questions, positiveMark, negativeMark]);

  const handleSelectOption = (optionKey: string) => {
    if (showSolution) return;
    setAnswers((prev) => ({
      ...prev,
      [currentIndex]: {
        selectedOption: optionKey,
        isSubmitted: false,
      },
    }));
  };

  const handleCheckCurrent = async () => {
    if (!currentAnswer.selectedOption || !currentQuestion || isChecking) return;
    setIsChecking(true);
    setErrorMessage(null);
    try {
      const solutions = await fetchSolutions([currentQuestion.id], practiceSet.id);
      setQuestions((prev) => withSolutions(prev, solutions));
    } catch (err: any) {
      setErrorMessage(err.message);
      return;
    } finally {
      setIsChecking(false);
    }
    const spentDelta = Math.max(1, elapsedSeconds - lastRecordedSecondRef.current);
    lastRecordedSecondRef.current = elapsedSeconds;
    setAnswers((prev) => ({
      ...prev,
      [currentIndex]: {
        selectedOption: currentAnswer.selectedOption,
        isSubmitted: true,
      },
    }));
    if (profile?.id || asGuest()) {
      const res = await recordPracticeAttempts([
        {
          questionId: currentQuestion.id,
          selectedOption: currentAnswer.selectedOption,
          timeSpentSeconds: spentDelta,
          source: currentQuestion.is_pyq ? 'pyq' : 'practice',
        },
      ], asGuest());
      if (res && res.saved > 0) incrementStreak();
    }
  };

  const handleFinishSet = async () => {
    if (isSubmitting || isSubmittedAll) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const solutions = await fetchSolutions(questions.map((q) => q.id), practiceSet.id);
      setQuestions((prev) => withSolutions(prev, solutions));

      const updated: Record<number, AnswerState> = { ...answers };
      const answersMap: Record<string, string> = {};
      const unsubmittedIndices: number[] = [];

      for (let i = 0; i < questions.length; i++) {
        const existing = updated[i];
        if (existing?.selectedOption) {
          answersMap[questions[i].id] = existing.selectedOption;
          if (!existing.isSubmitted) unsubmittedIndices.push(i);
        }
        updated[i] = {
          selectedOption: existing?.selectedOption || null,
          isSubmitted: true,
        };
      }

      const remainingSec = Math.max(0, elapsedSeconds - lastRecordedSecondRef.current);
      const baseSec = unsubmittedIndices.length > 0 ? Math.floor(remainingSec / unsubmittedIndices.length) : 0;
      const remainderSec = unsubmittedIndices.length > 0 ? remainingSec % unsubmittedIndices.length : 0;
      lastRecordedSecondRef.current = elapsedSeconds;

      const toSave: PracticeAttemptInput[] = unsubmittedIndices.map((idx, pos) => ({
        questionId: questions[idx].id,
        selectedOption: answersMap[questions[idx].id],
        timeSpentSeconds: Math.max(1, baseSec + (pos < remainderSec ? 1 : 0)),
        source: questions[idx].is_pyq ? 'pyq' : 'drill',
      }));

      if (profile?.id || asGuest()) {
        if (toSave.length > 0) {
          const res = await recordPracticeAttempts(toSave, asGuest());
          if (res && res.saved > 0) incrementStreak();
        }
        const timeTaken = Math.max(1, elapsedSeconds);
        const setErr = asGuest()
          ? await guestCall('practice_set', { practice_set_id: practiceSet.id, answers: answersMap, time_taken_seconds: timeTaken })
              .then(() => null)
              .catch((err: Error) => err)
          : (
              await supabase.rpc('record_practice_set_attempt', {
                p_practice_set_id: practiceSet.id,
                p_answers: answersMap,
                p_time_taken_seconds: timeTaken,
              })
            ).error;
        if (setErr) {
          console.error('Practice set attempt not saved:', setErr.message);
        } else if (toSave.length === 0) {
          incrementStreak();
        }
      }

      setAnswers(updated);
      setIsSubmittedAll(true);
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRestart = () => {
    setAnswers({});
    setQuestions(unsolved);
    setIsSubmittedAll(false);
    setIsSubmitting(false);
    setCurrentIndex(0);
    setElapsedSeconds(0);
    lastRecordedSecondRef.current = 0;
    setReviewFilter('all');
  };

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const filteredReview = useMemo(() => {
    return questions
      .map((q, idx) => ({ q, idx, ans: answers[idx] }))
      .filter(({ q, ans }) => {
        if (reviewFilter === 'all') return true;
        if (reviewFilter === 'correct') return ans?.selectedOption === q.correct_option;
        if (reviewFilter === 'incorrect') return Boolean(ans?.selectedOption && ans.selectedOption !== q.correct_option);
        if (reviewFilter === 'unattempted') return !ans?.selectedOption;
        return true;
      });
  }, [questions, answers, reviewFilter]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* Header */}
      <section className="bg-white border-b border-slate-200/90 pt-6 pb-8 shadow-2xs">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <Link href="/" className="hover:text-slate-900 transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link href="/practice-sets" className="hover:text-slate-900 transition-colors">
              Practice Sets
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-brand-600 font-semibold truncate max-w-xs sm:max-w-md">
              {practiceSet.title}
            </span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                {practiceSet.exam?.name && (
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {practiceSet.exam.name}
                  </span>
                )}
                {practiceSet.section?.name && (
                  <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
                    {practiceSet.section.name}
                  </span>
                )}
                {practiceSet.exam_topic?.name && (
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {practiceSet.exam_topic.name}
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {practiceSet.title}
              </h1>
              <p className="text-xs text-slate-500">
                {questions.length} Questions • {practiceSet.duration_minutes || 15} Mins Recommended • +{positiveMark} / -{negativeMark} Marking
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-xs font-black text-slate-700">
                <Clock className="w-3.5 h-3.5 text-brand-600" />
                <span>{formatTimer(elapsedSeconds)}</span>
              </div>

              <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-2.5 py-1 rounded-lg transition-all ${
                    language === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('hi')}
                  className={`px-2.5 py-1 rounded-lg transition-all ${
                    language === 'hi' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  हिं
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {errorMessage && (
          <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">{errorMessage}</p>
        )}
        {isSubmittedAll ? (
          <div className="space-y-6">
            {/* Scorecard Summary */}
            <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center">
                    <Award className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-black text-slate-900">
                      Practice Set Scorecard
                    </h2>
                    <p className="text-xs text-slate-500">
                      Completed in {formatTimer(elapsedSeconds)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Re-attempt Set</span>
                  </button>
                  <Link
                    href="/practice-sets"
                    className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
                  >
                    All Practice Sets
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Score</span>
                  <span className="text-xl font-black text-slate-900">
                    {metrics.score.toFixed(1)} / {metrics.maxScore.toFixed(0)}
                  </span>
                </div>
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                  <span className="text-[10px] font-bold uppercase text-emerald-700 block">Correct</span>
                  <span className="text-xl font-black text-emerald-800">{metrics.correct}</span>
                </div>
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200">
                  <span className="text-[10px] font-bold uppercase text-rose-700 block">Incorrect</span>
                  <span className="text-xl font-black text-rose-800">{metrics.incorrect}</span>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Skipped</span>
                  <span className="text-xl font-black text-slate-700">{metrics.skipped}</span>
                </div>
                <div className="p-4 rounded-2xl bg-brand-50 border border-brand-200">
                  <span className="text-[10px] font-bold uppercase text-brand-700 block">Accuracy</span>
                  <span className="text-xl font-black text-brand-800">{metrics.accuracy}%</span>
                </div>
              </div>
            </div>

            {/* Filter & Detailed Solution Breakdown */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                {(['all', 'correct', 'incorrect', 'unattempted'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setReviewFilter(f)}
                    className={`px-3.5 py-1.5 rounded-xl border capitalize ${
                      reviewFilter === f
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-500">
                Showing {filteredReview.length} of {questions.length} questions
              </span>
            </div>

            <div className="space-y-4">
              {filteredReview.map(({ q, idx, ans }) => {
                const isCorrect = ans?.selectedOption === q.correct_option;
                const sortedOpts = [...(q.options || [])].sort((a, b) =>
                  (a.option_key || '').localeCompare(b.option_key || '')
                );
                return (
                  <div key={q.id} className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-black text-brand-700">Question {idx + 1}</span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                          !ans?.selectedOption
                            ? 'bg-slate-100 text-slate-600'
                            : isCorrect
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {!ans?.selectedOption ? 'Skipped' : isCorrect ? 'Correct' : 'Incorrect'}
                      </span>
                    </div>

                    <div className="text-sm font-semibold text-slate-900 space-y-2">
                      <MathRenderer
                        text={
                          language === 'hi' && q.question_text_hi?.trim()
                            ? q.question_text_hi
                            : q.question_text
                        }
                      />
                      {q.question_image && (
                        <img
                          src={q.question_image}
                          alt={`Question ${idx + 1}`}
                          className="max-h-56 w-auto rounded-xl border border-slate-200 object-contain"
                        />
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      {sortedOpts.map((opt) => {
                        const isOptCorrect = opt.option_key === q.correct_option;
                        const isOptSelected = ans?.selectedOption === opt.option_key;
                        return (
                          <div
                            key={opt.id || opt.option_key}
                            className={`p-3 rounded-xl border flex items-start gap-2 ${
                              isOptCorrect
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-bold'
                                : isOptSelected
                                ? 'bg-rose-50 border-rose-300 text-rose-950'
                                : 'bg-slate-50 border-slate-200 text-slate-700'
                            }`}
                          >
                            <span className="font-black shrink-0">{opt.option_key}.</span>
                            <div className="flex-1 space-y-1">
                              <MathRenderer
                                text={
                                  language === 'hi' && opt.option_text_hi?.trim()
                                    ? opt.option_text_hi
                                    : opt.option_text
                                }
                              />
                              {opt.option_image && (
                                <img
                                  src={opt.option_image}
                                  alt={`Option ${opt.option_key}`}
                                  className="max-h-24 w-auto rounded border border-slate-200 object-contain"
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {(q.explanation || q.explanation_hi || q.explanation_image_path) && (
                      <div className="p-4 rounded-2xl bg-slate-900 text-slate-100 text-xs space-y-2">
                        <span className="font-extrabold text-amber-400 uppercase tracking-wider block">
                          Solution (Correct: Option {q.correct_option})
                        </span>
                        <MathRenderer
                          text={
                            language === 'hi'
                              ? q.explanation_hi?.trim() || q.explanation?.trim() || 'Solution will be added soon.'
                              : q.explanation?.trim() || q.explanation_hi?.trim() || 'Solution will be added soon.'
                          }
                        />
                        {q.explanation_image_path && (
                          <img
                            src={q.explanation_image_path}
                            alt="Explanation"
                            className="max-h-48 w-auto rounded-lg border border-slate-700 object-contain"
                          />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Top Progress & Submit Bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-black text-slate-700 flex items-center gap-2">
                <Layers className="w-4 h-4 text-brand-600" />
                <span>
                  Question {currentIndex + 1} of {questions.length}
                </span>
              </span>

              <button
                type="button"
                onClick={handleFinishSet}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Submitting...' : 'Submit Practice Set'}</span>
              </button>
            </div>

            {/* Active Question Card */}
            {currentQuestion && (
              <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-slate-100 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {currentQuestion.section?.name && (
                      <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-bold">
                        {currentQuestion.section.name}
                      </span>
                    )}
                    {currentQuestion.exam_topic?.name && (
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 font-semibold">
                        {currentQuestion.exam_topic.name}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    {currentQuestion.year && (
                      <span className="text-slate-500 font-bold">
                        {currentQuestion.year} {currentQuestion.shift ? `(${currentQuestion.shift})` : ''}
                      </span>
                    )}
                    <ReportQuestionButton questionId={currentQuestion.id} position={currentIndex + 1} seenIn={practiceSet.title} />
                  </div>
                </div>

                {language === 'hi' && (!currentQuestion.question_text_hi || !currentQuestion.question_text_hi.trim()) && (
                  <div className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                    हिंदी अनुवाद इस प्रश्न के लिए उपलब्ध नहीं है (अंग्रेजी में प्रदर्शित)।
                  </div>
                )}

                <div className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed space-y-3">
                  <MathRenderer
                    text={
                      language === 'hi' && currentQuestion.question_text_hi?.trim()
                        ? currentQuestion.question_text_hi
                        : currentQuestion.question_text
                    }
                  />
                  {currentQuestion.question_image && (
                    <img
                      src={currentQuestion.question_image}
                      alt={`Question ${currentIndex + 1} diagram`}
                      className="max-h-64 w-auto rounded-2xl border border-slate-200 object-contain bg-white"
                    />
                  )}
                </div>

                <div className="space-y-3">
                  {currentQuestion.options.map((opt) => {
                    const isSelected = currentAnswer.selectedOption === opt.option_key;
                    const isCorrect = opt.option_key === currentQuestion.correct_option;
                    const optText =
                      language === 'hi' && opt.option_text_hi?.trim()
                        ? opt.option_text_hi
                        : opt.option_text;

                    let cardStyle = 'border-slate-200 bg-white hover:border-brand-400 text-slate-800';
                    let keyStyle = 'bg-slate-100 text-slate-700 border-slate-200';

                    if (showSolution) {
                      if (isCorrect) {
                        cardStyle = 'border-emerald-500 bg-emerald-50/70 text-emerald-950 font-bold';
                        keyStyle = 'bg-emerald-600 text-white border-emerald-600';
                      } else if (isSelected && !isCorrect) {
                        cardStyle = 'border-rose-400 bg-rose-50 text-rose-950 font-bold';
                        keyStyle = 'bg-rose-600 text-white border-rose-600';
                      }
                    } else if (isSelected) {
                      cardStyle = 'border-brand-600 bg-brand-50 text-brand-950 font-bold shadow-xs';
                      keyStyle = 'bg-brand-600 text-white border-brand-600';
                    }

                    return (
                      <button
                        key={opt.id || opt.option_key}
                        type="button"
                        onClick={() => handleSelectOption(opt.option_key)}
                        className={`w-full p-4 rounded-2xl border text-left transition-all flex items-start space-x-3.5 ${cardStyle}`}
                      >
                        <span
                          className={`w-7 h-7 rounded-xl border flex items-center justify-center text-xs font-black shrink-0 ${keyStyle}`}
                        >
                          {opt.option_key}
                        </span>
                        <div className="flex-1 text-sm pt-0.5 space-y-2">
                          <MathRenderer text={optText} />
                          {opt.option_image && (
                            <img
                              src={opt.option_image}
                              alt={`Option ${opt.option_key}`}
                              className="max-h-28 w-auto rounded-lg border border-slate-200 object-contain bg-white"
                            />
                          )}
                        </div>
                        {showSolution && isCorrect && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        )}
                        {showSolution && isSelected && !isCorrect && (
                          <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                  {!currentAnswer.isSubmitted && (
                    <button
                      type="button"
                      onClick={handleCheckCurrent}
                      disabled={!currentAnswer.selectedOption}
                      className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm"
                    >
                      <Check className="w-4 h-4" />
                      <span>Check Solution</span>
                    </button>
                  )}

                  <div className="flex items-center space-x-2 ml-auto">
                    <button
                      type="button"
                      onClick={() => setCurrentIndex((p) => Math.max(0, p - 1))}
                      disabled={currentIndex === 0}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 flex items-center gap-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Previous</span>
                    </button>
                    {currentIndex === questions.length - 1 ? (
                      <button
                        type="button"
                        onClick={handleFinishSet}
                        disabled={isSubmitting}
                        className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{isSubmitting ? 'Submitting...' : 'Submit Practice Set'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setCurrentIndex((p) => Math.min(questions.length - 1, p + 1))}
                        className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center gap-1"
                      >
                        <span>Next Question</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {showSolution && (
                  <div className="p-6 rounded-2xl bg-slate-900 text-white space-y-2">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                        Official Solution & Explanation
                      </span>
                      <span className="text-xs font-black text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded">
                        Correct: Option {currentQuestion.correct_option}
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm text-slate-200 leading-relaxed pt-1">
                      <MathRenderer
                        text={
                          language === 'hi'
                            ? currentQuestion.explanation_hi?.trim() ||
                              currentQuestion.explanation?.trim() ||
                              'Solution will be added soon.'
                            : currentQuestion.explanation?.trim() ||
                              currentQuestion.explanation_hi?.trim() ||
                              'Solution will be added soon.'
                        }
                      />
                    </div>
                    {currentQuestion.explanation_image_path && (
                      <img
                        src={currentQuestion.explanation_image_path}
                        alt="Explanation diagram"
                        className="max-h-56 w-auto rounded-xl border border-slate-800 bg-slate-950 object-contain mt-2"
                      />
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Question Palette */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase text-slate-500">Question Palette</span>
                <span className="font-bold text-brand-600">
                  {metrics.attempted}/{questions.length} Answered
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {questions.map((q, idx) => {
                  const ans = answers[idx];
                  const isActive = idx === currentIndex;
                  const isDone = Boolean(ans?.selectedOption);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      className={`w-9 h-9 rounded-xl text-xs font-black border transition-all ${
                        isActive
                          ? 'bg-brand-600 text-white border-brand-600 ring-2 ring-brand-200'
                          : isDone
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default PracticeSetPlayerClient;
