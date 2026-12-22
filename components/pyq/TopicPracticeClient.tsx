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
  AlertCircle,
  BarChart2,
  Filter,
  CheckCircle,
  TrendingUp,
  BookOpen
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { supabase } from '@/lib/supabase/client';
import { Exam, ExamStage, ExamSection, ExamTopic, Question, QuestionOption } from '@/lib/types';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { GuestStartDialog } from '@/components/guest/GuestStartDialog';
import { isGuest } from '@/lib/guest/guestClient';
import { fetchSolutions, withSolutions } from '@/lib/practice/solutions';
import { ReportQuestionButton } from '@/components/questions/ReportQuestionButton';
import { formatTimeFriendly } from '@/lib/utils/formatters';
import { useAuth } from '@/lib/context/AuthContext';
import {
  getExamStages,
  getExamSections,
  getExamTopics,
  getExamTopicChildren,
  getPracticeQuestions,
} from '@/lib/taxonomy';
import { findLinkedSection, findLinkedTopic } from '@/lib/questions/practiceSelection';
import { keepPublished } from '@/lib/practice/keepPublished';
import { isUuid } from '@/lib/utils/personalization';
import { randomizeQuestionsOptions } from '@/lib/utils/randomizeOptions';
import { recordPracticeAttempts, PracticeAttemptInput } from '@/lib/practice/recordPracticeAttempts';

type OptionKey = 'A' | 'B' | 'C' | 'D' | 'E';

interface UserAnswerState {
  selectedOption: OptionKey | null;
  isSubmitted: boolean;
  isMarked: boolean;
  timeSpentSeconds: number;
}

/** What the drill covers, or what the page's link asked for. */
interface DrillSelection {
  examId: string;
  stageId: string;
  sectionId: string;
  topicId: string;
  subtopicId: string;
  /** Older id of the same topic, still used by the personalised feed. */
  legacyTopicId?: string | null;
}

function TopicPracticeContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { profile, user, loading: authLoading, openAuthModal, incrementStreak } = useAuth();

  const paramExam = searchParams.get('exam');
  const paramStage = searchParams.get('stage');
  const paramSection = searchParams.get('section') || searchParams.get('subject');
  const paramTopic = searchParams.get('topic');
  const paramSubtopic = searchParams.get('subtopic');
  const paramDifficulty = searchParams.get('difficulty');
  const paramCount = searchParams.get('count');
  const paramMode = searchParams.get('mode');
  const paramQid = searchParams.get('qid');

  // Hierarchy Selection State
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [selectedStageId, setSelectedStageId] = useState<string>('all');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('all');
  const [selectedSubtopicId, setSelectedSubtopicId] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [selectedCount, setSelectedCount] = useState<number>(25);
  // Selection asked for by the link, once resolved. `found` is false when it names an unknown topic or section.
  const [linked, setLinked] = useState<(DrillSelection & { found: boolean }) | null>(null);
  const [practiceMode, setPracticeMode] = useState<'instant' | 'timed' | 'adaptive'>('instant');

  // Drill Session State
  const [isDrillActive, setIsDrillActive] = useState<boolean>(false);
  const [questions, setQuestions] = useState<(Question & { options: QuestionOption[] })[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, UserAnswerState>>({});
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [isSessionSubmitted, setIsSessionSubmitted] = useState<boolean>(false);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'incorrect' | 'correct' | 'unattempted'>('all');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasAutoStarted, setHasAutoStarted] = useState<boolean>(false);

  // Language Preference State (Session only, defaults to URL param -> profile -> English)
  const initialLanguage = useMemo<'en' | 'hi'>(() => {
    const urlLang = searchParams.get('lang') || searchParams.get('language');
    if (urlLang === 'hi' || urlLang === 'hindi') return 'hi';
    if (profile?.preferred_language === 'hi') return 'hi';
    return 'en';
  }, [searchParams, profile?.preferred_language]);

  const [drillLanguage, setDrillLanguage] = useState<'en' | 'hi'>('en');

  useEffect(() => {
    setDrillLanguage(initialLanguage);
  }, [initialLanguage]);

  // Taxonomy Trees
  const [exams, setExams] = useState<Exam[]>([]);
  const [stages, setStages] = useState<ExamStage[]>([]);
  const [allSections, setAllSections] = useState<ExamSection[]>([]);
  const [topics, setTopics] = useState<ExamTopic[]>([]);
  const [subtopics, setSubtopics] = useState<ExamTopic[]>([]);
  const [curatedSets, setCuratedSets] = useState<Array<{
    id: string;
    title: string;
    slug: string;
    exam_id?: string | null;
    total_questions?: number | null;
    duration_minutes?: number | null;
    difficulty?: string | null;
    exam?: { id: string; name: string; slug: string } | null;
    section?: { id: string; name: string } | null;
    practice_set_questions?: Array<{ count: number }>;
  }>>([]);
  const [loadingTaxonomies, setLoadingTaxonomies] = useState<boolean>(true);
  const [loadingQuestions, setLoadingQuestions] = useState<boolean>(false);
  const [isChecking, setIsChecking] = useState(false);
  // Set while a visitor without an account is asked for a name; holds the drill they wanted
  const [guestStart, setGuestStart] = useState<{ selection?: DrillSelection } | null>(null);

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

        const activeExams = eData || [];
        setExams(activeExams);

        if (activeExams.length > 0) {
          let initialExam = activeExams[0];
          if (paramExam) {
            initialExam = activeExams.find(
              (e) => e.slug === paramExam || e.id === paramExam || e.slug.includes(paramExam)
            ) || initialExam;
          } else if (profile?.target_exams && profile.target_exams.length > 0) {
            initialExam = activeExams.find((e) =>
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

        const { data: setsData } = await supabase
          .from('practice_sets')
          .select(
            'id, title, slug, exam_id, total_questions, duration_minutes, difficulty, exam:exams(id, name, slug), section:exam_sections(id, name), practice_set_questions(count)'
          )
          .eq('status', 'published')
          .order('created_at', { ascending: false })
          .limit(6);

        if (setsData) {
          setCuratedSets(setsData as any);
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
    let cancelled = false;
    setLinked(null);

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

        const linkedSection = findLinkedSection(sectionsData, paramSection);

        // A topic link says which section to open, whether or not the section is in the link
        let linkedTopic: ExamTopic | null = null;
        let legacyTopicId: string | null = null;
        if (paramTopic) {
          const { data: examTopics } = await supabase
            .from('exam_topics')
            .select('*')
            .in('section_id', sectionsData.map((s) => s.id))
            .eq('is_active', true)
            .order('display_order', { ascending: true });
          const allTopics = (examTopics as ExamTopic[]) || [];
          linkedTopic = findLinkedTopic(allTopics, paramTopic, linkedSection?.id);
          if (!linkedTopic && isUuid(paramTopic)) {
            // Weak-topic links carry the id from the older topic list
            const { data: oldTopic } = await supabase.from('topics').select('id, name').eq('id', paramTopic).maybeSingle();
            if (oldTopic) {
              legacyTopicId = oldTopic.id;
              linkedTopic = findLinkedTopic(allTopics, oldTopic.name, linkedSection?.id);
            }
          }
        }

        const linkedSectionId = linkedTopic?.section_id || linkedSection?.id;
        if (linkedSectionId) {
          chosenSectionId = linkedSectionId;
          chosenStageId = sectionsData.find((s) => s.id === linkedSectionId)?.stage_id || 'all';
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

        // A link may point straight at a subtopic
        let topicId = linkedTopic ? linkedTopic.parent_topic_id || linkedTopic.id : 'all';
        let subtopicId = linkedTopic?.parent_topic_id ? linkedTopic.id : 'all';
        if (linkedTopic && subtopicId === 'all' && paramSubtopic) {
          subtopicId = findLinkedTopic(await getExamTopicChildren(topicId), paramSubtopic)?.id || 'all';
        }

        if (cancelled) return;
        const found = paramTopic ? Boolean(linkedTopic || legacyTopicId) : paramSection ? Boolean(linkedSection) : true;
        setSelectedStageId(chosenStageId);
        setSelectedSectionId(chosenSectionId);
        setSelectedTopicId(topicId);
        setSelectedSubtopicId(subtopicId);
        setLinked({
          examId: selectedExamId,
          stageId: chosenStageId,
          sectionId: chosenSectionId,
          topicId,
          subtopicId,
          legacyTopicId,
          found,
        });
      } catch (err) {
        console.error('Error loading exam stages and sections:', err);
      }
    };

    loadExamTaxonomy();
    return () => {
      cancelled = true;
    };
  }, [selectedExamId, paramSection, paramStage, paramTopic, paramSubtopic]);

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

    let cancelled = false;
    getExamTopics(selectedSectionId, null)
      .then((rootTopics) => {
        if (!cancelled) setTopics(rootTopics);
      })
      .catch((err) => console.error('Error loading topics for section:', err));
    return () => {
      cancelled = true;
    };
  }, [selectedSectionId]);

  // 4. When selectedTopicId changes: Fetch child subtopics
  useEffect(() => {
    if (!selectedTopicId || selectedTopicId === 'all') {
      setSubtopics([]);
      setSelectedSubtopicId('all');
      return;
    }

    let cancelled = false;
    getExamTopicChildren(selectedTopicId)
      .then((childTopics) => {
        if (!cancelled) setSubtopics(childTopics);
      })
      .catch((err) => console.error('Error loading subtopics:', err));
    return () => {
      cancelled = true;
    };
  }, [selectedTopicId]);

  // Sync mode, difficulty, count parameters
  useEffect(() => {
    if (paramDifficulty) setSelectedDifficulty(paramDifficulty);
    if (paramCount) setSelectedCount(parseInt(paramCount, 10) || 25);
    if (paramMode === 'adaptive') setPracticeMode('adaptive');
    else if (paramMode === 'timed') setPracticeMode('timed');
    else if (paramMode === 'instant') setPracticeMode('instant');
  }, [paramDifficulty, paramCount, paramMode]);

  // Authoritative Practice Drill Launcher
  const handleStartDrill = async (selection?: DrillSelection) => {
    // An older topic id only belongs to the topic it was linked with
    const chosen: DrillSelection = selection || {
      examId: selectedExamId,
      stageId: selectedStageId,
      sectionId: selectedSectionId,
      topicId: selectedTopicId,
      subtopicId: selectedSubtopicId,
      legacyTopicId: selectedTopicId !== 'all' && linked?.topicId === selectedTopicId ? linked.legacyTopicId : null,
    };
    const orNull = (id: string) => (id && id !== 'all' ? id : null);
    const topicId = orNull(chosen.topicId);

    if (!profile && !user && !isGuest()) {
      setGuestStart({ selection });
      return;
    }
    if (!chosen.examId) return;
    setLoadingQuestions(true);
    setErrorMessage(null);
    try {
      let data: any[] | null = null;

      // 1. ADAPTIVE FEED MODE: Fetch from get_personalized_feed RPC
      // The feed knows topics by their older id, so a topic without one goes to the drill query below.
      if ((practiceMode === 'adaptive' || (selection && paramMode === 'adaptive')) && profile?.id && (!topicId || chosen.legacyTopicId)) {
        const { data: feedData, error: feedErr } = await supabase.rpc('get_personalized_feed', {
          p_user_id: profile.id,
          p_limit: selectedCount,
          p_topic_id: chosen.legacyTopicId || null,
        });

        if (!feedErr && feedData && feedData.length > 0) {
          data = await keepPublished(supabase, feedData as { id: string }[]);
        }
      }

      // 2. TAXONOMY-AWARE DUAL-READ DRILL QUERY
      // Also fills up a feed that is shorter than the drill the student asked for.
      if (!data || data.length < selectedCount) {
        const more = await getPracticeQuestions({
          examId: chosen.examId,
          stageId: orNull(chosen.stageId),
          sectionId: orNull(chosen.sectionId),
          topicId,
          subtopicId: orNull(chosen.subtopicId),
          legacyTopicId: chosen.legacyTopicId,
          userId: profile?.id,
          difficulty: selectedDifficulty,
          limit: selectedCount,
        });
        const fromFeed: any[] = data || [];
        const alreadyIn = new Set(fromFeed.map((q) => q.id));
        data = [...fromFeed, ...more.filter((q) => !alreadyIn.has(q.id))].slice(0, selectedCount);
      }

      if (data && data.length > 0) {
        const sessionSeed = `drill_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
        const randomized = randomizeQuestionsOptions(data, sessionSeed);
        setQuestions(randomized as any);
        setCurrentIndex(0);
        setIsSessionSubmitted(false);

        const initialAnswers: Record<number, UserAnswerState> = {};
        randomized.forEach((_, idx) => {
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

  // Load directly requested question via ?qid= link (homepage/bookmarks/deep link)
  useEffect(() => {
    if (!paramQid || hasAutoStarted) return;

    const loadTargetedQuestion = async () => {
      setHasAutoStarted(true);
      setLoadingQuestions(true);
      setErrorMessage(null);
      try {
        const { data: targetQ, error } = await supabase
          .from('questions')
          .select(`
            id, question_text, question_text_hi, question_image,
            difficulty, question_type, subject_id, topic_id, exam_id,
            section_id, exam_topic_id, year, shift, marks, negative_marks, language,
            source, is_pyq, status, created_at,
            exam:exams(id, name, slug),
            section:exam_sections(id, name, slug),
            exam_topic:exam_topics(id, name, slug),
            options:question_options(id, option_key, option_text, option_text_hi, option_image)
          `)
          .eq('id', paramQid)
          .eq('status', 'published')
          .maybeSingle();

        if (error || !targetQ) {
          setErrorMessage('The requested question is currently unavailable or unpublished.');
          return;
        }

        if (targetQ.exam_id) {
          setSelectedExamId(targetQ.exam_id);
        }

        const peerPool = targetQ.exam_id
          ? await getPracticeQuestions({
              examId: targetQ.exam_id,
              sectionId: targetQ.section_id || null,
              limit: Math.max((paramCount ? parseInt(paramCount, 10) : 10), 10),
            })
          : [];

        const orderedPool = [
          targetQ,
          ...(peerPool || []).filter((p: any) => p.id !== targetQ.id).slice(0, 9),
        ];

        const sessionSeed = `qid_${targetQ.id}_${Date.now()}`;
        const randomized = randomizeQuestionsOptions(orderedPool, sessionSeed);
        setQuestions(randomized as any);
        setCurrentIndex(0);
        setIsSessionSubmitted(false);

        const initialAnswers: Record<number, UserAnswerState> = {};
        randomized.forEach((_, idx) => {
          initialAnswers[idx] = {
            selectedOption: null,
            isSubmitted: false,
            isMarked: false,
            timeSpentSeconds: 0,
          };
        });
        setUserAnswers(initialAnswers);
        setIsDrillActive(true);
      } catch (err) {
        console.error('Error loading question by qid:', err);
        setErrorMessage('Failed to load the requested question.');
      } finally {
        setLoadingQuestions(false);
      }
    };

    loadTargetedQuestion();
  }, [paramQid, paramCount, hasAutoStarted]);

  // Auto-start drill if specific drill parameters were passed
  useEffect(() => {
    if (hasAutoStarted || paramQid) return;
    // Wait for the sign-in state and for the link to be resolved to a section and topic
    if (authLoading || !linked || linked.examId !== selectedExamId || !linked.sectionId) return;

    if (paramTopic || paramMode === 'adaptive' || (paramExam && paramSection)) {
      setHasAutoStarted(true);
      if (linked.found) {
        handleStartDrill(linked);
      } else {
        setErrorMessage(
          paramTopic
            ? 'This topic has no practice questions yet. Choose another topic below.'
            : 'We could not find that section for this exam. Choose a section below.'
        );
      }
    }
  }, [authLoading, linked, selectedExamId, paramTopic, paramMode, paramExam, paramSection, paramQid, hasAutoStarted]);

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
    if (!currentAnswer.selectedOption || !currentQuestion || isChecking) return;
    setIsChecking(true);
    setErrorMessage(null);
    try {
      const solutions = await fetchSolutions([currentQuestion.id]);
      setQuestions((prev) => withSolutions(prev, solutions));
    } catch (err: any) {
      setErrorMessage(err.message);
      return;
    } finally {
      setIsChecking(false);
    }
    setUserAnswers(prev => ({
      ...prev,
      [currentIndex]: {
        ...prev[currentIndex],
        isSubmitted: true,
      },
    }));

    if (profile?.id || asGuest()) {
      const result = await recordPracticeAttempts([
        {
          questionId: currentQuestion.id,
          selectedOption: currentAnswer.selectedOption,
          timeSpentSeconds: currentAnswer.timeSpentSeconds || 1,
          source: currentQuestion.is_pyq ? 'pyq' : 'practice',
        },
      ], asGuest());
      if (result && result.saved > 0) incrementStreak();
    }
  };

  const asGuest = () => !profile?.id && isGuest();

  const toggleQuestionBookmark = async (q: Question) => {
    if (!q) return;
    const isBookmarked = bookmarkedIds.has(q.id);
    const updated = new Set(bookmarkedIds);

    if (isBookmarked) {
      updated.delete(q.id);
      setBookmarkedIds(updated);
      if (profile?.id) {
        await supabase
          .from('bookmarks')
          .delete()
          .eq('user_id', profile.id)
          .eq('content_id', q.id);
      }
    } else {
      updated.add(q.id);
      setBookmarkedIds(updated);
      if (profile?.id) {
        await supabase.from('bookmarks').insert({
          user_id: profile.id,
          content_type: 'question',
          content_id: q.id,
          metadata: {
            title: q.question_text?.slice(0, 80),
            subject: q.subject?.name || (q as any)?.section?.name,
            exam: q.exam?.name,
          },
        });
      }
    }
  };

  const handleFinalSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    let solved = questions;
    try {
      solved = withSolutions(questions, await fetchSolutions(questions.map((q) => q.id)));
      setQuestions(solved);
    } catch (err: any) {
      // Nothing is lost: the drill stays open and can be submitted again
      setErrorMessage(err.message);
      setIsSubmitModalOpen(false);
      setIsSubmitting(false);
      return;
    }
    setErrorMessage(null);

    try {
      if (profile?.id || asGuest()) {
        const attemptsToSave: PracticeAttemptInput[] = [];
        questions.forEach((q, idx) => {
          const ans = userAnswers[idx];
          if (ans?.selectedOption && !ans.isSubmitted) {
            attemptsToSave.push({
              questionId: q.id,
              selectedOption: ans.selectedOption,
              timeSpentSeconds: ans.timeSpentSeconds || 1,
              source: q.is_pyq ? 'pyq' : 'drill',
            });
          }
        });

        if (attemptsToSave.length > 0) {
          const result = await recordPracticeAttempts(attemptsToSave, asGuest());
          if (result && result.saved > 0) {
            try {
              await incrementStreak();
            } catch (streakErr) {
              console.error('Error updating streak:', streakErr);
            }
          }
        }
      }

      // Mark all answers as submitted in local state so solutions are unlocked
      setUserAnswers(prev => {
        const updated = { ...prev };
        Object.keys(updated).forEach(key => {
          const idx = Number(key);
          updated[idx] = {
            ...updated[idx],
            isSubmitted: true,
          };
        });
        return updated;
      });

      // Calculate correct answers for celebration
      const correctAnswersCount = solved.filter(
        (q, idx) => userAnswers[idx]?.selectedOption === q.correct_option
      ).length;

      if (correctAnswersCount > 0 && typeof window !== 'undefined') {
        try {
          confetti({ particleCount: 65, spread: 70, origin: { y: 0.6 } });
        } catch {}
      }

      setIsSessionSubmitted(true);
      setIsSubmitModalOpen(false);
    } catch (err) {
      console.error('Failed to finalize drill submission:', err);
      setIsSessionSubmitted(true);
      setIsSubmitModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetakeDrill = () => {
    const retakeSeed = `drill_retake_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const randomized = randomizeQuestionsOptions(questions, retakeSeed);
    setQuestions(randomized as any);

    const initialAnswers: Record<number, UserAnswerState> = {};
    randomized.forEach((_, idx) => {
      initialAnswers[idx] = {
        selectedOption: null,
        isSubmitted: false,
        isMarked: false,
        timeSpentSeconds: 0,
      };
    });
    setUserAnswers(initialAnswers);
    setCurrentIndex(0);
    setIsSessionSubmitted(false);
    setIsSubmitModalOpen(false);
    setReviewFilter('all');
  };

  const handleConfigureNewDrill = () => {
    setIsDrillActive(false);
    setIsSessionSubmitted(false);
    setIsSubmitModalOpen(false);
    setQuestions([]);
    setUserAnswers({});
    setCurrentIndex(0);
    setReviewFilter('all');
  };

  const answeredCount = Object.values(userAnswers).filter(a => a.selectedOption !== null).length;
  const isBookmarked = currentQuestion ? bookmarkedIds.has(currentQuestion.id) : false;
  const showExplanation = (practiceMode === 'instant' && currentAnswer.isSubmitted) || isSessionSubmitted;

  const drillMetrics = useMemo(() => {
    let correct = 0;
    let incorrect = 0;
    let attempted = 0;
    let totalTime = 0;

    questions.forEach((q, idx) => {
      const ans = userAnswers[idx];
      const time = ans?.timeSpentSeconds || 0;
      totalTime += time;

      if (ans?.selectedOption) {
        attempted++;
        if (ans.selectedOption === q.correct_option) {
          correct++;
        } else {
          incorrect++;
        }
      }
    });

    const total = questions.length;
    const unanswered = total - attempted;
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    const avgTimePerQuestion = attempted > 0 ? Math.round(totalTime / attempted) : 0;

    return {
      total,
      attempted,
      correct,
      incorrect,
      unanswered,
      accuracy,
      totalTime,
      avgTimePerQuestion,
    };
  }, [questions, userAnswers]);

  const filteredQuestions = useMemo(() => {
    return questions
      .map((q, idx) => ({ q, idx, ans: userAnswers[idx] }))
      .filter(({ q, ans }) => {
        if (reviewFilter === 'all') return true;
        if (reviewFilter === 'correct') return ans?.selectedOption === q.correct_option;
        if (reviewFilter === 'incorrect') return ans?.selectedOption && ans.selectedOption !== q.correct_option;
        if (reviewFilter === 'unattempted') return !ans?.selectedOption;
        return true;
      });
  }, [questions, userAnswers, reviewFilter]);

  const currentExam = exams.find((e) => e.id === selectedExamId);
  const currentStage = stages.find((s) => s.id === selectedStageId);
  const currentSection = allSections.find((s) => s.id === selectedSectionId);
  const currentTopic = topics.find((t) => t.id === selectedTopicId);
  const currentSubtopic = subtopics.find((s) => s.id === selectedSubtopicId);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      <GuestStartDialog
        open={guestStart !== null}
        title="Start practice"
        onClose={() => setGuestStart(null)}
        onStart={() => {
          const selection = guestStart?.selection;
          setGuestStart(null);
          handleStartDrill(selection);
        }}
        onSignIn={() => {
          setGuestStart(null);
          openAuthModal({ title: 'Sign in to practise', subtitle: 'Your answers, accuracy and streak are saved to your account.' });
        }}
      />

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
              <div className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                isSessionSubmitted 
                  ? 'bg-purple-50 border border-purple-200 text-purple-800' 
                  : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              }`}>
                {isSessionSubmitted ? (
                  <>
                    <Award className="w-3.5 h-3.5 text-purple-600" />
                    <span>Drill Performance Analysis</span>
                  </>
                ) : (
                  <>
                    <Target className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Granular Topic Mastery</span>
                  </>
                )}
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
                {isSessionSubmitted ? 'Topic Drill Results & Solutions' : 'Topic-wise Practice Drills'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                {isSessionSubmitted
                  ? 'Comprehensive performance metrics, accuracy breakdown, and step-by-step verified explanations.'
                  : 'Target specific exam chapters, formulas and high-yield concepts across UPSC, SSC and NEET.'}
              </p>
            </div>

            {isDrillActive && (
              <button
                onClick={handleConfigureNewDrill}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center space-x-1.5 transition-colors self-start sm:self-auto shadow-2xs"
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
                  1. Select Exam
                </label>
                <select
                  value={selectedExamId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedExamId(nextId);
                    setSelectedStageId('all');
                    setSelectedSectionId('');
                    setSelectedTopicId('all');
                    setSelectedSubtopicId('all');
                  }}
                  className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="" disabled>Choose Target Examination</option>
                  {exams.map((exam) => (
                    <option key={exam.id} value={exam.id}>{exam.name}</option>
                  ))}
                </select>
              </div>

              {/* Step 2: Select Stage / Tier */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase text-slate-600 tracking-wider block">
                  2. Select Stage / Tier
                </label>
                <select
                  value={selectedStageId}
                  onChange={(e) => {
                    const nextStage = e.target.value;
                    setSelectedStageId(nextStage);
                    const validSecs = nextStage === 'all'
                      ? allSections
                      : allSections.filter((s) => s.stage_id === nextStage);
                    setSelectedSectionId(validSecs.length > 0 ? validSecs[0].id : '');
                    setSelectedTopicId('all');
                    setSelectedSubtopicId('all');
                  }}
                  className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="all">{stages.length > 0 ? 'All Stages (Combined)' : 'Default Stage / Tier'}</option>
                  {stages.map((stg) => (
                    <option key={stg.id} value={stg.id}>{stg.name}</option>
                  ))}
                </select>
              </div>

              {/* Step 3: Select Section / Subject */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase text-slate-600 tracking-wider block">
                  3. Select Section / Subject
                </label>
                <select
                  value={selectedSectionId}
                  onChange={(e) => {
                    setSelectedSectionId(e.target.value);
                    setSelectedTopicId('all');
                    setSelectedSubtopicId('all');
                  }}
                  className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  {availableSections.length === 0 && <option value="">No sections available</option>}
                  {availableSections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.stage?.name ? `${sec.stage.name} • ` : ''}{sec.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Step 4: Select Chapter / Topic */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase text-slate-600 tracking-wider block">
                  4. Select Chapter / Topic
                </label>
                <select
                  value={selectedTopicId}
                  onChange={(e) => {
                    setSelectedTopicId(e.target.value);
                    setSelectedSubtopicId('all');
                  }}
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

              {/* Optional Subtopic / Micro-Concept if topic has child subtopics */}
              {selectedTopicId !== 'all' && subtopics.length > 0 && (
                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-black uppercase text-slate-600 tracking-wider block">
                    Subtopic / Micro-Concept (Optional)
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

              {/* Step 5: Difficulty */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase text-slate-600 tracking-wider block">
                  5. Difficulty
                </label>
                <select
                  value={selectedDifficulty}
                  onChange={(e) => setSelectedDifficulty(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="all">All Difficulties</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>

              {/* Step 6: Number of Questions */}
              <div className="space-y-2">
                <label className="text-xs font-black uppercase text-slate-600 tracking-wider block">
                  6. Number of Questions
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

              {/* Step 7: Practice Mode */}
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs font-black uppercase text-slate-600 tracking-wider block">
                  7. Practice Mode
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
                onClick={() => handleStartDrill()}
                disabled={loadingQuestions}
                className="px-8 py-4 rounded-2xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white font-black text-sm flex items-center space-x-2 shadow-lg shadow-brand-500/25 hover:shadow-brand-500/40 hover:-translate-y-0.5 transition-all"
              >
                <span>{loadingQuestions ? 'Preparing Drill...' : 'Start Custom Topic Drill'}</span>
                <Play className="w-4 h-4 fill-white" />
              </button>
            </div>

            {curatedSets.length > 0 && (
              <div className="pt-6 border-t border-slate-100 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-black text-slate-900">
                      Ready-to-Solve Practice Sets
                    </h4>
                    <p className="text-xs text-slate-500">
                      Curated section & topic practice sets ready for immediate solving.
                    </p>
                  </div>
                  <Link
                    href="/practice-sets"
                    className="text-xs font-bold text-brand-600 hover:underline flex items-center space-x-1"
                  >
                    <span>Browse All Practice Sets</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {curatedSets.map((ps) => {
                    const qCount = ps.practice_set_questions?.[0]?.count ?? ps.total_questions ?? 0;
                    return (
                      <Link
                        key={ps.id}
                        href={`/practice-sets/${ps.slug || ps.id}`}
                        className="p-4 rounded-2xl bg-slate-50 hover:bg-white border border-slate-200 hover:border-brand-300 hover:shadow-md transition-all flex flex-col justify-between space-y-2.5 group"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[10px] font-extrabold uppercase">
                            <span className="text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200/70">
                              {ps.exam?.name || 'Exam'}
                            </span>
                            <span className="text-slate-500">{ps.difficulty || 'medium'}</span>
                          </div>
                          <h5 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-brand-600 transition-colors line-clamp-2">
                            {ps.title}
                          </h5>
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 pt-1">
                          <span>
                            {qCount} Qs • {ps.duration_minutes || 15}m
                          </span>
                          <span className="text-brand-600 flex items-center gap-0.5">
                            Solve <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

          </div>
        ) : isSessionSubmitted ? (
          <div className="space-y-8 animate-in fade-in duration-200">
            {/* 1. SCORECARD & PERFORMANCE DASHBOARD */}
            <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-6">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Drill Completed & Evaluated</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    {(currentQuestion as any)?.section?.stage?.name ? `${(currentQuestion as any).section.stage.name} • ` : ''}
                    {(currentQuestion as any)?.section?.name || currentQuestion?.subject?.name || 'General Section'} •{' '}
                    {(currentQuestion as any)?.exam_topic?.name || currentQuestion?.topic?.name || 'Chapter Practice'}
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    {currentExam?.name} • {drillMetrics.total} Total Questions • {practiceMode === 'adaptive' ? 'AI Adaptive Feed' : practiceMode === 'instant' ? 'Instant Feedback Mode' : 'Timed Test Mode'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleRetakeDrill}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center space-x-1.5 transition-colors shadow-2xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-slate-600" />
                    <span>Retake Drill</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleConfigureNewDrill}
                    className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold flex items-center space-x-1.5 shadow-md shadow-brand-500/20 hover:shadow-brand-500/30 transition-all"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Configure New Drill</span>
                  </button>
                </div>
              </div>

              {/* 4 Scorecard Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-4 rounded-2xl bg-brand-50/70 border border-brand-100/80">
                  <span className="text-[10px] uppercase font-bold text-brand-700 block">Accuracy Rate</span>
                  <span className="text-2xl sm:text-3xl font-black text-brand-950 mt-1 block">
                    {drillMetrics.accuracy}%
                  </span>
                  <span className="text-[11px] text-brand-700/80 font-medium">
                    {drillMetrics.attempted} of {drillMetrics.total} attempted
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100/80">
                  <span className="text-[10px] uppercase font-bold text-emerald-700 block">Correct Answers</span>
                  <span className="text-2xl sm:text-3xl font-black text-emerald-950 mt-1 block">
                    {drillMetrics.correct}
                  </span>
                  <span className="text-[11px] text-emerald-700/80 font-medium">
                    out of {drillMetrics.total} questions
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-100/80">
                  <span className="text-[10px] uppercase font-bold text-rose-700 block">Incorrect Answers</span>
                  <span className="text-2xl sm:text-3xl font-black text-rose-950 mt-1 block">
                    {drillMetrics.incorrect}
                  </span>
                  <span className="text-[11px] text-rose-700/80 font-medium">
                    {drillMetrics.unanswered} skipped
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Time Spent</span>
                  <span className="text-2xl sm:text-3xl font-black text-slate-900 mt-1 block">
                    {formatTimeFriendly(drillMetrics.totalTime)}
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    avg {drillMetrics.avgTimePerQuestion}s / question
                  </span>
                </div>
              </div>

              {/* Performance Assessment Box */}
              <div className={`p-4 rounded-2xl border text-xs flex items-start space-x-3 ${
                drillMetrics.accuracy >= 75
                  ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                  : drillMetrics.accuracy >= 50
                  ? 'bg-amber-50/80 border-amber-200 text-amber-950'
                  : 'bg-rose-50/80 border-rose-200 text-rose-950'
              }`}>
                {drillMetrics.accuracy >= 75 ? (
                  <Sparkles className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : drillMetrics.accuracy >= 50 ? (
                  <TrendingUp className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5">
                  <p className="font-black text-sm">
                    {drillMetrics.accuracy >= 75
                      ? 'High Mastery Level!'
                      : drillMetrics.accuracy >= 50
                      ? 'Solid Foundation — Reinforcement Needed'
                      : 'Conceptual Review Recommended'}
                  </p>
                  <p className="text-[11px] opacity-90">
                    {drillMetrics.accuracy >= 75
                      ? 'You have a strong command over this chapter. Proceed to another topic or try higher-difficulty mock drills.'
                      : drillMetrics.accuracy >= 50
                      ? 'You answered more than half correctly. Review the explanations below for questions you missed to eliminate recurring errors.'
                      : 'Focus on reviewing the detailed solutions and constitutional articles/formulas provided below before attempting the next drill.'}
                  </p>
                </div>
              </div>

            </div>

            {/* 2. INTERACTIVE SOLUTIONS REVIEW SECTION */}
            <div className="space-y-4">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs">
                <div className="flex items-center space-x-2">
                  <BookOpen className="w-5 h-5 text-brand-600" />
                  <div>
                    <h3 className="text-sm font-black text-slate-900">Question-by-Question Solutions</h3>
                    <p className="text-[11px] text-slate-500">Review official keys, constitutional references, and detailed explanations.</p>
                  </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-auto">
                  {(['all', 'incorrect', 'correct', 'unattempted'] as const).map((filterKey) => {
                    const count =
                      filterKey === 'all'
                        ? drillMetrics.total
                        : filterKey === 'incorrect'
                        ? drillMetrics.incorrect
                        : filterKey === 'correct'
                        ? drillMetrics.correct
                        : drillMetrics.unanswered;

                    const label =
                      filterKey === 'all'
                        ? 'All'
                        : filterKey === 'incorrect'
                        ? 'Incorrect'
                        : filterKey === 'correct'
                        ? 'Correct'
                        : 'Skipped';

                    const isActive = reviewFilter === filterKey;

                    return (
                      <button
                        key={filterKey}
                        type="button"
                        onClick={() => setReviewFilter(filterKey)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                          isActive
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                        }`}
                      >
                        <span>{label}</span>
                        <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                          isActive ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-700'
                        }`}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filtered Question Cards */}
              <div className="space-y-4">
                {filteredQuestions.length === 0 ? (
                  <div className="p-10 rounded-3xl bg-white border border-slate-200 text-center space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                    <h4 className="text-sm font-bold text-slate-800">No questions match this filter</h4>
                    <p className="text-xs text-slate-500">Select &ldquo;All&rdquo; above to inspect all drill questions and explanations.</p>
                  </div>
                ) : (
                  filteredQuestions.map(({ q, idx, ans }) => {
                    const isUserAttempted = Boolean(ans?.selectedOption);
                    const isUserCorrect = isUserAttempted && ans?.selectedOption === q.correct_option;
                    const isBookmarked = bookmarkedIds.has(q.id);

                    return (
                      <div
                        key={q.id || idx}
                        className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6"
                      >
                        {/* Card Header */}
                        <div className="flex items-center justify-between border-b border-slate-100 pb-4 text-xs">
                          <div className="flex items-center space-x-2.5">
                            <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-800 font-black flex items-center justify-center text-xs">
                              Q{idx + 1}
                            </span>
                            <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] border ${
                              isUserCorrect
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : isUserAttempted
                                ? 'bg-rose-50 text-rose-800 border-rose-200'
                                : 'bg-slate-50 text-slate-600 border-slate-200'
                            }`}>
                              {isUserCorrect
                                ? '✓ Correct'
                                : isUserAttempted
                                ? '✗ Incorrect'
                                : '○ Skipped / Unattempted'}
                            </span>
                            <span className="text-slate-400 hidden sm:inline">•</span>
                            <span className="text-slate-500 font-semibold hidden sm:inline">
                              {q.exam?.name || currentExam?.name} {q.year ? `(${q.year})` : ''}
                            </span>
                          </div>

                          <div className="flex items-center space-x-2">
                            {ans?.timeSpentSeconds ? (
                              <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
                                {formatTimeFriendly(ans.timeSpentSeconds)}
                              </span>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => toggleQuestionBookmark(q)}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition-colors"
                              title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Question'}
                            >
                              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-amber-500 text-amber-500' : ''}`} />
                            </button>
                          </div>
                        </div>

                        {/* Question Text */}
                        <div className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed">
                          <MathRenderer
                            text={
                              drillLanguage === 'hi' && (q as any).question_text_hi?.trim()
                                ? (q as any).question_text_hi
                                : q.question_text
                            }
                          />
                        </div>

                        {/* Options */}
                        <div className="space-y-2.5">
                          {q.options?.map((opt: any) => {
                            const canonicalKey = opt.canonical_key || opt.option_key;
                            const displayLabel = opt.display_label || opt.option_key;
                            const isThisCorrect = canonicalKey === q.correct_option;
                            const isUserChosen = ans?.selectedOption === canonicalKey;
                            const optText =
                              drillLanguage === 'hi' && opt.option_text_hi?.trim()
                                ? opt.option_text_hi
                                : opt.option_text;

                            let optBorder = 'border-slate-200 bg-white text-slate-800';
                            let pillStyle = 'bg-slate-100 text-slate-700 border-slate-200';

                            if (isThisCorrect) {
                              optBorder = 'border-emerald-500 bg-emerald-50/70 text-emerald-950 font-bold ring-1 ring-emerald-500/20';
                              pillStyle = 'bg-emerald-600 text-white border-emerald-600';
                            } else if (isUserChosen && !isThisCorrect) {
                              optBorder = 'border-rose-400 bg-rose-50 text-rose-950 font-bold ring-1 ring-rose-400/20';
                              pillStyle = 'bg-rose-600 text-white border-rose-600';
                            }

                            return (
                              <div
                                key={opt.id || canonicalKey}
                                className={`w-full p-3.5 sm:p-4 rounded-2xl border text-left flex items-start space-x-3 transition-all ${optBorder}`}
                              >
                                <span className={`w-7 h-7 rounded-xl border flex items-center justify-center text-xs font-black shrink-0 ${pillStyle}`}>
                                  {displayLabel}
                                </span>
                                <div className="flex-1 text-sm pt-0.5">
                                  <MathRenderer text={optText} />
                                </div>
                                {isThisCorrect && (
                                  <div className="flex items-center space-x-1 text-emerald-700 text-xs font-bold shrink-0">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                    <span className="hidden sm:inline">Correct Answer</span>
                                  </div>
                                )}
                                {isUserChosen && !isThisCorrect && (
                                  <div className="flex items-center space-x-1 text-rose-700 text-xs font-bold shrink-0">
                                    <XCircle className="w-4 h-4 text-rose-600" />
                                    <span className="hidden sm:inline">Your Answer</span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Official Explanation Box */}
                        <div className="p-5 sm:p-6 rounded-2xl bg-slate-900 text-white space-y-2.5 shadow-sm">
                          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center space-x-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                              <span>{drillLanguage === 'hi' ? 'आधिकारिक हल और संकल्पना' : 'Official Solution & Concept'}</span>
                            </span>
                            <span className="text-xs font-black text-emerald-400 bg-emerald-500/20 px-2.5 py-0.5 rounded-lg border border-emerald-500/30">
                              Correct: Option {q.correct_option}
                            </span>
                          </div>
                          <div className="text-xs sm:text-sm text-slate-200 leading-relaxed pt-1">
                            <MathRenderer
                              text={
                                drillLanguage === 'hi'
                                  ? ((q as any).explanation_hi?.trim() || q.explanation?.trim() || 'Solution will be added soon.')
                                  : (q.explanation?.trim() || (q as any).explanation_hi?.trim() || 'Solution will be added soon.')
                              }
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Bottom Navigation */}
              <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleRetakeDrill}
                  className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center space-x-2 transition-colors shadow-2xs"
                >
                  <RotateCcw className="w-4 h-4 text-slate-600" />
                  <span>Retake This Drill</span>
                </button>

                <div className="flex items-center space-x-3 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleConfigureNewDrill}
                    className="flex-1 sm:flex-none px-6 py-3 rounded-2xl bg-brand-600 hover:bg-brand-500 text-white font-black text-xs flex items-center justify-center space-x-2 shadow-md shadow-brand-500/25 transition-all"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Practice Another Topic</span>
                  </button>
                </div>
              </div>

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

              <div className="flex items-center space-x-3">
                {/* Language Segmented Control */}
                <div className="bg-slate-100 p-1 rounded-xl flex items-center text-xs font-bold border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setDrillLanguage('en')}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      drillLanguage === 'en'
                        ? 'bg-white shadow-xs text-slate-900 font-extrabold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrillLanguage('hi')}
                    className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1 ${
                      drillLanguage === 'hi'
                        ? 'bg-white shadow-xs text-teal-700 font-extrabold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span>हिंदी</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsSubmitModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center space-x-1.5 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Drill</span>
                </button>
              </div>
            </div>

            {errorMessage && (
              <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">{errorMessage}</p>
            )}

            {currentQuestion && (
              <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6">
                
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 text-xs">
                  <span className="text-xs font-bold text-slate-500">
                    {currentQuestion.exam?.name} {currentQuestion.year ? `(${currentQuestion.year})` : ''}
                  </span>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => currentQuestion && toggleQuestionBookmark(currentQuestion)}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition-colors"
                      title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Question'}
                    >
                      <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-amber-500 text-amber-500' : ''}`} />
                    </button>
                    <ReportQuestionButton
                      questionId={currentQuestion.id}
                      position={currentIndex + 1}
                      seenIn={`Practice drill${currentQuestion.exam?.name ? `, ${currentQuestion.exam.name}` : ''}`}
                    />
                  </div>
                </div>

                {/* Bilingual fallback banner */}
                {drillLanguage === 'hi' && (!currentQuestion.question_text_hi || !currentQuestion.question_text_hi.trim()) && (
                  <div className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl flex items-center space-x-1.5">
                    <span>ℹ️ इस प्रश्न का हिंदी अनुवाद उपलब्ध नहीं है (अंग्रेजी में प्रदर्शित)।</span>
                  </div>
                )}

                {/* Question Statement */}
                <div className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed">
                  <MathRenderer
                    text={
                      drillLanguage === 'hi' && currentQuestion.question_text_hi?.trim()
                        ? currentQuestion.question_text_hi
                        : currentQuestion.question_text
                    }
                  />
                </div>

                {/* Question Image Diagram */}
                {currentQuestion.question_image && (
                  <div className="max-w-md rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 my-2">
                    <img src={currentQuestion.question_image} alt="Question diagram" className="w-full max-h-64 object-contain" />
                  </div>
                )}

                {/* Options */}
                <div className="space-y-3 pt-2">
                  {currentQuestion.options?.map((opt) => {
                    const canonicalKey = (opt as any).canonical_key || opt.option_key;
                    const displayLabel = (opt as any).display_label || opt.option_key;
                    const isSelected = currentAnswer.selectedOption === canonicalKey;
                    const isCorrect = canonicalKey === currentQuestion.correct_option;
                    const optText =
                      drillLanguage === 'hi' && (opt as any).option_text_hi?.trim()
                        ? (opt as any).option_text_hi
                        : opt.option_text;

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
                        key={opt.id || canonicalKey}
                        onClick={() => handleSelectOption(canonicalKey as OptionKey)}
                        className={`w-full p-4 rounded-2xl border text-left transition-all flex items-start space-x-3.5 ${btnStyle}`}
                      >
                        <span className={`w-7 h-7 rounded-xl border flex items-center justify-center text-xs font-black shrink-0 ${pillStyle}`}>
                          {displayLabel}
                        </span>
                        <div className="flex-1 text-sm pt-0.5 space-y-2">
                          <MathRenderer text={optText} />
                          {(opt as any).option_image && (
                            <img
                              src={(opt as any).option_image}
                              alt={`Option ${displayLabel}`}
                              className="max-h-28 w-auto rounded-lg border border-slate-200 object-contain bg-white"
                            />
                          )}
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
                        {drillLanguage === 'hi' ? 'आधिकारिक हल और संकल्पना' : 'Official Solution & Concept'}
                      </span>
                      <span className="text-xs font-black text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded">
                        Correct: Option {currentQuestion.correct_option}
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm text-slate-200 leading-relaxed pt-1">
                      <MathRenderer
                        text={
                          drillLanguage === 'hi'
                            ? (currentQuestion.explanation_hi?.trim() || currentQuestion.explanation?.trim() || 'Solution will be added soon.')
                            : (currentQuestion.explanation?.trim() || currentQuestion.explanation_hi?.trim() || 'Solution will be added soon.')
                        }
                      />
                    </div>
                    {currentQuestion.explanation_image_path && (
                      <div className="max-w-md rounded-xl overflow-hidden border border-slate-800 bg-slate-950 mt-3">
                        <img src={currentQuestion.explanation_image_path} alt="Explanation diagram" className="w-full max-h-56 object-contain" />
                      </div>
                    )}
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
                {questions.length - answeredCount > 0 && (
                  <span className="block text-amber-600 font-semibold mt-1">
                    ({questions.length - answeredCount} unattempted question{questions.length - answeredCount > 1 ? 's' : ''})
                  </span>
                )}
              </p>
            </div>

            <div className="flex items-center justify-end space-x-3">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setIsSubmitModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Resume
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleFinalSubmit}
                className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-2 transition-all"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Submitting Drill...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Submit & View Analysis</span>
                  </>
                )}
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
