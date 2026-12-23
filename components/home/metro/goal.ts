import { getIndianTodayDateString } from '@/lib/utils/deadlineHelper';

const DAY = 24 * 60 * 60 * 1000;

/** "23 May 2027", or "20 August" without the year. */
export const dayText = (date: string, hasYear = true): string =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', ...(hasYear ? { year: 'numeric' as const } : {}), timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));

/** Whole days from today in India. Negative when the day is over. */
export const daysUntil = (date: string): number => Math.round((Date.parse(date) - Date.parse(getIndianTodayDateString())) / DAY);

export function daysLeftText(date: string): string | null {
  const days = daysUntil(date);
  return days < 0 ? null : days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `${days} days left`;
}
