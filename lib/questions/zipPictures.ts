/**
 * Question files inside a ZIP name their pictures by file ("images/q1.png"). These helpers find
 * those names, wherever they stand in the question, and swap them for the stored addresses.
 */

/** Fields that hold a picture: question_image, option_a_image, options[].image, image_url... */
const PICTURE_FIELD = /(^|_)(image|images|img)(_url|_path)?$/i;

/** A picture given by file name. Web addresses and embedded data need no file. */
export function isPictureFileName(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '' && !/^(https?:|data:)/i.test(value.trim());
}

/** Copies a question file, passing every picture file name through `swap`. */
export function swapPictures<T>(value: T, swap: (name: string) => string, isPicture = false): T {
  if (typeof value === 'string') return (isPicture && isPictureFileName(value) ? swap(value) : value) as T;
  if (Array.isArray(value)) return value.map((item) => swapPictures(item, swap, isPicture)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, swapPictures(item, swap, isPicture || PICTURE_FIELD.test(key))])
    ) as T;
  }
  return value;
}

/** The same for a CSV that was read into rows, the first one holding the column names. */
export function swapCsvPictures(table: string[][], swap: (name: string) => string): string[][] {
  const [headers = [], ...rows] = table;
  const isPicture = headers.map((h) => PICTURE_FIELD.test(h.trim().replace(/[\s-]+/g, '_')));
  return [headers, ...rows.map((row) => row.map((cell, i) => (isPicture[i] && isPictureFileName(cell) ? swap(cell) : cell)))];
}

export const toCsv = (table: string[][]) =>
  table.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');

/**
 * Finds the file a question means. The whole ZIP may sit in a folder, and the "images/" part may
 * be left out. Null when there is no such file, or when several would fit.
 */
export function findPicture(paths: string[], name: string): string | null {
  const wanted = name.trim().replace(/\\/g, '/').replace(/^(\.?\/)+/, '');
  if (paths.includes(wanted)) return wanted;
  const inFolder = paths.filter((p) => p.endsWith(`/${wanted}`));
  const matches = inFolder.length > 0 ? inFolder : paths.filter((p) => p.split('/').pop() === wanted.split('/').pop());
  return matches.length === 1 ? matches[0] : null;
}
