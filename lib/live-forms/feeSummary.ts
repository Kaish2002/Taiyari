/**
 * Helpers that turn the free-text `application_fee` field of a live form into
 * something compact enough for a card ("₹0 – ₹100") and a category table for
 * the detail page. The field is typed as a string but older rows can hold an
 * object, so both shapes are accepted.
 */

export interface FeeRow {
  category: string;
  amount: string;
}

const FREE_PATTERN = /\b(nil|exempt(ed)?|no fee|free|not applicable)\b/i;

function toText(fee: unknown, feeDetails?: string | null): string {
  if (fee && typeof fee === 'object') {
    return Object.entries(fee as Record<string, unknown>)
      .map(([k, v]) => {
        const label = k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        const val = typeof v === 'number' || (typeof v === 'string' && /^\d+(\.\d+)?$/.test(v)) ? `₹${v}` : String(v);
        return `${label}: ${val}`;
      })
      .join(' | ');
  }
  const str = fee === undefined || fee === null ? '' : String(fee).trim();
  if (!str || str === '[object Object]') {
    return feeDetails && feeDetails !== '[object Object]' ? feeDetails.trim() : '';
  }
  return str;
}

/** Splits fee text into category rows, e.g. "General/OBC: ₹100 | SC/ST: Nil". */
export function parseFeeRows(fee: unknown, feeDetails?: string | null): FeeRow[] {
  const text = toText(fee, feeDetails);
  if (!text) return [];

  const parts = text
    .split(/\s*(?:\||;|\n)\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

  const rows: FeeRow[] = [];
  for (const part of parts) {
    const m = part.match(/^(.{2,60}?)\s*(?::|=|–|—|\s-\s)\s*(.+)$/);
    if (m && !/^\s*(₹|rs)/i.test(m[1])) {
      let amount = m[2].trim();
      if (/^\d+(\.\d+)?(\/-)?$/.test(amount)) amount = `₹${amount.replace('/-', '')}`;
      rows.push({ category: m[1].trim(), amount });
    } else {
      return [];
    }
  }
  return rows.length >= 1 ? rows : [];
}

function amounts(text: string): number[] {
  const found: number[] = [];
  const re = /(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)|([\d,]+(?:\.\d+)?)\s*(?:\/-|rupees)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const n = Number((m[1] || m[2]).replace(/,/g, ''));
    if (!Number.isNaN(n)) found.push(n);
  }
  return found;
}

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/**
 * Short fee label for cards. Returns e.g. "₹100", "₹0 – ₹750" or "Free".
 * Falls back to a trimmed version of the original text, or "See notice".
 */
export function summarizeFee(fee: unknown, feeDetails?: string | null): { label: string; hint?: string } {
  const text = toText(fee, feeDetails);
  if (!text) return { label: 'See notice' };

  const rows = parseFeeRows(fee, feeDetails);
  const values = rows.length
    ? rows.flatMap((r) => {
        const a = amounts(r.amount);
        if (a.length) return a;
        if (FREE_PATTERN.test(r.amount)) return [0];
        const bare = r.amount.match(/^\s*(\d[\d,]*)\s*$/);
        return bare ? [Number(bare[1].replace(/,/g, ''))] : [];
      })
    : [...amounts(text), ...(FREE_PATTERN.test(text) ? [0] : [])];

  if (values.length === 0) {
    if (/^\d+$/.test(text)) return { label: inr(Number(text)) };
    return { label: text.length > 18 ? `${text.slice(0, 16).trim()}…` : text };
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max === 0) return { label: 'Free', hint: 'No application fee' };
  if (min === max) return { label: inr(max) };
  return { label: `${inr(min)} – ${inr(max)}`, hint: 'Varies by category' };
}
