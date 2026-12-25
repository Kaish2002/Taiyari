import type { LiveForm, LiveNotificationSettings, NotificationItem } from '../types.ts';
import { getLiveFormLifecycleStatus, isFormPublished, formatVacanciesDisplay } from '../live-forms/liveFormsService.ts';
import { formatIndianDate } from './deadlineHelper.ts';
import { filterActiveNotifications } from './notificationsSchedule.ts';

/** How many of the newest live forms the homepage strip shows by itself. */
export const AUTO_JOB_COUNT = 3;

export const JOB_NOTIFICATION_COLUMNS =
  'id, slug, title, vacancies, application_start_date, application_last_date, status, publication_status, created_at, published_at';

export type JobNotificationForm = Pick<
  LiveForm,
  'id' | 'slug' | 'title' | 'vacancies' | 'application_start_date' | 'application_last_date' | 'status' | 'publication_status' | 'created_at'
> & { published_at?: string | null };

/** Saved settings from before this option existed have no value for it, and count as on. */
export function showsLatestJobs(settings: Pick<LiveNotificationSettings, 'autoJobs'>): boolean {
  return settings.autoJobs !== false;
}

/** A form saved as a draft first counts from the day it went live. */
function addedAt(form: JobNotificationForm): number {
  return Date.parse(form.published_at || form.created_at) || 0;
}

function describeForm(form: JobNotificationForm, now: Date): string {
  const { count } = formatVacanciesDisplay(form.vacancies);
  const dates = getLiveFormLifecycleStatus(form, now).isUpcoming
    ? `Apply from ${formatIndianDate(form.application_start_date)}`
    : `Apply by ${formatIndianDate(form.application_last_date)}`;
  return `${form.title}: ${count ? `${count.toLocaleString('en-IN')} ${count === 1 ? 'Post' : 'Posts'}, ` : ''}${dates}`;
}

/** The newest live forms that students can still apply to, as strip items. */
export function buildJobNotifications(
  forms: JobNotificationForm[],
  { now = new Date(), skipUrls = [] }: { now?: Date; skipUrls?: string[] } = {}
): NotificationItem[] {
  return forms
    .filter((form) => {
      if (!isFormPublished(form) || skipUrls.includes(`/live-forms/${form.slug}`)) return false;
      const { isOpen, isUpcoming } = getLiveFormLifecycleStatus(form, now);
      return isOpen || isUpcoming;
    })
    .sort((a, b) =>
      addedAt(b) - addedAt(a)
      // Forms imported together share one time, so the most recent start date goes first
      || String(b.application_start_date ?? '').localeCompare(String(a.application_start_date ?? ''))
      || a.id.localeCompare(b.id))
    .slice(0, AUTO_JOB_COUNT)
    .map((form, idx) => ({
      id: `job-${form.id}`,
      text: describeForm(form, now),
      url: `/live-forms/${form.slug}`,
      isExternal: false,
      enabled: true,
      important: false,
      order: idx + 1,
    }));
}

/** Everything the strip shows: custom items first, then the latest jobs. */
export function getStripItems(
  settings: Pick<LiveNotificationSettings, 'items' | 'autoJobs'>,
  forms: JobNotificationForm[],
  now: Date = new Date()
): NotificationItem[] {
  const custom = filterActiveNotifications(settings.items, now);
  if (!showsLatestJobs(settings)) return custom;
  // A custom item that links to a form replaces the automatic one for it
  return [...custom, ...buildJobNotifications(forms, { now, skipUrls: custom.map((item) => item.url) })];
}
