import { LiveFormCalculatedStatus } from '@/lib/types';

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

export function calculateFormDeadline(
  startDateOrEndDateStr: string | null | undefined,
  endDateStr?: string | null | undefined
): FormDeadlineInfo {
  const actualEndDateStr = endDateStr !== undefined ? endDateStr : startDateOrEndDateStr;
  const actualStartDateStr = endDateStr !== undefined ? startDateOrEndDateStr : undefined;

  const now = new Date();
  const end = actualEndDateStr ? new Date(actualEndDateStr) : new Date();
  const start = actualStartDateStr ? new Date(actualStartDateStr) : null;

  const msPerDay = 1000 * 60 * 60 * 24;
  const timeToStart = start ? start.getTime() - now.getTime() : -1;
  const timeToEnd = end.getTime() - now.getTime();

  const daysToStart = start ? Math.ceil(timeToStart / msPerDay) : -1;
  const daysToEnd = Math.ceil(timeToEnd / msPerDay);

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

  // 2. Closed (Deadline has passed)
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

export function formatIndianDate(dateStr?: string | null): string {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
