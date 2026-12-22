'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowLeftRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Flame,
  LineChart,
  Newspaper,
  PlayCircle,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { UserProfile, Exam, LiveForm, MockTest, Question, CurrentAffairsItem, UserDashboardSummary } from '@/lib/types';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { ExamSelectionModal, ExamActionIntent } from '@/components/exam/ExamSelectionModal';
import { sanitizeExamDisplayName, isUuid, resolveCanonicalTargetExam, shortExamName } from '@/lib/utils/personalization';
import { MemberSpotlight } from '@/components/home/member/MemberSpotlight';
import { MemberCurrentAffairs } from '@/components/home/member/MemberCurrentAffairs';
import { SarkariUpdates } from '@/components/home/guest/SarkariUpdates';
import { SubjectPractice } from '@/components/home/guest/SubjectPractice';
import { useRevealOnScroll } from '@/components/home/guest/useRevealOnScroll';
import { DEFAULT_SOCIAL_CHANNELS } from '@/lib/config/socialChannels';

type ExamSubject = { id?: string; name: string; slug?: string; topicNames: string[] };

export interface MemberHomeProps {
  profile: UserProfile | null;
  exams: Exam[];
  hasTargetExam: boolean;
  targetExamName: string;
  targetExamSlug: string;
  isPersonalizedMode: boolean;
  onOpenExamSelector: () => void;
  dashboardData: UserDashboardSummary | null;
  isLoading: boolean;
  displayPYQs: Question[];
  displayMocks: MockTest[];
  examSubjects: ExamSubject[];
  displayCurrentAffairs: CurrentAffairsItem[];
  displayLiveForms: LiveForm[];
  /** Total published mock tests for the target exam. */
  targetMockCount: number;
  /** Rendered directly under the hero (the live notification strip overlaps its bottom edge). */
  notificationSlot?: React.ReactNode;
}

const greetingForNow = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

