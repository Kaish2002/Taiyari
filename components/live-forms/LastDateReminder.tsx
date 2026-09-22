'use client';

import React from 'react';
import Link from 'next/link';
import {
  Bell,
  Users,
  ChevronRight,
  Clock,
  ArrowRight
} from 'lucide-react';
import { LiveForm } from '@/lib/types';
import {
  getApproachingDeadlineForms,
  ApproachingReminderItem
} from '@/lib/live-forms/liveFormsService';
import { supabase } from '@/lib/supabase/client';
import { DirectExamAlerts } from '@/components/common/SocialChannelCTA';

export interface LastDateReminderProps {
  /**
   * Pre-fetched live forms dataset.
   * If provided, avoids client queries and eliminates hydration mismatch.
   */
  initialForms?: LiveForm[];
  /**
   * Maximum number of items to display. Defaults to 5 for desktop sidebar, 3 for homepage.
   */
  limit?: number;
  /**
   * Layout display mode:
   * - 'sidebar': Vertical stacked cards with clean borders (ideal for desktop sidebar / columns).
   * - 'homepage': Horizontal multi-column cards strip with header and quick alerts (ideal for homepage section).
   * - 'inline': Full-width responsive section (ideal for mobile content flow or category pages).
   */
  variant?: 'sidebar' | 'homepage' | 'inline';
  /**
   * Whether to include the WhatsApp community channel CTA.
   * Defaults to true.
   */
  showCommunityChannels?: boolean;
  /**
   * Optional custom title for the header. Defaults to "Last Date Reminder".
   */
  title?: string;
  /**
   * Optional custom subtitle. Defaults to "Applications closing soon".
   */
  subtitle?: string;
  /**
   * Optional class name for the wrapper element.
   */
  className?: string;
}

interface CardTheme {
  topStripe: string;
  cardBg: string;
  cardBorder: string;
  cardHoverBorder: string;
  cardShadowHover: string;
  dateBorder: string;
  dateHeaderBg: string;
  dateDayColor: string;
  dateYearColor: string;
  categoryBadge: string;
  vacancyBadge: string;
  titleHover: string;
  buttonBg: string;
  defaultBadge: {
    bg: string;
    text: string;
    border: string;
    dot: string;
  };
}

