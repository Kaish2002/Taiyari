'use client';

import React from 'react';
import Link from 'next/link';
import {
  Clock,
  Sparkles,
  BookOpen,
  ArrowRight,
  Flame,
  ChevronRight,
  ChevronDown,
  FileCheck,
  Calendar,
  Award,
  Download,
  BookMarked,
  GraduationCap,
  Bookmark,
  Zap,
  Target,
  CheckCircle2,
} from 'lucide-react';
import { UserProfile, LiveForm, CurrentAffairsItem, UserDashboardSummary, Exam } from '@/lib/types';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';
import { LastDateReminder } from '@/components/live-forms/LastDateReminder';
import { LiveResultUpdate } from '@/components/home/LiveResultUpdate';
import { ExamSelectionModal, ExamActionIntent } from '@/components/exam/ExamSelectionModal';
import { sanitizeExamDisplayName, isUuid, resolveCanonicalTargetExam } from '@/lib/utils/personalization';

interface MobilePreparationLauncherProps {
  profile: UserProfile | null;
  targetExamName?: string;
  targetExamSlug?: string;
  isPersonalizedMode: boolean;
  hasTargetExam: boolean;
  onOpenExamSelector?: () => void;
  mockTestCount?: number;
  liveForms?: LiveForm[];
  currentAffairs?: CurrentAffairsItem[];
  dashboardData?: UserDashboardSummary | null;
  isLoading?: boolean;
  exams?: Exam[];
}

