'use client';

import React from 'react';
import Link from 'next/link';
import { Target, Sparkles, GraduationCap, Play, BookOpen } from 'lucide-react';
import { HeroSlideMockProps } from './types';
import { sanitizeExamDisplayName } from '@/lib/utils/personalization';

/**
 * Slide 1: Production Competitive Exam / CBT Mock Test Hero
 * Dedicated mobile layout (< lg / < 768px) and exact approved desktop layout (>= lg)
 */
export function HeroSlideMock({
  showTargetBadge,
  targetExamName,
  targetExamSlug,
  isPersonalizedMode,
  hasTargetMocks,
  heroMockCandidate,
  setIsProfileModalOpen,
  cmsSlide,
}: HeroSlideMockProps) {
  const safeTargetExamName = sanitizeExamDisplayName(targetExamName, 'SSC CGL');
  const hasCmsTitle = Boolean(cmsSlide?.title);

  const primaryCtaUrl = cmsSlide?.ctaPrimaryUrl
    ? cmsSlide.ctaPrimaryUrl
    : isPersonalizedMode
    ? `/pyqs/practice?exam=${targetExamSlug}`
    : '/pyqs';

  const primaryCtaLabel = cmsSlide?.ctaPrimaryLabel
    ? cmsSlide.ctaPrimaryLabel
    : isPersonalizedMode
    ? `Start ${safeTargetExamName} Practice`
    : 'Start PYQ Practice';

  const secondaryCtaUrl = cmsSlide?.ctaSecondaryUrl
    ? cmsSlide.ctaSecondaryUrl
    : isPersonalizedMode
    ? `/exams/${targetExamSlug}`
    : '/exams';

  const secondaryCtaLabel = cmsSlide?.ctaSecondaryLabel
    ? cmsSlide.ctaSecondaryLabel
    : isPersonalizedMode
    ? `View ${safeTargetExamName} Hub`
    : 'Explore Exams Hub';

  return (
    <>
      {/* ─────────────────────────────────────────────────────────── */}
      {/* 1. DEDICATED MOBILE PRESENTATION (< lg / 320px–767px)      */}
      {/* ─────────────────────────────────────────────────────────── */}
      <div className="block lg:hidden text-center space-y-2 px-1 py-1">
        {/* Mobile Target Exam Badge / CMS Badge */}
        {showTargetBadge ? (
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-brand-500/15 border border-brand-400/30 text-brand-300 text-[11px] font-bold tracking-wide backdrop-blur-md">
            <Target className="w-3 h-3 text-amber-400 shrink-0" />
            <span className="truncate max-w-[180px]">
              TARGET: <strong className="text-white font-extrabold">{safeTargetExamName}</strong>
            </span>
            <button
              onClick={() => setIsProfileModalOpen(true)}
              className="ml-1 px-1.5 py-0.2 rounded-full bg-brand-400/20 hover:bg-brand-400/30 text-[9px] font-black text-amber-300 transition-colors cursor-pointer"
              title="Change target exam"
            >
              Change
            </button>
          </div>
        ) : cmsSlide?.badgeText ? (
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-brand-500/15 border border-brand-400/30 text-brand-300 text-[11px] font-bold tracking-wide backdrop-blur-md">
            <Target className="w-3 h-3 text-amber-400 shrink-0" />
            <span className="truncate max-w-[200px]">{cmsSlide.badgeText}</span>
          </div>
        ) : null}

        {/* Mobile Heading (Clean, Compact, readable) */}
        <h2 className="text-lg sm:text-xl font-black tracking-tight leading-snug text-white">
          {hasCmsTitle ? (
            <>
              {cmsSlide?.title}{' '}
              {cmsSlide?.subtitle ? (
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 via-indigo-200 to-amber-300">
                  {cmsSlide.subtitle}
                </span>
              ) : isPersonalizedMode ? (
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 via-indigo-200 to-amber-300">
                  for {safeTargetExamName}
                </span>
              ) : null}
            </>
          ) : (
            <>
              Master{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 via-indigo-200 to-amber-300">
                {isPersonalizedMode ? safeTargetExamName : 'Competitive Exams'}
              </span>{' '}
              with Verified PYQs
            </>
          )}
        </h2>

        {/* Mobile Subtitle (Concise 1 line) */}
        <p className="text-[11px] sm:text-xs text-slate-300 max-w-xs sm:max-w-md mx-auto leading-relaxed line-clamp-1">
          {cmsSlide?.description
            ? cmsSlide.description
            : isPersonalizedMode
            ? `Official shift PYQs, realistic CBT mock tests, and instant analytics for ${safeTargetExamName}.`
            : 'Official shift PYQs, realistic CBT mock tests, and instant analytics in one place.'}
        </p>

        {/* Mobile Action Buttons (Compact & Touch-Friendly) */}
        <div className="flex items-center justify-center gap-2 pt-1 max-w-xs mx-auto">
          <Link
            href={primaryCtaUrl}
            className="flex-1 min-h-[38px] px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 active:bg-brand-700 text-white font-bold text-xs shadow-sm shadow-brand-600/30 transition-all flex items-center justify-center space-x-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="truncate">{primaryCtaLabel}</span>
          </Link>
          <Link
            href={secondaryCtaUrl}
            className="min-h-[38px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700/80 text-slate-200 border border-slate-700 font-semibold text-xs transition-all flex items-center justify-center space-x-1"
          >
            <GraduationCap className="w-3.5 h-3.5 text-brand-300 shrink-0" />
            <span>Hub</span>
          </Link>
        </div>

        {/* Micro Trust Strip (Single Row) */}
        <div className="flex items-center justify-center gap-2.5 pt-1 text-[10px] text-slate-400 font-medium">
          <span className="flex items-center gap-1 text-slate-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            100% Shift PYQs
          </span>
          <span className="text-slate-600">•</span>
          <span>CBT Engine</span>
          <span className="text-slate-600">•</span>
          <span>Adaptive Drills</span>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────── */}
      {/* 2. APPROVED DESKTOP / TABLET PRESENTATION (>= lg / UNCHANGED) */}
      {/* ─────────────────────────────────────────────────────────── */}
      <div className="hidden lg:grid lg:grid-cols-12 gap-10 lg:gap-12 items-center min-h-[520px]">
        {/* Left Hero Content */}
        <div className="lg:col-span-7 space-y-6 text-left">
          {/* Target Exam Badge or CMS Badge */}
          {showTargetBadge ? (
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-brand-500/15 border border-brand-400/30 text-brand-300 text-xs font-bold tracking-wider backdrop-blur-md">
              <Target className="w-4 h-4 text-amber-400" />
              <span>
                TARGET EXAM: <strong className="text-white font-extrabold">{safeTargetExamName}</strong>
              </span>
              <button
                onClick={() => setIsProfileModalOpen(true)}
                className="ml-2 px-2 py-0.5 rounded-full bg-brand-400/20 hover:bg-brand-400/30 text-[10px] font-black text-amber-300 transition-colors cursor-pointer"
                title="Change target exam"
              >
                Change
              </button>
            </div>
          ) : cmsSlide?.badgeText ? (
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-brand-500/15 border border-brand-400/30 text-brand-300 text-xs font-bold tracking-wider backdrop-blur-md">
              <Target className="w-4 h-4 text-amber-400" />
              <span>{cmsSlide.badgeText}</span>
            </div>
          ) : null}

          <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight sm:leading-none">
            {hasCmsTitle ? (
              <>
                {cmsSlide?.title}{' '}
                {cmsSlide?.subtitle ? (
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 via-indigo-200 to-amber-300 block sm:inline">
                    {cmsSlide.subtitle}
                  </span>
                ) : isPersonalizedMode ? (
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 via-indigo-200 to-amber-300">
                    for {safeTargetExamName}
                  </span>
                ) : null}
              </>
            ) : (
              <>
                Your Complete Destination for{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 via-indigo-200 to-amber-300">
                  {isPersonalizedMode ? safeTargetExamName : 'Competitive Exam'}
                </span>{' '}
                Preparation
              </>
            )}
          </h2>

          <p className="text-sm sm:text-base lg:text-lg text-slate-300 max-w-2xl mx-0 leading-relaxed">
            {cmsSlide?.description
              ? cmsSlide.description
              : isPersonalizedMode
              ? `Practice verified Previous Year Questions, attempt realistic CBT mock tests, master subject & topic drills, and track your ${targetExamName} accuracy in real time.`
              : 'Practice verified Previous Year Questions, attempt realistic CBT mock tests, master subject & topic drills, and track your accuracy in real time.'}
          </p>

          <div className="flex flex-row items-center justify-start gap-3.5 pt-2">
            <Link
              href={primaryCtaUrl}
              className="shimmer-button w-auto px-7 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white font-black text-sm sm:text-base shadow-xl shadow-indigo-600/35 hover:shadow-purple-500/40 hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2 border border-white/20 active:translate-y-0"
            >
              <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
              <span>{primaryCtaLabel}</span>
            </Link>
            <Link
              href={secondaryCtaUrl}
              className="w-auto px-7 py-3.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-100 border border-sky-400/40 hover:border-sky-300 font-bold text-sm sm:text-base hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2 backdrop-blur-md shadow-lg shadow-sky-950/40 hover:shadow-sky-500/20 active:translate-y-0"
            >
              <GraduationCap className="w-4 h-4 text-sky-400" />
              <span>{secondaryCtaLabel}</span>
            </Link>
          </div>

          {/* Trust Indicators / Stats */}
          <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-800/80 max-w-lg mx-0 text-left">
            {Array.isArray(cmsSlide?.extraData?.stats) && cmsSlide.extraData.stats.length > 0 ? (
              cmsSlide.extraData.stats.map((stat: any, idx: number) => (
                <div key={idx}>
                  <div className="text-xl sm:text-2xl font-black text-white">{stat.title}</div>
                  <div className="text-[11px] sm:text-xs text-slate-400">{stat.subtitle}</div>
                </div>
              ))
            ) : (
              <>
                <div>
                  <div className="text-xl sm:text-2xl font-black text-white">100%</div>
                  <div className="text-[11px] sm:text-xs text-slate-400">Verified Shift PYQs</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-black text-white">CBT Mode</div>
                  <div className="text-[11px] sm:text-xs text-slate-400">Official Exam Engine</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-black text-white">Target-Driven</div>
                  <div className="text-[11px] sm:text-xs text-slate-400">Adaptive Feed</div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Hero Live Interactive CBT Mock Card */}
        <div className="lg:col-span-5">
          {isPersonalizedMode && !hasTargetMocks ? (
            <div className="relative p-6 sm:p-8 rounded-3xl bg-slate-900/90 border border-slate-700/80 shadow-2xl backdrop-blur-xl space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="flex h-3 w-3 relative">
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-400"></span>
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    CBT Simulation
                  </span>
                </div>
                <span className="text-xs font-semibold text-slate-400">
                  {targetExamName}
                </span>
              </div>

              <div className="space-y-2">
                <h2 className="text-xl font-bold text-white">
                  {targetExamName} CBT Mocks Coming Soon
                </h2>
                <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                  We&apos;re preparing official full-length CBT simulation tests with authentic sectional timers, negative marking schemes, and detailed analytics for {targetExamName}.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 py-3 px-4 rounded-2xl bg-slate-800/60 border border-slate-700/50 text-center text-xs">
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block font-semibold">Status</span>
                  <span className="font-bold text-amber-400">In Prep</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block font-semibold">Curriculum</span>
                  <span className="font-bold text-white">Official</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block font-semibold">Interface</span>
                  <span className="font-bold text-emerald-400">CBT Engine</span>
                </div>
              </div>

              <Link
                href={`/pyqs/practice?exam=${targetExamSlug}`}
                className="shimmer-button w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white font-bold text-sm text-center shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center space-x-2 group border border-blue-400/30 hover:-translate-y-0.5 active:translate-y-0"
              >
                <BookOpen className="w-4 h-4 fill-white group-hover:scale-110 transition-transform" />
                <span>Practice {targetExamName} PYQs Instead</span>
              </Link>
            </div>
          ) : (
            <div className="relative p-6 sm:p-8 rounded-3xl bg-slate-900/90 border border-slate-700/80 shadow-2xl backdrop-blur-xl space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="flex h-3 w-3 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    Live CBT Mock
                  </span>
                </div>
                <span className="text-xs font-semibold text-slate-400">
                  {heroMockCandidate?.exam?.name || 'All-India CBT Mock'}
                </span>
              </div>

              <div className="space-y-2">
                <h2 className="text-xl font-bold text-white">
                  {heroMockCandidate?.title || 'All-India CBT Mock Test #1'}
                </h2>
                <p className="text-xs text-slate-400 line-clamp-2">
                  {heroMockCandidate?.description || 'Simulate official CBT examination patterns with sectional timing, instant scoring, and accurate negative marking.'}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 py-3 px-4 rounded-2xl bg-slate-800/60 border border-slate-700/50 text-center text-xs">
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block font-semibold">Duration</span>
                  <span className="font-bold text-white">{heroMockCandidate?.duration_minutes || 60} Mins</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block font-semibold">Total Marks</span>
                  <span className="font-bold text-white">{heroMockCandidate?.total_marks || 200} M</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block font-semibold">Interface</span>
                  <span className="font-bold text-emerald-400">CBT Simulation</span>
                </div>
              </div>

              <Link
                href={heroMockCandidate ? `/mock-tests/${heroMockCandidate.id}` : '/mock-tests'}
                className="shimmer-button w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-sm text-center shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 transition-all flex items-center justify-center space-x-2 group border border-emerald-300/40 hover:-translate-y-0.5 active:translate-y-0"
              >
                <Play className="w-4 h-4 fill-slate-950 group-hover:scale-110 transition-transform" />
                <span>Attempt CBT Mock Test</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default HeroSlideMock;