const CARD_THEMES: CardTheme[] = [
  // 0: Sunset Rose / Crimson (Urgent, closing soon)
  {
    topStripe: 'from-rose-500 via-red-500 to-pink-500',
    cardBg: 'bg-gradient-to-b from-rose-50/40 via-white to-white',
    cardBorder: 'border-rose-200/90',
    cardHoverBorder: 'hover:border-rose-400',
    cardShadowHover: 'hover:shadow-md hover:shadow-rose-500/10',
    dateBorder: 'border-rose-200',
    dateHeaderBg: 'bg-rose-600',
    dateDayColor: 'text-rose-950',
    dateYearColor: 'text-rose-600/70',
    categoryBadge: 'bg-rose-100/90 text-rose-800 border-rose-200/90',
    vacancyBadge: 'bg-rose-50/80 text-rose-900 border-rose-200/70',
    titleHover: 'group-hover:text-rose-600',
    buttonBg: 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white shadow-rose-600/25 hover:shadow-rose-600/40',
    defaultBadge: {
      bg: 'bg-rose-100',
      text: 'text-rose-800',
      border: 'border-rose-200',
      dot: 'bg-rose-600',
    },
  },
  // 1: Solar Amber / Golden Honey (Approaching 3-5 days left)
  {
    topStripe: 'from-amber-500 via-orange-500 to-yellow-500',
    cardBg: 'bg-gradient-to-b from-amber-50/40 via-white to-white',
    cardBorder: 'border-amber-200/90',
    cardHoverBorder: 'hover:border-amber-400',
    cardShadowHover: 'hover:shadow-md hover:shadow-amber-500/10',
    dateBorder: 'border-amber-200',
    dateHeaderBg: 'bg-amber-600',
    dateDayColor: 'text-amber-950',
    dateYearColor: 'text-amber-700/70',
    categoryBadge: 'bg-amber-100/90 text-amber-900 border-amber-200/90',
    vacancyBadge: 'bg-amber-50/80 text-amber-900 border-amber-200/70',
    titleHover: 'group-hover:text-amber-700',
    buttonBg: 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white shadow-amber-500/25 hover:shadow-amber-500/40',
    defaultBadge: {
      bg: 'bg-amber-100',
      text: 'text-amber-900',
      border: 'border-amber-200',
      dot: 'bg-amber-500',
    },
  },
  // 2: Royal Indigo / Ocean Blue (Active approaching deadlines)
  {
    topStripe: 'from-indigo-500 via-blue-500 to-sky-500',
    cardBg: 'bg-gradient-to-b from-indigo-50/40 via-white to-white',
    cardBorder: 'border-indigo-200/90',
    cardHoverBorder: 'hover:border-indigo-400',
    cardShadowHover: 'hover:shadow-md hover:shadow-indigo-500/10',
    dateBorder: 'border-indigo-200',
    dateHeaderBg: 'bg-indigo-600',
    dateDayColor: 'text-indigo-950',
    dateYearColor: 'text-indigo-600/70',
    categoryBadge: 'bg-indigo-100/90 text-indigo-900 border-indigo-200/90',
    vacancyBadge: 'bg-indigo-50/80 text-indigo-900 border-indigo-200/70',
    titleHover: 'group-hover:text-indigo-600',
    buttonBg: 'bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white shadow-indigo-600/25 hover:shadow-indigo-600/40',
    defaultBadge: {
      bg: 'bg-indigo-100',
      text: 'text-indigo-900',
      border: 'border-indigo-200',
      dot: 'bg-indigo-600',
    },
  },
  // 3: Emerald / Teal (Fresh, open applications)
  {
    topStripe: 'from-emerald-500 via-teal-500 to-cyan-500',
    cardBg: 'bg-gradient-to-b from-emerald-50/40 via-white to-white',
    cardBorder: 'border-emerald-200/90',
    cardHoverBorder: 'hover:border-emerald-400',
    cardShadowHover: 'hover:shadow-md hover:shadow-emerald-500/10',
    dateBorder: 'border-emerald-200',
    dateHeaderBg: 'bg-emerald-600',
    dateDayColor: 'text-emerald-950',
    dateYearColor: 'text-emerald-700/70',
    categoryBadge: 'bg-emerald-100/90 text-emerald-900 border-emerald-200/90',
    vacancyBadge: 'bg-emerald-50/80 text-emerald-900 border-emerald-200/70',
    titleHover: 'group-hover:text-emerald-700',
    buttonBg: 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-600/25 hover:shadow-emerald-600/40',
    defaultBadge: {
      bg: 'bg-emerald-100',
      text: 'text-emerald-900',
      border: 'border-emerald-200',
      dot: 'bg-emerald-600',
    },
  },
  // 4: Violet / Purple (Distinctive recruitment)
  {
    topStripe: 'from-purple-500 via-violet-500 to-fuchsia-500',
    cardBg: 'bg-gradient-to-b from-purple-50/40 via-white to-white',
    cardBorder: 'border-purple-200/90',
    cardHoverBorder: 'hover:border-purple-400',
    cardShadowHover: 'hover:shadow-md hover:shadow-purple-500/10',
    dateBorder: 'border-purple-200',
    dateHeaderBg: 'bg-purple-600',
    dateDayColor: 'text-purple-950',
    dateYearColor: 'text-purple-600/70',
    categoryBadge: 'bg-purple-100/90 text-purple-900 border-purple-200/90',
    vacancyBadge: 'bg-purple-50/80 text-purple-900 border-purple-200/70',
    titleHover: 'group-hover:text-purple-600',
    buttonBg: 'bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 text-white shadow-purple-600/25 hover:shadow-purple-600/40',
    defaultBadge: {
      bg: 'bg-purple-100',
      text: 'text-purple-900',
      border: 'border-purple-200',
      dot: 'bg-purple-600',
    },
  },
];

