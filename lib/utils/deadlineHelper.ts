import type { LiveFormCalculatedStatus } from '../types.ts';

export interface FormDeadlineInfo {
  status: LiveFormCalculatedStatus;
  statusBadgeText: string;
  daysRemaining: number;
  badgeStyle: {
    bg: string;
    text: string;
    border: string;
    dot: string;
  };
  timeRemainingText: string;
  isUrgent: boolean;
  isOpen: boolean;
  isUpcoming: boolean;
  isClosed: boolean;
}

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

/**
 * Extracts a clean date-only string in YYYY-MM-DD format from various input formats.
 * Avoids JavaScript Date timezone shifts by using pure string pattern extraction.
 *
 * Supported formats:
 * - "2026-09-30"
 * - "2026-09-30T23:59:59.000Z"
 * - "2026-09-30 23:59:59+00"
 * - "2026-9-2" -> "2026-09-02"
 * - "30/09/2026" or "30-09-2026" -> "2026-09-30"
 */
export function extractDateOnly(dateStr?: string | null): string {
  if (!dateStr) return '';
  const trimmed = String(dateStr).trim();
  if (!trimmed) return '';

  // 1. Check for YYYY-MM-DD or YYYY/MM/DD prefix
  const ymdMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (ymdMatch) {
    const year = ymdMatch[1];
    const month = ymdMatch[2].padStart(2, '0');
    const day = ymdMatch[3].padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // 2. Check for DD/MM/YYYY or DD-MM-YYYY prefix
  const dmyMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = dmyMatch[2].padStart(2, '0');
    const year = dmyMatch[3];
    return `${year}-${month}-${day}`;
  }

  return '';
}

/**
 * Gets the current date in Indian Standard Time (Asia/Kolkata) as a YYYY-MM-DD string.
 * This prevents off-by-one errors that occur between 00:00 and 05:29 IST when comparing against UTC.
 */