export const MobilePreparationLauncher: React.FC<MobilePreparationLauncherProps> = ({
  profile,
  targetExamName = 'SSC CGL',
  targetExamSlug = 'ssc-cgl',
  isPersonalizedMode,
  hasTargetExam,
  onOpenExamSelector,
  mockTestCount = 12,
  liveForms = [],
  currentAffairs = [],
  dashboardData,
  isLoading = false,
  exams = [],
}) => {
  const [isExamModalOpen, setIsExamModalOpen] = React.useState(false);
  const [modalIntent, setModalIntent] = React.useState<ExamActionIntent>('practice');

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

  // Sourced or featured current affairs article
  const featuredArticle = currentAffairs && currentAffairs.length > 0 ? currentAffairs[0] : null;
  const contPractice = dashboardData?.continuePractice;

  return (
    <div className="space-y-6 pb-6 md:hidden">
      {/* 1. HERO / PERSONALIZED PREPARATION SECTION (COMPACT MOBILE HERO) */}
      <section className="space-y-3.5 pt-1">
        {/* Top Control Bar: Target Exam Selector + Streak + Profile */}
        <div className="flex items-center justify-between gap-2">
          {/* Target Exam Switcher Button */}
          <button
            type="button"
            onClick={onOpenExamSelector}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200/90 text-slate-800 text-xs font-extrabold shadow-2xs transition-all active:scale-98"
          >
            <span className="w-2 h-2 rounded-full bg-brand-600 shrink-0" />
            <span className="truncate max-w-[150px] font-bold">{activeExamLabel}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          </button>

          {/* Right Meta: Streak & Profile */}
          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-xs font-bold shadow-2xs">
              <Flame className={`w-3.5 h-3.5 ${streakCount > 0 ? 'text-amber-500 fill-amber-500' : 'text-slate-300'}`} />
              <span>{streakCount} {streakCount === 1 ? 'Day' : 'Days'}</span>
            </div>

            <Link
              href="/dashboard"
              className="w-8 h-8 rounded-full bg-brand-50 border border-brand-200/80 text-brand-700 flex items-center justify-center font-bold text-xs shadow-2xs"
              aria-label="User Profile"
            >
              {displayName.charAt(0).toUpperCase()}
            </Link>
          </div>
        </div>

        {/* Personalized Headline */}
        <div className="space-y-0.5 pt-0.5">
          <h1 className="text-xl font-black text-slate-900 tracking-tight leading-snug">
            {greeting}, {displayName}! 👋
          </h1>
          <p className="text-xs font-bold text-brand-700">
            Prepare Smarter for {activeExamLabel}
          </p>
        </div>

        {/* Continue Where You Left Off Card */}
        {isLoading ? (
          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-3 animate-pulse">
            <div className="h-4 w-32 bg-slate-100 rounded" />
            <div className="h-5 w-3/4 bg-slate-100 rounded" />
            <div className="h-2 w-full bg-slate-100 rounded-full" />
            <div className="h-10 w-full bg-slate-100 rounded-xl" />
          </div>
        ) : contPractice ? (
          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-3 relative overflow-hidden">
            <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-brand-600" />

            <div className="pl-1 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md border border-brand-200/60">
                  Continue Where You Left Off
                </span>
                <span className="text-[10px] font-semibold text-slate-400">
                  {contPractice.subjectName || activeExamLabel}
                </span>
              </div>

              <div>
                <h2 className="text-sm font-black text-slate-900 leading-tight">
                  {contPractice.title}
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {contPractice.completedQuestions} of {contPractice.totalQuestions} questions completed
                  {contPractice.accuracy !== null ? ` • ${contPractice.accuracy}% accuracy` : ''}
                </p>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1 pt-0.5">
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-brand-600 rounded-full transition-all duration-500"
                    style={{ width: `${contPractice.progressPercentage}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                  <span>{contPractice.progressPercentage}% Complete</span>
                  <span>{contPractice.remainingQuestions} Questions Remaining</span>
                </div>
              </div>
            </div>

            <Link
              href={contPractice.resumeUrl}
              className="w-full min-h-[42px] rounded-xl bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white font-bold text-xs text-center transition-all flex items-center justify-center space-x-1.5 shadow-md shadow-brand-500/15"
            >
              <span>Continue Practice</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          /* Honest Empty State */
          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-3 relative overflow-hidden">
            <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-emerald-600" />

            <div className="pl-1 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
                  Ready to Practice
                </span>
                <span className="text-[10px] font-semibold text-slate-400">
                  {activeExamLabel}
                </span>
              </div>

              <div>
                <h2 className="text-sm font-black text-slate-900 leading-tight">
                  Start Your First Practice Session
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Choose a chapter or solve shift questions to begin tracking your accuracy.
                </p>
              </div>

              <div className="space-y-1 pt-0.5">
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full bg-slate-200 rounded-full w-0" />
                </div>
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                  <span>0% Complete</span>
                  <span>Tap below to start</span>
                </div>
              </div>
            </div>

            <Link
              href={`/pyqs/practice?exam=${activeExamSlug}`}
              className="w-full min-h-[42px] rounded-xl bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white font-bold text-xs text-center transition-all flex items-center justify-center space-x-1.5 shadow-md shadow-brand-500/15"
            >
              <span>Start Practice Drill</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* Preparation / Performance Snapshot (Compact Cockpit) */}
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Preparation Readiness
            </span>
            <Link
              href="/dashboard"
              className="text-[11px] font-bold text-brand-600 hover:text-brand-700 inline-flex items-center gap-0.5"
            >
              <span>Full Analytics</span>
              <ChevronRight className="w-3 h-3" />
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-4 gap-2 text-center animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="p-2 rounded-xl bg-slate-50 border border-slate-100 h-14" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[9px] font-bold text-slate-500 uppercase block">Solved</span>
                <span className="text-sm font-black text-slate-900 block mt-0.5">
                  {dashboardData ? dashboardData.stats.questionsSolved.toLocaleString() : '0'}
                </span>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[9px] font-bold text-slate-500 uppercase block">Accuracy</span>
                <span className="text-sm font-black text-slate-900 block mt-0.5">
                  {dashboardData && dashboardData.stats.overallAccuracy !== null
                    ? `${dashboardData.stats.overallAccuracy}%`
                    : '—'}
                </span>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[9px] font-bold text-slate-500 uppercase block">Percentile</span>
                <span className="text-sm font-black text-amber-600 block mt-0.5">
                  {dashboardData && dashboardData.mockPercentile.percentile !== null
                    ? `${dashboardData.mockPercentile.percentile}%`
                    : '—'}
                </span>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[9px] font-bold text-slate-500 uppercase block">Streak</span>
                <span className="text-sm font-black text-amber-600 block mt-0.5 flex items-center justify-center gap-0.5">
                  <Flame className={`w-3 h-3 ${streakCount > 0 ? 'fill-amber-500 text-amber-500' : 'text-slate-300'}`} />
                  <span>{streakCount}d</span>
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. PRIMARY PRACTICE */}
      <section className="-mx-4 px-4 py-5 bg-indigo-50/30 border-y border-indigo-100/60 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-1.5 text-indigo-800 text-[11px] font-black uppercase tracking-wider">
            <Target className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span>PRIMARY PRACTICE</span>
          </div>
          <span className="text-[10px] font-semibold text-slate-400">Choose your drill</span>
        </div>

        {/* 2x2 Clean Action Grid */}
        <div className="grid grid-cols-2 gap-3.5">
          {/* Card 1: Practice MCQs */}
          <button
            type="button"
            onClick={() => openExamSelector('practice')}
            className="p-4 rounded-2xl bg-white border border-indigo-200/70 hover:border-indigo-400 transition-all flex flex-col justify-between min-h-[136px] shadow-2xs group active:scale-98 text-left cursor-pointer"
          >
            <div className="space-y-2">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shadow-xs">
                <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 group-hover:text-indigo-900 transition-colors">
                  Practice MCQs
                </h3>
                <p className="text-[11px] text-slate-500 font-medium leading-tight mt-0.5">
                  Subject & topic-wise drills
                </p>
              </div>
            </div>
            <div className="pt-2 flex items-center justify-between text-[11px] font-bold text-indigo-600">
              <span>Start Drill</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          {/* Card 2: Practice PYQs */}
          <button
            type="button"
            onClick={() => openExamSelector('pyqs')}
            className="p-4 rounded-2xl bg-white border border-blue-200/70 hover:border-blue-400 transition-all flex flex-col justify-between min-h-[136px] shadow-2xs group active:scale-98 text-left cursor-pointer"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shadow-xs">
                  <BookOpen className="w-5 h-5 stroke-[2.5]" />
                </div>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-blue-100 text-blue-800 uppercase">
                  Verified
                </span>
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 group-hover:text-blue-900 transition-colors">
                  Practice PYQs
                </h3>
                <p className="text-[11px] text-slate-500 font-medium leading-tight mt-0.5">
                  Authentic shift papers
                </p>
              </div>
            </div>
            <div className="pt-2 flex items-center justify-between text-[11px] font-bold text-blue-600">
              <span>Shift Drills</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          {/* Card 3: Mock Tests */}
          <button
            type="button"
            onClick={() => openExamSelector('mocks')}
            className="p-4 rounded-2xl bg-white border border-amber-200/70 hover:border-amber-400 transition-all flex flex-col justify-between min-h-[136px] shadow-2xs group active:scale-98 text-left cursor-pointer"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center shadow-xs">
                  <Clock className="w-5 h-5 stroke-[2.5]" />
                </div>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-amber-500 text-slate-950 uppercase">
                  CBT
                </span>
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 group-hover:text-amber-900 transition-colors">
                  Mock Tests
                </h3>
                <p className="text-[11px] text-slate-500 font-medium leading-tight mt-0.5">
                  Full CBT simulations
                </p>
              </div>
            </div>
            <div className="pt-2 flex items-center justify-between text-[11px] font-bold text-amber-700">
              <span>All-India Series</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          {/* Card 4: PYQ Papers Library */}
          <button
            type="button"
            onClick={() => openExamSelector('pdf')}
            className="p-4 rounded-2xl bg-white border border-cyan-200/70 hover:border-cyan-400 transition-all flex flex-col justify-between min-h-[136px] shadow-2xs group active:scale-98 text-left cursor-pointer"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-cyan-50 border border-cyan-100 text-cyan-600 flex items-center justify-center shadow-xs">
                  <Download className="w-5 h-5 stroke-[2.5]" />
                </div>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-cyan-100 text-cyan-800 uppercase">
                  Shifts
                </span>
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 group-hover:text-cyan-900 transition-colors">
                  PYQ Papers
                </h3>
                <p className="text-[11px] text-slate-500 font-medium leading-tight mt-0.5">
                  Verified shift question bank
                </p>
              </div>
            </div>
            <div className="pt-2 flex items-center justify-between text-[11px] font-bold text-cyan-800">
              <span>Download Shifts</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>
        </div>
      </section>

      {/* 3. LEARN & REVISE */}
      <section className="-mx-4 px-4 py-5 bg-emerald-50/30 border-y border-emerald-100/60 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-1.5 text-emerald-800 text-[11px] font-black uppercase tracking-wider">
            <BookMarked className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>LEARN & REVISE</span>
          </div>
          <Link href="/study-material" className="text-[11px] font-bold text-emerald-700 hover:underline">
            View Library →
          </Link>
        </div>

        <div className="grid grid-cols-4 gap-2.5">
          <Link
            href="/study-material"
            className="p-3 rounded-2xl bg-white border border-emerald-200/70 hover:border-emerald-400 text-center flex flex-col items-center justify-center space-y-1.5 shadow-2xs active:scale-95 transition-all"
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-2xs">
              <BookOpen className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-slate-900 leading-tight">Study Material</span>
          </Link>

          <Link
            href="/revision"
            className="p-3 rounded-2xl bg-white border border-teal-200/70 hover:border-teal-400 text-center flex flex-col items-center justify-center space-y-1.5 shadow-2xs active:scale-95 transition-all"
          >
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shadow-2xs">
              <Bookmark className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-slate-900 leading-tight">Revision Notes</span>
          </Link>

          <Link
            href="/current-affairs"
            className="p-3 rounded-2xl bg-white border border-sky-200/70 hover:border-sky-400 text-center flex flex-col items-center justify-center space-y-1.5 shadow-2xs active:scale-95 transition-all"
          >
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shadow-2xs">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-slate-900 leading-tight">Current Affairs</span>
          </Link>

          <Link
            href="/current-affairs/quiz"
            className="p-3 rounded-2xl bg-white border border-violet-200/70 hover:border-violet-400 text-center flex flex-col items-center justify-center space-y-1.5 shadow-2xs active:scale-95 transition-all"
          >
            <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shadow-2xs">
              <Zap className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-slate-900 leading-tight">Daily Quiz</span>
          </Link>
        </div>
      </section>

      {/* 4. EXAM CENTER */}
      <section className="-mx-4 px-4 py-5 bg-slate-50/70 border-y border-slate-200/70 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-1.5 text-slate-800 text-[11px] font-black uppercase tracking-wider">
            <GraduationCap className="w-4 h-4 text-slate-700 shrink-0" />
            <span>EXAM CENTER</span>
          </div>
          <Link href="/live-forms" className="text-[11px] font-bold text-rose-600 hover:underline flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
            <span>Live Alerts</span>
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Link
            href={`/exams/${activeExamSlug}`}
            className="p-3.5 rounded-2xl bg-white border border-slate-200/90 hover:border-slate-300 flex items-center space-x-3 shadow-2xs active:scale-98 transition-all"
          >
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-bold text-slate-900 leading-tight">Exam Hub</h4>
              <p className="text-[10px] text-slate-500 leading-tight mt-0.5">Pattern & Syllabus</p>
            </div>
          </Link>

          <Link
            href="/live-forms"
            className="p-3.5 rounded-2xl bg-white border border-rose-100 hover:border-rose-300 flex items-center space-x-3 shadow-2xs active:scale-98 transition-all"
          >
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <FileCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-bold text-slate-900 leading-tight">Live Forms</h4>
              <p className="text-[10px] text-rose-600 font-semibold leading-tight mt-0.5">Active Deadlines</p>
            </div>
          </Link>

          <Link
            href="/exams"
            className="p-3.5 rounded-2xl bg-white border border-slate-200/90 hover:border-slate-300 flex items-center space-x-3 shadow-2xs active:scale-98 transition-all"
          >
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-bold text-slate-900 leading-tight">Exam Calendar</h4>
              <p className="text-[10px] text-slate-500 leading-tight mt-0.5">Official Dates</p>
            </div>
          </Link>

          <Link
            href="/results"
            className="p-3.5 rounded-2xl bg-white border border-slate-200/90 hover:border-slate-300 flex items-center space-x-3 shadow-2xs active:scale-98 transition-all"
          >
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-bold text-slate-900 leading-tight">Results & Keys</h4>
              <p className="text-[10px] text-slate-500 leading-tight mt-0.5">Cut-off Marks</p>
            </div>
          </Link>
        </div>

        {/* Dynamic Last Date Reminder Card on Mobile */}
        {liveForms.length > 0 && (
          <div className="pt-2">
            <LastDateReminder
              initialForms={liveForms}
              limit={3}
              variant="sidebar"
              title="Last Date Reminder"
              subtitle="Applications closing soon"
            />
          </div>
        )}
      </section>

      {/* 5. LIVE RESULT UPDATE */}
      <section className="pt-1">
        <LiveResultUpdate compact={true} />
      </section>

      {/* 6. CURRENT AFFAIRS (only when there is a real article) */}
      {featuredArticle && (
      <section className="-mx-4 px-4 py-5 bg-sky-50/40 border-y border-sky-100/60 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-1.5 text-sky-800 text-[11px] font-black uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>DAILY CURRENT AFFAIRS</span>
          </div>
          <Link href="/current-affairs" className="text-[11px] font-bold text-sky-700 hover:underline">
            View All →
          </Link>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-sky-200/80 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400">
            <span className="font-bold text-sky-800 bg-sky-50 border border-sky-200/60 px-2 py-0.5 rounded">
              {featuredArticle?.category || 'National & Economy'}
            </span>
            <span>
              {featuredArticle?.published_date ? formatIndianDate(featuredArticle.published_date) : 'Today'}
            </span>
          </div>

          <h3 className="text-sm font-black text-slate-900 leading-snug">
            {featuredArticle?.title || 'Daily National, Economy & Key Government Schemes Analysis'}
          </h3>

          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
            {featuredArticle?.summary || `Exam-oriented summary of today's major national announcements, RBI guidelines, and international bilateral treaties curated for ${activeExamLabel}.`}
          </p>

          <div className="pt-1 flex items-center justify-between border-t border-slate-100">
            <Link
              href={featuredArticle?.slug ? `/current-affairs/${featuredArticle.slug}` : '/current-affairs'}
              className="text-xs font-bold text-sky-700 hover:text-sky-800 inline-flex items-center space-x-1"
            >
              <span>Read Full Analysis</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/current-affairs/quiz"
              className="text-[11px] font-semibold text-slate-400 hover:text-slate-600"
            >
              Daily Quiz →
            </Link>
          </div>
        </div>
      </section>
      )}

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

export default MobilePreparationLauncher;
