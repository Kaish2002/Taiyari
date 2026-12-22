/**
 * Pure helpers for comparing questions. No app imports, so they can be used by the
 * browser, API routes and unit tests alike.
 */

const HTML_TAG = /<\/?(?:p|br|b|i|u|em|strong|span|div|sub|sup|ul|ol|li)(?:\s[^<>]*)?\/?>/gi;

/**
 * Comparison key for a question statement or option. Case, spacing, formatting tags and
 * sentence punctuation are ignored. Letters of every script (Hindi included) and maths
 * operators are kept, so "2 + 3" and "2 - 3" are different and Hindi text is not erased.
 */
export function normalizeQuestionText(text: string | null | undefined): string {
  return (text || '')
    .normalize('NFC')
    .toLowerCase()
    .replace(HTML_TAG, '')
    .replace(/[\s\u200b-\u200d\ufeff.,;:!?'"`“”‘’।_]/g, '');
}

/** True when both questions offer the same options, in any order. */
export function hasSameOptions(
  a: Array<string | null | undefined>,
  b: Array<string | null | undefined>
): boolean {
  const key = (list: Array<string | null | undefined>) =>
    list.map(normalizeQuestionText).filter(Boolean).sort().join('\u0001');
  return key(a) === key(b);
}
