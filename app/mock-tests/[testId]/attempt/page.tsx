'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  HelpCircle, 
  Bookmark, 
  Layers, 
  ChevronLeft, 
  ChevronRight, 
  ArrowRight,
  RotateCcw, 
  Send, 
  X, 
  Menu, 
  Shield, 
  Zap, 
  Check 
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { MockTest, Question, QuestionOption, QuestionStatus, UserTestAnswer } from '@/lib/types';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { formatSecondsToTime } from '@/lib/utils/formatters';
import { evaluateTestSubmission } from '@/lib/utils/analytics';
import { useAuth } from '@/lib/context/AuthContext';
import { randomizeQuestionsOptions, DisplayOption } from '@/lib/utils/randomizeOptions';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

type ExamQuestionItem = Question & {
  section_name: string;
  question_order: number;
  test_marks: number;
  test_negative_marks: number;
  options: (QuestionOption & { display_label?: string; canonical_key?: string })[];
};

function MockTestAttemptInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const testId = params?.testId as string;
  const { profile, user, loading: authLoading, incrementStreak } = useAuth();

  const [test, setTest] = useState<MockTest | null>(null);
  const [questions, setQuestions] = useState<ExamQuestionItem[]>([]);
  const [sections, setSections] = useState<string[]>([]);
  const [activeSection, setActiveSection] = useState<string>('');
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isComingSoon, setIsComingSoon] = useState<boolean>(false);
  
  // User answers map: questionId -> answer state
  const [answers, setAnswers] = useState<Record<string, UserTestAnswer>>({});
  
  // Timer state
  const [remainingSeconds, setRemainingSeconds] = useState<number>(3600);
  const [timeSpentOnCurrentQ, setTimeSpentOnCurrentQ] = useState<number>(0);
  
  // UI states
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isPaletteDrawerOpen, setIsPaletteDrawerOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const qTimerRef = useRef<NodeJS.Timeout | null>(null);

  const answersRef = useRef(answers);
  answersRef.current = answers;

  const remainingSecondsRef = useRef(remainingSeconds);
  remainingSecondsRef.current = remainingSeconds;

  // Server attempt tracking
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const attemptIdRef = useRef<string | null>(null);
  attemptIdRef.current = attemptId;

  // 1. Fetch Test and Questions securely via RPC
  useEffect(() => {
    if (authLoading) return;
    if (!profile?.id && !user?.id) {
      setLoading(false);
      return;
    }

    const fetchExamData = async () => {
      if (!testId) return;
      setLoading(true);
      setFetchError(null);
      try {
        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(testId);
        let query = supabase.from('mock_tests').select('*, exam:exams(*)');
        if (isUUID) {
          query = query.eq('id', testId);
        } else {
          query = query.eq('slug', testId);
        }
        const { data: testData, error: testErr } = await query.maybeSingle();

        if (testErr || !testData || testData.status !== 'published') {
          setTest(testData || null);
          setIsComingSoon(true);
          setLoading(false);
          return;
        }
        setTest(testData);

        let activeAttemptId: string | null = null;
        let loadedQuestions: ExamQuestionItem[] = [];
        let serverDeadline: string | null = null;

        // Call server-authoritative attempt initialization
        const { data: startData, error: startErr } = await supabase.rpc('start_test_attempt', {
          p_test_id: testData.id,
        });

        if (startErr || !startData?.attempt_id) {
          console.error('start_test_attempt error:', startErr);
          setIsComingSoon(true);
          setLoading(false);
          return;
        }

        activeAttemptId = startData.attempt_id;
        setAttemptId(activeAttemptId);
        serverDeadline = startData.deadline_at;

        // Fetch sanitized questions strictly through security-definer RPC (No answers in payload)
        const { data: qData, error: qErr } = await supabase.rpc('get_attempt_questions', {
          p_attempt_id: activeAttemptId,
        });

        if (qErr || !qData?.questions || qData.questions.length === 0) {
          console.error('get_attempt_questions error:', qErr);
          setIsComingSoon(true);
          setLoading(false);
          return;
        }

        loadedQuestions = randomizeQuestionsOptions(qData.questions, activeAttemptId || undefined) as ExamQuestionItem[];

        setQuestions(loadedQuestions);

        // Extract sections
        const secList = Array.from(new Set(loadedQuestions.map((q) => q.section_name)));
        setSections(secList);
        if (secList.length > 0) setActiveSection(secList[0]);

        // Restore or initialize answers state
        const initialAnswers: Record<string, UserTestAnswer> = {};
        loadedQuestions.forEach((q, idx) => {
          initialAnswers[q.id] = {
            questionId: q.id,
            selectedOption: null,
            markedForReview: false,
            timeSpentSeconds: 0,
            status: idx === 0 ? 'not_answered' : 'not_visited',
          };
        });

        // Calculate remaining seconds strictly from authoritative server deadline
        let initialSeconds = testData.duration_minutes * 60;
        let isAlreadyExpired = false;
        if (serverDeadline) {
          const diffSec = Math.floor((new Date(serverDeadline).getTime() - Date.now()) / 1000);
          if (diffSec <= 0) {
            initialSeconds = 0;
            isAlreadyExpired = true;
          } else {
            initialSeconds = Math.min(diffSec, testData.duration_minutes * 60);
          }
        }

        // Check local storage for test resumption
        const savedState = localStorage.getItem(`taiyari_test_attempt_${testId}`);
        if (savedState) {
          try {
            const parsed = JSON.parse(savedState);
            if (parsed.answers) {
              setAnswers(parsed.answers);
            } else {
              setAnswers(initialAnswers);
            }
            if (parsed.remainingSeconds && parsed.remainingSeconds > 0 && !serverDeadline) {
              setRemainingSeconds(parsed.remainingSeconds);
            } else {
              setRemainingSeconds(initialSeconds);
            }
          } catch {
            setAnswers(initialAnswers);
            setRemainingSeconds(initialSeconds);
          }
        } else {
          setAnswers(initialAnswers);
          setRemainingSeconds(initialSeconds);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchExamData();
  }, [testId, profile?.id]);

  // 2. Countdown Timer
  useEffect(() => {
    if (loading || !test) return;

    if (remainingSeconds <= 0) {
      handleAutoSubmit();
      return;
    }

    timerRef.current = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [loading, test]);

  // 3. Question Time Tracker
  useEffect(() => {
    qTimerRef.current = setInterval(() => {
      setTimeSpentOnCurrentQ((prev) => prev + 1);
    }, 1000);

    return () => {
      if (qTimerRef.current) clearInterval(qTimerRef.current);
    };
  }, [currentIndex]);

  // 4. Periodic LocalStorage Auto-save
  useEffect(() => {
    if (loading || Object.keys(answers).length === 0) return;
    localStorage.setItem(
      `taiyari_test_attempt_${testId}`,
      JSON.stringify({ answers, remainingSeconds })
    );
  }, [answers, remainingSeconds, testId, loading]);

  const currentQ = questions[currentIndex];
  const currentAnswer = currentQ ? answers[currentQ.id] : null;

  // Filter questions for active section
  const sectionQuestions = questions.filter((q) => q.section_name === activeSection);

  // Status calculation helper
  const computeStatus = (selected: string | null, marked: boolean): QuestionStatus => {
    if (selected && marked) return 'answered_and_marked';
    if (marked) return 'marked_for_review';
    if (selected) return 'answered';
    return 'not_answered';
  };

  const handleSelectOption = (optKey: 'A' | 'B' | 'C' | 'D' | 'E') => {
    if (!currentQ) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQ.id]: {
        ...prev[currentQ.id],
        selectedOption: optKey,
        status: computeStatus(optKey, prev[currentQ.id]?.markedForReview || false),
      },
    }));
  };

  const handleSaveAndNext = () => {
    if (!currentQ) return;
    const finalAns = answers[currentQ.id];
    const newStatus = finalAns?.selectedOption ? 'answered' : 'not_answered';

    setAnswers((prev) => ({
      ...prev,
      [currentQ.id]: {
        ...prev[currentQ.id],
        timeSpentSeconds: (prev[currentQ.id]?.timeSpentSeconds || 0) + timeSpentOnCurrentQ,
        status: newStatus,
        markedForReview: false,
      },
    }));
    setTimeSpentOnCurrentQ(0);
    moveToNext();
  };

  const handleMarkForReviewAndNext = () => {
    if (!currentQ) return;
    const finalAns = answers[currentQ.id];
    const newStatus = finalAns?.selectedOption ? 'answered_and_marked' : 'marked_for_review';

    setAnswers((prev) => ({
      ...prev,
      [currentQ.id]: {
        ...prev[currentQ.id],
        timeSpentSeconds: (prev[currentQ.id]?.timeSpentSeconds || 0) + timeSpentOnCurrentQ,
        markedForReview: true,
        status: newStatus,
      },
    }));
    setTimeSpentOnCurrentQ(0);
    moveToNext();
  };

  const handleClearResponse = () => {
    if (!currentQ) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQ.id]: {
        ...prev[currentQ.id],
        selectedOption: null,
        markedForReview: false,
        status: 'not_answered',
      },
    }));
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      jumpToQuestion(currentIndex - 1);
    }
  };

  const moveToNext = () => {
    if (currentIndex < questions.length - 1) {
      jumpToQuestion(currentIndex + 1);
    }
  };

  const jumpToQuestion = (targetIndex: number) => {
    const targetQ = questions[targetIndex];
    if (!targetQ) return;

    // Save time on current
    if (currentQ) {
      setAnswers((prev) => ({
        ...prev,
        [currentQ.id]: {
          ...prev[currentQ.id],
          timeSpentSeconds: (prev[currentQ.id]?.timeSpentSeconds || 0) + timeSpentOnCurrentQ,
        },
      }));
    }

    // Set target question visited if not yet
    setAnswers((prev) => {
      const existing = prev[targetQ.id];
      if (existing && existing.status === 'not_visited') {
        return {
          ...prev,
          [targetQ.id]: { ...existing, status: 'not_answered' },
        };
      }
      return prev;
    });

    setTimeSpentOnCurrentQ(0);
    setCurrentIndex(targetIndex);
    setActiveSection(targetQ.section_name);
    setIsPaletteDrawerOpen(false);
  };

  // Switch section tab
  const handleSectionSwitch = (secName: string) => {
    setActiveSection(secName);
    const firstQIdx = questions.findIndex((q) => q.section_name === secName);
    if (firstQIdx !== -1) {
      jumpToQuestion(firstQIdx);
    }
  };

  // Submit test logic
  const handleAutoSubmit = () => {
    handleFinalSubmit(true);
  };

  const handleFinalSubmit = async (isAutoTimeout = false) => {
    if (!test || isSubmitting) return;
    setIsSubmitting(true);

    try {
      const currentAnswers = answersRef.current;
      const currentRemaining = isAutoTimeout ? 0 : remainingSecondsRef.current;
      const timeTaken = (test.duration_minutes * 60) - currentRemaining;

      let finalAttemptId = attemptIdRef.current || attemptId;

      if (profile?.id && finalAttemptId) {
        // Submit answers to Server-Authoritative Grading RPC
        const { data: submitResult, error: submitError } = await supabase.rpc('submit_test_attempt', {
          p_attempt_id: finalAttemptId,
          p_answers: currentAnswers,
        });

        if (submitError) {
          console.error('Server submission error:', submitError);
          throw submitError;
        }

        if (submitResult?.attempt_id) {
          finalAttemptId = submitResult.attempt_id;
        }
      }

      localStorage.removeItem(`taiyari_test_attempt_${testId}`);
      if (profile?.id) {
        incrementStreak();
      }

      // Redirect to Result Analysis Page
      if (finalAttemptId) {
        router.push(`/mock-tests/${test.id}/result/${finalAttemptId}`);
      } else {
        router.push(`/mock-tests/${test.id}`);
      }
    } catch (err) {
      console.error('Submission error:', err);
      if (attemptIdRef.current) {
        router.push(`/mock-tests/${test.id}/result/${attemptIdRef.current}`);
      } else {
        router.push(`/mock-tests/${test.id}`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // 1. Unauthenticated Security Gate
  if (!authLoading && !profile?.id && !user?.id) {
    return (
      <div className="fixed inset-0 bg-slate-950 flex items-center justify-center p-4 z-50">
        <div className="clay-card max-w-md w-full p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-6 shadow-2xl text-white">
          <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto shadow-inner">
            <Shield className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-black text-white">Authentication Required</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              You must be logged in to attempt official CBT mock tests, calculate accurate percentile scores, and track your performance diagnostics.
            </p>
          </div>
          <div className="space-y-3 pt-2">
            <Link
              href={`/auth/login?redirect=${encodeURIComponent(`/mock-tests/${testId}`)}`}
              className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs flex items-center justify-center space-x-2 transition-all shadow-md shadow-brand-600/30"
            >
              <span>Sign In to Attempt Test</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href={`/auth/signup?redirect=${encodeURIComponent(`/mock-tests/${testId}`)}`}
              className="w-full py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center justify-center space-x-2 transition-all border border-slate-700"
            >
              <span>Create Free Account</span>
            </Link>
            <Link
              href={`/mock-tests/${testId}`}
              className="inline-block text-xs font-semibold text-slate-500 hover:text-slate-300 pt-1 transition-colors"
            >
              Back to Test Overview
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 2. Coming Soon Screen for Unfinished Content
  if (isComingSoon) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="max-w-3xl w-full">
          <SectionComingSoon
            title={test?.title || 'Online CBT Mock Test'}
            subtitle="High-quality exam content is being prepared. Stay tuned."
            description="This examination paper is currently undergoing sectional question bank curation and timing verification."
          />
        </div>
      </div>
    );
  }

  // 3. Fetch Error Screen
  if (fetchError) {
    const isOnboardingError = fetchError.toLowerCase().includes('onboarding incomplete');
    return (
      <div className="fixed inset-0 bg-slate-950 flex items-center justify-center p-4 z-50">
        <div className="max-w-md w-full p-8 rounded-3xl bg-slate-900 border border-rose-900/50 text-center space-y-5 shadow-2xl text-white">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-black text-white">
              {isOnboardingError ? 'Onboarding Required' : 'Unable to Load Examination'}
            </h2>
            <p className="text-xs text-slate-400">{fetchError}</p>
          </div>
          <div className="pt-2 flex flex-col gap-2">
            {isOnboardingError ? (
              <Link
                href="/onboarding"
                className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs transition-colors block text-center"
              >
                Complete Onboarding Setup
              </Link>
            ) : (
              <button
                onClick={() => window.location.reload()}
                className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs transition-colors"
              >
                Retry Session
              </button>
            )}
            <Link
              href={`/mock-tests/${testId}`}
              className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors"
            >
              Return to Instructions
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Palette counts
  const counts = {
    answered: 0,
    not_answered: 0,
    not_visited: 0,
    marked_for_review: 0,
    answered_and_marked: 0,
  };

  questions.forEach((q) => {
    const st = answers[q.id]?.status || 'not_visited';
    counts[st] = (counts[st] || 0) + 1;
  });

  if (loading || !test || !currentQ) {
    return (
      <div className="fixed inset-0 bg-slate-900 text-white flex flex-col items-center justify-center space-y-4 z-50">
        <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-bold text-slate-300">Initializing Exam Session...</p>
      </div>
    );
  }

  const isLowTime = remainingSeconds < 300; // < 5 mins

  return (
    <div className="fixed inset-0 bg-slate-100 flex flex-col z-50 overflow-hidden select-none">
      
      {/* 1. TOP EXAMINATION NAVIGATION BAR */}
      <header className="bg-slate-900 text-white px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between border-b border-slate-800 shrink-0">
        
        {/* Left: Test Title & Candidate */}
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 font-black flex items-center justify-center text-xs">
            CBT
          </div>
          <div>
            <h1 className="text-xs sm:text-sm font-bold text-white line-clamp-1">
              {test.title}
            </h1>
            <span className="text-[10px] text-slate-400">
              Candidate: {profile?.name || 'Aspirant'}
            </span>
          </div>
        </div>

        {/* Right: Timer & Submit Button */}
        <div className="flex items-center space-x-3">
          <div className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-black transition-colors ${
            isLowTime
              ? 'bg-rose-500/20 border-rose-500 text-rose-400 animate-pulse'
              : 'bg-slate-800 border-slate-700 text-amber-400'
          }`}>
            <Clock className="w-4 h-4" />
            <span>Time Left: {formatSecondsToTime(remainingSeconds)}</span>
          </div>

          <button
            onClick={() => setIsSubmitModalOpen(true)}
            className="px-4 sm:px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md transition-all flex items-center space-x-1.5"
          >
            <span>Submit Test</span>
            <Send className="w-3.5 h-3.5" />
          </button>

          {/* Mobile Palette Trigger */}
          <button
            onClick={() => setIsPaletteDrawerOpen(true)}
            className="lg:hidden p-2 bg-slate-800 text-slate-300 rounded-xl"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>

      </header>

      {/* 2. SECTION SWITCHER BAR */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-2 flex items-center justify-between shrink-0 overflow-x-auto scrollbar-none">
        <div className="flex items-center space-x-2">
          <span className="text-xs font-bold uppercase text-slate-400 mr-2 hidden sm:inline">
            Sections:
          </span>
          {sections.map((sec) => {
            const isSecActive = activeSection === sec;
            const countInSec = questions.filter((q) => q.section_name === sec).length;
            return (
              <button
                key={sec}
                onClick={() => handleSectionSwitch(sec)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  isSecActive
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {sec} ({countInSec})
              </button>
            );
          })}
        </div>

        <div className="text-xs text-slate-500 font-semibold hidden md:block">
          Section: <span className="text-slate-900 font-bold">{activeSection}</span>
        </div>
      </div>

      {/* 3. MAIN WORKSPACE (2-COLUMN CBT LAYOUT) */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT / MAIN QUESTION AREA */}
        <div className="flex-1 flex flex-col bg-white overflow-y-auto">
          
          {/* Question Sub-header */}
          <div className="px-6 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 text-xs">
            <div className="flex items-center space-x-2">
              <span className="font-extrabold text-slate-900 text-sm">
                Question No. {currentIndex + 1}
              </span>
              <span className="text-slate-400">/ {questions.length}</span>
            </div>
            <div className="flex items-center space-x-4 font-bold">
              <span className="text-emerald-600">Marks: +{currentQ.test_marks || 2.0}</span>
              <span className="text-rose-500">Negative: -{currentQ.test_negative_marks || 0.5}</span>
            </div>
          </div>

          {/* Question & Options Scrollable Area */}
          <div className="flex-1 p-6 sm:p-8 space-y-6 max-w-4xl">
            
            {/* Question Text */}
            <div className="text-sm sm:text-base font-medium text-slate-900 leading-relaxed space-y-3">
              <MathRenderer content={currentQ.question_text} />
              {currentQ.question_image && (
                <img
                  src={currentQ.question_image}
                  alt="Question Attachment"
                  className="max-h-64 rounded-xl border border-slate-200"
                />
              )}
            </div>

            {/* Options List */}
            <div className="space-y-3 pt-2">
              {currentQ.options?.map((opt) => {
                const canonicalKey = (opt as any).canonical_key || opt.option_key;
                const displayLabel = (opt as any).display_label || opt.option_key;
                const isSelected = currentAnswer?.selectedOption === canonicalKey;
                return (
                  <button
                    key={opt.id || canonicalKey}
                    onClick={() => handleSelectOption(canonicalKey)}
                    className={`w-full p-4 rounded-2xl border text-left flex items-start space-x-3.5 transition-all ${
                      isSelected
                        ? 'border-brand-600 bg-brand-50/70 ring-2 ring-brand-500/20 text-brand-950 font-semibold'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <span className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${
                      isSelected ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {displayLabel}
                    </span>
                    <div className="flex-1 text-sm pt-0.5">
                      <MathRenderer content={opt.option_text} />
                    </div>
                  </button>
                );
              })}
            </div>

          </div>

          {/* BOTTOM CBT ACTION TOOLBAR */}
          <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center space-x-2">
              <button
                onClick={handlePrevious}
                disabled={currentIndex === 0}
                className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 text-xs font-bold text-slate-700 flex items-center space-x-1"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <button
                onClick={handleClearResponse}
                className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-600 text-xs font-bold text-slate-700 transition-colors"
              >
                Clear Response
              </button>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleMarkForReviewAndNext}
                className="px-4 sm:px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-sm transition-colors"
              >
                Mark for Review & Next
              </button>

              <button
                onClick={handleSaveAndNext}
                className="px-5 sm:px-7 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-black shadow-md shadow-brand-500/20 transition-all flex items-center space-x-1.5"
              >
                <span>Save & Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>

        {/* RIGHT EXAMINATION QUESTION PALETTE (Desktop) */}
        <aside className="hidden lg:flex w-80 xl:w-96 bg-slate-50 border-l border-slate-200 flex-col shrink-0">
          
          {/* Candidate Card */}
          <div className="p-4 border-b border-slate-200 bg-white flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-brand-600 text-white font-bold flex items-center justify-center">
              {profile?.name ? profile.name.charAt(0).toUpperCase() : 'A'}
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">{profile?.name || 'Aspirant'}</p>
              <p className="text-[10px] text-slate-400">Roll No: TB-2026-{test.id.slice(0, 4)}</p>
            </div>
          </div>

          {/* Palette Status Legend */}
          <div className="p-4 border-b border-slate-200 grid grid-cols-2 gap-2 text-[11px] font-semibold text-slate-700">
            <div className="flex items-center space-x-2">
              <span className="w-6 h-6 rounded-lg palette-btn-answered flex items-center justify-center text-xs font-bold">
                {counts.answered}
              </span>
              <span>Answered</span>
            </div>

            <div className="flex items-center space-x-2">
              <span className="w-6 h-6 rounded-lg palette-btn-not-answered flex items-center justify-center text-xs font-bold">
                {counts.not_answered}
              </span>
              <span>Not Answered</span>
            </div>

            <div className="flex items-center space-x-2">
              <span className="w-6 h-6 rounded-lg palette-btn-not-visited border flex items-center justify-center text-xs font-bold">
                {counts.not_visited}
              </span>
              <span>Not Visited</span>
            </div>

            <div className="flex items-center space-x-2">
              <span className="w-6 h-6 rounded-lg palette-btn-marked flex items-center justify-center text-xs font-bold">
                {counts.marked_for_review}
              </span>
              <span>Marked Review</span>
            </div>

            <div className="col-span-2 flex items-center space-x-2">
              <span className="w-6 h-6 rounded-lg palette-btn-answered-marked flex items-center justify-center text-xs font-bold">
                {counts.answered_and_marked}
              </span>
              <span>Answered & Marked for Review (Evaluated)</span>
            </div>
          </div>

          {/* Section Heading */}
          <div className="px-4 py-2 bg-slate-200/70 text-slate-700 text-xs font-extrabold uppercase tracking-wide flex justify-between items-center">
            <span>Section: {activeSection}</span>
            <span>{sectionQuestions.length} Questions</span>
          </div>

          {/* Questions Grid Matrix */}
          <div className="flex-1 p-4 overflow-y-auto">
            <div className="grid grid-cols-5 gap-2.5">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const status = answers[q.id]?.status || 'not_visited';

                let btnClass = 'palette-btn-not-visited';
                if (status === 'answered') btnClass = 'palette-btn-answered';
                else if (status === 'not_answered') btnClass = 'palette-btn-not-answered';
                else if (status === 'marked_for_review') btnClass = 'palette-btn-marked';
                else if (status === 'answered_and_marked') btnClass = 'palette-btn-answered-marked';

                return (
                  <button
                    key={q.id}
                    onClick={() => jumpToQuestion(idx)}
                    className={`h-9 rounded-xl font-bold text-xs transition-all flex items-center justify-center ${btnClass} ${
                      isCurrent ? 'ring-2 ring-slate-900 ring-offset-2 scale-105 shadow-md' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

        </aside>

      </div>

      {/* MOBILE PALETTE DRAWER */}
      {isPaletteDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex justify-end">
          <div className="w-80 bg-white h-full p-4 flex flex-col space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-sm font-bold text-slate-900">Question Palette</h3>
              <button onClick={() => setIsPaletteDrawerOpen(false)} className="p-1">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2 overflow-y-auto flex-1 p-1">
              {questions.map((q, idx) => {
                const status = answers[q.id]?.status || 'not_visited';
                let btnClass = 'palette-btn-not-visited';
                if (status === 'answered') btnClass = 'palette-btn-answered';
                else if (status === 'not_answered') btnClass = 'palette-btn-not-answered';
                else if (status === 'marked_for_review') btnClass = 'palette-btn-marked';
                else if (status === 'answered_and_marked') btnClass = 'palette-btn-answered-marked';

                return (
                  <button
                    key={q.id}
                    onClick={() => jumpToQuestion(idx)}
                    className={`h-9 rounded-xl font-bold text-xs ${btnClass} ${
                      idx === currentIndex ? 'ring-2 ring-slate-900' : ''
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

      {/* 4. SUBMIT TEST CONFIRMATION MODAL */}
      {isSubmitModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-150">
            
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-black text-slate-900">Test Submission Summary</h3>
              <p className="text-xs text-slate-500">
                Please review your question attempt summary before final submission.
              </p>
            </div>

            {/* Diagnostic Count Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border">
                <span className="text-slate-400 block text-[10px]">Total</span>
                <span className="text-sm font-black text-slate-800">{questions.length}</span>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                <span className="text-emerald-700 block text-[10px]">Answered</span>
                <span className="text-sm font-black text-emerald-700">{counts.answered + counts.answered_and_marked}</span>
              </div>
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-100">
                <span className="text-rose-700 block text-[10px]">Not Answered</span>
                <span className="text-sm font-black text-rose-700">{counts.not_answered + counts.not_visited}</span>
              </div>
              <div className="p-3 rounded-xl bg-purple-50 border border-purple-100">
                <span className="text-purple-700 block text-[10px]">Marked</span>
                <span className="text-sm font-black text-purple-700">{counts.marked_for_review}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
              <strong>Notice:</strong> Once submitted, you cannot change your answers. Your rule-based performance analysis and scorecard will be generated immediately.
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setIsSubmitModalOpen(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Resume Test
              </button>
              <button
                type="button"
                onClick={() => handleFinalSubmit(false)}
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-black text-xs shadow-md transition-all flex items-center space-x-1.5"
              >
                <span>{isSubmitting ? 'Evaluating...' : 'Confirm & Submit'}</span>
                <Check className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default function MockTestAttemptPage() {
  return (
    <Suspense fallback={
      <div className="fixed inset-0 bg-slate-900 text-white flex flex-col items-center justify-center space-y-4 z-50">
        <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-bold text-slate-300">Initializing CBT Exam Engine...</p>
      </div>
    }>
      <MockTestAttemptInner />
    </Suspense>
  );
}
