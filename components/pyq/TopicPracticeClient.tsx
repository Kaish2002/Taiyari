'use client';

import React, { useState, useEffect, useMemo, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, ChevronRight, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { Exam, ExamStage, ExamSection, ExamTopic } from '@/lib/types';
import { GuestStartDialog } from '@/components/guest/GuestStartDialog';
import { PracticeSession, type PracticeSettings } from '@/components/practice/PracticeSession';
import { isGuest } from '@/lib/guest/guestClient';
import { useAuth } from '@/lib/context/AuthContext';
import { getExamStages, getExamSections, getExamTopics, getExamTopicChildren } from '@/lib/taxonomy';
import { findLinkedSection, findLinkedTopic } from '@/lib/questions/practiceSelection';
import { LEVELS, type Level } from '@/lib/practice/adaptive';
import { isUuid } from '@/lib/utils/personalization';

/** What the practice covers, or what the page's link asked for. 'all' or '' means everything. */
interface DrillSelection {
  examId: string;
  stageId: string;
  sectionId: string;
  topicId: string;
  subtopicId: string;
  /** Older id of the same topic, for questions that only have that one. */
  legacyTopicId?: string | null;
}

const LAST_EXAM = 'taiyari_practice_exam';
const DRILL_SIZES = [10, 20, 30];
const TODAY_COUNT = 10;

const field = 'mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-base font-normal text-slate-900';
const labelStyle = 'block text-sm font-semibold text-slate-700';

function TopicPracticeContent() {
  const searchParams = useSearchParams();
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

  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [selectedStageId, setSelectedStageId] = useState<string>('all');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('all');
  const [selectedSubtopicId, setSelectedSubtopicId] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'all' | Level>(
    LEVELS.includes(paramDifficulty as Level) ? (paramDifficulty as Level) : 'all'
  );
  // Older links say "timed"
  const [mode, setMode] = useState<PracticeSettings['mode']>(paramMode === 'drill' || paramMode === 'timed' ? 'drill' : 'practice');
  const [drillSize, setDrillSize] = useState(DRILL_SIZES.includes(Number(paramCount)) ? Number(paramCount) : 20);
  // Selection asked for by the link, once resolved. `found` is false when it names an unknown topic or section.
  const [linked, setLinked] = useState<(DrillSelection & { found: boolean }) | null>(null);
  /** The exam comes from the link, the profile or an earlier visit, not just from the top of the list. */
  const [isExamKnown, setIsExamKnown] = useState(false);

  const [session, setSession] = useState<{ settings: PracticeSettings; run: number } | null>(null);
  // Set while a visitor without an account is asked for a name; holds what they wanted to start
  const [waiting, setWaiting] = useState<PracticeSettings | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasAutoStarted, setHasAutoStarted] = useState<boolean>(false);

  const initialLanguage = useMemo<'en' | 'hi'>(() => {
    const urlLang = searchParams.get('lang') || searchParams.get('language');
    if (urlLang === 'hi' || urlLang === 'hindi') return 'hi';
    if (profile?.preferred_language === 'hi') return 'hi';
    return 'en';
  }, [searchParams, profile?.preferred_language]);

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

  // 1. Initial Load: the exams, and the one to start with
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
          const rememberedExam = window.localStorage.getItem(LAST_EXAM);
          let isKnown = true;
          // An exam that the website does not have counts as no exam in the link
          const linkedExam = paramExam
            ? activeExams.find((e) => e.slug === paramExam || e.id === paramExam || e.slug.includes(paramExam))
            : undefined;
          if (linkedExam) {
            initialExam = linkedExam;
          } else if (profile?.target_exams && profile.target_exams.length > 0) {
            initialExam = activeExams.find((e) =>
              profile.target_exams.some((t) => e.id === t || e.slug === t || e.name.toLowerCase().includes(t.toLowerCase()))
            ) || initialExam;
          } else if (activeExams.some((e) => e.id === rememberedExam)) {
            initialExam = activeExams.find((e) => e.id === rememberedExam) || initialExam;
          } else {
            isKnown = false;
          }
          setIsExamKnown(isKnown);
          setSelectedExamId(initialExam.id);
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
          if (matchStg) chosenStageId = matchStg.id;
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
    if (selectedSectionId && !availableSections.some((s) => s.id === selectedSectionId)) {
      setSelectedSectionId('');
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

  const currentExam = exams.find((e) => e.id === selectedExamId);

  const run = (settings: PracticeSettings) => {
    window.localStorage.setItem(LAST_EXAM, settings.scope.examId);
    setErrorMessage(null);
    setSession((prev) => ({ settings, run: (prev?.run || 0) + 1 }));
    window.scrollTo({ top: 0 });
  };

  /** Starts, or first asks a visitor for a name. */
  const begin = (settings: PracticeSettings) => {
    if (!profile && !user && !isGuest()) setWaiting(settings);
    else run(settings);
  };

  const settingsFor = useCallback(
    (selection: DrillSelection, as: { mode: PracticeSettings['mode']; count?: number }): PracticeSettings => {
      const orNull = (id: string) => (id && id !== 'all' ? id : null);
      const topic = [...topics, ...subtopics].find((t) => t.id === (orNull(selection.subtopicId) || selection.topicId));
      const section = allSections.find((s) => s.id === selection.sectionId);
      const topicId = orNull(selection.topicId);
      return {
        mode: as.mode,
        count: as.count,
        examName: currentExam?.name || '',
        examSlug: currentExam?.slug || '',
        title: [as.mode === 'drill' ? 'Drill' : 'Practice', topic?.name || section?.name, currentExam?.name].filter(Boolean).join(', '),
        only: selectedDifficulty === 'all' ? null : selectedDifficulty,
        scope: {
          examId: selection.examId,
          stageId: orNull(selection.stageId),
          sectionId: orNull(selection.sectionId),
          topicId,
          subtopicId: orNull(selection.subtopicId),
          legacyTopicId: selection.legacyTopicId,
          // Within one topic there is nothing to put first
          weakFirst: as.mode === 'drill' && !topicId,
        },
      };
    },
    [allSections, currentExam, selectedDifficulty, subtopics, topics]
  );

  const selection: DrillSelection = {
    examId: selectedExamId,
    stageId: selectedStageId,
    sectionId: selectedSectionId,
    topicId: selectedTopicId,
    subtopicId: selectedSubtopicId,
    // An older topic id only belongs to the topic it was linked with
    legacyTopicId: selectedTopicId !== 'all' && linked?.topicId === selectedTopicId ? linked.legacyTopicId : null,
  };

  const todaySettings = (): PracticeSettings => ({
    mode: 'practice',
    count: TODAY_COUNT,
    examName: currentExam?.name || '',
    examSlug: currentExam?.slug || '',
    title: `Today's ${TODAY_COUNT} questions, ${currentExam?.name || ''}`,
    scope: { examId: selectedExamId, weakFirst: true },
  });

  // Links from bookmarks and the home page open one question, then go on with its subject
  useEffect(() => {
    if (!paramQid || hasAutoStarted) return;
    setHasAutoStarted(true);
    supabase
      .from('questions')
      .select('id, exam_id, section_id, exam:exams(name, slug)')
      .eq('id', paramQid)
      .eq('status', 'published')
      .maybeSingle()
      .then(({ data }) => {
        const question = data as any;
        if (!question?.exam_id) {
          setErrorMessage('This question is not available any more. Choose a topic below.');
          return;
        }
        setSelectedExamId(question.exam_id);
        run({
          mode: 'practice',
          examName: question.exam?.name || '',
          examSlug: question.exam?.slug || '',
          title: `Practice, ${question.exam?.name || ''}`,
          scope: { examId: question.exam_id, sectionId: question.section_id },
          firstQuestionId: question.id,
        });
      });
  }, [paramQid, hasAutoStarted]);

  // Start by itself when the link says what to practise
  useEffect(() => {
    if (hasAutoStarted || paramQid) return;
    // Wait for the sign-in state and for the link to be resolved to a section and topic
    if (authLoading || !linked || linked.examId !== selectedExamId || !currentExam) return;

    if (paramMode === 'today' && isExamKnown) {
      setHasAutoStarted(true);
      begin(todaySettings());
    } else if (paramTopic || (paramMode === 'adaptive' && isExamKnown) || (paramExam && paramSection)) {
      setHasAutoStarted(true);
      if (linked.found) {
        begin(settingsFor(linked, { mode, count: mode === 'drill' ? drillSize : undefined }));
      } else {
        setErrorMessage(
          paramTopic
            ? 'This topic has no practice questions yet. Choose another topic below.'
            : 'We could not find that subject for this exam. Choose one below.'
        );
      }
    }
    // Runs once, as soon as everything the link needs is there
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, linked, selectedExamId, currentExam, isExamKnown, hasAutoStarted]);

  if (session) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 pb-20 pt-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <h1 className="sr-only">{session.settings.title}</h1>
          <PracticeSession
            key={session.run}
            settings={session.settings}
            studentId={profile?.id || null}
            asGuest={!profile?.id && !user && isGuest()}
            initialLanguage={initialLanguage}
            onFirstSaved={incrementStreak}
            onExit={() => setSession(null)}
            onRestart={() => run({ ...session.settings, firstQuestionId: undefined })}
            onPracticeTopic={(topic) =>
              run({
                ...session.settings,
                mode: 'practice',
                count: undefined,
                firstQuestionId: undefined,
                title: `Practice, ${session.settings.examName}`,
                scope: { examId: session.settings.scope.examId, sectionId: topic.sectionId, topicId: topic.id },
              })
            }
          />
        </div>
      </div>
    );
  }

  const isStarting = !hasAutoStarted && Boolean(paramQid || paramTopic || (paramExam && paramSection)) && !errorMessage;

  return (
    <div className="min-h-screen bg-slate-50 pb-20 text-slate-900">
      <GuestStartDialog
        open={waiting !== null}
        title="Start practice"
        onClose={() => setWaiting(null)}
        onStart={() => {
          const settings = waiting;
          setWaiting(null);
          if (settings) run(settings);
        }}
        onSignIn={() => {
          setWaiting(null);
          openAuthModal({ title: 'Sign in to practise', subtitle: 'Your answers, accuracy and streak are saved to your account.' });
        }}
      />

      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-4xl space-y-4 px-4 py-8 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-slate-600">
            <Link href="/" className="hover:text-slate-900">Home</Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span className="font-semibold text-slate-900">Practice</span>
          </nav>
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight">Practice</h1>
            <p className="mt-1 text-base text-slate-600">Questions get harder as you get them right, and easier when you do not. Real exam questions come first.</p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl space-y-6 px-4 pt-6 sm:px-6 lg:px-8">
        {isStarting ? (
          <div role="status" className="flex flex-col items-center gap-3 rounded-3xl border border-slate-200 bg-white p-16">
            <Loader2 className="h-7 w-7 animate-spin text-brand-600" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-600">Opening your practice...</p>
          </div>
        ) : (
          <>
            {errorMessage && <p role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900">{errorMessage}</p>}

            <section aria-labelledby="today-title" className="flex flex-col gap-4 rounded-3xl bg-brand-950 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div>
                <h2 id="today-title" className="font-display text-xl font-bold">Today&apos;s {TODAY_COUNT} questions</h2>
                <p className="mt-1 text-sm text-white/80">
                  {currentExam ? `${currentExam.name}: ` : ''}your weak topics and earlier mistakes first.
                </p>
              </div>
              <button type="button" disabled={!currentExam} onClick={() => begin(todaySettings())} className="min-h-12 shrink-0 rounded-xl bg-white px-6 text-base font-bold text-brand-950 hover:bg-brand-50 disabled:opacity-60">
                Start
              </button>
            </section>

            <section aria-labelledby="choose-title" className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
              <h2 id="choose-title" className="font-display text-xl font-bold">Or choose what to practise</h2>

              <div className="grid gap-5 sm:grid-cols-2">
                <label className={labelStyle}>
                  Exam
                  <select
                    value={selectedExamId}
                    disabled={loadingTaxonomies}
                    onChange={(e) => {
                      setSelectedExamId(e.target.value);
                      setSelectedStageId('all');
                      setSelectedSectionId('');
                      setSelectedTopicId('all');
                      setSelectedSubtopicId('all');
                    }}
                    className={field}
                  >
                    {!selectedExamId && <option value="">{loadingTaxonomies ? 'Loading...' : 'Choose an exam'}</option>}
                    {exams.map((exam) => <option key={exam.id} value={exam.id}>{exam.name}</option>)}
                  </select>
                </label>

                {stages.length > 0 && (
                  <label className={labelStyle}>
                    Stage
                    <select value={selectedStageId} onChange={(e) => setSelectedStageId(e.target.value)} className={field}>
                      <option value="all">All stages</option>
                      {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </label>
                )}

                <label className={labelStyle}>
                  Subject
                  <select
                    value={selectedSectionId}
                    onChange={(e) => {
                      setSelectedSectionId(e.target.value);
                      setSelectedTopicId('all');
                      setSelectedSubtopicId('all');
                    }}
                    className={field}
                  >
                    <option value="">All subjects</option>
                    {availableSections.map((s) => (
                      <option key={s.id} value={s.id}>{selectedStageId === 'all' && s.stage?.name ? `${s.stage.name}: ` : ''}{s.name}</option>
                    ))}
                  </select>
                </label>

                {selectedSectionId && topics.length > 0 && (
                  <label className={labelStyle}>
                    Topic
                    <select
                      value={selectedTopicId}
                      onChange={(e) => {
                        setSelectedTopicId(e.target.value);
                        setSelectedSubtopicId('all');
                      }}
                      className={field}
                    >
                      <option value="all">All topics</option>
                      {topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  </label>
                )}

                {selectedTopicId !== 'all' && subtopics.length > 0 && (
                  <label className={labelStyle}>
                    Part of the topic
                    <select value={selectedSubtopicId} onChange={(e) => setSelectedSubtopicId(e.target.value)} className={field}>
                      <option value="all">The whole topic</option>
                      {subtopics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  </label>
                )}

                <label className={labelStyle}>
                  Difficulty
                  <select value={selectedDifficulty} onChange={(e) => setSelectedDifficulty(e.target.value as 'all' | Level)} className={field}>
                    <option value="all">Adapts to you</option>
                    <option value="easy">Only easy</option>
                    <option value="medium">Only medium</option>
                    <option value="hard">Only hard</option>
                  </select>
                </label>
              </div>

              <fieldset>
                <legend className={labelStyle}>How do you want to practise?</legend>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  {([
                    ['practice', 'Practice', 'See the solution after every question. Stop when you like.'],
                    ['drill', 'Timed drill', 'Against the clock, with all solutions at the end.'],
                  ] as const).map(([value, title, hint]) => (
                    <label key={value} className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 ${mode === value ? 'border-brand-600 bg-brand-50' : 'border-slate-200'}`}>
                      <input type="radio" name="practice-mode" checked={mode === value} onChange={() => setMode(value)} className="mt-1" />
                      <span>
                        <span className="block text-base font-bold text-slate-900">{title}</span>
                        <span className="block text-sm text-slate-600">{hint}</span>
                      </span>
                    </label>
                  ))}
                </div>
                {mode === 'drill' && (
                  <div role="radiogroup" aria-label="Number of questions" className="mt-4 flex flex-wrap items-center gap-2">
                    {DRILL_SIZES.map((n) => (
                      <button key={n} type="button" role="radio" aria-checked={drillSize === n} onClick={() => setDrillSize(n)} className={`min-h-11 rounded-xl px-4 text-sm font-bold ${drillSize === n ? 'bg-slate-900 text-white' : 'border border-slate-300 text-slate-700'}`}>
                        {n} questions
                      </button>
                    ))}
                  </div>
                )}
              </fieldset>

              <button
                type="button"
                disabled={!currentExam || !linked}
                onClick={() => begin(settingsFor(selection, { mode, count: mode === 'drill' ? drillSize : undefined }))}
                className="min-h-12 w-full rounded-xl bg-brand-600 px-8 text-base font-bold text-white hover:bg-brand-700 disabled:opacity-60 sm:w-auto"
              >
                {mode === 'drill' ? 'Start drill' : 'Start practice'}
              </button>
            </section>

            {curatedSets.length > 0 && (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      Ready-made practice sets
                    </h2>
                    <p className="text-xs text-slate-500">
                      Fixed sets of questions by subject and topic.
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

          </>
        )}
      </div>
    </div>
  );
}

export function TopicPracticeClient() {
  return (
    // The fallback is what the server sends, so it carries the heading and links
    <Suspense
      fallback={
        <div className="mx-auto min-h-screen max-w-4xl px-4 py-12">
          <h1 className="font-display text-3xl font-bold text-slate-900">Topic-wise PYQ practice for SSC, UPSC and NEET</h1>
          <p className="mt-2 text-sm text-slate-600">Pick an exam, subject and topic, then solve previous year questions with explanations.</p>
          <p className="mt-4 flex gap-4 text-sm font-semibold text-brand-700">
            <a href="/exams/ssc">SSC</a>
            <a href="/exams/upsc">UPSC Civil Services</a>
            <a href="/exams/neet">NEET UG</a>
          </p>
        </div>
      }
    >
      <TopicPracticeContent />
    </Suspense>
  );
}

export default TopicPracticeClient;
