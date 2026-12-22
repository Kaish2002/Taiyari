import type React from 'react';
import {
  Award,
  Briefcase,
  Building2,
  Crown,
  GraduationCap,
  Landmark,
  Shield,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  TrainFront,
} from 'lucide-react';
import type { LiveForm } from '@/lib/types';

export interface CategoryLook {
  icon: React.ComponentType<{ className?: string }>;
  /** Gradient for the icon tile */
  tile: string;
  /** Soft text colour that matches the tile */
  text: string;
  /** Soft background tint */
  soft: string;
  /** Header band gradient */
  band: string;
  /** Accent ring colour for the calendar tile */
  ring: string;
  /** Light behind the hero of the detail page */
  glow: string;
}

const LOOKS: Record<string, CategoryLook> = {
  SSC: { icon: Award, tile: 'from-teal-500 to-emerald-600', text: 'text-teal-700', soft: 'bg-teal-50', band: 'from-teal-50', ring: 'ring-teal-200', glow: 'bg-teal-400/25' },
  Banking: { icon: Landmark, tile: 'from-indigo-500 to-blue-600', text: 'text-indigo-700', soft: 'bg-indigo-50', band: 'from-indigo-50', ring: 'ring-indigo-200', glow: 'bg-blue-400/25' },
  Railways: { icon: TrainFront, tile: 'from-amber-500 to-orange-600', text: 'text-amber-700', soft: 'bg-amber-50', band: 'from-amber-50', ring: 'ring-amber-200', glow: 'bg-orange-400/25' },
  UPSC: { icon: Crown, tile: 'from-violet-500 to-purple-700', text: 'text-purple-700', soft: 'bg-purple-50', band: 'from-purple-50', ring: 'ring-purple-200', glow: 'bg-fuchsia-400/25' },
  Defence: { icon: ShieldAlert, tile: 'from-emerald-600 to-teal-800', text: 'text-emerald-700', soft: 'bg-emerald-50', band: 'from-emerald-50', ring: 'ring-emerald-200', glow: 'bg-emerald-400/25' },
  Teaching: { icon: GraduationCap, tile: 'from-rose-500 to-pink-600', text: 'text-rose-700', soft: 'bg-rose-50', band: 'from-rose-50', ring: 'ring-rose-200', glow: 'bg-pink-400/25' },
  Police: { icon: Shield, tile: 'from-sky-500 to-blue-700', text: 'text-sky-700', soft: 'bg-sky-50', band: 'from-sky-50', ring: 'ring-sky-200', glow: 'bg-sky-400/25' },
  CUET: { icon: Sparkles, tile: 'from-fuchsia-500 to-violet-600', text: 'text-violet-700', soft: 'bg-violet-50', band: 'from-violet-50', ring: 'ring-violet-200', glow: 'bg-fuchsia-400/25' },
  NEET: { icon: Stethoscope, tile: 'from-cyan-500 to-teal-600', text: 'text-cyan-700', soft: 'bg-cyan-50', band: 'from-cyan-50', ring: 'ring-cyan-200', glow: 'bg-cyan-400/25' },
  'State Government': { icon: Building2, tile: 'from-blue-500 to-indigo-700', text: 'text-blue-700', soft: 'bg-blue-50', band: 'from-blue-50', ring: 'ring-blue-200', glow: 'bg-blue-400/25' },
};

const DEFAULT_LOOK: CategoryLook = {
  icon: Briefcase,
  tile: 'from-slate-600 to-slate-800',
  text: 'text-slate-700',
  soft: 'bg-slate-100',
  band: 'from-slate-100',
  ring: 'ring-slate-200',
  glow: 'bg-saffron-400/20',
};

export function getCategoryLook(category?: string | null): CategoryLook {
  if (!category) return DEFAULT_LOOK;
  const direct = LOOKS[category];
  if (direct) return direct;
  const key = Object.keys(LOOKS).find((k) => k.toLowerCase() === category.toLowerCase());
  if (key) return LOOKS[key];
  if (/rail/i.test(category)) return LOOKS.Railways;
  if (/bank/i.test(category)) return LOOKS.Banking;
  if (/state/i.test(category)) return LOOKS['State Government'];
  return DEFAULT_LOOK;
}

function parseDay(value?: string | null): number | null {
  if (!value) return null;
  const m = String(value).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const t = Date.parse(value);
  return Number.isNaN(t) ? null : t;
}

function todayUtc(): number {
  // Use India's calendar day, matching the lifecycle helper.
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  return parseDay(parts) ?? Date.now();
}

/** Share of the application window that has passed, from 0 to 100. */
export function applicationWindowProgress(form: Pick<LiveForm, 'application_start_date' | 'application_last_date'>): number | null {
  const start = parseDay(form.application_start_date);
  const end = parseDay(form.application_last_date);
  if (start === null || end === null || end <= start) return null;
  const now = todayUtc();
  const pct = ((now - start) / (end - start)) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

/** "Graduate", "12th pass" etc, read from the qualification text. */
export function qualificationShort(form: Pick<LiveForm, 'qualification' | 'educational_qualification' | 'eligibility'>): string | null {
  const text = (form.qualification || form.eligibility || form.educational_qualification || '').toLowerCase();
  if (!text.trim()) return null;
  if (/post ?graduat|master|m\.tech|m\.sc|m\.com|\bm\.a\b|\bmba\b/.test(text)) return 'Post graduate';
  if (/bachelor|graduat|degree|b\.tech|b\.e\b|b\.sc|b\.com|\bb\.a\b/.test(text)) return 'Graduate';
  if (/diploma|polytechnic|\biti\b/.test(text)) return 'Diploma / ITI';
  if (/12th|10\+2|intermediate|senior secondary/.test(text)) return '12th pass';
  if (/10th|matric|secondary school/.test(text)) return '10th pass';
  return null;
}

export function ageLabel(form: Pick<LiveForm, 'age_min' | 'age_max'>): string | null {
  const min = Number(form.age_min) || 0;
  const max = Number(form.age_max) || 0;
  if (!min && !max) return null;
  if (min && max) return `${min}–${max} yrs`;
  return max ? `Up to ${max} yrs` : `${min}+ yrs`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Splits an ISO date into calendar-tile parts. Returns null for free text. */
export function dateParts(value?: string | null): { day: string; month: string; year: string } | null {
  if (!value) return null;
  const m = String(value).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!m) return null;
  return { day: String(Number(m[3])), month: MONTHS[Number(m[2]) - 1] || '', year: m[1] };
}
