'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  Sparkles,
  BookOpen,
  ArrowRight,
  Flame,
  Layers,
  Target,
  ChevronRight,
  Download,
  BookMarked,
  ExternalLink,
  Users,
  Play,
  CheckCircle2,
} from 'lucide-react';
import { UserProfile, Exam, LiveForm, MockTest, Question, CurrentAffairsItem, UserDashboardSummary } from '@/lib/types';
import { calculateFormDeadline, formatIndianDate } from '@/lib/utils/deadlineHelper';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { LiveResultUpdate } from '@/components/home/LiveResultUpdate';
import { ExamSelectionModal, ExamActionIntent } from '@/components/exam/ExamSelectionModal';
import { sanitizeExamDisplayName, isUuid, resolveCanonicalTargetExam } from '@/lib/utils/personalization';
import { getSubjectDrillTheme } from '@/components/home/subjectDrillTheme';

interface DesktopPreparationDashboardProps {
  profile: UserProfile | null;
  targetExamName?: string;
  targetExamSlug?: string;
  isPersonalizedMode: boolean;
  hasTargetExam: boolean;
  onOpenExamSelector?: () => void;
  mockTests: MockTest[];
  displayPYQs: Question[];
  displayMocks?: MockTest[];
  examSubjects: { id?: string; name: string; slug?: string; topicNames: string[] }[];
  displayCurrentAffairs: CurrentAffairsItem[];
  displayLiveForms: LiveForm[];
  exams: Exam[];
  dashboardData?: UserDashboardSummary | null;
  isLoading?: boolean;
}

