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

export function calculateFormDeadline(
  startDateStr: string,
  endDateStr: string
): FormDeadlineInfo {
  const now = new Date();
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);

  const msPerDay = 1000 * 60 * 60 * 24;
  const timeToStart = start.getTime() - now.getTime();
  const timeToEnd = end.getTime() - now.getTime();

  const daysToStart = Math.ceil(timeToStart / msPerDay);
  const daysToEnd = Math.ceil(timeToEnd / msPerDay);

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

export function formatIndianDate(dateStr?: string | null): string {
  if (!dateStr) return "N/A";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}
