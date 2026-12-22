/** Admin-only question numbers such as AP11 (subject prefix) or A308 (questions from before prefixes). */

const CODE = /^\s*([a-z]{1,4})\s*-?\s*0*(\d{1,9})\s*$/i;

/** Two to four letters: single letters belong to the old A (question) and B (paper) codes. */
export function isValidQuestionPrefix(prefix: string): boolean {
  return /^[A-Z]{2,4}$/.test(prefix);
}

/** "ap 11" -> "AP11", "a12" -> "A012". Null when the text is not a code. */
export function parseQuestionCode(text: string): { prefix: string; code: string } | null {
  const match = text.match(CODE);
  if (!match) return null;
  const prefix = match[1].toUpperCase();
  const number = parseInt(match[2], 10);
  // The old codes are padded to three digits
  const digits = prefix.length === 1 ? String(number).padStart(3, '0') : String(number);
  return { prefix, code: `${prefix}${digits}` };
}

/** Shortens a list of codes for display: ["AP1","AP2","AP3","AC7"] -> "AC7, AP1–AP3". */
export function summarizeCodes(codes: string[]): string {
  const byPrefix = new Map<string, number[]>();
  for (const code of codes) {
    const match = code.match(/^([A-Z]+)(\d+)$/);
    if (match) byPrefix.set(match[1], [...(byPrefix.get(match[1]) || []), parseInt(match[2], 10)]);
  }
  const parts: string[] = [];
  for (const [prefix, numbers] of Array.from(byPrefix).sort(([a], [b]) => a.localeCompare(b))) {
    const show = (n: number) => `${prefix}${prefix.length === 1 ? String(n).padStart(3, '0') : n}`;
    const sorted = [...numbers].sort((a, b) => a - b);
    let start = 0;
    for (let i = 1; i <= sorted.length; i++) {
      if (i < sorted.length && sorted[i] === sorted[i - 1] + 1) continue;
      parts.push(i - start > 1 ? `${show(sorted[start])}–${show(sorted[i - 1])}` : show(sorted[start]));
      start = i;
    }
  }
  return parts.join(', ');
}
