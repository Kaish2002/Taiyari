/**
 * Several live form fields are stored as one line of text ("SC/ST: 5 years, OBC: 3 years").
 * The public page shows them as tables and steps, and the admin editor edits them as rows.
 * Both sides read and write the text through this file, so they always agree on the format.
 */

export interface PairRow {
  label: string;
  value: string;
}

export type PairKind = 'fee' | 'relaxation';

const PAIR = /^(.{1,60}?)\s*(?::|=|\s[–—-]\s)\s*(.+)$/;

function splitPairs(text: string, kind: PairKind): string[] {
  // Fee amounts hold commas ("₹1,000"), so only relaxation text is split on them.
  const separator = kind === 'fee' ? /\s*(?:\||;|\n)\s*/ : /\s*(?:,(?![^()]*\))|;|\n|\|)\s*/;
  return text.split(separator).map((p) => p.trim()).filter(Boolean);
}

/** Reads "Label: value" text into rows. Returns null when any part is free text. */
export function parsePairs(text: string | null | undefined, kind: PairKind): PairRow[] | null {
  if (!text || !text.trim()) return [];
  const rows: PairRow[] = [];
  for (const part of splitPairs(text, kind)) {
    const m = part.match(PAIR);
    if (!m) return null;
    rows.push({ label: m[1].trim(), value: m[2].trim() });
  }
  return rows;
}

function tidyValue(value: string, kind: PairKind): string {
  const v = value.trim();
  if (kind === 'fee') return /^\d[\d,]*(\.\d+)?$/.test(v) ? `₹${v}` : v;
  return /^\d+$/.test(v) ? `${v} years` : v;
}

/** Writes rows back to text. Rows that are not complete yet are left out. */
export function joinPairs(rows: PairRow[], kind: PairKind): string {
  return rows
    .filter((r) => r.label.trim() && r.value.trim())
    .map((r) => `${r.label.trim()}: ${tidyValue(r.value, kind)}`)
    .join(kind === 'fee' ? ' | ' : ', ');
}

const tidyStep = (step: string) => step.replace(/^\d+[.)]\s*/, '').trim();

/** Splits a selection process into its steps, without judging whether they read well as steps. */
export function listSteps(text?: string | null): string[] {
  if (!text) return [];
  // Text written with arrows or new lines keeps its commas: "PET, PST → Written test" is two steps.
  const separator = /→|->|\n/.test(text)
    ? /\s*(?:→|->|\n)\s*/
    : /\s*(?:>|;|,(?![^()]*\))|\bfollowed by\b|\bthen\b)\s*/i;
  return text.split(separator).map(tidyStep).filter(Boolean);
}

/** Steps for the public page. Empty when the text is a sentence rather than a list of steps. */
export function splitSteps(text?: string | null): string[] {
  const steps = listSteps(text);
  return steps.length >= 2 && steps.every((s) => s.length <= 70) ? steps : [];
}

export function joinSteps(steps: string[]): string {
  return steps.map((s) => s.trim()).filter(Boolean).join(' → ');
}

/** Web address made from a title. Empty when the title has no English letters or digits. */
export function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}