export function getIndianTodayDateString(referenceDate: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(referenceDate);
  } catch {
    const offsetMs = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(referenceDate.getTime() + offsetMs);
    const y = istDate.getUTCFullYear();
    const m = String(istDate.getUTCMonth() + 1).padStart(2, '0');
    const d = String(istDate.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

/**
 * Canonical Date-Only Formatter for Taiyarii Live Forms.
 * Formats a date string into "DD Mon YYYY" (e.g. "30 Sep 2026").
 *
 * Guaranteed to be 100% timezone-independent for date-only inputs:
 * "2026-09-30" ALWAYS formats as "30 Sep 2026" regardless of whether the
 * code runs in Asia/Kolkata, UTC, America/New_York, or America/Los_Angeles.
 */
export function formatIndianDate(dateStr?: string | null): string {
  if (!dateStr) return 'N/A';
  const trimmed = String(dateStr).trim();
  if (!trimmed) return 'N/A';

  // 1. Date-only pattern: YYYY-MM-DD or YYYY/MM/DD
  const ymdMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (ymdMatch) {
    const year = parseInt(ymdMatch[1], 10);
    const month = parseInt(ymdMatch[2], 10);
    const day = parseInt(ymdMatch[3], 10);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${day} ${MONTHS_SHORT[month - 1]} ${year}`;
    }
  }

  // 2. Date-only pattern: DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10);
    const year = parseInt(dmyMatch[3], 10);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${day} ${MONTHS_SHORT[month - 1]} ${year}`;
    }
  }

  // 3. Month + Year format (e.g. "December 2026", "March 2026") or textual date
  if (/^[A-Za-z]+(\s+[A-Za-z]+)?\s+\d{4}$/.test(trimmed)) {
    return trimmed;
  }

  // 4. Fallback for timestamps (e.g. audit created_at), formatting in Asia/Kolkata
  const d = new Date(trimmed);
  if (isNaN(d.getTime())) return trimmed;

  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(d);
  } catch {
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
}

/**
 * Calculates deadline status and countdown for Live Forms based on calendar dates in Indian Standard Time.
 * Keeps deadlines active through the entire end date (closes only when the calendar day has passed).
 */
export function calculateFormDeadline(
  startDateOrEndDateStr: string | null | undefined,
  endDateStr?: string | null | undefined,
  referenceDate: Date = new Date()
): FormDeadlineInfo {
  const actualEndDateStr = endDateStr !== undefined ? endDateStr : startDateOrEndDateStr;
  const actualStartDateStr = endDateStr !== undefined ? startDateOrEndDateStr : undefined;

  const todayStr = getIndianTodayDateString(referenceDate);
  const todayParts = todayStr.split('-').map(Number);
  const todayUtc = Date.UTC(todayParts[0], todayParts[1] - 1, todayParts[2]);

  const startDateOnly = extractDateOnly(actualStartDateStr);
  let daysToStart = -1;
  if (startDateOnly) {
    const sp = startDateOnly.split('-').map(Number);
    const startUtc = Date.UTC(sp[0], sp[1] - 1, sp[2]);
    daysToStart = Math.round((startUtc - todayUtc) / (1000 * 60 * 60 * 24));
  }

  const endDateOnly = extractDateOnly(actualEndDateStr);
  let daysToEnd = 0;
  if (endDateOnly) {
    const ep = endDateOnly.split('-').map(Number);
    const endUtc = Date.UTC(ep[0], ep[1] - 1, ep[2]);
    daysToEnd = Math.round((endUtc - todayUtc) / (1000 * 60 * 60 * 24));
  } else if (actualEndDateStr) {
    const end = new Date(actualEndDateStr);
    daysToEnd = Math.ceil((end.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24));
  }

  // 1. Upcoming (Start date is in the future)
  if (daysToStart > 0) {
    const text = daysToStart === 1 ? 'Starts Tomorrow' : `Starts in ${daysToStart} Days`;
    return {
      status: 'Upcoming',
      statusBadgeText: 'Upcoming',
      daysRemaining: daysToStart,
      timeRemainingText: text,
      isUrgent: false,
      isOpen: false,
      isUpcoming: true,
      isClosed: false,
      badgeStyle: {
        bg: 'bg-indigo-50',
        text: 'text-indigo-700',
        border: 'border-indigo-200/80',
        dot: 'bg-indigo-500',
      },
    };
  }

  // 2. Closed (Deadline calendar date has passed)
  if (daysToEnd < 0) {
    return {
      status: 'Closed',
      statusBadgeText: 'Closed',
      daysRemaining: 0,
      timeRemainingText: 'Closed',
      isUrgent: false,
      isOpen: false,
      isUpcoming: false,
      isClosed: true,
      badgeStyle: {
        bg: 'bg-slate-100',
        text: 'text-slate-600',
        border: 'border-slate-200',
        dot: 'bg-slate-400',
      },
    };
  }

  // 3. Urgent / Closing Soon (<= 3 days remaining)
  if (daysToEnd <= 3) {
    const text =
      daysToEnd === 0
        ? 'Closes Today'
        : daysToEnd === 1
        ? '1 Day Left'
        : `${daysToEnd} Days Left`;

    return {
      status: 'Closing Soon',
      statusBadgeText: 'Closing Soon',
      daysRemaining: daysToEnd,
      timeRemainingText: text,
      isUrgent: true,
      isOpen: true,
      isUpcoming: false,
      isClosed: false,
      badgeStyle: {
        bg: 'bg-rose-50',
        text: 'text-rose-700',
        border: 'border-rose-200/90',
        dot: 'bg-rose-500 animate-pulse',
      },
    };
  }

  // 4. Warning (4 to 10 days remaining)
  if (daysToEnd <= 10) {
    return {
      status: 'Applications Open',
      statusBadgeText: 'Open',
      daysRemaining: daysToEnd,
      timeRemainingText: `${daysToEnd} Days Left`,
      isUrgent: false,
      isOpen: true,
      isUpcoming: false,
      isClosed: false,
      badgeStyle: {
        bg: 'bg-amber-50',
        text: 'text-amber-700',
        border: 'border-amber-200/90',
        dot: 'bg-amber-500',
      },
    };
  }

  // 5. Open (> 10 days remaining)
  return {
    status: 'Applications Open',
    statusBadgeText: 'Open',
    daysRemaining: daysToEnd,
    timeRemainingText: `${daysToEnd} Days Left`,
    isUrgent: false,
    isOpen: true,
    isUpcoming: false,
    isClosed: false,
    badgeStyle: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-700',
      border: 'border-emerald-200/90',
      dot: 'bg-emerald-500',
    },
  };
}

export function isNewThisWeek(createdAtStr?: string | null): boolean {
  if (!createdAtStr) return false;
  const created = new Date(createdAtStr);
  const now = new Date();
  const diffDays = (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= 7;
}
