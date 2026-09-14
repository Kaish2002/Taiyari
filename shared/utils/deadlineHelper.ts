import { LiveFormCalculatedStatus } from "../types";

export interface FormDeadlineInfo {
  status: LiveFormCalculatedStatus;
  statusBadgeText: string;
  daysRemaining: number;
  timeRemainingText: string;
  isUrgent: boolean;
  isOpen: boolean;
  isUpcoming: boolean;
  isClosed: boolean;
}

const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

/**
 * Extracts a clean date-only string in YYYY-MM-DD format from various input formats.
 * Avoids JavaScript Date timezone shifts by using pure string pattern extraction.
 */
export function extractDateOnly(dateStr?: string | null): string {
  if (!dateStr) return "";
  const trimmed = String(dateStr).trim();
  if (!trimmed) return "";

  const ymdMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (ymdMatch) {
    const year = ymdMatch[1];
    const month = ymdMatch[2].padStart(2, "0");
    const day = ymdMatch[3].padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  const dmyMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, "0");
    const month = dmyMatch[2].padStart(2, "0");
    const year = dmyMatch[3];
    return `${year}-${month}-${day}`;
  }

  return "";
}

/**
 * Gets the current date in Indian Standard Time (Asia/Kolkata) as a YYYY-MM-DD string.
 */
export function getIndianTodayDateString(referenceDate: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(referenceDate);
  } catch {
    const offsetMs = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(referenceDate.getTime() + offsetMs);
    const y = istDate.getUTCFullYear();
    const m = String(istDate.getUTCMonth() + 1).padStart(2, "0");
    const d = String(istDate.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
}

/**
 * Canonical Date-Only Formatter for Taiyarii Live Forms.
 * Formats a date string into "DD Mon YYYY" (e.g. "30 Sep 2026").
 * Guaranteed to be 100% timezone-independent for date-only inputs.
 */
export function formatIndianDate(dateStr?: string | null): string {
  if (!dateStr) return "N/A";
  const trimmed = String(dateStr).trim();
  if (!trimmed) return "N/A";

  const ymdMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (ymdMatch) {
    const year = parseInt(ymdMatch[1], 10);
    const month = parseInt(ymdMatch[2], 10);
    const day = parseInt(ymdMatch[3], 10);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${day} ${MONTHS_SHORT[month - 1]} ${year}`;
    }
  }

  const dmyMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10);
    const year = parseInt(dmyMatch[3], 10);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${day} ${MONTHS_SHORT[month - 1]} ${year}`;
    }
  }

  if (/^[A-Za-z]+(\s+[A-Za-z]+)?\s+\d{4}$/.test(trimmed)) {
    return trimmed;
  }

  const d = new Date(trimmed);
  if (isNaN(d.getTime())) return trimmed;

  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(d);
  } catch {
    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }
}

/**
 * Calculates deadline status and countdown for Live Forms based on calendar dates in Indian Standard Time.
 */
export function calculateFormDeadline(
  startDateOrEndDateStr: string | null | undefined,
  endDateStr?: string | null | undefined,
  referenceDate: Date = new Date()
): FormDeadlineInfo {
  const actualEndDateStr = endDateStr !== undefined ? endDateStr : startDateOrEndDateStr;
  const actualStartDateStr = endDateStr !== undefined ? startDateOrEndDateStr : undefined;

  const todayStr = getIndianTodayDateString(referenceDate);
  const todayParts = todayStr.split("-").map(Number);
  const todayUtc = Date.UTC(todayParts[0], todayParts[1] - 1, todayParts[2]);

  const startDateOnly = extractDateOnly(actualStartDateStr);
  let daysToStart = -1;
  if (startDateOnly) {
    const sp = startDateOnly.split("-").map(Number);
    const startUtc = Date.UTC(sp[0], sp[1] - 1, sp[2]);
    daysToStart = Math.round((startUtc - todayUtc) / (1000 * 60 * 60 * 24));
  }

  const endDateOnly = extractDateOnly(actualEndDateStr);
  let daysToEnd = 0;
  if (endDateOnly) {
    const ep = endDateOnly.split("-").map(Number);
    const endUtc = Date.UTC(ep[0], ep[1] - 1, ep[2]);
    daysToEnd = Math.round((endUtc - todayUtc) / (1000 * 60 * 60 * 24));
  } else if (actualEndDateStr) {
    const end = new Date(actualEndDateStr);
    daysToEnd = Math.ceil((end.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24));
  }

  if (daysToStart > 0) {
    const text = daysToStart === 1 ? "Starts Tomorrow" : `Starts in ${daysToStart} Days`;
    return {
      status: "Upcoming",
      statusBadgeText: "Upcoming",
      daysRemaining: daysToStart,
      timeRemainingText: text,
      isUrgent: false,
      isOpen: false,
      isUpcoming: true,
      isClosed: false
    };
  }

  if (daysToEnd < 0) {
    return {
      status: "Closed",
      statusBadgeText: "Closed",
      daysRemaining: 0,
      timeRemainingText: "Closed",
      isUrgent: false,
      isOpen: false,
      isUpcoming: false,
      isClosed: true
    };
  }

  if (daysToEnd <= 3) {
    const text =
      daysToEnd === 0
        ? "Closes Today"
        : daysToEnd === 1
        ? "1 Day Left"
        : `${daysToEnd} Days Left`;

    return {
      status: "Closing Soon",
      statusBadgeText: "Closing Soon",
      daysRemaining: daysToEnd,
      timeRemainingText: text,
      isUrgent: true,
      isOpen: true,
      isUpcoming: false,
      isClosed: false
    };
  }

  return {
    status: "Applications Open",
    statusBadgeText: "Open",
    daysRemaining: daysToEnd,
    timeRemainingText: `${daysToEnd} Days Left`,
    isUrgent: false,
    isOpen: true,
    isUpcoming: false,
    isClosed: false
  };
}

export function isNewThisWeek(createdAtStr?: string | null): boolean {
  if (!createdAtStr) return false;
  const created = new Date(createdAtStr);
  const now = new Date();
  const diffDays = (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= 7;
}
