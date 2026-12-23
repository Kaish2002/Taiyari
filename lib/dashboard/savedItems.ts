import type { LiveForm } from '../types.ts';
import { getLiveFormLifecycleStatus } from '../live-forms/liveFormsService.ts';

export interface SavedItem {
  id: string;
  kind: 'form' | 'question' | 'other';
  title: string;
  detail: string;
  href: string;
  /** Only for a form. */
  form?: { category: string | null; lastDate: string | null; isClosed: boolean; isUrgent: boolean };
}

/** A saved question is stored cut off after 80 characters, which can be in the middle of a formula. */
const withoutHalfFormula = (text: string) => ((text.match(/\$/g) ?? []).length % 2 === 1 ? `${text.slice(0, text.lastIndexOf('$')).trim()}…` : text);

const daysLeft = (days: number) => (days === 0 ? 'Last day' : days === 1 ? '1 day left' : `${days} days left`);

type FormDates = Pick<LiveForm, 'id' | 'slug' | 'title' | 'category' | 'application_start_date' | 'application_last_date' | 'correction_start_date' | 'correction_last_date'>;

/** A form that is still open, or what was stored with the bookmark of one that has closed. */
function formItem(id: string, form: FormDates | undefined, stored: any): SavedItem {
  const status = form && getLiveFormLifecycleStatus(form);
  const slug = form?.slug ?? stored.slug;
  return {
    id,
    kind: 'form',
    title: form?.title ?? stored.title ?? 'Saved form',
    detail: !status || status.isClosed ? 'Closed' : status.isUpcoming ? 'Opens soon' : status.isCorrectionWindow ? 'Only corrections' : daysLeft(status.daysRemaining),
    href: slug ? `/live-forms/${slug}` : '/bookmarks',
    form: {
      category: form?.category ?? stored.category ?? null,
      lastDate: form?.application_last_date ?? stored.last_date ?? null,
      isClosed: !status || status.isClosed,
      isUrgent: Boolean(status?.isOpen && status.isUrgent),
    },
  };
}

/** Bookmarks as the dashboard lists them, closed forms last. The dates of a form come from the form itself, because they can be extended. */
export function savedItems(bookmarks: readonly any[], openForms: readonly FormDates[]): SavedItem[] {
  const items = bookmarks.map((bookmark): SavedItem => {
    const about = bookmark.metadata ?? {};
    if (bookmark.content_type === 'live_form') return formItem(bookmark.id, openForms.find((form) => form.id === bookmark.content_id), about);
    if (bookmark.content_type === 'question') {
      return { id: bookmark.id, kind: 'question', title: withoutHalfFormula(about.title || about.question_text || 'Saved question'), detail: about.subject || about.exam || 'Question', href: `/pyqs/practice?qid=${bookmark.content_id}` };
    }
    return { id: bookmark.id, kind: 'other', title: about.title || 'Saved item', detail: about.subject || 'Saved', href: '/bookmarks' };
  });
  return items.sort((a, b) => Number(Boolean(a.form?.isClosed)) - Number(Boolean(b.form?.isClosed)));
}
