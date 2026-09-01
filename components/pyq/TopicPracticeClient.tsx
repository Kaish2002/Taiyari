'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { 
  ArrowLeft, 
  ArrowRight, 
  Bookmark, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Sparkles, 
  RotateCcw, 
  ChevronRight, 
  Zap, 
  Check, 
  Award, 
  Clock, 
  Send, 
  Target, 
  Stethoscope, 
  Landmark, 
  Building2, 
  GraduationCap, 
  Play,
  AlertCircle
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { Exam, ExamStage, ExamSection, ExamTopic, Question, QuestionOption } from '@/lib/types';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { useAuth } from '@/lib/context/AuthContext';
import {
  getExamStages,
  getExamSections,
  getExamTopics,
  getExamTopicChildren,
  getPracticeQuestions,
} from '@/lib/taxonomy';

type OptionKey = 'A' | 'B' | 'C' | 'D' | 'E';

interface UserAnswerState {
  selectedOption: OptionKey | null;
  isSubmitted: boolean;
  isMarked: boolean;
  timeSpentSeconds: number;
}

function TopicPracticeContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { profile, incrementStreak } = useAuth();

  const paramExam = searchParams.get('exam');
  const paramStage = searchParams.get('stage');
  const paramSection = searchParams.get('section') || searchParams.get('subject');
  const paramTopic = searchParams.get('topic');
  const paramSubtopic = searchParams.get('subtopic');
  const paramDifficulty = searchParams.get('difficulty');
  const paramCount = searchParams.get('count');
  const paramMode = searchParams.get('mode');

  // Hierarchy Selection State
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [selectedStageId, setSelectedStageId] = useState<string>('all');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('all');
  const [selectedSubtopicId, setSelectedSubtopicId] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [selectedCount, setSelectedCount] = useState<number>(25);
  const [practiceMode, setPracticeMode] = useState<'instant' | 'timed' | 'adaptive'>('instant');

  // Drill Session State
  const [isDrillActive, setIsDrillActive] = useState<boolean>(false);
  const [questions, setQuestions] = useState<(Question & { options: QuestionOption[] })[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, UserAnswerState>>({});
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [isSessionSubmitted, setIsSessionSubmitted] = useState<boolean>(false);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasAutoStarted, setHasAutoStarted] = useState<boolean>(false);

  // Taxonomy Trees
  const [exams, setExams] = useState<Exam[]>([]);
  const [stages, setStages] = useState<ExamStage[]>([]);
  const [allSections, setAllSections] = useState<ExamSection[]>([]);
  const [topics, setTopics] = useState<ExamTopic[]>([]);
  const [subtopics, setSubtopics] = useState<ExamTopic[]>([]);
  const [loadingTaxonomies, setLoadingTaxonomies] = useState<boolean>(true);
  const [loadingQuestions, setLoadingQuestions] = useState<boolean>(false);

  // 1. Initial Load: Fetch active exams & user bookmarks
  useEffect(() => {
    const fetchExams = async () => {
      setLoadingTaxonomies(true);
      try {
        const { data: eData } = await supabase
          .from('exams')
          .select('*')
          .eq('active', true)
          .order('name', { ascending: true });

        const targetExams = (eData || []).filter((e) => {
          const s = e.slug.toLowerCase();
          return s.includes('neet') || s.includes('upsc') || s.includes('ssc') || s.includes('cuet');
        });

        setExams(targetExams);

        if (targetExams.length > 0) {
          let initialExam = targetExams[0];
          if (paramExam) {
            initialExam = targetExams.find(
              (e) => e.slug === paramExam || e.id === paramExam || e.slug.includes(paramExam)
            ) || initialExam;
          } else if (profile?.target_exams && profile.target_exams.length > 0) {
            initialExam = targetExams.find((e) =>
              profile.target_exams.some((t) => e.id === t || e.slug === t || e.name.toLowerCase().includes(t.toLowerCase()))
            ) || initialExam;
          }
          setSelectedExamId(initialExam.id);
        }

        if (profile?.id) {
          const { data: bmData } = await supabase
            .from('bookmarks')
            .select('content_id')
            .eq('user_id', profile.id)
            .eq('content_type', 'question');
          if (bmData) {
            setBookmarkedIds(new Set(bmData.map((b) => b.content_id)));
          }
        }
      } catch (err) {
        console.error('Error loading exams:', err);
      } finally {
        setLoadingTaxonomies(false);
      }
    };

    fetchExams();
  }, [profile?.id, paramExam]);

  // 2. When selectedExamId changes: Fetch active stages and sections for this exam
  useEffect(() => {
    if (!selectedExamId) return;

    const loadExamTaxonomy = async () => {
      try {
        const [stagesData, sectionsData] = await Promise.all([
          getExamStages(selectedExamId),
          getExamSections(selectedExamId),
        ]);

        setStages(stagesData);
        setAllSections(sectionsData);

        // Resolve stage and section from params or defaults
        let chosenStageId = 'all';
        let chosenSectionId = '';

        if (paramSection) {
          const matchSec = sectionsData.find(
            (s) => s.slug === paramSection || s.id === paramSection
          );
          if (matchSec) {
            chosenSectionId = matchSec.id;
            if (matchSec.stage_id) chosenStageId = matchSec.stage_id;
          }
        }

        if (!chosenSectionId && paramStage) {
          const matchStg = stagesData.find(
            (s) => s.code === paramStage || s.id === paramStage || s.name.toLowerCase().replace(/[^a-z0-9]/g, '-') === paramStage
          );
          if (matchStg) {
            chosenStageId = matchStg.id;
            const stageSecs = sectionsData.filter((s) => s.stage_id === matchStg.id);
            if (stageSecs.length > 0) chosenSectionId = stageSecs[0].id;
          }
        }

        if (!chosenSectionId && sectionsData.length > 0) {
          chosenSectionId = sectionsData[0].id;
          if (sectionsData[0].stage_id) chosenStageId = sectionsData[0].stage_id;
        }

        setSelectedStageId(chosenStageId);
        setSelectedSectionId(chosenSectionId);
        setSelectedTopicId('all');
        setSelectedSubtopicId('all');
      } catch (err) {
        console.error('Error loading exam stages and sections:', err);
      }
    };

    loadExamTaxonomy();
  }, [selectedExamId, paramSection, paramStage]);

  // Available sections filtered by selectedStageId (if exam has stages)
  const availableSections = useMemo(() => {
    if (selectedStageId === 'all') return allSections;
    return allSections.filter((s) => s.stage_id === selectedStageId);
  }, [selectedStageId, allSections]);

  useEffect(() => {
    if (availableSections.length > 0 && !availableSections.some((s) => s.id === selectedSectionId)) {
      setSelectedSectionId(availableSections[0].id);
      setSelectedTopicId('all');
      setSelectedSubtopicId('all');
    }
  }, [availableSections, selectedSectionId]);

  // 3. When selectedSectionId changes: Fetch root topics for this section
  useEffect(() => {
    if (!selectedSectionId) {
      setTopics([]);
      setSelectedTopicId('all');
      return;
    }

    const loadTopics = async () => {
      try {
        const rootTopics = await getExamTopics(selectedSectionId, null);
        setTopics(rootTopics);

        if (paramTopic) {
          const matchTop = rootTopics.find(
            (t) => t.slug === paramTopic || t.id === paramTopic
          );
          if (matchTop) {
            setSelectedTopicId(matchTop.id);
          } else {
            setSelectedTopicId('all');
          }
        } else {
          setSelectedTopicId('all');
        }
        setSelectedSubtopicId('all');
      } catch (err) {
        console.error('Error loading topics for section:', err);
      }
    };

    loadTopics();
  }, [selectedSectionId, paramTopic]);

  // 4. When selectedTopicId changes: Fetch child subtopics
  useEffect(() => {
    if (!selectedTopicId || selectedTopicId === 'all') {
      setSubtopics([]);
      setSelectedSubtopicId('all');
      return;
    }

    const loadSubtopics = async () => {
      try {
        const childTopics = await getExamTopicChildren(selectedTopicId);
        setSubtopics(childTopics);

        if (paramSubtopic) {
          const matchSub = childTopics.find(
            (s) => s.slug === paramSubtopic || s.id === paramSubtopic
          );
          if (matchSub) {
            setSelectedSubtopicId(matchSub.id);
          } else {
            setSelectedSubtopicId('all');
          }
        } else {
          setSelectedSubtopicId('all');
        }
      } catch (err) {
        console.error('Error loading subtopics:', err);
      }
    };

    loadSubtopics();
  }, [selectedTopicId, paramSubtopic]);

  // Sync mode, difficulty, count parameters
  useEffect(() => {
    if (paramDifficulty) setSelectedDifficulty(paramDifficulty);
    if (paramCount) setSelectedCount(parseInt(paramCount, 10) || 25);
    if (paramMode === 'adaptive') setPracticeMode('adaptive');
    else if (paramMode === 'timed') setPracticeMode('timed');
    else if (paramMode === 'instant') setPracticeMode('instant');
  }, [paramDifficulty, paramCount, paramMode]);

  // Authoritative Practice Drill Launcher
  const handleStartDrill = async () => {
    if (!selectedExamId) return;
    setLoadingQuestions(true);
    setErrorMessage(null);
    try {
      let data: any[] | null = null;

      // 1. ADAPTIVE FEED MODE: Fetch from get_personalized_feed RPC
      if ((practiceMode === 'adaptive' || paramMode === 'adaptive') && profile?.id) {
        const { data: feedData, error: feedErr } = await supabase.rpc('get_personalized_feed', {
          p_user_id: profile.id,
          p_limit: selectedCount,
          p_topic_id: selectedTopicId !== 'all' ? selectedTopicId : null,
        });

        if (!feedErr && feedData && feedData.length > 0) {
          data = feedData;
        }
      }

      // 2. TAXONOMY-AWARE DUAL-READ DRILL QUERY
      if (!data || data.length === 0) {
        data = await getPracticeQuestions({
          examId: selectedExamId,
          stageId: selectedStageId !== 'all' ? selectedStageId : null,
          sectionId: selectedSectionId || null,
          topicId: selectedTopicId !== 'all' ? selectedTopicId : null,
          subtopicId: selectedSubtopicId !== 'all' ? selectedSubtopicId : null,
          difficulty: selectedDifficulty,
          limit: selectedCount,
        });
      }

      if (data && data.length > 0) {
        const sorted = data.map((q: any) => ({
          ...q,
          options: (q.options || []).sort((a: any, b: any) => (a.option_key || '').localeCompare(b.option_key || '')),
        }));
        setQuestions(sorted);
        setCurrentIndex(0);
        setIsSessionSubmitted(false);

        const initialAnswers: Record<number, UserAnswerState> = {};
        sorted.forEach((_, idx) => {
          initialAnswers[idx] = {
            selectedOption: null,
            isSubmitted: false,
            isMarked: false,
            timeSpentSeconds: 0,
          };
        });
        setUserAnswers(initialAnswers);
        setIsDrillActive(true);
      } else {
        setErrorMessage(
          'No verified questions found for this specific selection. Try selecting "Entire Section" or choosing another topic to practice.'
        );
      }
    } catch (err) {
      console.error('Error starting drill:', err);
      setErrorMessage('An unexpected error occurred while preparing your drill. Please try again.');
    } finally {
      setLoadingQuestions(false);
    }
  };

  // Auto-start drill if specific drill parameters were passed
  useEffect(() => {
    if (hasAutoStarted) return;
    if (!selectedExamId || !selectedSectionId) return;

    if (paramTopic || paramMode === 'adaptive' || (paramExam && paramSection)) {
      setHasAutoStarted(true);
      handleStartDrill();
    }
  }, [selectedExamId, selectedSectionId, selectedTopicId, paramTopic, paramMode, paramExam, paramSection, hasAutoStarted]);

  useEffect(() => {
    if (!isDrillActive || questions.length === 0 || isSessionSubmitted) return;
    const timer = setInterval(() => {
      setUserAnswers(prev => ({
        ...prev,
        [currentIndex]: {
          ...prev[currentIndex],
          timeSpentSeconds: (prev[currentIndex]?.timeSpentSeconds || 0) + 1,
        },
      }));
    }, 1000);
    return () => clearInterval(timer);
  }, [isDrillActive, currentIndex, questions.length, isSessionSubmitted]);

  const currentQuestion = questions[currentIndex];
  const currentAnswer = userAnswers[currentIndex] || {
    selectedOption: null,
    isSubmitted: false,
    isMarked: false,
    timeSpentSeconds: 0,
  };

  const handleSelectOption = (optKey: OptionKey) => {
    if (practiceMode === 'instant' && currentAnswer.isSubmitted) return;
    setUserAnswers(prev => ({
      ...prev,
      [currentIndex]: {
        ...prev[currentIndex],
        selectedOption: optKey,
      },
    }));
  };

  const handleCheckAnswer = async () => {
    if (!currentAnswer.selectedOption || !currentQuestion) return;
    setUserAnswers(prev => ({
      ...prev,
      [currentIndex]: {
        ...prev[currentIndex],
        isSubmitted: true,
      },
    }));

    if (profile?.id) {
      const isCorrect = currentAnswer.selectedOption === currentQuestion.correct_option;
      try {
        await supabase.from('question_attempts').insert({
          user_id: profile.id,
          question_id: currentQuestion.id,
          selected_option: currentAnswer.selectedOption,
          is_correct: isCorrect,
          time_spent_seconds: currentAnswer.timeSpentSeconds || 1,
          source: currentQuestion.is_pyq ? 'pyq' : 'practice',
          subject_id: currentQuestion.subject_id || null,
          topic_id: currentQuestion.topic_id || null,
          exam_id: currentQuestion.exam_id || null,
        });
        incrementStreak();
      } catch (e) {
        console.error('Failed to log question attempt:', e);
      }
    }
  };

  const toggleBookmark = async () => {
    if (!currentQuestion) return;
    const isBookmarked = bookmarkedIds.has(currentQuestion.id);
    const updated = new Set(bookmarkedIds);

    if (isBookmarked) {
      updated.delete(currentQuestion.id);
      setBookmarkedIds(updated);
      if (profile?.id) {
        await supabase
          .from('bookmarks')
          .delete()
          .eq('user_id', profile.id)
          .eq('content_id', currentQuestion.id);
      }
    } else {
      updated.add(currentQuestion.id);
      setBookmarkedIds(updated);
      if (profile?.id) {
        await supabase.from('bookmarks').insert({
          user_id: profile.id,
          content_type: 'question',
          content_id: currentQuestion.id,
          metadata: {
            title: currentQuestion.question_text.slice(0, 80),
            subject: currentQuestion.subject?.name,
            exam: currentQuestion.exam?.name,
          },
        });
      }
    }
  };

  const handleFinalSubmit = async () => {
    setIsSessionSubmitted(true);
    setIsSubmitModalOpen(false);

    if (profile?.id && practiceMode === 'timed') {
      const attemptsToInsert: any[] = [];
      questions.forEach((q, idx) => {
        const ans = userAnswers[idx];
        if (ans?.selectedOption) {
          attemptsToInsert.push({
            user_id: profile.id,
            question_id: q.id,
            selected_option: ans.selectedOption,
            is_correct: ans.selectedOption === q.correct_option,
            time_spent_seconds: ans.timeSpentSeconds || 0,
            source: q.is_pyq ? 'pyq' : 'drill',
            subject_id: q.subject_id || null,
            topic_id: q.topic_id || null,
            exam_id: q.exam_id || null,
          });
        }
      });

      if (attemptsToInsert.length > 0) {
        try {
          await supabase.from('question_attempts').insert(attemptsToInsert);
          incrementStreak();
        } catch (e) {
          console.error('Error logging timed drill answers:', e);
        }
      }
    }
  };

  const answeredCount = Object.values(userAnswers).filter(a => a.selectedOption !== null).length;
  const isBookmarked = currentQuestion ? bookmarkedIds.has(currentQuestion.id) : false;
  const showExplanation = (practiceMode === 'instant' && currentAnswer.isSubmitted) || isSessionSubmitted;

  const currentExam = exams.find((e) => e.id === selectedExamId);
  const currentStage = stages.find((s) => s.id === selectedStageId);
  const currentSection = allSections.find((s) => s.id === selectedSectionId);
  const currentTopic = topics.find((t) => t.id === selectedTopicId);
  const currentSubtopic = subtopics.find((s) => s.id === selectedSubtopicId);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      
      {/* 1. TOP HEADER HERO */}
      <section className="bg-white border-b border-slate-200/90 pt-8 pb-10 sm:pt-10 sm:pb-12 shadow-2xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          
          <nav aria-label="Breadcrumb" className="flex items-center space-x-2 text-xs text-slate-500">
            <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link href="/pyqs" className="hover:text-slate-900 transition-colors">Practice</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-brand-600 font-semibold">Topic-wise Practice</span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold uppercase tracking-wider">
                <Target className="w-3.5 h-3.5 text-emerald-600" />
                <span>Granular Topic Mastery</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
                Topic-wise Practice Drills
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                Target specific exam chapters, formulas and high-yield concepts across NEET, UPSC, SSC and CUET.
              </p>
            </div>

            {isDrillActive && (
              <button
                onClick={() => setIsDrillActive(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center space-x-1.5 transition-colors self-start sm:self-auto"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Configure New Drill</span>
              </button>
            )}
          </div>

        </div>
      </section>

      {/* 2. MAIN WORKSPACE */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        
        {!isDrillActive ? (
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-8">
            
            <div className="border-b border-slate-100 pb-5">
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-brand-600" />
                <span>Configure Custom Practice Drill</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Customize your question set step-by-step to isolate weak areas or test speed.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
              
              {/* Step 1: Select Exam */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase text-slate-600 tracking-wider block">
                  1. Target Examination
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {exams.map((exam) => {
                    const isSelected = selectedExamId === exam.id;
                    const slug = exam.slug.toLowerCase();
                    let Icon = Building2;
                    if (slug.includes('neet')) Icon = Stethoscope;
                    if (slug.includes('upsc')) Icon = Landmark;
                    if (slug.includes('cuet')) Icon = GraduationCap;

                    return (
                      <button
                        key={exam.id}
                        type="button"
                        onClick={() => setSelectedExamId(exam.id)}
                        className={`p-3 rounded-2xl border text-left flex items-center space-x-2.5 transition-all ${
                          isSelected
                            ? 'bg-brand-50 border-brand-500 ring-2 ring-brand-500/20 text-brand-950 font-bold'
                            : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700 font-medium'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-brand-600' : 'text-slate-500'}`} />
                        <span className="text-xs truncate">{exam.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2 (Conditional): Examination Stage */}
              {stages.length > 0 && (
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase text-slate-600 tracking-wider block">
                    2. Stage / Tier
                  </label>
                  <select
                    value={selectedStageId}
                    onChange={(e) => setSelectedStageId(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="all">All Stages (Combined)</option>
                    {stages.map((stg) => (
                      <option key={stg.id} value={stg.id}>{stg.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Step 3 (or 2 if no stages): Section / Subject */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase text-slate-600 tracking-wider block">
                  {stages.length > 0 ? '3' : '2'}. Section / Subject
                </label>
                <select
                  value={selectedSectionId}
                  onChange={(e) => setSelectedSectionId(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  {availableSections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.stage?.name ? `${sec.stage.name} • ` : ''}{sec.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Step 4 (or 3 if no stages): Chapter / Topic */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase text-slate-600 tracking-wider block">
                  {stages.length > 0 ? '4' : '3'}. Chapter / Topic
                </label>
                <select
                  value={selectedTopicId}
                  onChange={(e) => setSelectedTopicId(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="all">Entire Section ({currentSection?.name || 'All Topics'})</option>
                  {topics.map((top) => (
                    <option key={top.id} value={top.id}>
                      {top.name}{top.is_high_yield ? ' ⭐' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Step 5 (Conditional): Subtopic / Micro-Concept */}
              {selectedTopicId !== 'all' && subtopics.length > 0 && (
                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-black uppercase text-slate-600 tracking-wider block">
                    {stages.length > 0 ? '5' : '4'}. Subtopic / Micro-Concept
                  </label>
                  <select
                    value={selectedSubtopicId}
                    onChange={(e) => setSelectedSubtopicId(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="all">Entire Chapter ({currentTopic?.name || 'All Subtopics'})</option>
                    {subtopics.map((sub) => (
                      <option key={sub.id} value={sub.id}>{sub.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Step 4: Select Difficulty */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase text-slate-600 tracking-wider block">
                  4. Difficulty Level
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'easy', label: 'Easy' },
                    { id: 'medium', label: 'Medium' },
                    { id: 'hard', label: 'Hard' },
                  ].map((diff) => (
                    <button
                      key={diff.id}
                      type="button"
                      onClick={() => setSelectedDifficulty(diff.id)}
                      className={`py-2.5 rounded-xl border text-xs font-bold transition-all ${
                        selectedDifficulty === diff.id
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {diff.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 5: Question Count */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase text-slate-600 tracking-wider block">
                  5. Number of Questions
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { count: 10, label: '10 Qs', desc: 'Rapid Sprint' },
                    { count: 25, label: '25 Qs', desc: 'Standard Drill' },
                    { count: 50, label: '50 Qs', desc: 'Deep Practice' },
                  ].map((c) => (
                    <button
                      key={c.count}
                      type="button"
                      onClick={() => setSelectedCount(c.count)}
                      className={`p-3 rounded-2xl border text-center transition-all ${
                        selectedCount === c.count
                          ? 'bg-brand-50 border-brand-500 ring-2 ring-brand-500/20 text-brand-950 font-black'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                      }`}
                    >
                      <span className="text-sm font-black block">{c.label}</span>
                      <span className="text-[10px] text-slate-500">{c.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 6: Mode */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase text-slate-600 tracking-wider block">
                  6. Practice Mode
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPracticeMode('adaptive')}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      practiceMode === 'adaptive'
                        ? 'bg-purple-50 border-purple-500 ring-2 ring-purple-500/20 text-purple-950 font-bold'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center space-x-1.5 font-black text-xs">
                      <Sparkles className="w-3.5 h-3.5 text-purple-600 fill-purple-600" />
                      <span>Adaptive Feed</span>
                      <span className="px-1.5 py-0.5 rounded bg-purple-200 text-purple-900 text-[9px] font-black uppercase">AI</span>
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      Prioritizes weak topics & target exams
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPracticeMode('instant')}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      practiceMode === 'instant'
                        ? 'bg-brand-50 border-brand-500 ring-2 ring-brand-500/20 text-brand-950'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center space-x-1.5 font-black text-xs">
                      <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      <span>Instant Mode</span>
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      Immediate solution check per question
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPracticeMode('timed')}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      practiceMode === 'timed'
                        ? 'bg-brand-50 border-brand-500 ring-2 ring-brand-500/20 text-brand-950'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center space-x-1.5 font-black text-xs">
                      <Clock className="w-3.5 h-3.5 text-brand-600" />
                      <span>Timed Mode</span>
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      Exam simulation with final report
                    </span>
                  </button>
                </div>
              </div>

            </div>

            {/* Error / Empty State Banner */}
            {errorMessage && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start space-x-2 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold">{errorMessage}</p>
                  <p className="text-[11px] text-amber-700">Tip: Selecting &ldquo;Entire Section&rdquo; or another topic allows practicing across a broader pool of verified questions.</p>
                </div>
              </div>
            )}

            {/* Launch Button */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
              <button
                onClick={handleStartDrill}
                disabled={loadingQuestions}
                className="px-8 py-4 rounded-2xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white font-black text-sm flex items-center space-x-2 shadow-lg shadow-brand-500/25 hover:shadow-brand-500/40 hover:-translate-y-0.5 transition-all"
              >
                <span>{loadingQuestions ? 'Preparing Drill...' : 'Start Custom Topic Drill'}</span>
                <Play className="w-4 h-4 fill-white" />
              </button>
            </div>

          </div>
        ) : (
          <div className="space-y-6">
            
            {practiceMode === 'adaptive' && (
              <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 flex items-center justify-between text-xs text-purple-950 font-bold shadow-2xs">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-purple-600 fill-purple-600 shrink-0" />
                  <span>AI Adaptive Feed Active — Questions ranked by your weak topics (&lt;65% accuracy), target exams, and performance metrics.</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-purple-200 text-purple-900 text-[10px] font-black uppercase shrink-0">
                  Scored & Ranked
                </span>
              </div>
            )}

            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 flex items-center justify-between shadow-2xs">
              <div className="flex items-center space-x-3">
                <span className="w-8 h-8 rounded-xl bg-brand-50 text-brand-700 font-black text-xs flex items-center justify-center">
                  Q{currentIndex + 1}
                </span>
                <div>
                  <span className="text-xs font-extrabold text-slate-900 block">
                    {(currentQuestion as any)?.section?.stage?.name ? `${(currentQuestion as any).section.stage.name} • ` : ''}
                    {(currentQuestion as any)?.section?.name || currentQuestion?.subject?.name || 'General Section'} •{' '}
                    {(currentQuestion as any)?.exam_topic?.name || currentQuestion?.topic?.name || 'Chapter Practice'}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Question {currentIndex + 1} of {questions.length} • {practiceMode === 'adaptive' ? 'AI Adaptive Feed' : practiceMode === 'instant' ? 'Instant Mode' : 'Timed Mode'}
                  </span>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setIsSubmitModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center space-x-1.5 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Drill</span>
                </button>
              </div>
            </div>

            {currentQuestion && (
              <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6">
                
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 text-xs">
                  <span className="text-xs font-bold text-slate-500">
                    {currentQuestion.exam?.name} ({currentQuestion.year})
                  </span>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={toggleBookmark}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
                      title="Bookmark"
                    >
                      <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-amber-500 text-amber-500' : ''}`} />
                    </button>
                  </div>
                </div>

                <div className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed">
                  <MathRenderer text={currentQuestion.question_text} />
                </div>

                <div className="space-y-3 pt-2">
                  {currentQuestion.options?.map((opt) => {
                    const isSelected = currentAnswer.selectedOption === opt.option_key;
                    const isCorrect = opt.option_key === currentQuestion.correct_option;

                    let btnStyle = 'border-slate-200 bg-white hover:border-brand-400 text-slate-800';
                    let pillStyle = 'bg-slate-100 text-slate-700 border-slate-200';

                    if (showExplanation) {
                      if (isCorrect) {
                        btnStyle = 'border-emerald-500 bg-emerald-50/70 text-emerald-950 font-bold';
                        pillStyle = 'bg-emerald-600 text-white border-emerald-600';
                      } else if (isSelected && !isCorrect) {
                        btnStyle = 'border-rose-400 bg-rose-50 text-rose-950 font-bold';
                        pillStyle = 'bg-rose-600 text-white border-rose-600';
                      }
                    } else if (isSelected) {
                      btnStyle = 'border-brand-600 bg-brand-50 text-brand-950 font-bold shadow-xs';
                      pillStyle = 'bg-brand-600 text-white border-brand-600';
                    }

                    return (
                      <button
                        key={opt.option_key}
                        onClick={() => handleSelectOption(opt.option_key as OptionKey)}
                        className={`w-full p-4 rounded-2xl border text-left transition-all flex items-start space-x-3.5 ${btnStyle}`}
                      >
                        <span className={`w-7 h-7 rounded-xl border flex items-center justify-center text-xs font-black shrink-0 ${pillStyle}`}>
                          {opt.option_key}
                        </span>
                        <div className="flex-1 text-sm pt-0.5">
                          <MathRenderer text={opt.option_text} />
                        </div>
                        {showExplanation && isCorrect && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        )}
                        {showExplanation && isSelected && !isCorrect && (
                          <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                  {practiceMode === 'instant' && !currentAnswer.isSubmitted && (
                    <button
                      onClick={handleCheckAnswer}
                      disabled={!currentAnswer.selectedOption}
                      className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm"
                    >
                      <Check className="w-4 h-4" />
                      <span>Check Solution</span>
                    </button>
                  )}

                  <div className="flex items-center space-x-2 ml-auto">
                    <button
                      onClick={() => setCurrentIndex(p => Math.max(0, p - 1))}
                      disabled={currentIndex === 0}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setCurrentIndex(p => Math.min(questions.length - 1, p + 1))}
                      disabled={currentIndex === questions.length - 1}
                      className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold disabled:opacity-40"
                    >
                      Next Question →
                    </button>
                  </div>
                </div>

                {showExplanation && (
                  <div className="p-6 rounded-2xl bg-slate-900 text-white space-y-2 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                        Official Solution & Concept
                      </span>
                      <span className="text-xs font-black text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded">
                        Correct: Option {currentQuestion.correct_option}
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm text-slate-200 leading-relaxed pt-1">
                      <MathRenderer text={currentQuestion.explanation || 'Step-by-step formula analysis.'} />
                    </div>
                  </div>
                )}

              </div>
            )}

            {/* Question Palette */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Question Palette</span>
                <span className="text-xs font-bold text-brand-600">{answeredCount}/{questions.length} Attempted</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {questions.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentIndex(idx)}
                    className={`w-8 h-8 rounded-lg text-xs font-bold border ${
                      currentIndex === idx ? 'ring-2 ring-amber-500' : ''
                    } ${
                      userAnswers[idx]?.selectedOption ? 'bg-brand-600 text-white border-brand-600' : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            </div>

          </div>
        )}

      </main>

      {/* SUBMIT CONFIRMATION MODAL */}
      {isSubmitModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center mx-auto">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-black text-slate-900">Finish Topic Practice Drill?</h3>
              <p className="text-xs text-slate-500">
                You have answered <strong>{answeredCount}</strong> out of <strong>{questions.length}</strong> questions.
              </p>
            </div>

            <div className="flex items-center justify-end space-x-3">
              <button
                type="button"
                onClick={() => setIsSubmitModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={handleFinalSubmit}
                className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20"
              >
                Submit & View Analysis
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export function TopicPracticeClient() {
  return (
    <Suspense fallback={<div className="max-w-6xl mx-auto px-4 py-20 text-center text-slate-400 text-sm">Loading Topic Practice Drills...</div>}>
      <TopicPracticeContent />
    </Suspense>
  );
}

export default TopicPracticeClient;
