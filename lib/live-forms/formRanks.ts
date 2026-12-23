import type { LiveForm } from '../types.ts';
import { sortForms } from './catalogFilters.ts';
import { getLiveFormLifecycleStatus } from './liveFormsService.ts';
import { canStayOnTop, parsePriorityIds, PRIORITY_SETTING_KEY } from './priorityForms.ts';

/**
 * Places that the admin gave to single forms in the list of the Live Forms page.
 * Stored as form id and rank in website_settings under this key.
 */
export const RANKS_SETTING_KEY = 'live_forms_ranks';

/** Form id to rank, counted from 1. A form without a rank follows its last date. */
export type FormRanks = Record<string, number>;

/** Reads the stored value. Anything unexpected counts as no rank. */
export function parseRanks(value: unknown): FormRanks {
  const ranks = (value as { ranks?: unknown } | null | undefined)?.ranks;
  if (!ranks || typeof ranks !== 'object' || Array.isArray(ranks)) return {};
  return Object.fromEntries(Object.entries(ranks).filter(([, rank]) => Number.isInteger(rank) && rank > 0));
}

export const LIST_SETTING_KEYS = [PRIORITY_SETTING_KEY, RANKS_SETTING_KEY];

/** Both settings of the Live Forms page from their rows in website_settings. */
export function parseListSettings(rows: { key: string; value: unknown }[] | null): { priorityIds: string[]; ranks: FormRanks } {
  const stored = (key: string) => rows?.find((row) => row.key === key)?.value;
  return { priorityIds: parsePriorityIds(stored(PRIORITY_SETTING_KEY)), ranks: parseRanks(stored(RANKS_SETTING_KEY)) };
}

/**
 * The list as students see it first. A ranked form holds its place, and the others fill the places
 * between by last date: open forms, then the ones that open later. Closed forms come last.
 */
export function orderByRank(forms: LiveForm[], ranks: FormRanks): LiveForm[] {
  const byDate = sortForms(forms, 'deadline_soonest');
  const isOpen = (form: LiveForm) => getLiveFormLifecycleStatus(form).isOpen;
  const current = byDate.filter(canStayOnTop);
  const free = [...current.filter(isOpen), ...current.filter((form) => !isOpen(form))].filter((form) => !(form.id in ranks));

  // When a ranked form closes or is deleted, the ranked forms after it move up
  let gone = 0;
  const ranked = Object.entries(ranks)
    .sort(([, a], [, b]) => a - b)
    .flatMap(([id, rank]) => {
      const form = current.find((other) => other.id === id);
      if (!form) gone += 1;
      return form ? [{ form, place: rank - gone }] : [];
    });

  const list: LiveForm[] = [];
  while (ranked.length > 0 || free.length > 0) {
    const isRankedNext = free.length === 0 || ranked[0]?.place <= list.length + 1;
    list.push(isRankedNext ? ranked.shift()!.form : free.shift()!);
  }
  return [...list, ...byDate.filter((form) => !canStayOnTop(form))];
}

/** The number of every open or upcoming form in that list. */
export function formPlaces(forms: LiveForm[], ranks: FormRanks): Map<string, number> {
  return new Map(orderByRank(forms, ranks).filter(canStayOnTop).map((form, index) => [form.id, index + 1]));
}

/**
 * Moves a form to a place in the list, or back to the order by last date with null.
 * The other ranked forms keep the place that they have after the move.
 */
export function placeForm(forms: LiveForm[], ranks: FormRanks, id: string, place: number | null): FormRanks {
  const order = Array.from(formPlaces(forms, ranks).keys()).filter((other) => other !== id);
  if (place !== null) order.splice(Math.max(place, 1) - 1, 0, id);
  return Object.fromEntries(order.map((other, index): [string, number] => [other, index + 1]).filter(([other]) => other === id || other in ranks));
}
