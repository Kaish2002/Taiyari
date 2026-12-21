/**
 * TaiyariBook: brand + exam configuration for branded PYQ PDFs.
 * To brand another exam, add one entry to EXAM_BRANDS. Nothing else changes.
 */
import { DEFAULT_SOCIAL_CHANNELS } from '../../config/socialChannels.ts';

export const BRAND = {
  site: 'https://www.taiyaribook.in',
  siteLabel: 'www.taiyaribook.in',
  tagline: 'Prepare Smart. Practice More. Succeed.',
  whatsapp: DEFAULT_SOCIAL_CHANNELS.whatsapp.url,
  instagram: DEFAULT_SOCIAL_CHANNELS.instagram,
  youtube: DEFAULT_SOCIAL_CHANNELS.youtube,
};

export type ExamKey = 'ssc-cgl' | 'upsc' | 'neet';

export interface ExamBrand {
  label: string;
  /** Whose questions these are, for the copyright line. */
  body: string;
  bodyShort: string;
  /** accent: text and rules. dark: solid panels. tint: pale fills. */
  accent: string;
  dark: string;
  tint: string;
  practicePath: string;
  papersPath: string;
  setsPath: string;
}

export const EXAM_BRANDS: Record<ExamKey, ExamBrand> = {
  'ssc-cgl': {
    label: 'SSC CGL',
    body: 'Staff Selection Commission',
    bodyShort: 'SSC',
    accent: '#0B6FA4',
    dark: '#0A2A43',
    tint: '#EAF6FC',
    // The live site files CGL under the `ssc` slug; /exams/ssc-cgl/* returns 404.
    practicePath: '/pyqs/practice?exam=ssc',
    papersPath: '/exams/ssc/pyq',
    setsPath: '/practice-sets',
  },
  upsc: {
    label: 'UPSC CSE',
    body: 'Union Public Service Commission',
    bodyShort: 'UPSC',
    accent: '#962A30',
    dark: '#3A0D11',
    tint: '#FDF3F3',
    practicePath: '/pyqs/practice?exam=upsc',
    papersPath: '/exams/upsc/pyq',
    setsPath: '/practice-sets',
  },
  neet: {
    label: 'NEET UG',
    body: 'National Testing Agency',
    bodyShort: 'NTA',
    accent: '#0B7A5B',
    dark: '#07382C',
    tint: '#EAF8F3',
    practicePath: '/pyqs/practice?exam=neet',
    papersPath: '/exams/neet/pyq',
    setsPath: '/practice-sets',
  },
};

/** Site link tagged so PDF traffic is visible in analytics. */
export function trackedUrl(path: string, medium: 'qr' | 'link'): string {
  const url = new URL(path, BRAND.site);
  url.searchParams.set('utm_source', 'pyq_pdf');
  url.searchParams.set('utm_medium', medium);
  return url.toString();
}
