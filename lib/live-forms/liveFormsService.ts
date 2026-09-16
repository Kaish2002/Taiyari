/**
 * Canonical Live Forms Service & Lifecycle Engine
 * Single source of truth for:
 * - Publication status normalization ('published', 'draft', 'archived')
 * - Date-driven lifecycle status calculation in Asia/Kolkata (IST)
 * - Single-dataset metrics calculation (Open, Closing Soon, Upcoming, New This Week)
 */

import type { LiveForm } from '../types.ts';
import { extractDateOnly, getIndianTodayDateString, isNewThisWeek } from '../utils/deadlineHelper.ts';

export type LiveFormLifecycleType =
  | 'UPCOMING'
  | 'APPLICATIONS_OPEN'
  | 'CLOSING_SOON'
  | 'CORRECTION_WINDOW'
  | 'CLOSED';

export interface LiveFormLifecycleInfo {
  status: LiveFormLifecycleType;
  statusBadgeText: string;
  daysRemaining: number;
  timeRemainingText: string;
  isOpen: boolean;
  isClosingSoon: boolean;
  isUrgent: boolean;
  isUpcoming: boolean;
  isCorrectionWindow: boolean;
  isClosed: boolean;
  badgeStyle: {
    bg: string;
    text: string;
    border: string;
    dot: string;
  };
}

export interface LiveFormsMetrics {
  openCount: number;
  closingSoonCount: number;
  startingSoonCount: number;
  newThisWeekCount: number;
}

/**
 * Normalizes any raw publication status string into canonical ('published' | 'draft' | 'archived').
 * Robust against legacy or external values like 'LIVE', 'active', 'open', etc.
 */
export function normalizePublicationStatus(
  rawStatus?: string | null
): 'published' | 'draft' | 'archived' {
  if (!rawStatus) return 'published';
  const s = String(rawStatus).trim().toLowerCase();
  if (s === 'draft') return 'draft';
  if (s === 'archived') return 'archived';
  // All active/published aliases map to 'published'
  return 'published';
}

/**
 * Determines whether a form is eligible for public display based on publication status.
 * Strictly excludes draft and archived listings.
 */
export function isFormPublished(rawStatus?: string | null): boolean {
  return normalizePublicationStatus(rawStatus) === 'published';
}

export interface LifecycleInput {
  application_start_date?: string | null;
  application_last_date?: string | null;
  applicationStartDate?: string | null;
  applicationLastDate?: string | null;
  correction_start_date?: string | null;
  correction_last_date?: string | null;
  correctionStartDate?: string | null;
  correctionLastDate?: string | null;
}

/**
 * Canonical Server/Client Lifecycle Status Evaluator.
 * 
 * Rules:
 * - Operates strictly in Indian Standard Time (Asia/Kolkata).
 * - Date-only inputs (e.g. "2026-09-21") remain open through the entire day until 23:59:59.999 IST.
 * - An application is considered OPEN when:
 *     applicationStartDate <= currentDateIST AND applicationLastDate >= currentDateIST
 * - If remaining days <= 3, it is marked CLOSING_SOON (and still isOpen = true).
 * - If startDate > currentDateIST, it is UPCOMING.
 * - If endDate < currentDateIST but within correction window, it is CORRECTION_WINDOW.
 * - If endDate < currentDateIST and outside correction window, it is CLOSED.
 */
