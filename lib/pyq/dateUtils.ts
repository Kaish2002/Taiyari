/**
 * Date and Timestamp Utilities for PYQ Content Management
 * Ensures consistent rendering of exact database timestamps in local format (e.g., "10 Sep 2026 · 2:42 PM")
 * and provides immutable date range filtering helpers.
 */

export interface FormattedPyqTimestamp {
  date: string;       // e.g. "10 Sep 2026"
  time: string;       // e.g. "2:42 PM"
  combined: string;   // e.g. "10 Sep 2026 · 2:42 PM"
  iso: string;
}

/**
 * Formats an ISO database timestamp into exact date and time strings.
 * Never derives time from browser clock or filename.
 */
export function formatPyqTimestamp(isoString?: string | null): FormattedPyqTimestamp {
  if (!isoString) {
    return { date: '—', time: '—', combined: '—', iso: '' };
  }

  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) {
      return { date: '—', time: '—', combined: '—', iso: String(isoString) };
    }

    // Format Date: "10 Sep 2026"
    const dateStr = d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    // Format Time: "2:42 PM" (12-hour format with uppercase AM/PM)
    const timeStr = d.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    return {
      date: dateStr,
      time: timeStr,
      combined: `${dateStr} · ${timeStr}`,
      iso: isoString,
    };
  } catch {
    return { date: '—', time: '—', combined: '—', iso: String(isoString) };
  }
}

/**
 * Filter type for quick upload-date filtering
 */
export type DateQuickFilter = 'all' | 'today' | 'yesterday' | 'last_7_days' | 'this_month' | 'custom';

/**
 * Checks if a given ISO timestamp falls within the specified date filter.
 */
export function matchesDateFilter(
  isoString: string | undefined | null,
  filter: DateQuickFilter,
  customRange?: { start?: string; end?: string }
): boolean {
  if (!isoString) return false;
  if (filter === 'all') return true;

  try {
    const targetDate = new Date(isoString);
    if (isNaN(targetDate.getTime())) return false;

    const now = new Date();

    const startOfDay = (d: Date) => {
      const res = new Date(d);
      res.setHours(0, 0, 0, 0);
      return res;
    };

    const endOfDay = (d: Date) => {
      const res = new Date(d);
      res.setHours(23, 59, 59, 999);
      return res;
    };

    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);

    switch (filter) {
      case 'today':
        return targetDate >= todayStart && targetDate <= todayEnd;

      case 'yesterday': {
        const yStart = new Date(todayStart);
        yStart.setDate(yStart.getDate() - 1);
        const yEnd = new Date(todayEnd);
        yEnd.setDate(yEnd.getDate() - 1);
        return targetDate >= yStart && targetDate <= yEnd;
      }

      case 'last_7_days': {
        const past7 = new Date(todayStart);
        past7.setDate(past7.getDate() - 7);
        return targetDate >= past7 && targetDate <= todayEnd;
      }

      case 'this_month': {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
        return targetDate >= monthStart && targetDate <= todayEnd;
      }

      case 'custom': {
        if (!customRange) return true;
        let valid = true;
        if (customRange.start) {
          const cStart = startOfDay(new Date(customRange.start));
          if (targetDate < cStart) valid = false;
        }
        if (customRange.end) {
          const cEnd = endOfDay(new Date(customRange.end));
          if (targetDate > cEnd) valid = false;
        }
        return valid;
      }

      default:
        return true;
    }
  } catch {
    return false;
  }
}
