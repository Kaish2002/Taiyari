'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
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

type ExamQuestionItem = Question & {
  section_name: string;
  question_order: number;
  test_marks: number;
  test_negative_marks: number;
  options: QuestionOption[];
};

function MockTestAttemptInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const testId = params?.testId as string;
  const { profile, incrementStreak } = useAuth();

  const [test, setTest] = useState<MockTest | null>(null);
  const [questions, setQuestions] = useState<ExamQuestionItem[]>([]);
  const [sections, setSections] = useState<string[]>([]);
  const [activeSection, setActiveSection] = useState<string>('');
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  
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

  // 1. Fetch Test and Questions
  useEffect(() => {
    const fetchExamData = async () => {
      if (!testId) return;
      try {
        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(testId);
        let query = supabase.from('mock_tests').select('*, exam:exams(*)');
        if (isUUID) {
          query = query.eq('id', testId);
        } else {
          query = query.eq('slug', testId);
        }
        const { data: testData } = await query.maybeSingle();

        if (!testData) return;
        setTest(testData);

        // Fetch questions linked to test
        const { data: mtqData } = await supabase
          .from('mock_test_questions')
          .select('*, question:questions(*, options:question_options(*), subject:subjects(*))')
          .eq('test_id', testData.id)
          .order('question_order', { ascending: true });

        let loadedQuestions: ExamQuestionItem[] = [];

        if (mtqData && mtqData.length > 0) {
          loadedQuestions = mtqData.map((item: any) => ({
            ...item.question,
            section_name: item.section_name || 'General Intelligence & Reasoning',
            question_order: item.question_order,
            test_marks: item.marks || 2.0,
            test_negative_marks: item.negative_marks || 0.5,
            options: (item.question.options || []).sort((a: any, b: any) => a.option_key.localeCompare(b.option_key)),
          }));
        } else {
          // Fallback fetch all questions
          const { data: allQ } = await supabase
            .from('questions')
            .select('*, options:question_options(*), subject:subjects(*)')
            .limit(10);
          
          if (allQ) {
            loadedQuestions = allQ.map((q: any, idx) => ({
              ...q,
              section_name: q.subject?.name || 'General Section',
              question_order: idx + 1,
              test_marks: 2.0,
              test_negative_marks: 0.5,
              options: (q.options || []).sort((a: any, b: any) => a.option_key.localeCompare(b.option_key)),
            }));
          }
        }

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
            if (parsed.remainingSeconds && parsed.remainingSeconds > 0) {
              setRemainingSeconds(parsed.remainingSeconds);
            } else {
              setRemainingSeconds(testData.duration_minutes * 60);
            }
          } catch {
            setAnswers(initialAnswers);
            setRemainingSeconds(testData.duration_minutes * 60);
          }
        } else {
          setAnswers(initialAnswers);
          setRemainingSeconds(testData.duration_minutes * 60);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchExamData();
  }, [testId]);

  // 2. Countdown Timer
  useEffect(() => {
    if (loading || !test) return;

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
      const evaluation = evaluateTestSubmission(test, questions, currentAnswers, timeTaken);

      let attemptId = `attempt-${Date.now()}`;

      if (profile?.id) {
        // Insert attempt into Supabase
        const { data: attemptData, error: attemptError } = await supabase
          .from('test_attempts')
          .insert({
            user_id: profile.id,
            test_id: test.id,
            score: evaluation.score,
            accuracy: evaluation.accuracy,
            time_taken_seconds: timeTaken,
            status: isAutoTimeout ? 'timed_out' : 'submitted',
            submitted_at: new Date().toISOString(),
            section_scores: evaluation.sectionScores,
            summary: {
              totalQuestions: evaluation.totalQuestions,
              attempted: evaluation.attempted,
              correct: evaluation.correct,
              incorrect: evaluation.incorrect,
              unattempted: evaluation.unattempted,
              markedForReview: evaluation.markedForReview,
              maxMarks: evaluation.maxMarks,
              percentile: evaluation.percentile,
              insights: evaluation.insights,
            },
          })
          .select()
          .single();

        if (attemptData?.id) {
          attemptId = attemptData.id;
          // Insert answers
          const answersPayload = questions.map((q) => {
            const a = currentAnswers[q.id];
            return {
              attempt_id: attemptId,
              question_id: q.id,
              selected_option: a?.selectedOption || null,
              is_correct: a?.selectedOption ? a.selectedOption === q.correct_option : null,
              time_spent_seconds: a?.timeSpentSeconds || 0,
              marked_for_review: a?.markedForReview || false,
            };
          });

          await supabase.from('test_answers').insert(answersPayload);

          const qAttemptsPayload = questions
            .filter((q) => currentAnswers[q.id]?.selectedOption)
            .map((q) => {
              const a = currentAnswers[q.id];
              return {
                user_id: profile.id,
                question_id: q.id,
                selected_option: a.selectedOption,
                is_correct: a.selectedOption === q.correct_option,
                time_spent_seconds: a.timeSpentSeconds || 0,
                source: 'mock_test',
                subject_id: q.subject_id || null,
                topic_id: q.topic_id || null,
                exam_id: test.exam_id || q.exam_id || null,
                attempt_id: attemptId,
              };
            });

          if (qAttemptsPayload.length > 0) {
            try {
              await supabase.from('question_attempts').insert(qAttemptsPayload);
            } catch (qErr) {
              console.error('Error inserting question_attempts for mock test:', qErr);
            }
          }
        }
      }

      // Save local attempt cache for instantaneous result loading
      localStorage.setItem(`taiyari_last_result_${attemptId}`, JSON.stringify({
        test,
        questions,
        answers: currentAnswers,
        evaluation,
        attemptId,
      }));

      localStorage.removeItem(`taiyari_test_attempt_${testId}`);
      if (profile?.id) {
        incrementStreak();
      }

      // Redirect to Result Analysis Page
      router.push(`/mock-tests/${test.id}/result/${attemptId}`);
    } catch (err) {
      console.error('Submission error:', err);
      // Fallback redirect with generated ID
      const fallbackId = `attempt-${Date.now()}`;
      router.push(`/mock-tests/${test.id}/result/${fallbackId}`);
    } finally {
      setIsSubmitting(false);
    }
  };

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
                const isSelected = currentAnswer?.selectedOption === opt.option_key;
                return (
                  <button
                    key={opt.option_key}
                    onClick={() => handleSelectOption(opt.option_key)}
                    className={`w-full p-4 rounded-2xl border text-left flex items-start space-x-3.5 transition-all ${
                      isSelected
                        ? 'border-brand-600 bg-brand-50/70 ring-2 ring-brand-500/20 text-brand-950 font-semibold'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <span className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${
                      isSelected ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {opt.option_key}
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
