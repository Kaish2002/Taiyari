import type { LucideIcon } from 'lucide-react';
import { Calculator, GraduationCap, Percent, Calendar } from 'lucide-react';

export interface ToolItem {
  slug: string;
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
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
    color: {
      bg: 'bg-blue-50',
      text: 'text-blue-600',
      border: 'border-blue-100',
    },
  },
];