export function getLiveFormLifecycleStatus(
  form: LifecycleInput,
  referenceDate: Date = new Date()
): LiveFormLifecycleInfo {
  const rawStart = form.application_start_date ?? form.applicationStartDate;
  const rawEnd = form.application_last_date ?? form.applicationLastDate;
  const rawCorrStart = form.correction_start_date ?? form.correctionStartDate;
  const rawCorrEnd = form.correction_last_date ?? form.correctionLastDate;

  const todayStr = getIndianTodayDateString(referenceDate);
  const todayParts = todayStr.split('-').map(Number);
  const todayUtc = Date.UTC(todayParts[0], todayParts[1] - 1, todayParts[2]);

  const startDateOnly = extractDateOnly(rawStart);
  let daysToStart = -1;
  if (startDateOnly) {
    const sp = startDateOnly.split('-').map(Number);
    const startUtc = Date.UTC(sp[0], sp[1] - 1, sp[2]);
    daysToStart = Math.round((startUtc - todayUtc) / (1000 * 60 * 60 * 24));
  }

  const endDateOnly = extractDateOnly(rawEnd);
  let daysToEnd = 0;
  if (endDateOnly) {
    const ep = endDateOnly.split('-').map(Number);
    const endUtc = Date.UTC(ep[0], ep[1] - 1, ep[2]);
    daysToEnd = Math.round((endUtc - todayUtc) / (1000 * 60 * 60 * 24));
  } else if (rawEnd) {
    const end = new Date(rawEnd);
    daysToEnd = Math.ceil((end.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24));
  }

  // 1. UPCOMING — Start date is strictly in the future
  if (daysToStart > 0) {
    const text = daysToStart === 1 ? 'Starts Tomorrow' : `Starts in ${daysToStart} Days`;
    return {
      status: 'UPCOMING',
      statusBadgeText: 'Upcoming',
      daysRemaining: daysToStart,
      timeRemainingText: text,
      isOpen: false,
      isClosingSoon: false,
      isUrgent: false,
      isUpcoming: true,
      isCorrectionWindow: false,
      isClosed: false,
      badgeStyle: {
        bg: 'bg-indigo-50',
        text: 'text-indigo-700',
        border: 'border-indigo-200/80',
        dot: 'bg-indigo-500',
      },
    };
  }

  // 2. CLOSING SOON (0 to 3 days remaining) — Still fully OPEN
  if (daysToEnd >= 0 && daysToEnd <= 3) {
    const text =
      daysToEnd === 0
        ? 'Closes Today'
        : daysToEnd === 1
        ? '1 Day Left'
        : `${daysToEnd} Days Left`;

    return {
      status: 'CLOSING_SOON',
      statusBadgeText: 'Closing Soon',
      daysRemaining: daysToEnd,
      timeRemainingText: text,
      isOpen: true,
      isClosingSoon: true,
      isUrgent: true,
      isUpcoming: false,
      isCorrectionWindow: false,
      isClosed: false,
      badgeStyle: {
        bg: 'bg-rose-50',
        text: 'text-rose-700',
        border: 'border-rose-200/90',
        dot: 'bg-rose-500 animate-pulse',
      },
    };
  }

  // 3. APPLICATIONS OPEN (> 3 days remaining)
  if (daysToEnd > 3) {
    const isWarning = daysToEnd <= 10;
    return {
      status: 'APPLICATIONS_OPEN',
      statusBadgeText: 'Open',
      daysRemaining: daysToEnd,
      timeRemainingText: `${daysToEnd} Days Left`,
      isOpen: true,
      isClosingSoon: false,
      isUrgent: false,
      isUpcoming: false,
      isCorrectionWindow: false,
      isClosed: false,
      badgeStyle: isWarning
        ? {
            bg: 'bg-amber-50',
            text: 'text-amber-700',
            border: 'border-amber-200/90',
            dot: 'bg-amber-500',
          }
        : {
            bg: 'bg-emerald-50',
            text: 'text-emerald-700',
            border: 'border-emerald-200/90',
            dot: 'bg-emerald-500',
          },
    };
  }

  // 4. Check for CORRECTION WINDOW when application period has ended (daysToEnd < 0)
  const corrStartOnly = extractDateOnly(rawCorrStart);
  const corrEndOnly = extractDateOnly(rawCorrEnd);
  if (corrStartOnly && corrEndOnly) {
    const csp = corrStartOnly.split('-').map(Number);
    const csUtc = Date.UTC(csp[0], csp[1] - 1, csp[2]);
    const cep = corrEndOnly.split('-').map(Number);
    const ceUtc = Date.UTC(cep[0], cep[1] - 1, cep[2]);

    const daysToCorrStart = Math.round((csUtc - todayUtc) / (1000 * 60 * 60 * 24));
    const daysToCorrEnd = Math.round((ceUtc - todayUtc) / (1000 * 60 * 60 * 24));

    if (daysToCorrStart <= 0 && daysToCorrEnd >= 0) {
      const text =
        daysToCorrEnd === 0
          ? 'Correction Closes Today'
          : daysToCorrEnd === 1
          ? 'Correction Ends Tomorrow'
          : `Correction Window (${daysToCorrEnd}d left)`;

      return {
        status: 'CORRECTION_WINDOW',
        statusBadgeText: 'Correction Window',
        daysRemaining: daysToCorrEnd,
        timeRemainingText: text,
        isOpen: false,
        isClosingSoon: false,
        isUrgent: false,
        isUpcoming: false,
        isCorrectionWindow: true,
        isClosed: false,
        badgeStyle: {
          bg: 'bg-amber-50',
          text: 'text-amber-700',
          border: 'border-amber-200/90',
          dot: 'bg-amber-500 animate-pulse',
        },
      };
    }
  }

  // 5. CLOSED
  return {
    status: 'CLOSED',
    statusBadgeText: 'Closed',
    daysRemaining: 0,
    timeRemainingText: 'Closed',
    isOpen: false,
    isClosingSoon: false,
    isUrgent: false,
    isUpcoming: false,
    isCorrectionWindow: false,
    isClosed: true,
    badgeStyle: {
      bg: 'bg-slate-100',
      text: 'text-slate-600',
      border: 'border-slate-200',
      dot: 'bg-slate-400',
    },
  };
}

/**
 * Computes all canonical summary statistics and card counts from a single dataset.
 * Guarantees zero divergence between card badges and header metrics.
 */
export function computeLiveFormsMetrics(
  forms: LiveForm[],
  referenceDate: Date = new Date()
): LiveFormsMetrics {
  let openCount = 0;
  let closingSoonCount = 0;
  let startingSoonCount = 0;
  let newThisWeekCount = 0;

  forms.forEach((form) => {
    // Only count forms that are published (not draft/archived)
    if (!isFormPublished(form.status)) return;

    const lifecycle = getLiveFormLifecycleStatus(form, referenceDate);

    if (lifecycle.isOpen) openCount++;
    if (lifecycle.isClosingSoon) closingSoonCount++;
    if (lifecycle.isUpcoming) startingSoonCount++;
    if (isNewThisWeek(form.created_at)) newThisWeekCount++;
  });

  return {
    openCount,
    closingSoonCount,
    startingSoonCount,
    newThisWeekCount,
  };
}

/**
 * Extracts top 'Don't Miss These' forms closing soonest from the single dataset.
 */
export function getDontMissTheseForms(
  forms: LiveForm[],
  referenceDate: Date = new Date(),
  limit: number = 3
): LiveForm[] {
  return forms
    .filter((f) => {
      if (!isFormPublished(f.status)) return false;
      const l = getLiveFormLifecycleStatus(f, referenceDate);
      return l.isOpen && !l.isClosed;
    })
    .sort((a, b) => {
      const la = getLiveFormLifecycleStatus(a, referenceDate);
      const lb = getLiveFormLifecycleStatus(b, referenceDate);
      return la.daysRemaining - lb.daysRemaining;
    })
    .slice(0, limit);
}