export function LastDateReminder({
  initialForms = [],
  limit = 5,
  variant = 'sidebar',
  showCommunityChannels = true,
  title = 'Last Date Reminder',
  subtitle = 'Applications closing soon',
  className = '',
}: LastDateReminderProps) {
  const [clientForms, setClientForms] = React.useState<LiveForm[]>([]);
  const effectiveLimit = variant === 'homepage' ? Math.min(limit, 3) : limit;

  // Prefer initialForms if they yield approaching items
  const initialApproaching = React.useMemo(() => {
    return getApproachingDeadlineForms(initialForms, { limit: effectiveLimit });
  }, [initialForms, effectiveLimit]);

  const clientApproaching = React.useMemo(() => {
    return getApproachingDeadlineForms(clientForms, { limit: effectiveLimit });
  }, [clientForms, effectiveLimit]);

  const approachingItems = initialApproaching.length > 0 ? initialApproaching : clientApproaching;

  React.useEffect(() => {
    // Self-heal: If initialForms has 0 approaching deadlines, fetch active forms from Supabase
    if (initialApproaching.length === 0) {
      let isMounted = true;
      const todayStr = new Date().toISOString().split('T')[0];
      supabase
        .from('live_forms')
        .select('*')
        .not('status', 'in', '("draft","archived")')
        .gte('application_last_date', todayStr)
        .order('application_last_date', { ascending: true })
        .limit(10)
        .then(({ data, error }) => {
          if (!error && data && data.length > 0 && isMounted) {
            setClientForms(data);
          }
        });
      return () => {
        isMounted = false;
      };
    }
  }, [initialApproaching.length]);

  // EMPTY STATE
  if (approachingItems.length === 0) {
    return (
      <aside
        aria-label="Application Deadlines Reminder"
        className={`rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs overflow-hidden ${className}`}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-rose-600 via-rose-500 to-pink-600 px-4 py-3 sm:px-5 sm:py-3.5 text-white flex items-center justify-between gap-2 shadow-2xs min-w-0">
          <div className="flex items-center space-x-2.5 min-w-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-black tracking-tight text-white leading-tight truncate">
                {title}
              </h3>
              <span className="text-[10px] sm:text-[11px] text-rose-100 font-medium block leading-tight truncate">
                {subtitle}
              </span>
            </div>
          </div>
          <Link
            href="/live-forms"
            className="text-[11px] font-bold text-white/90 hover:text-white bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded-xl transition-colors shrink-0 flex items-center gap-1 shadow-2xs"
          >
            <span>View All</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Empty Body */}
        <div className="p-4 sm:p-5 text-center space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto">
            <Clock className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-800">
              No applications closing soon.
            </p>
            <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
              All ongoing government recruitment deadlines are currently up to date.
            </p>
          </div>

          <Link
            href="/live-forms"
            className="inline-flex items-center justify-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
          >
            <span>Explore All Live Forms</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>

          {showCommunityChannels && (
            <div className="pt-2">
              <DirectExamAlerts />
            </div>
          )}
        </div>
      </aside>
    );
  }

  // HOMEPAGE VARIANT: Creative, multi-colored responsive cards
  if (variant === 'homepage') {
    return (
      <section
        aria-label="Application Deadlines Reminder"
        className={`relative overflow-hidden p-4 sm:p-5.5 rounded-3xl bg-gradient-to-br from-slate-50/80 via-white to-rose-50/25 border border-slate-200/90 shadow-2xs space-y-4 min-w-0 ${className}`}
      >
        {/* Soft decorative background glows */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-rose-400/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-indigo-400/10 rounded-full blur-2xl pointer-events-none" />

        {/* Header */}
        <div className="relative flex items-center justify-between gap-3 min-w-0">
          <div className="flex items-center space-x-2.5 min-w-0">
            <div className="relative shrink-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-rose-600 via-pink-600 to-rose-500 text-white flex items-center justify-center shadow-md shadow-rose-500/25">
                <Bell className="w-4 h-4 text-white" />
              </div>
              <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500 ring-2 ring-white" />
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black tracking-tight text-slate-900 leading-tight truncate">
                  {title}
                </h3>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200/80 shrink-0">
                  Live Deadlines
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium truncate">
                {subtitle}
              </p>
            </div>
          </div>

          <Link
            href="/live-forms"
            className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 hover:text-rose-600 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 px-3 py-1.5 rounded-xl shadow-2xs hover:shadow-xs transition-all shrink-0"
          >
            <span>View All Forms</span>
            <ChevronRight className="w-3.5 h-3.5 text-rose-500" />
          </Link>
        </div>

        {/* Cards Grid */}
        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-3.5 min-w-0">
          {approachingItems.map(({ form, deadlineStatus, dateComponents, vacanciesFormatted }, index) => {
            const detailUrl = `/live-forms/${form.slug}`;
            const theme = CARD_THEMES[index % CARD_THEMES.length];
            return (
              <div
                key={`home-reminder-${form.id}`}
                className={`relative overflow-hidden bg-white rounded-2xl border ${theme.cardBorder} ${theme.cardHoverBorder} ${theme.cardShadowHover} transition-all duration-300 group flex flex-col justify-between shadow-2xs min-w-0`}
              >
                {/* Creative Gradient Top Accent Ribbon */}
                <div className={`h-1.5 w-full bg-gradient-to-r ${theme.topStripe}`} />

                <div className={`p-3.5 sm:p-4 flex flex-col justify-between gap-3 h-full ${theme.cardBg}`}>
                  <div className="flex items-start gap-3 min-w-0">
                    {/* Tear-off Calendar Date Badge */}
                    <div
                      className={`w-12.5 sm:w-13 shrink-0 flex flex-col rounded-xl overflow-hidden border ${theme.dateBorder} shadow-2xs select-none transition-transform duration-200 group-hover:scale-105`}
                    >
                      <div className={`py-0.5 text-center text-[9px] font-black uppercase tracking-wider text-white ${theme.dateHeaderBg}`}>
                        {dateComponents.month}
                      </div>
                      <div className="py-1 px-1 flex flex-col items-center justify-center bg-white">
                        <span className={`text-base sm:text-lg font-black leading-none ${theme.dateDayColor}`}>
                          {dateComponents.day}
                        </span>
                        <span className={`text-[8px] font-bold leading-tight mt-0.5 ${theme.dateYearColor}`}>
                          {dateComponents.year}
                        </span>
                      </div>
                    </div>

                    {/* Details Column */}
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-1.5 min-w-0">
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border truncate max-w-[105px] shrink-0 ${theme.categoryBadge}`}>
                          {form.category || form.organization}
                        </span>
                        {deadlineStatus.isToday || deadlineStatus.isOneDayLeft ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white shadow-xs shadow-rose-600/30 shrink-0">
                            <span className="relative flex h-1.5 w-1.5">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white" />
                            </span>
                            <span className="truncate">{deadlineStatus.label}</span>
                          </span>
                        ) : deadlineStatus.daysRemaining <= 3 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-amber-950 border border-amber-300 shadow-2xs shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-950" />
                            <span className="truncate">{deadlineStatus.label}</span>
                          </span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ${theme.defaultBadge.bg} ${theme.defaultBadge.text} ${theme.defaultBadge.border}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${theme.defaultBadge.dot}`} />
                            <span className="truncate">{deadlineStatus.label}</span>
                          </span>
                        )}
                      </div>

                      <h4 className={`text-xs sm:text-sm font-bold text-slate-900 ${theme.titleHover} transition-colors line-clamp-2 leading-snug break-words min-w-0 pt-0.5`}>
                        <Link href={detailUrl} className="focus:outline-hidden focus-visible:underline">
                          {form.title}
                        </Link>
                      </h4>
                    </div>
                  </div>

                  {/* Bottom Row */}
                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100 text-[11px] min-w-0">
                    <div className={`flex items-center gap-1.5 font-bold text-[11px] px-2 py-0.5 rounded-lg border truncate min-w-0 ${theme.vacancyBadge}`}>
                      <Users className="w-3.5 h-3.5 shrink-0 opacity-80" />
                      <span className="truncate">{vacanciesFormatted.text}</span>
                    </div>
                    <Link
                      href={detailUrl}
                      className={`inline-flex items-center gap-1.5 text-xs font-black text-white px-3.5 py-1.5 rounded-xl shadow-xs transition-all duration-200 group-hover:translate-x-0.5 shrink-0 ml-auto ${theme.buttonBg}`}
                    >
                      <span>Apply</span>
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Community Channel CTAs */}
        {showCommunityChannels && (
          <div className="relative pt-1">
            <DirectExamAlerts />
          </div>
        )}
      </section>
    );
  }

  // DEFAULT / SIDEBAR / INLINE VARIANT
  return (
    <aside
      aria-label="Application Deadlines Reminder"
      className={`rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col justify-between min-w-0 ${className}`}
    >
      {/* 1. HEADER */}
      <div className="bg-gradient-to-r from-rose-600 via-rose-500 to-pink-600 px-4 py-3 sm:px-4.5 sm:py-3.5 text-white flex items-center justify-between gap-2 shadow-2xs min-w-0">
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0 shadow-inner">
            <Bell className="w-4 h-4 text-white animate-bounce-subtle" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-black tracking-tight text-white leading-tight truncate">
              {title}
            </h3>
            <span className="text-[10px] sm:text-[11px] text-rose-100 font-medium block leading-tight truncate">
              {subtitle}
            </span>
          </div>
        </div>

        <Link
          href="/live-forms"
          className="text-[11px] font-bold text-white/90 hover:text-white bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded-xl transition-colors shrink-0 flex items-center gap-1 shadow-2xs"
          title="View all live forms"
        >
          <span>View All</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 2. REMINDER CARDS LIST: Individual compact cards with vibrant styling */}
      <div className="p-3 sm:p-3.5 space-y-2.5 sm:space-y-3 bg-slate-50/50 min-w-0">
        {approachingItems.map(({ form, deadlineStatus, dateComponents, vacanciesFormatted }, index) => {
          const detailUrl = `/live-forms/${form.slug}`;
          const isHiddenOnSmallMobile = index >= 3;
          const theme = CARD_THEMES[index % CARD_THEMES.length];

          return (
            <div
              key={`reminder-${form.id}`}
              className={`relative overflow-hidden bg-white rounded-2xl border ${theme.cardBorder} ${theme.cardHoverBorder} ${theme.cardShadowHover} transition-all duration-300 group flex flex-col shadow-2xs min-w-0 ${
                isHiddenOnSmallMobile ? 'hidden sm:flex' : 'flex'
              }`}
            >
              {/* Top Accent Ribbon */}
              <div className={`h-1 w-full bg-gradient-to-r ${theme.topStripe}`} />

              <div className={`p-3 sm:p-3.5 flex flex-col gap-2.5 ${theme.cardBg}`}>
                {/* Top Row: Date Badge on left + Title & Badges on right */}
                <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
                  {/* Calendar Date Badge */}
                  <div
                    className={`w-12 sm:w-13 shrink-0 flex flex-col rounded-xl overflow-hidden border ${theme.dateBorder} shadow-2xs select-none transition-transform duration-200 group-hover:scale-105`}
                  >
                    <div className={`py-0.5 text-center text-[9px] font-black uppercase tracking-wider text-white ${theme.dateHeaderBg}`}>
                      {dateComponents.month}
                    </div>
                    <div className="py-1 px-1 flex flex-col items-center justify-center bg-white">
                      <span className={`text-base sm:text-lg font-black leading-none ${theme.dateDayColor}`}>
                        {dateComponents.day}
                      </span>
                      <span className={`text-[8px] font-bold leading-tight mt-0.5 ${theme.dateYearColor}`}>
                        {dateComponents.year}
                      </span>
                    </div>
                  </div>

                  {/* Details: Category, Urgency & Title */}
                  <div className="flex-1 min-w-0 space-y-1">
                    {/* Category + Urgency Badges */}
                    <div className="flex items-center justify-between gap-1.5 min-w-0">
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border truncate max-w-[120px] shrink-0 ${theme.categoryBadge}`}>
                        {form.category || form.organization}
                      </span>

                      {/* Urgency Badge */}
                      {deadlineStatus.isToday || deadlineStatus.isOneDayLeft ? (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white shadow-xs shadow-rose-600/30 shrink-0">
                          <span className="relative flex h-1.5 w-1.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white" />
                          </span>
                          <span className="truncate">{deadlineStatus.label}</span>
                        </span>
                      ) : deadlineStatus.daysRemaining <= 3 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-amber-950 border border-amber-300 shadow-2xs shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-950" />
                          <span className="truncate">{deadlineStatus.label}</span>
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ${theme.defaultBadge.bg} ${theme.defaultBadge.text} ${theme.defaultBadge.border}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${theme.defaultBadge.dot}`} />
                          <span className="truncate">{deadlineStatus.label}</span>
                        </span>
                      )}
                    </div>

                    {/* Form Title: 2 lines max, break-words, never clipped */}
                    <h4 className={`text-xs sm:text-sm font-bold text-slate-900 ${theme.titleHover} transition-colors line-clamp-2 leading-snug break-words min-w-0 pt-0.5`}>
                      <Link href={detailUrl} className="focus:outline-hidden focus-visible:underline">
                        {form.title}
                      </Link>
                    </h4>
                  </div>
                </div>

                {/* Bottom Row: Vacancy and Apply Link */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] min-w-0">
                  <div className={`flex items-center gap-1.5 font-bold text-[11px] px-2 py-0.5 rounded-lg border truncate min-w-0 ${theme.vacancyBadge}`}>
                    <Users className="w-3.5 h-3.5 shrink-0 opacity-80" />
                    <span className="truncate">{vacanciesFormatted.text}</span>
                  </div>

                  <Link
                    href={detailUrl}
                    className={`inline-flex items-center gap-1.5 text-xs font-black text-white px-3 py-1 rounded-xl shadow-xs transition-all duration-200 group-hover:translate-x-0.5 shrink-0 ml-auto ${theme.buttonBg}`}
                  >
                    <span>Apply</span>
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. FOOTER COMMUNITY CHANNELS */}
      {showCommunityChannels && (
        <div className="p-3 sm:p-3.5 bg-white border-t border-slate-100">
          <DirectExamAlerts />
        </div>
      )}
    </aside>
  );
}

export default LastDateReminder;
