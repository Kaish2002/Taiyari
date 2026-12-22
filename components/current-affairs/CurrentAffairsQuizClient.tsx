'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { 
  Sparkles, 
  CheckCircle2, 
  ArrowRight, 
  RotateCcw, 
  Award, 
  Clock, 
  Zap, 
  ArrowLeft, 
  BookOpen, 
  AlertCircle 
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { NOT_FOR_A_MOCK } from '@/lib/taxonomy';
import { addSolutions, fetchSolutions, withSolutions, type QuestionSolution } from '@/lib/practice/solutions';
import { supabase } from '@/lib/supabase/client';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { useAuth } from '@/lib/context/AuthContext';
import { randomizeQuestionsOptions } from '@/lib/utils/randomizeOptions';
import { recordPracticeAttempts } from '@/lib/practice/recordPracticeAttempts';

function CurrentAffairsQuizContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { incrementStreak, profile } = useAuth();

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const dateParam = searchParams.get('date') || todayStr;

  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswerChecked, setIsAnswerChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [isQuizCompleted, setIsQuizCompleted] = useState(false);
  const [reviewMode, setReviewMode] = useState(false);
  const [loading, setLoading] = useState(true);

  const [secondsRemaining, setSecondsRemaining] = useState(600);
  const [timeTakenSeconds, setTimeTakenSeconds] = useState(0);

  useEffect(() => {
    const fetchQuizQuestions = async () => {
      setLoading(true);
      try {
        const { data: quizData } = await supabase
          .from('current_affairs_quizzes')
          .select(`
            id,
            title,
            quiz_date,
            total_questions,
            duration_minutes,
            quiz_questions:current_affairs_quiz_questions(
              question_order,
              question:questions(
                id,
                question_number,
                question_text,
                question_text_hi,
                question_image,
                difficulty,
                marks,
                negative_marks,
                language,
                question_options:question_options(id, option_key, option_text, option_text_hi, option_image)
              )
            )
          `)
          .eq('quiz_date', dateParam)
          .maybeSingle();

        if (quizData && quizData.quiz_questions && quizData.quiz_questions.length > 0) {
          const sortedQuizQuestions = [...quizData.quiz_questions].sort((a, b) => (a.question_order || 0) - (b.question_order || 0));
          const loadedQuestions = sortedQuizQuestions
            .map((qq: any) => qq.question)
            .filter(Boolean)
            .map((q: any) => {
              const rawOpts = q.question_options || q.options || [];
              return {
                ...q,
                options: [...rawOpts].sort((a: any, b: any) => a.option_key.localeCompare(b.option_key)),
              };
            });
          if (loadedQuestions.length > 0) {
            const quizSeed = `quiz_${dateParam}_${Date.now()}`;
            const randomized = randomizeQuestionsOptions(loadedQuestions, quizSeed);
            setQuestions(randomized);
            return;
          }
        }

        const { data: fallbackData, error } = await supabase
          .from('questions')
          .select(`
            id,
            question_text,
            question_text_hi,
            question_image,
            difficulty,
            options:question_options(id, option_key, option_text, option_text_hi, option_image)
          `)
          .eq('status', 'published')
          .or(NOT_FOR_A_MOCK)
          .limit(10);

        if (error) throw error;
        if (fallbackData && fallbackData.length > 0) {
          const fallbackSeed = `quiz_fallback_${dateParam}_${Date.now()}`;
          const randomized = randomizeQuestionsOptions(fallbackData, fallbackSeed);
          setQuestions(randomized);
        }
      } catch (err) {
        console.error('Error fetching quiz questions:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchQuizQuestions();
  }, [dateParam]);

  useEffect(() => {
    if (isQuizCompleted || loading || questions.length === 0) return;

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinishQuiz();
          return 0;
        }
        return prev - 1;
      });
      setTimeTakenSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isQuizCompleted, loading, questions.length]);

  const [loadError, setLoadError] = useState(false);
  const currentQ = questions[currentIndex];

  const handleCheck = async () => {
    if (!selectedOption || !currentQ) return;
    let solution: QuestionSolution | undefined;
    try {
      const solutions = await fetchSolutions([currentQ.id]);
      solution = solutions[currentQ.id];
      setQuestions((prev) => withSolutions(prev, solutions));
      setLoadError(false);
    } catch {
      setLoadError(true);
      return;
    }
    setIsAnswerChecked(true);
    setUserAnswers((prev) => ({ ...prev, [currentIndex]: selectedOption }));

    const isCorrect = selectedOption === solution?.correct_option;
    if (isCorrect) {
      setScore((prev) => prev + 1);
    }

    if (profile?.id) {
      const result = await recordPracticeAttempts([
        { questionId: currentQ.id, selectedOption, timeSpentSeconds: 10, source: 'quiz' },
      ]);
      if (result && result.saved > 0) incrementStreak();
    }
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(userAnswers[currentIndex + 1] || null);
      setIsAnswerChecked(false);
    } else {
      handleFinishQuiz();
    }
  };

  const handleFinishQuiz = () => {
    // For the review, which also shows questions that were not answered
    addSolutions(questions).then(setQuestions);
    setIsQuizCompleted(true);
    incrementStreak();
    confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
  };

  const handleRestart = () => {
    const retrySeed = `quiz_retry_${dateParam}_${Date.now()}`;
    setQuestions((prev) => randomizeQuestionsOptions(prev, retrySeed));
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsAnswerChecked(false);
    setUserAnswers({});
    setScore(0);
    setIsQuizCompleted(false);
    setReviewMode(false);
    setSecondsRemaining(600);
    setTimeTakenSeconds(0);
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-3">
        <div className="w-8 h-8 border-3 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-bold text-slate-500">Preparing Daily 10-Question Quiz for {dateParam}...</p>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-4 shadow-sm">
        <AlertCircle className="w-12 h-12 text-slate-300 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">No Quiz Published for {dateParam}</h2>
        <p className="text-xs text-slate-500">
          The editorial team is curating today&apos;s 10 questions from morning developments.
        </p>
        <Link
          href={`/current-affairs?date=${dateParam}`}
          className="inline-block px-5 py-2.5 rounded-xl bg-purple-600 text-white font-bold text-xs"
        >
          Return to Daily Current Affairs
        </Link>
      </div>
    );
  }

  if (reviewMode) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex items-center justify-between border-b pb-4">
          <div>
            <h2 className="text-xl font-black text-slate-900">
              Quiz Solution Review — {dateParam}
            </h2>
            <p className="text-xs text-slate-500">
              Review all questions with verified official rationales and answer keys.
            </p>
          </div>
          <button
            onClick={() => setReviewMode(false)}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
          >
            Back to Scorecard
          </button>
        </div>

        <div className="space-y-6">
          {questions.map((q, idx) => {
            const userChoice = userAnswers[idx];
            const isUserCorrect = userChoice === q.correct_option;

            return (
              <div key={q.id || idx} className="p-6 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-slate-400 uppercase">Question {idx + 1} of {questions.length}</span>
                  <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                    isUserCorrect ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}>
                    {isUserCorrect ? '✓ Correct' : userChoice ? '✗ Incorrect' : 'Unattempted'}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-900 leading-relaxed">
                  <MathRenderer text={q.question_text} />
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {q.options?.map((opt: any) => {
                    const canonicalKey = opt.canonical_key || opt.option_key;
                    const displayLabel = opt.display_label || opt.option_key;
                    const isCorrectOpt = canonicalKey === q.correct_option;
                    const isSelectedOpt = userChoice === canonicalKey;

                    let optBg = 'bg-slate-50 border-slate-200 text-slate-700';
                    if (isCorrectOpt) {
                      optBg = 'bg-emerald-50 border-emerald-300 text-emerald-950 font-bold';
                    } else if (isSelectedOpt) {
                      optBg = 'bg-rose-50 border-rose-300 text-rose-950 font-bold';
                    }

                    return (
                      <div key={opt.id || canonicalKey} className={`p-3 rounded-xl border flex items-start space-x-2 ${optBg}`}>
                        <span className="font-black">{displayLabel}.</span>
                        <div className="flex-1"><MathRenderer text={opt.option_text} /></div>
                      </div>
                    );
                  })}
                </div>

                <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-100 text-xs text-purple-950 space-y-1">
                  <span className="font-extrabold text-purple-800 uppercase block text-[10px]">Official Explanation:</span>
                  <MathRenderer text={q.explanation || 'Verified editorial key.'} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-4 text-center">
          <Link
            href={`/current-affairs?date=${dateParam}`}
            className="inline-block px-6 py-3 rounded-xl bg-purple-600 text-white font-bold text-xs shadow-md"
          >
            Return to Daily Current Affairs Hub
          </Link>
        </div>
      </div>
    );
  }

  if (isQuizCompleted) {
    const totalQ = questions.length;
    const accuracy = Math.round((score / totalQ) * 100);
    const incorrect = totalQ - score;

    return (
      <div className="max-w-2xl mx-auto px-4 py-12 space-y-6">
        <div className="p-8 sm:p-10 rounded-3xl bg-white border border-slate-200/90 text-center space-y-6 shadow-xl">
          
          <div className="w-16 h-16 rounded-3xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto shadow-inner">
            <Award className="w-8 h-8" />
          </div>

          <div className="space-y-1.5">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Daily Test Completed</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Current Affairs Performance
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Quiz for <strong>{dateParam}</strong> • Daily Streak Incremented!
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-lg mx-auto text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Score</span>
              <span className="text-xl font-black text-slate-900">{score} / {totalQ}</span>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100">
              <span className="text-[10px] uppercase font-bold text-emerald-600 block">Correct</span>
              <span className="text-xl font-black text-emerald-700">{score}</span>
            </div>
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100">
              <span className="text-[10px] uppercase font-bold text-rose-600 block">Incorrect</span>
              <span className="text-xl font-black text-rose-700">{incorrect}</span>
            </div>
            <div className="p-4 rounded-2xl bg-purple-50 border border-purple-100">
              <span className="text-[10px] uppercase font-bold text-purple-600 block">Accuracy</span>
              <span className="text-xl font-black text-purple-700">{accuracy}%</span>
            </div>
          </div>

          <div className="text-xs text-slate-400 font-medium">
            Time Taken: <strong className="text-slate-700">{formatTimer(timeTakenSeconds)}</strong> of 10:00 mins
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3">
            <button
              onClick={handleRestart}
              className="py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center space-x-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry Quiz</span>
            </button>

            <button
              onClick={() => setReviewMode(true)}
              className="py-3 rounded-2xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-bold text-xs flex items-center justify-center space-x-1.5 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Review Answers</span>
            </button>

            <Link
              href={`/current-affairs?date=${dateParam}`}
              className="py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs text-center shadow-md transition-all flex items-center justify-center space-x-1"
            >
              <span>Read Today&apos;s CA</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Link
            href={`/current-affairs?date=${dateParam}`}
            className="flex items-center space-x-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Exit to Current Affairs</span>
          </Link>

          <div className="flex items-center space-x-2">
            <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-black flex items-center space-x-1.5">
              <Clock className="w-3.5 h-3.5 text-purple-600" />
              <span>{formatTimer(secondsRemaining)}</span>
            </span>

            <span className="px-3 py-1 rounded-full bg-purple-50 border border-purple-200 text-purple-700 text-xs font-extrabold">
              Q {currentIndex + 1} / {questions.length}
            </span>
          </div>
        </div>

        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
          <div
            className="bg-purple-600 h-full rounded-full transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-6">
        
        <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed">
          <MathRenderer text={currentQ.question_text} />
        </h2>

        <div className="space-y-3">
          {currentQ.options?.map((opt: any) => {
            const canonicalKey = opt.canonical_key || opt.option_key;
            const displayLabel = opt.display_label || opt.option_key;
            const isSelected = selectedOption === canonicalKey;
            const isCorrectKey = canonicalKey === currentQ.correct_option;

            let optStyle = 'border-slate-200 bg-white hover:bg-slate-50 text-slate-900';
            let badgeStyle = 'bg-slate-100 text-slate-800 font-black border border-slate-200';

            if (isAnswerChecked) {
              if (isCorrectKey) {
                optStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold';
                badgeStyle = 'bg-emerald-600 text-white font-black border-emerald-600';
              } else if (isSelected) {
                optStyle = 'border-rose-500 bg-rose-50 text-rose-950 font-bold';
                badgeStyle = 'bg-rose-600 text-white font-black border-rose-600';
              }
            } else if (isSelected) {
              optStyle = 'border-purple-600 bg-purple-50 text-purple-950 ring-2 ring-purple-500/20 font-bold';
              badgeStyle = 'bg-purple-600 text-white font-black border-purple-600';
            }

            return (
              <button
                key={opt.id || canonicalKey}
                disabled={isAnswerChecked}
                onClick={() => setSelectedOption(canonicalKey)}
                className={`w-full p-4 rounded-2xl border text-left flex items-start space-x-3.5 transition-all ${optStyle}`}
              >
                <span className={`w-6 h-6 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 ${badgeStyle}`}>
                  {displayLabel}
                </span>
                <div className="flex-1 text-xs sm:text-sm pt-0.5 leading-relaxed">
                  <MathRenderer text={opt.option_text} />
                </div>
              </button>
            );
          })}
        </div>

        {loadError && (
          <p role="alert" className="text-sm font-semibold text-rose-700">The answer could not be loaded. Check your internet and try again.</p>
        )}
        <div className="pt-4 border-t border-slate-100 flex justify-end">
          {!isAnswerChecked ? (
            <button
              disabled={!selectedOption}
              onClick={handleCheck}
              className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-bold text-xs shadow-md transition-all flex items-center space-x-2"
            >
              <span>Check Answer</span>
              <Zap className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-purple-600 text-white font-bold text-xs transition-colors flex items-center space-x-1.5 shadow-sm"
            >
              <span>{currentIndex === questions.length - 1 ? 'View Final Result' : 'Next Question'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

      </div>

      {isAnswerChecked && (
        <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 space-y-2 text-xs sm:text-sm leading-relaxed animate-in fade-in duration-150">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-purple-600" />
            <span className="font-bold text-slate-900">Official Solution & Exam Context:</span>
          </div>
          <MathRenderer text={currentQ.explanation || 'Verified answer key.'} />
        </div>
      )}

    </div>
  );
}

export function CurrentAffairsQuizClient() {
  return (
    <Suspense fallback={<div className="max-w-3xl mx-auto px-4 py-20 text-center text-slate-400 text-sm">Loading Daily Quiz...</div>}>
      <CurrentAffairsQuizContent />
    </Suspense>
  );
}

export default CurrentAffairsQuizClient;