export const DesktopPreparationDashboard: React.FC<DesktopPreparationDashboardProps> = ({
  profile,
  targetExamName = 'SSC CGL',
  targetExamSlug = 'ssc-cgl',
  isPersonalizedMode,
  hasTargetExam,
  onOpenExamSelector,
  mockTests,
  displayPYQs,
  displayMocks = [],
  examSubjects,
  displayCurrentAffairs,
  displayLiveForms,
  exams,
  dashboardData,
  isLoading = false,
}) => {
  const [selectedTier, setSelectedTier] = useState<'tier-1' | 'tier-2'>('tier-1');
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const [modalIntent, setModalIntent] = useState<ExamActionIntent>('practice');

  const openExamSelector = (intent: ExamActionIntent) => {
    setModalIntent(intent);
    setIsExamModalOpen(true);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const displayName = dashboardData?.user.displayName || (profile?.name ? profile.name.trim().split(' ')[0] : 'Aspirant');
  const greeting = dashboardData?.user.greeting || getGreeting();
  const streakCount = dashboardData ? dashboardData.streak.count : (profile?.streak_count || 0);

  const resolvedTarget = resolveCanonicalTargetExam(profile?.target_exams, exams);
  const rawTargetName = dashboardData?.targetExam?.hasTargetExam
    ? dashboardData.targetExam.name
    : resolvedTarget?.canonicalName || targetExamName;
  const rawTargetSlug = dashboardData?.targetExam?.hasTargetExam
    ? dashboardData.targetExam.slug
    : resolvedTarget?.canonicalSlug || targetExamSlug;

  const activeExamLabel = sanitizeExamDisplayName(rawTargetName, 'SSC CGL');
  const activeExamSlug = isUuid(rawTargetSlug) ? (resolvedTarget?.canonicalSlug || 'ssc-cgl') : (rawTargetSlug || 'ssc-cgl');

  // SSC CGL Tier 1 Subjects
  const sscTier1Subjects = [
    {
      name: 'Quantitative Aptitude',
      slug: 'quantitative-aptitude',
      desc: 'Arithmetic, Algebra, Geometry, Mensuration & Data Interpretation',
      topicNames: ['Percentage & Profit-Loss', 'Ratio & Proportion', 'Algebra & Equations', 'Geometry & Circles', 'Data Interpretation'],
    },
    {
      name: 'Reasoning & Intelligence',
      slug: 'reasoning',
      desc: 'Verbal & Non-Verbal Logic, Analogies & Series',
      topicNames: ['Coding-Decoding', 'Blood Relations', 'Syllogism', 'Seating Arrangement', 'Non-Verbal Series'],
    },
    {
      name: 'English Comprehension',
      slug: 'english-comprehension',
      desc: 'Grammar, Error Spotting, Vocab & Reading Comprehension',
      topicNames: ['Grammar & Spotting Errors', 'Reading Comprehension', 'Cloze Test', 'Synonyms & Antonyms', 'Idioms & Phrases'],
    },
    {
      name: 'General Awareness',
      slug: 'general-awareness',
      desc: 'Indian Polity, History, Economy, Geography & Static GK',
      topicNames: ['Indian Polity & Constitution', 'Modern Indian History', 'Physical & Indian Geography', 'Basic Economics', 'Static GK & Honors'],
    },
  ];

  // SSC CGL Tier 2 Subjects
  const sscTier2Subjects = [
    {
      name: 'Mathematical Abilities',
      slug: 'quantitative-aptitude',
      desc: 'Tier 2 Advanced Arithmetic, Mensuration 3D, Statistics & Probability',
      topicNames: ['Advanced Commercial Math', 'Trigonometry & Heights', '3D Mensuration', 'Statistics & Probability', 'Number Systems'],
    },
    {
      name: 'Reasoning & General Intelligence',
      slug: 'reasoning',
      desc: 'Critical Reasoning, Complex Puzzles, Data Sufficiency & Statements',
      topicNames: ['Critical Reasoning', 'Complex Puzzles', 'Data Sufficiency', 'Course of Action', 'Cause and Effect'],
    },
    {
      name: 'English Language & Comprehension',
      slug: 'english-comprehension',
      desc: 'Advanced Reading Comprehension, Para Jumbles & Active/Passive Voice',
      topicNames: ['Advanced Editorial Passages', 'Sentence Reordering (Para Jumbles)', 'Active & Passive Voice', 'Direct & Indirect Speech', 'Vocabulary in Context'],
    },
    {
      name: 'General Awareness (Tier 2)',
      slug: 'general-awareness',
      desc: 'In-depth Indian Economy, Governance, Public Policy & Science',
      topicNames: ['Indian Financial System', 'Union Budget & Schemes', 'Constitutional Governance', 'Science & Technology', 'International Affairs'],
    },
    {
      name: 'Computer Knowledge Module',
      slug: 'computer-knowledge',
      desc: 'Computer Basics, MS Office, Networking & Cyber Security (Qualifying)',
      topicNames: ['Hardware & OS Basics', 'MS Word, Excel & PowerPoint', 'Networking Protocols', 'Cyber Security Threats', 'Cloud & Browsers'],
    },
  ];

  const isSscTarget = activeExamSlug.toLowerCase().includes('ssc');
  const displayedTierSubjects = isSscTarget
    ? (selectedTier === 'tier-1' ? sscTier1Subjects : sscTier2Subjects)
    : examSubjects.map((s) => ({
        name: s.name,
        slug: s.slug || s.name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
        desc: `High-yield chapter drills and practice sets for ${s.name}.`,
        topicNames: s.topicNames || [],
      }));

  const mocksToShow = displayMocks.length > 0 ? displayMocks.slice(0, 3) : mockTests.slice(0, 3);

  // Live Notification Data
  const liveNotice = dashboardData?.liveNotification || {
    hasNotification: displayLiveForms.length > 0,
    title: displayLiveForms[0]?.title || `${activeExamLabel} Examination Notice`,
    subtitle: displayLiveForms[0]?.vacancies
      ? `${typeof displayLiveForms[0].vacancies === 'number' ? displayLiveForms[0].vacancies.toLocaleString() : displayLiveForms[0].vacancies} Vacancies Announced • Last Date: ${formatIndianDate(displayLiveForms[0].application_last_date)}`
      : 'Active recruitment window with official portal links.',
    organization: displayLiveForms[0]?.organization,
    vacanciesText: displayLiveForms[0]?.vacancies ? `${displayLiveForms[0].vacancies} Vacancies` : undefined,
    notificationUrl: displayLiveForms[0]?.slug ? `/live-forms/${displayLiveForms[0].slug}` : '/live-forms',
    syllabusUrl: `/exams/${activeExamSlug}`,
  };

  // Recommended Drill
  const recDrill = dashboardData?.recommendedDrill;

  // Continue Practice
  const contPractice = dashboardData?.continuePractice;

  return (
    <div className="hidden md:block space-y-12 lg:space-y-16 pb-16">
      {/* 1. HERO / PERSONALIZED PREPARATION WORKSPACE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-12 gap-8 items-start">
          {/* Left 7 Cols: Greeting & Continue Preparation Card */}
          <div className="col-span-12 lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-brand-50 border border-brand-200/80 text-brand-700 text-xs font-bold uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-brand-600 animate-pulse" />
                  <span>Target Exam: {activeExamLabel}</span>
                </span>
                {onOpenExamSelector && (
                  <button
                    type="button"
                    onClick={onOpenExamSelector}
                    className="text-xs font-bold text-slate-500 hover:text-brand-600 transition-colors underline"
                  >
                    Switch
                  </button>
                )}
              </div>

              <h1 className="text-3xl lg:text-4xl font-black text-slate-900 tracking-tight leading-tight">
                {greeting}, {displayName}!
                <br />
                <span className="text-brand-600">Prepare Smarter for {activeExamLabel}</span>
              </h1>
              <p className="text-sm text-slate-500 max-w-lg leading-relaxed">
                Access authentic shift PYQs, All-India CBT mock tests, high-yield chapter drills, and live recruitment notifications in one focused workspace.
              </p>
            </div>

            {/* Prominent Continue Preparation Card */}
            {isLoading ? (
              <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-sm space-y-4 animate-pulse">
                <div className="flex items-center justify-between">
                  <div className="h-5 w-36 bg-slate-100 rounded-lg" />
                  <div className="h-4 w-28 bg-slate-100 rounded" />
                </div>
                <div className="space-y-2">
                  <div className="h-6 w-3/4 bg-slate-100 rounded-lg" />
                  <div className="h-4 w-1/2 bg-slate-100 rounded" />
                </div>
                <div className="h-2.5 w-full bg-slate-100 rounded-full" />
                <div className="pt-2 flex items-center gap-3">
                  <div className="h-11 w-40 bg-slate-100 rounded-xl" />
                  <div className="h-11 w-32 bg-slate-100 rounded-xl" />
                </div>
              </div>
            ) : contPractice ? (
              <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-sm space-y-4 relative overflow-hidden group hover:border-brand-300 transition-all">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-brand-700 bg-brand-50 border border-brand-200/60 px-3 py-1 rounded-lg">
                    Continue Where You Left Off
                  </span>
                  <span className="text-xs font-bold text-slate-400">
                    {contPractice.subjectName || activeExamLabel} • {contPractice.sectionName || 'Session'}
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-lg font-black text-slate-900">
                    {contPractice.title}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {contPractice.completedQuestions} of {contPractice.totalQuestions} questions completed
                    {contPractice.accuracy !== null ? ` • Accuracy: ${contPractice.accuracy}% in current session` : ''}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-brand-600 rounded-full transition-all duration-700"
                      style={{ width: `${contPractice.progressPercentage}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-400">
                    <span>{contPractice.progressPercentage}% Completed</span>
                    <span>{contPractice.remainingQuestions} Questions Remaining</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <Link
                    href={contPractice.resumeUrl}
                    className="px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white font-bold text-sm shadow-md shadow-brand-500/20 transition-all inline-flex items-center space-x-2"
                  >
                    <span>Continue Practice</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href={`/pyqs/practice?exam=${activeExamSlug}`}
                    className="px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition-all"
                  >
                    Change Chapter
                  </Link>
                </div>
              </div>
            ) : (
              /* Honest Empty State for Users with No In-Progress Sessions */
              <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-sm space-y-4 relative overflow-hidden group hover:border-brand-300 transition-all">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-3 py-1 rounded-lg">
                    Ready to Practice
                  </span>
                  <span className="text-xs font-bold text-slate-400">
                    {activeExamLabel} • Getting Started
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-lg font-black text-slate-900">
                    Start Your First Practice Session
                  </h3>
                  <p className="text-xs text-slate-500">
                    No active practice session in progress. Select a high-yield topic or solve authentic shift PYQs to begin tracking your performance.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-slate-200 rounded-full w-0" />
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-400">
                    <span>0% Completed</span>
                    <span>Select a topic to start</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <Link
                    href={`/pyqs/practice?exam=${activeExamSlug}`}
                    className="px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white font-bold text-sm shadow-md shadow-brand-500/20 transition-all inline-flex items-center space-x-2"
                  >
                    <span>Start Practice Drill</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/pyqs"
                    className="px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition-all"
                  >
                    Explore All PYQs
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Right 5 Cols: Performance Cockpit & Live Notification Widget */}
          <div className="col-span-12 lg:col-span-5 space-y-6">
            {/* Performance Cockpit */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 block">
                    Preparation Analytics
                  </span>
                  <h3 className="text-base font-black text-slate-900">
                    Your Performance Cockpit
                  </h3>
                </div>
                <Link
                  href="/dashboard"
                  className="text-xs font-bold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
                >
                  <span>Detailed Report</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>

              {isLoading ? (
                <div className="grid grid-cols-2 gap-3 animate-pulse">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 h-20" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {/* Card 1: Questions Solved */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-0.5">
                    <span className="text-[11px] font-bold text-slate-500 uppercase">Questions Solved</span>
                    <div className="flex items-baseline space-x-1.5">
                      <span className="text-xl font-black text-slate-900">
                        {dashboardData ? dashboardData.stats.questionsSolved.toLocaleString() : '0'}
                      </span>
                      {dashboardData && dashboardData.stats.questionsSolvedToday > 0 ? (
                        <span className="text-[10px] font-bold text-emerald-600">
                          +{dashboardData.stats.questionsSolvedToday} today
                        </span>
                      ) : dashboardData && dashboardData.stats.questionsSolved > 0 ? (
                        <span className="text-[10px] font-bold text-slate-400">0 today</span>
                      ) : (
                        <span className="text-[10px] font-bold text-indigo-600">Start now</span>
                      )}
                    </div>
                  </div>

                  {/* Card 2: Overall Accuracy */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-0.5">
                    <span className="text-[11px] font-bold text-slate-500 uppercase">Overall Accuracy</span>
                    <div className="flex items-baseline space-x-1.5">
                      <span className="text-xl font-black text-slate-900">
                        {dashboardData && dashboardData.stats.overallAccuracy !== null
                          ? `${dashboardData.stats.overallAccuracy}%`
                          : '—'}
                      </span>
                      <span className={`text-[11px] font-bold ${
                        dashboardData && dashboardData.stats.overallAccuracy !== null ? 'text-indigo-600' : 'text-slate-400'
                      }`}>
                        {dashboardData?.stats.accuracyBadge || 'No attempts'}
                      </span>
                    </div>
                  </div>

                  {/* Card 3: Mock Percentile */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-0.5">
                    <span className="text-[11px] font-bold text-slate-500 uppercase">Mock Percentile</span>
                    <div className="flex items-baseline space-x-1.5">
                      <span className="text-xl font-black text-slate-900">
                        {dashboardData && dashboardData.mockPercentile.percentile !== null
                          ? `${dashboardData.mockPercentile.percentile}%`
                          : '—'}
                      </span>
                      <span className={`text-[10px] font-bold truncate max-w-[85px] ${
                        dashboardData && dashboardData.mockPercentile.percentile !== null ? 'text-amber-600' : 'text-slate-400'
                      }`} title={dashboardData?.mockPercentile?.statusText}>
                        {dashboardData && dashboardData.mockPercentile.percentile !== null
                          ? dashboardData.mockPercentile.statusText
                          : 'No mock yet'}
                      </span>
                    </div>
                  </div>

                  {/* Card 4: Study Streak */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-0.5">
                    <span className="text-[11px] font-bold text-slate-500 uppercase">Study Streak</span>
                    <div className="flex items-baseline space-x-1.5">
                      <span className="text-xl font-black text-amber-600 flex items-center gap-1">
                        <Flame className={`w-5 h-5 ${streakCount > 0 ? 'fill-amber-500 text-amber-500' : 'text-slate-300'}`} />
                        <span>{streakCount}</span>
                      </span>
                      <span className="text-[11px] font-bold text-slate-400">
                        {streakCount === 1 ? 'Day' : 'Days'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Recommended Drill / Weak Topic Alert Chip */}
              {isLoading ? (
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 h-14 animate-pulse" />
              ) : recDrill ? (
                <div className="p-3 rounded-2xl bg-rose-50/70 border border-rose-200/60 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-[10px] font-black text-rose-700 uppercase tracking-wider block">
                      {recDrill.badgeText}
                    </span>
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {recDrill.topicName}
                      {recDrill.accuracy !== null ? ` (${recDrill.accuracy}% Accuracy)` : ''}
                    </p>
                  </div>
                  <Link
                    href={recDrill.drillUrl}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shrink-0 transition-colors shadow-2xs"
                  >
                    Drill 15 Qs
                  </Link>
                </div>
              ) : (
                <div className="p-3 rounded-2xl bg-brand-50/70 border border-brand-200/60 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-[10px] font-black text-brand-700 uppercase tracking-wider block">
                      Recommended Practice
                    </span>
                    <p className="text-xs font-bold text-slate-900 truncate">
                      High-Yield {activeExamLabel} Drills
                    </p>
                  </div>
                  <Link
                    href={`/pyqs/practice?exam=${activeExamSlug}`}
                    className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shrink-0 transition-colors shadow-2xs"
                  >
                    Start Drill
                  </Link>
                </div>
              )}
            </div>

            {/* Live Notification Card */}
            {isLoading ? (
              <div className="p-5 rounded-3xl bg-slate-900 text-white shadow-lg space-y-3 animate-pulse h-36" />
            ) : (
              <div className="p-5 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-950 text-white shadow-lg space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1.5">
                    {liveNotice.hasNotification && (
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                    )}
                    <span className="text-xs font-black uppercase tracking-wider text-rose-400">
                      Live Recruitment Update
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-400">
                    {liveNotice.organization || 'Official Release'}
                  </span>
                </div>

                <div>
                  <h4 className="text-base font-black text-white line-clamp-1">
                    {liveNotice.title}
                  </h4>
                  <p className="text-xs text-slate-300 mt-0.5 line-clamp-1">
                    {liveNotice.subtitle}
                  </p>
                </div>

                <div className="pt-1 flex items-center gap-3">
                  <Link
                    href={liveNotice.notificationUrl}
                    className="px-4 py-2 rounded-xl bg-white text-slate-950 hover:bg-slate-100 font-bold text-xs transition-colors"
                  >
                    View Notification
                  </Link>
                  <Link
                    href={liveNotice.syllabusUrl}
                    className="text-xs font-bold text-brand-300 hover:text-brand-200 transition-colors inline-flex items-center gap-1"
                  >
                    <span>Syllabus & Pattern</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. PRIMARY PREPARATION ACTIONS (4-COLUMN ACTION GRID) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <div className="flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 mb-1">
              <Target className="w-4 h-4 text-indigo-600" />
              <span>PRIMARY PREPARATION ACTIONS</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              What do you want to practice today?
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-400">Choose your study mode</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Practice MCQs */}
          <button
            type="button"
            onClick={() => openExamSelector('practice')}
            className="p-5 rounded-3xl bg-indigo-50/60 border border-indigo-100/90 hover:border-indigo-300 transition-all flex flex-col justify-between space-y-4 shadow-2xs group hover:shadow-md text-left cursor-pointer"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white border border-indigo-200/80 text-indigo-600 flex items-center justify-center shadow-xs">
                <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 bg-indigo-100/70 px-2 py-0.5 rounded-md">
                  Chapter & Topic
                </span>
                <h3 className="text-lg font-black text-slate-900 group-hover:text-indigo-900 transition-colors mt-1">
                  Practice MCQs
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed mt-1">
                  Topic-wise drills, difficulty-based practice, and high-yield question sets.
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-indigo-100/80 flex items-center justify-between text-xs font-bold text-indigo-700">
              <span>Start MCQs Drill</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Card 2: Shift PYQs */}
          <button
            type="button"
            onClick={() => openExamSelector('pyqs')}
            className="p-5 rounded-3xl bg-blue-50/60 border border-blue-100/90 hover:border-blue-300 transition-all flex flex-col justify-between space-y-4 shadow-2xs group hover:shadow-md text-left cursor-pointer"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-white border border-blue-200/80 text-blue-600 flex items-center justify-center shadow-xs">
                  <BookOpen className="w-6 h-6 stroke-[2.5]" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-blue-700 bg-blue-100/80 px-2 py-0.5 rounded-md">
                  100% Verified
                </span>
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded-md">
                  Authentic Papers
                </span>
                <h3 className="text-lg font-black text-slate-900 group-hover:text-blue-900 transition-colors mt-1">
                  Shift-wise PYQs
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed mt-1">
                  Real exam shifts cross-verified against official final answer keys with solutions.
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-blue-100/80 flex items-center justify-between text-xs font-bold text-blue-700">
              <span>Solve Authentic Shifts</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Card 3: CBT Mock Tests */}
          <button
            type="button"
            onClick={() => openExamSelector('mocks')}
            className="p-5 rounded-3xl bg-amber-50/70 border border-amber-100/90 hover:border-amber-300 transition-all flex flex-col justify-between space-y-4 shadow-2xs group hover:shadow-md text-left cursor-pointer"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-white border border-amber-200/80 text-amber-600 flex items-center justify-center shadow-xs">
                  <Clock className="w-6 h-6 stroke-[2.5]" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-950 bg-amber-500 px-2 py-0.5 rounded-md">
                  All-India CBT
                </span>
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-md">
                  Real Exam Simulation
                </span>
                <h3 className="text-lg font-black text-slate-900 group-hover:text-amber-900 transition-colors mt-1">
                  CBT Mock Tests
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed mt-1">
                  Official timers, negative marking, question palettes, and All-India ranks.
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-amber-100/80 flex items-center justify-between text-xs font-bold text-amber-800">
              <span>Attempt Full Mock</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Card 4: Download PYQ PDFs */}
          <button
            type="button"
            onClick={() => openExamSelector('pdf')}
            className="p-5 rounded-3xl bg-cyan-50/60 border border-cyan-100/90 hover:border-cyan-300 transition-all flex flex-col justify-between space-y-4 shadow-2xs group hover:shadow-md text-left cursor-pointer"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-white border border-cyan-200/80 text-cyan-600 flex items-center justify-center shadow-xs">
                  <Download className="w-6 h-6 stroke-[2.5]" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-cyan-800 bg-cyan-100/80 px-2 py-0.5 rounded-md">
                  Demo PDF
                </span>
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-cyan-800 bg-cyan-100/70 px-2 py-0.5 rounded-md">
                  Offline Study
                </span>
                <h3 className="text-lg font-black text-slate-900 group-hover:text-cyan-900 transition-colors mt-1">
                  Download PYQ PDFs
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed mt-1">
                  Clean, print-friendly PDF of verified shift questions and official answer keys.
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-cyan-100/80 flex items-center justify-between text-xs font-bold text-cyan-800">
              <span>Download Demo PDF</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>
        </div>
      </section>

      {/* 3. LEARN, REVISE & STAY UPDATED */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <div className="flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1">
              <BookMarked className="w-4 h-4 text-emerald-600" />
              <span>CONCEPT MASTERY & UPDATES</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Learn, Revise & Stay Updated
            </h2>
          </div>
          <Link href="/study-material" className="text-xs font-bold text-emerald-700 hover:underline">
            Explore Study Library →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/study-material"
            className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-emerald-300 transition-all flex items-center space-x-4 shadow-2xs group"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-2xs">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 group-hover:text-emerald-700 transition-colors">Study Material</h4>
              <p className="text-xs text-slate-400">Comprehensive syllabus notes</p>
            </div>
          </Link>

          <Link
            href="/revision"
            className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-teal-300 transition-all flex items-center space-x-4 shadow-2xs group"
          >
            <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-2xs">
              <BookMarked className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 group-hover:text-teal-700 transition-colors">Revision Notes</h4>
              <p className="text-xs text-slate-400">Formulas & quick one-liners</p>
            </div>
          </Link>

          <Link
            href="/current-affairs"
            className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-sky-300 transition-all flex items-center space-x-4 shadow-2xs group"
          >
            <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-2xs">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 group-hover:text-sky-700 transition-colors">Daily Current Affairs</h4>
              <p className="text-xs text-slate-400">National, economy & schemes</p>
            </div>
          </Link>

          <Link
            href="/current-affairs/quiz"
            className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-violet-300 transition-all flex items-center space-x-4 shadow-2xs group"
          >
            <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-600 border border-violet-100 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-2xs">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 group-hover:text-violet-700 transition-colors">Daily Speed Quiz</h4>
              <p className="text-xs text-slate-400">10-min daily test capsule</p>
            </div>
          </Link>
        </div>
      </section>

      {/* 4. EXAM CENTER & LIVE APPLICATION FORMS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <div className="flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-rose-700 mb-1">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              <span>OFFICIAL EXAM NOTIFICATIONS</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Exam Center & Live Application Forms
            </h2>
          </div>
          <Link href="/live-forms" className="text-xs font-bold text-rose-700 hover:underline">
            View All Active Forms ({displayLiveForms.length}) →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {displayLiveForms.slice(0, 3).map((form) => {
            const deadline = calculateFormDeadline(form.application_start_date, form.application_last_date);
            return (
              <div
                key={form.id}
                className="p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-rose-300 transition-all flex flex-col justify-between space-y-4 shadow-2xs"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg truncate max-w-[55%]">
                      {form.organization}
                    </span>
                    <span className={`text-[11px] font-extrabold px-2.5 py-1 rounded-lg border ${deadline.badgeStyle.bg} ${deadline.badgeStyle.text} ${deadline.badgeStyle.border}`}>
                      {deadline.timeRemainingText}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 line-clamp-2">
                    {form.title}
                  </h3>

                  <div className="flex items-center gap-4 text-xs text-slate-500 font-medium">
                    {form.vacancies && (
                      <span className="flex items-center gap-1 font-semibold text-slate-700">
                        <Users className="w-3.5 h-3.5 text-rose-600" />
                        <span>{typeof form.vacancies === 'number' ? form.vacancies.toLocaleString() : form.vacancies} Posts</span>
                      </span>
                    )}
                    <span>📅 Last Date: {formatIndianDate(form.application_last_date)}</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-2 border-t border-slate-100">
                  <Link
                    href={`/live-forms/${form.slug}`}
                    className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs text-center transition-colors"
                  >
                    View Details
                  </Link>
                  {form.official_application_url && (
                    <a
                      href={form.official_application_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/60 transition-colors"
                      title="Apply on Official Portal"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. LIVE RESULT UPDATE */}
      <LiveResultUpdate />

      {/* 6. PREVIOUS YEAR QUESTIONS (PYQs) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <div className="flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
              <BookOpen className="w-3.5 h-3.5" />
              <span>AUTHENTIC SHIFT PAPERS</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              {isPersonalizedMode ? `${activeExamLabel} Previous Year Questions` : 'Previous Year Questions'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Practice verified shift questions with official answer keys and step-by-step solutions.
            </p>
          </div>
          <Link
            href={isPersonalizedMode ? `/pyqs/practice?exam=${activeExamSlug}` : '/pyqs'}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center space-x-1"
          >
            <span>View All PYQs</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {displayPYQs.map((q) => (
            <div
              key={q.id}
              className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-blue-300 transition-all flex flex-col justify-between space-y-3 shadow-2xs"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-md">
                    {(q.exam?.name || exams.find((e) => e.id === q.exam_id)?.name || 'Competitive Exam')} • {q.subject?.name || 'PYQ'}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    {q.year ? `${q.year} ${q.shift || ''}` : 'Official PYQ'}
                  </span>
                </div>

                <div className="text-xs font-bold text-slate-900 line-clamp-3">
                  <MathRenderer text={q.question_text} />
                </div>

                {q.topic?.name && (
                  <span className="text-[10px] text-slate-500 font-medium block">
                    Topic: {q.topic.name}
                  </span>
                )}
              </div>

              <Link
                href={`/pyqs/practice?qid=${q.id}`}
                className="w-full py-2 rounded-xl bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-800 font-bold text-xs text-center transition-all flex items-center justify-center space-x-1"
              >
                <span>Solve Question</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* 7. ALL-INDIA LIVE MOCK TESTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <div className="flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-amber-600 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>FULL-LENGTH SIMULATIONS</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              {isPersonalizedMode ? `${activeExamLabel} Live Mock Tests` : 'All-India Live Mock Tests'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              CBT testing environment with official negative marking and All-India percentiles.
            </p>
          </div>
          <Link
            href="/mock-tests"
            className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center space-x-1"
          >
            <span>Explore All Mocks</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mocksToShow.map((test) => (
            <div
              key={test.id}
              className="p-6 rounded-2xl bg-white border border-slate-200 hover:border-amber-300 transition-all flex flex-col justify-between space-y-4 shadow-2xs"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg">
                    {test.exam?.name || (isPersonalizedMode ? activeExamLabel : 'All-India CBT Mock')}
                  </span>
                  <span className="text-xs font-bold text-slate-400">{test.duration_minutes} Mins</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 line-clamp-2">{test.title}</h3>
                <p className="text-xs text-slate-500 line-clamp-2">
                  {test.description || `Official CBT test series with ${test.total_marks || 200} marks and detailed analytics.`}
                </p>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-100 text-xs text-slate-500">
                <span>🎯 {test.total_marks || 200} Total Marks</span>
                <span className="font-bold text-emerald-600">CBT Active</span>
              </div>

              <Link
                href={`/mock-tests/${test.id}`}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs text-center transition-all flex items-center justify-center space-x-1 shadow-2xs"
              >
                <span>Take Mock Test</span>
                <Play className="w-3.5 h-3.5 fill-slate-950" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* 8. SUBJECT & TOPIC PRACTICE DRILLS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 mb-1">
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              <span>GRANULAR MASTERY</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              {activeExamLabel} Subject & Topic Practice Drills
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select examination section to practice specific high-yield syllabus topics and chapter drills.
            </p>
          </div>

          {/* Interactive Tier Selector for SSC, or general badge */}
          {isSscTarget ? (
            <div className="flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80 shadow-2xs shrink-0">
              <button
                type="button"
                onClick={() => setSelectedTier('tier-1')}
                className={`px-4 py-1.5 rounded-lg text-xs font-extrabold transition-all ${
                  selectedTier === 'tier-1'
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Tier 1 (Prelims)
              </button>
              <button
                type="button"
                onClick={() => setSelectedTier('tier-2')}
                className={`px-4 py-1.5 rounded-lg text-xs font-extrabold transition-all ${
                  selectedTier === 'tier-2'
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Tier 2 (Mains)
              </button>
            </div>
          ) : (
            <div className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200/80">
              {activeExamLabel} Syllabus Topics
            </div>
          )}
        </div>

        {/* Dynamic Subjects Grid based on Selected Tier or Target Exam */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {displayedTierSubjects.map((subj, idx) => {
            const theme = getSubjectDrillTheme(subj.slug, subj.name, idx);
            const drillLabel = subj.name.toLowerCase().includes('computer')
              ? 'Drill Computer'
              : `Drill ${subj.name.split(' ')[0]}`;

            return (
              <div
                key={`${subj.slug}-${idx}`}
                className={`p-6 rounded-2xl bg-white border border-slate-200/90 ${theme.cardBorderHover} transition-all duration-200 flex flex-col justify-between space-y-4 shadow-2xs group/card`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className={`w-10 h-10 rounded-xl ${theme.numberBadge} flex items-center justify-center font-black text-sm transition-transform duration-200 group-hover/card:scale-105`}>
                      {String(idx + 1).padStart(2, '0')}
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${theme.countBadge}`}>
                      {subj.topicNames?.length ? `${subj.topicNames.length} Core Topics` : 'High-Yield Drill'}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900 group-hover/card:text-slate-950 transition-colors">
                      {subj.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 leading-tight line-clamp-2 mt-1">
                      {subj.desc}
                    </p>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Core Topics:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {subj.topicNames.slice(0, 3).map((t, tIdx) => (
                        <Link
                          key={`${t}-${tIdx}`}
                          href={`/pyqs/practice?exam=${activeExamSlug}&topic=${encodeURIComponent(t)}`}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-all duration-150 ${theme.getTopicTagClass(tIdx)}`}
                          title={`Practice ${t}`}
                        >
                          {t}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>

                <Link
                  href={isPersonalizedMode ? `/pyqs/practice?exam=${activeExamSlug}&subject=${subj.slug || ''}` : `/pyqs/practice?subject=${subj.slug || ''}`}
                  className={`w-full py-2.5 rounded-xl ${theme.button} font-bold text-xs text-center transition-all duration-200 flex items-center justify-center space-x-1.5 group`}
                >
                  <span>{drillLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* 9. CURRENT AFFAIRS */}
      <section className="bg-sky-50/40 border-y border-sky-100/60 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <div className="flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-sky-700 mb-1">
                <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                <span>DAILY CURRENT AFFAIRS</span>
              </div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                Daily Exam-Relevant News & Speed Quiz
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Curated national news, government schemes, and financial updates with step-by-step analysis.
              </p>
            </div>
            <Link
              href="/current-affairs"
              className="text-xs font-bold text-sky-700 hover:text-sky-800 flex items-center space-x-1"
            >
              <span>View All Current Affairs</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {displayCurrentAffairs.slice(0, 3).map((ca, idx) => {
              const isFeatured = idx === 0;
              return (
                <div
                  key={ca.id}
                  className={`p-6 rounded-2xl bg-white border transition-all flex flex-col justify-between space-y-4 shadow-2xs ${
                    isFeatured ? 'border-sky-300 ring-1 ring-sky-200' : 'border-slate-200/90 hover:border-sky-300'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded">
                        {ca.category || 'National News'}
                      </span>
                      <span>{formatIndianDate(ca.published_date)}</span>
                    </div>

                    {isFeatured && (
                      <span className="inline-block text-[9px] font-black uppercase tracking-wider text-sky-700 bg-sky-100/70 px-2 py-0.5 rounded">
                        Featured Today
                      </span>
                    )}

                    <h3 className="text-base font-bold text-slate-900 line-clamp-2">
                      {ca.title}
                    </h3>

                    <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">
                      {ca.summary || ca.content}
                    </p>
                  </div>

                  <Link
                    href={`/current-affairs/${ca.slug}`}
                    className="pt-2 text-xs text-sky-700 font-bold hover:underline inline-flex items-center space-x-1 border-t border-slate-100"
                  >
                    <span>Read Full Analysis</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Target Exam Selection Modal */}
      <ExamSelectionModal
        isOpen={isExamModalOpen}
        onClose={() => setIsExamModalOpen(false)}
        intent={modalIntent}
        exams={exams}
      />
    </div>
  );
};

export default DesktopPreparationDashboard;
