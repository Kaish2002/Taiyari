import { getLiveFormLifecycleStatus, type LifecycleInput } from './liveFormsService.ts';

/**
 * Forms that the admin keeps at the top of the Live Forms page.
 * Stored as an ordered list of form ids in website_settings under this key.
 */
export const PRIORITY_SETTING_KEY = 'live_forms_priority';

/** Reads the stored value. Anything unexpected counts as no priority forms. */
export function parsePriorityIds(value: unknown): string[] {
  const ids = (value as { ids?: unknown } | null | undefined)?.ids;
  if (!Array.isArray(ids)) return [];
  return Array.from(new Set(ids.filter((id): id is string => typeof id === 'string' && id !== '')));
}

/** A priority form keeps its place while students can apply or are waiting for it to open. */
export function canStayOnTop(form: LifecycleInput): boolean {
  const status = getLiveFormLifecycleStatus(form);
  return status.isOpen || status.isUpcoming;
}

/** Splits a list into the priority forms, in the admin's order, and everything else in the order it came. */
export function splitByPriority<T extends LifecycleInput & { id: string }>(forms: T[], priorityIds: string[]): { top: T[]; rest: T[] } {
  const byId = new Map(forms.map((form) => [form.id, form]));
  const top = priorityIds.map((id) => byId.get(id)).filter((form): form is T => form !== undefined && canStayOnTop(form));
  const onTop = new Set(top.map((form) => form.id));
  return { top, rest: forms.filter((form) => !onTop.has(form.id)) };
}

/** Moves one id up (-1) or down (+1). Moves past either end change nothing. */
export function movePriority(ids: string[], id: string, step: -1 | 1): string[] {
  const from = ids.indexOf(id);
  const to = from + step;
  if (from === -1 || to < 0 || to >= ids.length) return ids;
  const next = [...ids];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}
