export type Lang = 'en' | 'hi';

/** One string for both languages (numbers, codes), or [English, Hindi]. */
export type Text = string | readonly [en: string, hi: string];

export const pick = (text: Text, lang: Lang): string => (typeof text === 'string' ? text : text[lang === 'en' ? 0 : 1]);

export interface MapBlock {
  name: Text;
  note: Text;
  /** Share of the row's width */
  weight: number;
}

export type Section = { id: string; title: Text; intro?: Text; note?: Text } & (
  | { kind: 'table'; head?: Text[]; rows: Text[][] }
  | { kind: 'topics'; groups: { name: Text; meta?: Text; topics: Text[] }[] }
  | { kind: 'cutoff'; from: Text; to: Text; min: number; max: number; ticks: number[]; sets: { name: Text; rows: { category: string; from: number; to: number }[] }[] }
  | { kind: 'bars'; rows: { name: Text; percent: number; value: Text }[] }
  | { kind: 'steps'; items: Text[] }
  | { kind: 'tips'; items: Text[] }
  | { kind: 'papers'; groups: { name: Text; papers: [code: string, name: string][] }[] }
  | { kind: 'text' }
);

export interface SyllabusGuide {
  slug: string;
  /** The exam's page under /live-forms */
  formSlug: string;
  exam: Text;
  heading: Text;
  seoTitle: Text;
  description: Text;
  lead: Text;
  lastDate: string;
  /** Set only when the fee closes before the form does */
  feeLastDate?: string;
  updated: string;
  stats: { value: Text; label: Text }[];
  map: MapBlock[][];
  sections: Section[];
  faqs: { q: Text; a: Text }[];
  sources: { name: Text; url: string }[];
}