function SectionHeading({ eyebrow, title, description, action, id }: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  id?: string;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold text-brand-600">{eyebrow}</p>
        <h2 id={id} className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          {title}
        </h2>
        {description && <p className="mt-1 text-sm sm:text-base text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

function StatTile({ icon: Icon, label, value, hint, tone }: {
  icon: React.ElementType;
  label: string;
  value: string;
  hint: string;
  tone: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        <Icon className={`h-4 w-4 ${tone}`} aria-hidden="true" />
        {label}
      </div>
      <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">{value}</p>
      <p className="mt-0.5 text-xs text-slate-500 truncate" title={hint}>{hint}</p>
    </div>
  );
}

export function MemberHome({
  profile,
  exams,
  hasTargetExam,
  targetExamName,
  targetExamSlug,
  isPersonalizedMode,
  onOpenExamSelector,
  dashboardData,
  isLoading,
  displayPYQs,
  displayMocks,
  examSubjects,
  displayCurrentAffairs,
  displayLiveForms,
  targetMockCount,
  notificationSlot,
}: MemberHomeProps) {
  const [modalIntent, setModalIntent] = useState<ExamActionIntent>('practice');
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);

  useRevealOnScroll([displayPYQs.length, displayMocks.length, examSubjects.length, displayLiveForms.length, isLoading]);

  // ---- Identity & target exam ----
  const firstName = (dashboardData?.user.displayName || profile?.name?.trim().split(' ')[0] || 'Aspirant').trim();
  const greeting = dashboardData?.user.greeting || greetingForNow();

  const resolvedTarget = resolveCanonicalTargetExam(profile?.target_exams, exams);
  const serverTarget = dashboardData?.targetExam?.hasTargetExam ? dashboardData.targetExam : null;
  const hasTarget = hasTargetExam || !!serverTarget;
  const examFullName = sanitizeExamDisplayName(serverTarget?.name || resolvedTarget?.canonicalName || targetExamName, 'your exam');
  // Headings use the short label ("CLAT UG"), never the full official name.
  const examLabel =
    serverTarget?.shortName && !isUuid(serverTarget.shortName)
      ? serverTarget.shortName
      : shortExamName(resolvedTarget?.exam || { name: examFullName }, 'your exam');
  const rawSlug = serverTarget?.slug || resolvedTarget?.canonicalSlug || targetExamSlug;
  const examSlug = rawSlug && !isUuid(rawSlug) ? rawSlug : resolvedTarget?.canonicalSlug || '';

  const openExamSelector = (intent: ExamActionIntent) => {
    setModalIntent(intent);
    setIsExamModalOpen(true);
  };

  // With a target exam, actions go straight to that exam; otherwise ask which exam first.
  const examHref = (path: string) => (hasTarget && examSlug ? path : null);
  const sectionCount = examSubjects.length;
  const toolkit: {
    label: string;
    sub: string;
    stat: string;
    icon: React.ElementType;
    tile: string;
    ring: string;
    href?: string | null;
    intent?: ExamActionIntent;
  }[] = [
    {
      label: 'Topic drills',
      sub: hasTarget ? `Chapter-wise questions mapped to the ${examLabel} syllabus.` : 'Chapter-wise questions for every section.',
      stat: sectionCount > 0 ? `${sectionCount} section${sectionCount === 1 ? '' : 's'}` : 'All sections',
      icon: Target,
      tile: 'from-teal-400 to-emerald-600',
      ring: 'hover:ring-emerald-200',
      href: examHref(`/pyqs/practice?exam=${examSlug}`),
      intent: 'practice',
    },
    {
      label: 'Previous year papers',
      sub: hasTarget ? `Year and shift-wise ${examLabel} papers with worked solutions.` : 'Year and shift-wise papers with worked solutions.',
      stat: 'Official answer keys',
      icon: FileText,
      tile: 'from-indigo-500 to-violet-600',
      ring: 'hover:ring-indigo-200',
      href: examHref(`/exams/${examSlug}/pyq`),
      intent: 'pyqs',
    },
    {
      label: 'Mock tests',
      sub: 'Full-length tests in the real CBT interface, with rank and analysis.',
      stat: targetMockCount > 0 ? `${targetMockCount} test${targetMockCount === 1 ? '' : 's'} live` : hasTarget ? 'Coming soon' : 'All exams',
      icon: Clock,
      tile: 'from-amber-400 to-orange-500',
      ring: 'hover:ring-amber-200',
      href: examHref(`/mock-tests?exam=${examSlug}`),
      intent: 'mocks',
    },
    {
      label: 'Notes & revision',
      sub: 'Formula sheets, short notes and your spaced-revision queue.',
      stat: 'Free PDFs',
      icon: BookOpen,
      tile: 'from-violet-500 to-purple-600',
      ring: 'hover:ring-violet-200',
      href: '/study-material',
    },
  ];

  // ---- Progress ----
  const stats = dashboardData?.stats;
  const solved = stats?.questionsSolved ?? 0;
  const accuracy = stats?.overallAccuracy ?? null;
  const percentile = dashboardData?.mockPercentile?.percentile ?? null;
  const streak = dashboardData ? dashboardData.streak.count : profile?.streak_count || 0;
  const cont = dashboardData?.continuePractice || null;
  const rec = dashboardData?.recommendedDrill;
  const firstDrillHref = examSlug ? `/pyqs/practice?exam=${examSlug}&mode=today` : null;

  const hasPYQs = isPersonalizedMode && displayPYQs.length > 0;
  const hasMocks = isPersonalizedMode && displayMocks.length > 0;
  const hasCA = displayCurrentAffairs.length > 0;

  const whatsapp = DEFAULT_SOCIAL_CHANNELS.whatsapp;

  return (
    <div className="space-y-14 sm:space-y-20">
      {/* 1. HERO: greeting, continue practice, progress (+ live strip on its bottom edge) */}
      <div>
      <section className="relative overflow-hidden bg-white border-b border-slate-200/80">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_right,#eef2ff_1px,transparent_1px),linear-gradient(to_bottom,#eef2ff_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000_60%,transparent_100%)]"
        />
        <div aria-hidden="true" className="tb-drift absolute -top-40 right-[-10%] h-[520px] w-[520px] rounded-full bg-brand-200/40 blur-3xl" />
        <div aria-hidden="true" className="tb-drift absolute top-40 left-[-12%] h-[360px] w-[360px] rounded-full bg-saffron-100/70 blur-3xl [animation-delay:-9s]" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-10 sm:pt-12 sm:pb-14 lg:pt-16 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* LEFT */}
            <div data-reveal className="lg:col-span-7 space-y-6">
              <button
                type="button"
                onClick={onOpenExamSelector}
                className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 pl-1.5 pr-3 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100 transition-colors"
              >
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                  <Target className="h-3 w-3" aria-hidden="true" />
                  Target
                </span>
                <span title={hasTarget ? examFullName : undefined}>{hasTarget ? examLabel : 'Choose your target exam'}</span>
                <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sr-only">{hasTarget ? 'Switch target exam' : ''}</span>
              </button>

              <h1 className="font-display text-[2rem] leading-[1.1] sm:text-5xl lg:text-[3.2rem] font-extrabold tracking-tight text-slate-900">
                {greeting}, <span className="tb-gradient-text bg-gradient-to-r from-brand-600 via-violet-500 to-brand-600 bg-clip-text text-transparent">{firstName}</span>
                <br className="hidden sm:block" />{' '}
                <span className="relative inline-block">
                  <span className="relative z-10">{hasTarget ? `let's crack ${examLabel}` : "let's pick your exam"}</span>
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-1 sm:bottom-2 h-3 sm:h-4 bg-saffron-300/70 -z-0 rounded-sm" />
                </span>
              </h1>

              {/* Continue practice / first step */}
              {isLoading ? (
                <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-5 shadow-lg shadow-slate-900/5 space-y-3 animate-pulse">
                  <div className="h-4 w-32 rounded bg-slate-100" />
                  <div className="h-5 w-3/4 rounded bg-slate-100" />
                  <div className="h-2 w-full rounded-full bg-slate-100" />
                </div>
              ) : cont ? (
                <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-5 shadow-lg shadow-slate-900/5">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-600">
                    <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" /> Continue where you left off
                  </p>
                  <p className="mt-1.5 font-semibold text-slate-900 line-clamp-1">{cont.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {cont.completedQuestions}/{cont.totalQuestions} questions
                    {cont.accuracy !== null ? ` · ${cont.accuracy}% accuracy` : ''}
                    {[cont.subjectName, cont.sectionName].filter(Boolean).length ? ` · ${[cont.subjectName, cont.sectionName].filter(Boolean).join(' · ')}` : ''}
                  </p>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.min(100, Math.max(0, cont.progressPercentage))}%` }} />
                  </div>
                </div>
              ) : (
                <p className="max-w-xl text-base sm:text-lg leading-relaxed text-slate-600">
                  {hasTarget
                    ? `Your drills, PYQs and mock tests are set to ${examLabel}. Start with a short drill to set your baseline.`
                    : 'Pick the exam you are preparing for and everything on this page will follow your syllabus.'}
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                {cont ? (
                  <Link
                    href={cont.resumeUrl}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-saffron-500 px-6 py-3.5 text-[15px] font-bold text-slate-950 shadow-md shadow-saffron-500/30 hover:bg-saffron-400 transition-colors"
                  >
                    Resume practice <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : hasTarget && firstDrillHref ? (
                  <Link
                    href={firstDrillHref}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-saffron-500 px-6 py-3.5 text-[15px] font-bold text-slate-950 shadow-md shadow-saffron-500/30 hover:bg-saffron-400 transition-colors"
                  >
                    Start practising <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenExamSelector}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-saffron-500 px-6 py-3.5 text-[15px] font-bold text-slate-950 shadow-md shadow-saffron-500/30 hover:bg-saffron-400 transition-colors"
                  >
                    Choose target exam <ArrowRight className="h-4 w-4" />
                  </button>
                )}
                {hasTarget && examSlug ? (
                  <Link
                    href={`/mock-tests?exam=${examSlug}`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-[15px] font-semibold text-slate-800 hover:border-slate-400 hover:bg-slate-50 transition-colors"
                  >
                    Take a mock test
                  </Link>
                ) : (
                  <Link
                    href="/pyqs"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-[15px] font-semibold text-slate-800 hover:border-slate-400 hover:bg-slate-50 transition-colors"
                  >
                    Browse PYQs
                  </Link>
                )}
              </div>
            </div>

            {/* RIGHT: progress card */}
            <div data-reveal style={{ '--d': '150ms' } as React.CSSProperties} className="lg:col-span-5">
              <div className="rounded-3xl border border-slate-200 bg-white/80 backdrop-blur p-5 sm:p-6 shadow-2xl shadow-brand-900/10">
                <div className="flex items-center justify-between">
                  <p className="font-display text-lg font-bold text-slate-900">Your progress</p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-600">
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" /> {streak} day{streak === 1 ? '' : 's'}
                  </span>
                </div>

                {isLoading ? (
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="h-[92px] rounded-2xl bg-slate-100 animate-pulse" />
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <StatTile
                      icon={CheckCircle2}
                      tone="text-emerald-600"
                      label="Solved"
                      value={solved.toLocaleString('en-IN')}
                      hint={stats && stats.questionsSolvedToday > 0 ? `+${stats.questionsSolvedToday} today` : solved > 0 ? 'Keep it going' : 'No questions yet'}
                    />
                    <StatTile
                      icon={LineChart}
                      tone="text-brand-600"
                      label="Accuracy"
                      value={accuracy !== null ? `${accuracy}%` : '—'}
                      hint={stats?.accuracyBadge || 'No attempts yet'}
                    />
                    <StatTile
                      icon={Trophy}
                      tone="text-amber-500"
                      label="Mock percentile"
                      value={percentile !== null ? `${percentile}%` : '—'}
                      hint={dashboardData?.mockPercentile?.statusText || 'Take a mock to see it'}
                    />
                    <StatTile
                      icon={Flame}
                      tone="text-orange-500"
                      label="Streak"
                      value={`${streak}`}
                      hint={dashboardData?.streak.isStreakActive ? 'Active today' : 'Practise today to keep it'}
                    />
                  </div>
                )}

                {rec && !isLoading && (
                  <Link
                    href={rec.drillUrl}
                    className="group mt-4 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-brand-50 to-violet-50 p-4 ring-1 ring-brand-100 hover:ring-brand-200 transition"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
                      <Sparkles className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] font-bold uppercase tracking-wide text-brand-600">{rec.badgeText || 'Recommended drill'}</span>
                      <span className="block font-semibold text-slate-900 truncate">{rec.topicName}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-brand-600 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {notificationSlot}
      </div>

      {/* 2. PREP TOOLKIT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-labelledby="toolkit-heading">
        <SectionHeading
          id="toolkit-heading"
          eyebrow={hasTarget ? `Your ${examLabel} toolkit` : 'Your prep toolkit'}
          title="Everything you need, in one place"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {toolkit.map((a, i) => {
            const Icon = a.icon;
            const inner = (
              <>
                <div className="flex items-start justify-between">
                  <span className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${a.tile} text-white shadow-md`}>
                    <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">{a.stat}</span>
                </div>
                <h3 className="mt-5 font-display text-lg font-bold text-slate-900">{a.label}</h3>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-slate-500">{a.sub}</p>
                <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-slate-900">
                  Open <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </>
            );
            const cls = `tb-shine group flex flex-col rounded-3xl bg-white p-5 sm:p-6 text-left ring-1 ring-slate-200 transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/[0.06] ${a.ring}`;
            const style = { '--d': `${i * 70}ms` } as React.CSSProperties;
            return a.href ? (
              <Link key={a.label} href={a.href} data-reveal style={style} className={cls}>{inner}</Link>
            ) : (
              <button key={a.label} type="button" data-reveal style={style} onClick={() => openExamSelector(a.intent || 'practice')} className={cls}>{inner}</button>
            );
          })}
        </div>
      </section>

      {/* 3. PRACTICE FOR YOUR EXAM */}
      {(hasPYQs || hasMocks) && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10" aria-labelledby="member-practice-heading">
          {hasMocks && (
            <div>
              <SectionHeading
                id="member-practice-heading"
                eyebrow={`For ${examLabel}`}
                title="Mock tests"
                action={
                  examSlug ? (
                    <Link href={`/mock-tests?exam=${examSlug}`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">
                      All mock tests <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : undefined
                }
              />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {displayMocks.slice(0, 3).map((m) => (
                  <Link
                    key={m.id}
                    href={`/mock-tests/${m.id}`}
                    data-reveal
                    className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 hover:border-amber-300 hover:shadow-lg transition-all"
                  >
                    <span className="self-start rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                      {m.exam?.name || 'Mock test'}
                    </span>
                    <h3 className="mt-3 font-semibold text-slate-900 line-clamp-2">{m.title}</h3>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {m.duration_minutes} min</span>
                      <span>{m.total_marks} marks</span>
                      {m.default_negative_marks ? <span>−{m.default_negative_marks} negative</span> : null}
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-amber-700">
                      Start test <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {hasPYQs && (
            <div>
              <SectionHeading
                id={hasMocks ? undefined : 'member-practice-heading'}
                eyebrow={`For ${examLabel}`}
                title="Previous year questions"
                action={
                  examSlug ? (
                    <Link href={`/exams/${examSlug}/pyq`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">
                      All PYQs <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : undefined
                }
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {displayPYQs.slice(0, 4).map((q) => (
                  <Link
                    key={q.id}
                    href={`/pyqs/practice?qid=${q.id}`}
                    data-reveal
                    className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 hover:border-brand-300 hover:shadow-lg transition-all"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                      <span className="truncate rounded-md bg-brand-50 px-2 py-0.5 text-brand-700">
                        {q.exam?.name || exams.find((e) => e.id === q.exam_id)?.name || 'PYQ'}
                      </span>
                      <span className="shrink-0 text-slate-400">{q.year ? `${q.year} ${q.shift || ''}` : 'Official'}</span>
                    </div>
                    <div className="mt-3 flex-1 text-sm font-medium text-slate-800 line-clamp-4">
                      <MathRenderer text={q.question_text} />
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
                      Solve <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Target set but nothing published for it yet: a short note instead of empty sections */}
      {hasTarget && !hasPYQs && !hasMocks && !isLoading && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div data-reveal className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-3xl border border-dashed border-slate-300 bg-white p-6">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
              <Sparkles className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="flex-1">
              <p className="font-display text-lg font-bold text-slate-900">{examLabel} papers are on the way</p>
              <p className="text-sm text-slate-500">
                We are adding PYQs and mock tests for {examLabel}. Meanwhile, practise from other exams or switch your target.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => openExamSelector('practice')}
                className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Browse exams
              </button>
              <button
                type="button"
                onClick={onOpenExamSelector}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Switch target
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 4. SUBJECT DRILLS */}
      <SubjectPractice
        subjects={examSubjects}
        title={hasTarget ? `${examLabel} section drills` : 'Strengthen every section'}
        description={hasTarget ? 'Topic-wise practice for each section of your exam.' : undefined}
        hrefFor={
          hasTarget && examSlug
            ? (subjectKey, topic) =>
                topic
                  ? `/pyqs/practice?exam=${examSlug}&topic=${encodeURIComponent(topic)}`
                  : `/pyqs/practice?exam=${examSlug}&subject=${subjectKey}`
            : undefined
        }
      />

      {/* 5. FORMS CLOSING SOON + RESULTS */}
      <SarkariUpdates liveForms={displayLiveForms} />

      {/* 6. EXAM-DAY PRACTICE SPOTLIGHT */}
      <MemberSpotlight
        examLabel={examLabel}
        examSlug={examSlug}
        hasTarget={hasTarget}
        featuredMock={hasMocks ? displayMocks[0] : null}
        mockCount={targetMockCount}
      />

      {/* 7. CURRENT AFFAIRS */}
      {hasCA && <MemberCurrentAffairs items={displayCurrentAffairs} examLabel={hasTarget ? examLabel : undefined} />}

      {/* 8. COMMUNITY */}
      {whatsapp?.url && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div data-reveal className="relative overflow-hidden rounded-3xl bg-slate-900 px-6 py-8 sm:px-10 text-white">
            <div aria-hidden="true" className="tb-drift absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-600/30 blur-3xl" />
            <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-5">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500 text-white">
                  <Newspaper className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-xl font-bold">Never miss a form or result</p>
                  <p className="mt-0.5 text-sm text-slate-300">Daily exam updates and last-date reminders on our WhatsApp channel.</p>
                </div>
              </div>
              <a
                href={whatsapp.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100"
              >
                {whatsapp.defaultCtaText} <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </section>
      )}

      <ExamSelectionModal
        isOpen={isExamModalOpen}
        onClose={() => setIsExamModalOpen(false)}
        intent={modalIntent}
        exams={exams}
      />
    </div>
  );
}

export default MemberHome;
