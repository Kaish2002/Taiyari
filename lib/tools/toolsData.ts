import type { LucideIcon } from 'lucide-react';
import { Calculator, GraduationCap, Percent, Calendar } from 'lucide-react';

export interface ToolItemTheme {
  cardBg: string;
  cardBorder: string;
  cardHover: string;
  iconBg: string;
  iconColor: string;
  titleColor: string;
  descColor: string;
  arrowBg: string;
  arrowColor: string;
  arrowBorder: string;
  arrowHoverBg: string;
  arrowHoverText: string;
}

export interface ToolItem {
  slug: string;
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  theme?: ToolItemTheme;
  color?: {
    bg: string;
    text: string;
    border: string;
  };
}

/**
 * Standard default tools displayed on Live Form pages.
 */
export const DEFAULT_LIVE_FORM_TOOLS: ToolItem[] = [
  {
    slug: 'age-calculator',
    title: 'Age Calculator',
    description: 'Calculate your exact age from your date of birth.',
    href: '/age-calculator',
    icon: Calculator,
    theme: {
      cardBg: 'bg-gradient-to-br from-indigo-50/90 via-indigo-50/30 to-white',
      cardBorder: 'border-indigo-200/80',
      cardHover: 'hover:border-indigo-400 hover:shadow-md hover:shadow-indigo-500/10',
      iconBg: 'bg-indigo-600',
      iconColor: 'text-white shadow-sm shadow-indigo-500/25',
      titleColor: 'text-slate-900 group-hover:text-indigo-600',
      descColor: 'text-slate-600',
      arrowBg: 'bg-indigo-100/80',
      arrowColor: 'text-indigo-700',
      arrowBorder: 'border-indigo-200',
      arrowHoverBg: 'group-hover:bg-indigo-600',
      arrowHoverText: 'group-hover:text-white',
    },
    color: {
      bg: 'bg-indigo-50',
      text: 'text-indigo-600',
      border: 'border-indigo-100',
    },
  },
  {
    slug: 'cgpa-calculator',
    title: 'CGPA Calculator',
    description: 'Calculate CGPA, percentage and semester averages.',
    href: '/cgpa-calculator',
    icon: GraduationCap,
    theme: {
      cardBg: 'bg-gradient-to-br from-emerald-50/90 via-emerald-50/30 to-white',
      cardBorder: 'border-emerald-200/80',
      cardHover: 'hover:border-emerald-400 hover:shadow-md hover:shadow-emerald-500/10',
      iconBg: 'bg-emerald-600',
      iconColor: 'text-white shadow-sm shadow-emerald-500/25',
      titleColor: 'text-slate-900 group-hover:text-emerald-600',
      descColor: 'text-slate-600',
      arrowBg: 'bg-emerald-100/80',
      arrowColor: 'text-emerald-700',
      arrowBorder: 'border-emerald-200',
      arrowHoverBg: 'group-hover:bg-emerald-600',
      arrowHoverText: 'group-hover:text-white',
    },
    color: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-600',
      border: 'border-emerald-100',
    },
  },
];

/**
 * Registry of all platform calculators and utility tools.
 * Future tools (Percentage Calculator, SGPA Calculator, Date Calculator)
 * will be registered here for the upcoming /tools hub.
 */
export const ALL_TOOLS: ToolItem[] = [
  ...DEFAULT_LIVE_FORM_TOOLS,
  {
    slug: 'percentage-calculator',
    title: 'Percentage Calculator',
    description: 'Calculate marks percentage, increase/decrease and cutoff margins.',
    href: '/cgpa-calculator#percentage',
    icon: Percent,
    badge: 'Coming Soon',
    theme: {
      cardBg: 'bg-gradient-to-br from-amber-50/90 via-amber-50/30 to-white',
      cardBorder: 'border-amber-200/80',
      cardHover: 'hover:border-amber-400 hover:shadow-md hover:shadow-amber-500/10',
      iconBg: 'bg-amber-600',
      iconColor: 'text-white shadow-sm shadow-amber-500/25',
      titleColor: 'text-slate-900 group-hover:text-amber-700',
      descColor: 'text-slate-600',
      arrowBg: 'bg-amber-100/80',
      arrowColor: 'text-amber-700',
      arrowBorder: 'border-amber-200',
      arrowHoverBg: 'group-hover:bg-amber-600',
      arrowHoverText: 'group-hover:text-white',
    },
    color: {
      bg: 'bg-amber-50',
      text: 'text-amber-600',
      border: 'border-amber-100',
    },
  },
  {
    slug: 'date-calculator',
    title: 'Exam Date Calculator',
    description: 'Calculate remaining study days, target timelines and countdowns.',
    href: '/age-calculator',
    icon: Calendar,
    badge: 'Coming Soon',
    theme: {
      cardBg: 'bg-gradient-to-br from-blue-50/90 via-blue-50/30 to-white',
      cardBorder: 'border-blue-200/80',
      cardHover: 'hover:border-blue-400 hover:shadow-md hover:shadow-blue-500/10',
      iconBg: 'bg-blue-600',
      iconColor: 'text-white shadow-sm shadow-blue-500/25',
      titleColor: 'text-slate-900 group-hover:text-blue-600',
      descColor: 'text-slate-600',
      arrowBg: 'bg-blue-100/80',
      arrowColor: 'text-blue-700',
      arrowBorder: 'border-blue-200',
      arrowHoverBg: 'group-hover:bg-blue-600',
      arrowHoverText: 'group-hover:text-white',
    },
    color: {
      bg: 'bg-blue-50',
      text: 'text-blue-600',
      border: 'border-blue-100',
    },
  },
];
