'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { 
  FileCheck, 
  Search, 
  ExternalLink, 
  Calendar, 
  Clock, 
  Building2, 
  GraduationCap, 
  Sparkles, 
  X, 
  ChevronRight, 
  ShieldCheck, 
  CheckCircle2, 
  Bookmark, 
  RotateCcw, 
  Flame, 
  Flag,
  Landmark,
  Award,
  TrainFront,
  Crown,
  ShieldAlert,
  Shield,
  Users,
  IndianRupee,
  Briefcase,
  CalendarDays,
  UserCheck,
  LayoutList,
  LayoutGrid,
  Layers
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { LiveForm, LiveFormCategory } from '@/lib/types';
import { calculateFormDeadline, isNewThisWeek, formatIndianDate } from '@/lib/utils/deadlineHelper';
import { 
  getLiveFormLifecycleStatus, 
  computeLiveFormsMetrics, 
  getDontMissTheseForms,
  isFormPublished 
} from '@/lib/live-forms/liveFormsService';
import { useAuth } from '@/lib/context/AuthContext';
import { getSafeUrl } from '@/lib/live-forms/liveFormSchema';

const CATEGORIES: ('All' | LiveFormCategory)[] = [
  'All',
  'SSC',
  'Banking',
  'Railways',
  'UPSC',
  'CUET',
  'NEET',
  'Defence',
  'Teaching',
  'Police',
  'State Government',
  'Other',
];

const STATUS_FILTERS = [
  { id: 'open', label: 'Open Now' },
  { id: 'closing_soon', label: 'Closing Soon' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'all', label: 'All Statuses' },
  { id: 'closed', label: 'Closed' },
];

const QUALIFICATION_FILTERS = [
  'All Qualifications',
  '10th Pass',
  '12th Pass',
  'Diploma',
  'Graduate',
  'Post Graduate',
  'Any Qualification',
];

const SORT_OPTIONS = [
  { id: 'deadline_soonest', label: 'Deadline — Soonest' },
  { id: 'newest', label: 'Newly Added' },
  { id: 'most_vacancies', label: 'Most Vacancies' },
  { id: 'exam_date', label: 'Exam Date' },
  { id: 'alphabetical', label: 'Alphabetical (A-Z)' },
];

interface CategoryTheme {
  name: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  gradientBar: string;
  avatarBg: string;
  avatarText: string;
  avatarBorder: string;
  cardBorder: string;
  cardBorderHover: string;
  cardBgGradient: string;
  cardShadowHover: string;
  btnGradient: string;
  icon: React.ComponentType<{ className?: string }>;
}

const DEFAULT_THEME: CategoryTheme = {
  name: 'Other',
  badgeBg: 'bg-slate-700 text-white',
  badgeText: 'text-white',
  badgeBorder: 'border-slate-700',
  gradientBar: 'from-slate-700 via-slate-800 to-zinc-900',
  avatarBg: 'bg-slate-100',
  avatarText: 'text-slate-700',
  avatarBorder: 'border-slate-200',
  cardBorder: 'border-slate-200/90',
  cardBorderHover: 'border-slate-400',
  cardBgGradient: 'from-slate-50/70 via-white to-white',
  cardShadowHover: 'hover:shadow-slate-500/10',
  btnGradient: 'from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800',
  icon: Briefcase,
};

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  Banking: {
    name: 'Banking',
    badgeBg: 'bg-indigo-600 text-white',
    badgeText: 'text-white',
    badgeBorder: 'border-indigo-600',
    gradientBar: 'from-indigo-600 via-blue-600 to-indigo-500',
    avatarBg: 'bg-indigo-100',
    avatarText: 'text-indigo-700',
    avatarBorder: 'border-indigo-200',
    cardBorder: 'border-indigo-200/90',
    cardBorderHover: 'border-indigo-400',
    cardBgGradient: 'from-indigo-50/50 via-white to-white',
    cardShadowHover: 'hover:shadow-indigo-500/15',
    btnGradient: 'from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500',
    icon: Landmark,
  },
  SSC: {
    name: 'SSC',
    badgeBg: 'bg-teal-600 text-white',
    badgeText: 'text-white',
    badgeBorder: 'border-teal-600',
    gradientBar: 'from-teal-600 via-emerald-600 to-green-500',
    avatarBg: 'bg-teal-100',
    avatarText: 'text-teal-700',
    avatarBorder: 'border-teal-200',
    cardBorder: 'border-teal-200/90',
    cardBorderHover: 'border-teal-400',
    cardBgGradient: 'from-teal-50/50 via-white to-white',
    cardShadowHover: 'hover:shadow-teal-500/15',
    btnGradient: 'from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500',
    icon: Award,
  },
  Railways: {
    name: 'Railways',
    badgeBg: 'bg-amber-600 text-white',
    badgeText: 'text-white',
    badgeBorder: 'border-amber-600',
    gradientBar: 'from-amber-500 via-orange-500 to-rose-500',
    avatarBg: 'bg-amber-100',
    avatarText: 'text-amber-800',
    avatarBorder: 'border-amber-200',
    cardBorder: 'border-amber-200/90',
    cardBorderHover: 'border-amber-400',
    cardBgGradient: 'from-amber-50/50 via-white to-white',
    cardShadowHover: 'hover:shadow-amber-500/15',
    btnGradient: 'from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500',
    icon: TrainFront,
  },
  UPSC: {
    name: 'UPSC',
    badgeBg: 'bg-purple-700 text-white',
    badgeText: 'text-white',
    badgeBorder: 'border-purple-700',
    gradientBar: 'from-purple-600 via-indigo-600 to-violet-500',
    avatarBg: 'bg-purple-100',
    avatarText: 'text-purple-800',
    avatarBorder: 'border-purple-200',
    cardBorder: 'border-purple-200/90',
    cardBorderHover: 'border-purple-400',
    cardBgGradient: 'from-purple-50/50 via-white to-white',
    cardShadowHover: 'hover:shadow-purple-500/15',
    btnGradient: 'from-purple-700 to-indigo-700 hover:from-purple-600 hover:to-indigo-600',
    icon: Crown,
  },
  Defence: {
    name: 'Defence',
    badgeBg: 'bg-emerald-700 text-white',
    badgeText: 'text-white',
    badgeBorder: 'border-emerald-700',
    gradientBar: 'from-emerald-700 via-teal-700 to-slate-700',
    avatarBg: 'bg-emerald-100',
    avatarText: 'text-emerald-800',
    avatarBorder: 'border-emerald-200',
    cardBorder: 'border-emerald-200/90',
    cardBorderHover: 'border-emerald-400',
    cardBgGradient: 'from-emerald-50/50 via-white to-white',
    cardShadowHover: 'hover:shadow-emerald-500/15',
    btnGradient: 'from-emerald-700 to-teal-800 hover:from-emerald-600 hover:to-teal-700',
    icon: ShieldAlert,
  },
  Teaching: {
    name: 'Teaching',
    badgeBg: 'bg-rose-600 text-white',
    badgeText: 'text-white',
    badgeBorder: 'border-rose-600',
    gradientBar: 'from-rose-500 via-pink-500 to-fuchsia-500',
    avatarBg: 'bg-rose-100',
    avatarText: 'text-rose-700',
    avatarBorder: 'border-rose-200',
    cardBorder: 'border-rose-200/90',
    cardBorderHover: 'border-rose-400',
    cardBgGradient: 'from-rose-50/50 via-white to-white',
    cardShadowHover: 'hover:shadow-rose-500/15',
    btnGradient: 'from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500',
    icon: GraduationCap,
  },
  Police: {
    name: 'Police',
    badgeBg: 'bg-sky-600 text-white',
    badgeText: 'text-white',
    badgeBorder: 'border-sky-600',
    gradientBar: 'from-sky-500 via-blue-600 to-indigo-600',
    avatarBg: 'bg-sky-100',
    avatarText: 'text-sky-800',
    avatarBorder: 'border-sky-200',
    cardBorder: 'border-sky-200/90',
    cardBorderHover: 'border-sky-400',
    cardBgGradient: 'from-sky-50/50 via-white to-white',
    cardShadowHover: 'hover:shadow-sky-500/15',
    btnGradient: 'from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500',
    icon: Shield,
  },
  CUET: {
    name: 'CUET',
    badgeBg: 'bg-violet-600 text-white',
    badgeText: 'text-white',
    badgeBorder: 'border-violet-600',
    gradientBar: 'from-violet-500 via-purple-500 to-indigo-500',
    avatarBg: 'bg-violet-100',
    avatarText: 'text-violet-800',
    avatarBorder: 'border-violet-200',
    cardBorder: 'border-violet-200/90',
    cardBorderHover: 'border-violet-400',
    cardBgGradient: 'from-violet-50/50 via-white to-white',
    cardShadowHover: 'hover:shadow-violet-500/15',
    btnGradient: 'from-violet-600 to-purple-600',
    icon: Sparkles,
  },
  NEET: {
    name: 'NEET',
    badgeBg: 'bg-cyan-600 text-white',
    badgeText: 'text-white',
    badgeBorder: 'border-cyan-600',
    gradientBar: 'from-cyan-500 via-teal-500 to-emerald-500',
    avatarBg: 'bg-cyan-100',
    avatarText: 'text-cyan-800',
    avatarBorder: 'border-cyan-200',
    cardBorder: 'border-cyan-200/90',
    cardBorderHover: 'border-cyan-400',
    cardBgGradient: 'from-cyan-50/50 via-white to-white',
    cardShadowHover: 'hover:shadow-cyan-500/15',
    btnGradient: 'from-cyan-600 to-teal-600',
    icon: Sparkles,
  },
  'State Government': {
    name: 'State Government',
    badgeBg: 'bg-blue-600 text-white',
    badgeText: 'text-white',
    badgeBorder: 'border-blue-600',
    gradientBar: 'from-blue-600 via-indigo-600 to-slate-700',
    avatarBg: 'bg-blue-100',
    avatarText: 'text-blue-700',
    avatarBorder: 'border-blue-200',
    cardBorder: 'border-blue-200/90',
    cardBorderHover: 'border-blue-400',
    cardBgGradient: 'from-blue-50/50 via-white to-white',
    cardShadowHover: 'hover:shadow-blue-500/15',
    btnGradient: 'from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500',
    icon: Building2,
  },
  Other: DEFAULT_THEME,
};

function getCategoryTheme(category?: string | null): CategoryTheme {
  if (!category) return DEFAULT_THEME;
  return CATEGORY_THEMES[category] || DEFAULT_THEME;
}

function formatFeeDisplay(fee: any, feeDetails?: string | null): string {
  if (fee === undefined || fee === null || fee === '' || fee === '[object Object]') {
    if (feeDetails && feeDetails !== '[object Object]') {
      return feeDetails;
    }
    return '₹100 / Category dependent';
  }

  if (typeof fee === 'object') {
    try {
      const entries = Object.entries(fee).map(([k, v]) => {
        const keyLabel = k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        const valStr = typeof v === 'number' || (typeof v === 'string' && !v.startsWith('₹') && !isNaN(Number(v)))
          ? `₹${v}`
          : String(v);
        return `${keyLabel}: ${valStr}`;
      });
      if (entries.length > 0) return entries.join(' | ');
    } catch {
      // fallback
    }
  }

  const str = String(fee).trim();
  if (str === '[object Object]') {
    if (feeDetails && feeDetails !== '[object Object]') return feeDetails;
    return '₹100 / Category dependent';
  }

  if (/^\d+(\.\d+)?$/.test(str)) {
    return `₹${str}`;
  }

  return str;
}

function formatVacanciesDisplay(vacancies?: string | number | null): { text: string; isMega: boolean } {
  if (!vacancies) return { text: 'Official Posts', isMega: false };
  const str = String(vacancies).trim();
  const num = parseInt(str.replace(/[^0-9]/g, ''), 10);
  const isMega = !isNaN(num) && num >= 1000;
  
  if (typeof vacancies === 'number') {
    return { text: `${vacancies.toLocaleString()} Posts`, isMega };
  }
  
  const text = str.toLowerCase().includes('post') ? str : `${str} Posts`;
  return { text, isMega };
}

function extractQualificationBadge(form: LiveForm): { label: string; short: string } {
  const text = `${form.qualification || ''} ${form.educational_qualification || ''} ${form.eligibility || ''}`.toLowerCase();

  if (text.includes('10th') || text.includes('matric') || text.includes('secondary school')) {
    return { label: '10th Pass', short: '10th' };
  }
  if (text.includes('12th') || text.includes('10+2') || text.includes('intermediate') || text.includes('senior secondary')) {
    return { label: '12th Pass', short: '12th' };
  }
  if (text.includes('diploma') || text.includes('polytechnic') || text.includes('iti')) {
    return { label: 'Diploma / ITI', short: 'Diploma' };
  }
  if (text.includes('bachelor') || text.includes('graduat') || text.includes('degree') || text.includes('b.tech') || text.includes('b.e') || text.includes('b.sc') || text.includes('b.com') || text.includes('b.a')) {
    return { label: 'Graduate Degree', short: 'Graduate' };
  }
  if (text.includes('post graduat') || text.includes('master') || text.includes('m.tech') || text.includes('m.sc') || text.includes('m.com') || text.includes('m.a')) {
    return { label: 'Post Graduate', short: 'PG' };
  }

  return { label: 'Graduate / Equivalent', short: 'Degree' };
}

interface LiveFormCardProps {
  form: LiveForm;
  catTheme: CategoryTheme;
  isSaved: boolean;
  onToggleBookmark: (form: LiveForm) => void;
  onReport: (form: LiveForm) => void;
}

function LiveFormCard({ form, catTheme, isSaved, onToggleBookmark, onReport }: LiveFormCardProps) {
  const deadline = getLiveFormLifecycleStatus(form);
  const isNew = isNewThisWeek(form.created_at);
  const { text: vacancyText, isMega } = formatVacanciesDisplay(form.vacancies);
  const qualBadge = extractQualificationBadge(form);
  const CatIcon = catTheme.icon;

  return (
    <div
      className={`group relative flex flex-col justify-between rounded-2xl bg-white border ${catTheme.cardBorder} hover:${catTheme.cardBorderHover} shadow-xs hover:shadow-lg ${catTheme.cardShadowHover} hover:-translate-y-1 transition-all duration-200 overflow-hidden`}
    >
      {/* Top Accent Gradient Bar */}
      <div className={`h-1.5 w-full bg-gradient-to-r ${catTheme.gradientBar}`} />

      <div className={`p-4 flex flex-col justify-between h-full space-y-3 bg-gradient-to-b ${catTheme.cardBgGradient}`}>
        <div className="space-y-2.5">
          {/* Top Meta Row: Category Badge + Urgency + Bookmark */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wide border shadow-2xs inline-flex items-center gap-1 ${catTheme.badgeBg} ${catTheme.badgeBorder}`}>
                <CatIcon className="w-2.5 h-2.5 shrink-0" />
                <span>{form.category}</span>
              </span>
              {isNew && (
                <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-amber-50 text-amber-800 border border-amber-200 shrink-0 shadow-2xs">
                  ✨ NEW
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {deadline.isUrgent ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-rose-500"></span>
                  </span>
                  <span>{deadline.timeRemainingText}</span>
                </span>
              ) : (
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border shadow-2xs ${deadline.badgeStyle.bg} ${deadline.badgeStyle.text} ${deadline.badgeStyle.border}`}>
                  <span className={`w-1 h-1 rounded-full ${deadline.badgeStyle.dot}`} />
                  <span>{deadline.timeRemainingText}</span>
                </span>
              )}

              <button
                type="button"
                onClick={() => onToggleBookmark(form)}
                className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-white/80 active:scale-90 transition-all"
                title={isSaved ? 'Remove from Saved' : 'Save Application'}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
              </button>
            </div>
          </div>

          {/* Title & Organization */}
          <div className="space-y-0.5">
            <h3 className="text-xs sm:text-sm font-black text-slate-900 group-hover:text-brand-600 transition-colors line-clamp-2 leading-snug tracking-tight">
              <Link href={`/live-forms/${form.slug}`}>
                {form.title}
              </Link>
            </h3>
            <div className="text-[11px] text-slate-500 font-medium truncate">
              {form.organization}
            </div>
          </div>

          {/* Compact 2x2 Mini-Stat Grid */}
          <div className="grid grid-cols-2 gap-1.5 text-[11px] pt-0.5">
            <div className="p-2 rounded-xl bg-white/90 border border-slate-100/90 shadow-2xs flex flex-col justify-between">
              <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">Vacancies</span>
              <span className={`font-black truncate block mt-0.5 text-xs ${isMega ? 'text-indigo-950' : 'text-slate-900'}`}>
                {vacancyText}
              </span>
            </div>

            <div className="p-2 rounded-xl bg-white/90 border border-slate-100/90 shadow-2xs flex flex-col justify-between">
              <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">Qualification</span>
              <span className="font-black text-slate-800 truncate block mt-0.5 text-xs">
                {qualBadge.short} ({qualBadge.label})
              </span>
            </div>

            <div className="p-2 rounded-xl bg-white/90 border border-slate-100/90 shadow-2xs flex flex-col justify-between">
              <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">Age Limit</span>
              <span className="font-black text-slate-800 truncate block mt-0.5 text-xs">
                {form.age_min}–{form.age_max} Yrs
              </span>
            </div>

            <div className="p-2 rounded-xl bg-white/90 border border-slate-100/90 shadow-2xs flex flex-col justify-between">
              <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">Last Date</span>
              <span className={`font-black truncate block mt-0.5 text-xs ${deadline.isUrgent ? 'text-rose-600' : 'text-slate-900'}`}>
                {formatIndianDate(form.application_last_date)}
              </span>
            </div>
          </div>

          {/* Clamped Eligibility Note */}
          <p className="text-[11px] text-slate-500 line-clamp-1 leading-snug font-medium pt-0.5">
            <span className="font-bold text-slate-600">Elig:</span> {form.eligibility || form.educational_qualification || 'Degree/Prescribed qualification.'}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 border-t border-slate-100 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Link
              href={`/live-forms/${form.slug}`}
              className={`py-2 px-2 rounded-xl border border-slate-200/90 hover:border-slate-300 hover:bg-white text-slate-800 font-bold text-xs text-center transition-all flex items-center justify-center gap-1 shadow-2xs ${
                deadline.isClosed ? 'col-span-2' : ''
              }`}
            >
              <span>Details</span>
              <ChevronRight className="w-3 h-3 text-slate-400" />
            </Link>

            {!deadline.isClosed && (() => {
              const safeApply = getSafeUrl(form.official_application_url || form.apply_url);
              return safeApply ? (
                <a
                  href={safeApply}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`py-2 px-2 rounded-xl bg-gradient-to-r ${catTheme.btnGradient} text-white font-bold text-xs text-center transition-all flex items-center justify-center gap-1 shadow-2xs hover:shadow-xs active:scale-[0.98]`}
                >
                  <span>Apply</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : null;
            })()}
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
            <span className="flex items-center gap-1 text-emerald-700 font-medium">
              <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
              <span>Verified Source</span>
            </span>

            <button
              type="button"
              onClick={() => onReport(form)}
              className="hover:text-rose-600 transition-colors"
            >
              Report
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function LiveFormsContent({ initialForms }: { initialForms?: LiveForm[] } = {}) {
  const searchParams = useSearchParams();
  const { profile } = useAuth();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | LiveFormCategory>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('open');
  const [selectedQualification, setSelectedQualification] = useState<string>('All Qualifications');
  const [sortBy, setSortBy] = useState<string>('deadline_soonest');
  const [groupByCategory, setGroupByCategory] = useState<boolean>(false);

  const [forms, setForms] = useState<LiveForm[]>(initialForms || []);
  const [bookmarkedFormIds, setBookmarkedFormIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState<boolean>(!initialForms || initialForms.length === 0);

  const [reportModalOpen, setReportModalOpen] = useState<boolean>(false);
  const [reportingForm, setReportingForm] = useState<LiveForm | null>(null);
  const [reportType, setReportType] = useState<string>('date_discrepancy');
  const [reportDetails, setReportDetails] = useState<string>('');
  const [reportSubmitted, setReportSubmitted] = useState<boolean>(false);
  const [submittingReport, setSubmittingReport] = useState<boolean>(false);

  useEffect(() => {
    fetchForms();
  }, [profile?.id]);

  const fetchForms = async () => {
    if (!initialForms || initialForms.length === 0) {
      setLoading(true);
    }
    try {
      const { data, error } = await supabase
        .from('live_forms')
        .select('*')
        .not('status', 'in', '("draft","archived")')
        .order('application_last_date', { ascending: true });

      if (error) throw error;
      if (data) {
        const published = data.filter((f) => isFormPublished(f.status));
        setForms(published);
      }

      if (profile?.id) {
        const { data: bms } = await supabase
          .from('bookmarks')
          .select('content_id')
          .eq('user_id', profile.id)
          .eq('content_type', 'live_form');

        if (bms) {
          setBookmarkedFormIds(new Set(bms.map((b) => b.content_id)));
        }
      }
    } catch (err) {
      console.error('Error fetching live forms:', err);
    } finally {
      setLoading(false);
    }
  };

  const kpiMetrics = useMemo(() => {
    return computeLiveFormsMetrics(forms);
  }, [forms]);

  const dontMissTheseForms = useMemo(() => {
    return getDontMissTheseForms(forms, new Date(), 3);
  }, [forms]);

  const filteredAndSortedForms = useMemo(() => {
    let list = forms.filter((form) => {
      const deadline = getLiveFormLifecycleStatus(form);

      if (selectedCategory !== 'All' && form.category !== selectedCategory) {
        return false;
      }

      if (selectedStatus === 'open') {
        if (!deadline.isOpen || deadline.isClosed) return false;
      } else if (selectedStatus === 'closing_soon') {
        if (!deadline.isClosingSoon) return false;
      } else if (selectedStatus === 'upcoming') {
        if (!deadline.isUpcoming) return false;
      } else if (selectedStatus === 'closed') {
        if (!deadline.isClosed && !deadline.isCorrectionWindow) return false;
      }

      if (selectedQualification !== 'All Qualifications') {
        const qual = (form.qualification || form.educational_qualification || form.eligibility || '').toLowerCase();

        if (selectedQualification === '10th Pass') {
          if (!qual.includes('10th') && !qual.includes('matric') && !qual.includes('secondary')) return false;
        } else if (selectedQualification === '12th Pass') {
          if (!qual.includes('12th') && !qual.includes('10+2') && !qual.includes('intermediate') && !qual.includes('senior secondary')) return false;
        } else if (selectedQualification === 'Diploma') {
          if (!qual.includes('diploma') && !qual.includes('polytechnic') && !qual.includes('iti')) return false;
        } else if (selectedQualification === 'Graduate') {
          if (!qual.includes('graduat') && !qual.includes('degree') && !qual.includes('bachelor') && !qual.includes('b.tech') && !qual.includes('b.e') && !qual.includes('b.sc')) return false;
        } else if (selectedQualification === 'Post Graduate') {
          if (!qual.includes('post graduat') && !qual.includes('master') && !qual.includes('m.tech') && !qual.includes('m.sc')) return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = form.title.toLowerCase().includes(q);
        const matchOrg = form.organization.toLowerCase().includes(q);
        const matchCat = form.category.toLowerCase().includes(q);
        const matchElig = form.eligibility.toLowerCase().includes(q);
        const matchQual = (form.qualification || '').toLowerCase().includes(q);

        if (!matchTitle && !matchOrg && !matchCat && !matchElig && !matchQual) return false;
      }

      return true;
    });

    return list.sort((a, b) => {
      const deadlineA = getLiveFormLifecycleStatus(a);
      const deadlineB = getLiveFormLifecycleStatus(b);

      if (sortBy === 'deadline_soonest') {
        if (deadlineA.isClosed && !deadlineB.isClosed) return 1;
        if (!deadlineA.isClosed && deadlineB.isClosed) return -1;
        return deadlineA.daysRemaining - deadlineB.daysRemaining;
      }
      if (sortBy === 'newest') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      if (sortBy === 'most_vacancies') {
        return (b.vacancies_count || 0) - (a.vacancies_count || 0);
      }
      if (sortBy === 'exam_date') {
        return (a.exam_date || 'Z').localeCompare(b.exam_date || 'Z');
      }
      if (sortBy === 'alphabetical') {
        return a.title.localeCompare(b.title);
      }
      return 0;
    });
  }, [forms, selectedCategory, selectedStatus, selectedQualification, searchQuery, sortBy]);

  const groupedFormsByCategory = useMemo(() => {
    if (selectedCategory !== 'All') {
      return [{ category: selectedCategory, forms: filteredAndSortedForms }];
    }

    const map = new Map<string, LiveForm[]>();
    filteredAndSortedForms.forEach((form) => {
      const cat = form.category || 'Other';
      if (!map.has(cat)) {
        map.set(cat, []);
      }
      map.get(cat)!.push(form);
    });

    const groups: { category: string; forms: LiveForm[] }[] = [];
    map.forEach((formsList, cat) => {
      groups.push({ category: cat, forms: formsList });
    });

    return groups;
  }, [filteredAndSortedForms, selectedCategory]);

  const toggleBookmark = async (form: LiveForm) => {
    const isBookmarked = bookmarkedFormIds.has(form.id);
    const updated = new Set(bookmarkedFormIds);

    if (isBookmarked) {
      updated.delete(form.id);
      setBookmarkedFormIds(updated);
      if (profile?.id) {
        await supabase
          .from('bookmarks')
          .delete()
          .eq('user_id', profile.id)
          .eq('content_id', form.id);
      }
    } else {
      updated.add(form.id);
      setBookmarkedFormIds(updated);
      if (profile?.id) {
        await supabase.from('bookmarks').insert({
          user_id: profile.id,
          content_type: 'live_form',
          content_id: form.id,
          metadata: {
            title: form.title,
            organization: form.organization,
            category: form.category,
            last_date: form.application_last_date,
            vacancies: form.vacancies,
          },
        });
      }
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingForm) return;
    setSubmittingReport(true);
    try {
      await supabase.from('support_requests').insert({
        user_id: profile?.id || null,
        name: profile?.name || 'Aspirant',
        email: profile?.email || 'aspirant@taiyaribook.com',
        query_type: 'other',
        message: `[Live Form: ${reportingForm.title} (ID: ${reportingForm.id})] Type: ${reportType}. Details: ${reportDetails}`,
        status: 'open',
      });
      setReportSubmitted(true);
      setTimeout(() => {
        setReportModalOpen(false);
        setReportSubmitted(false);
        setReportingForm(null);
        setReportDetails('');
      }, 1500);
    } catch (err) {
      console.error('Error submitting form report:', err);
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      
      {/* 1. HEADER & SEARCH BAR */}
      <section className="bg-white border-b border-slate-200/90 pt-3.5 pb-5 sm:pt-10 sm:pb-12 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3 sm:space-y-6">
          
          <nav aria-label="Breadcrumb" className="flex items-center space-x-1.5 text-[11px] sm:text-xs text-slate-500">
            <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
            <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400" />
            <span className="text-brand-600 font-semibold">Live Forms</span>
          </nav>

          <div className="text-center max-w-3xl mx-auto space-y-2 sm:space-y-3">
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-rose-50 border border-rose-200/80 text-rose-700 text-[10px] sm:text-xs font-bold uppercase tracking-wider shadow-2xs">
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-rose-500 animate-pulse" />
              <span>Live Government Forms</span>
            </div>

            <h1 className="text-xl sm:text-3xl lg:text-5xl font-black text-slate-900 tracking-tight leading-tight">
              Live Government Applications
            </h1>
            
            <p className="text-xs sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto line-clamp-2 sm:line-clamp-none">
              Find active government exam applications, check eligibility and deadlines, and apply through official sources.
            </p>

            <div className="relative max-w-xl mx-auto pt-1 sm:pt-2">
              <Search className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search applications..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 sm:pl-12 pr-9 sm:pr-10 py-2.5 sm:py-3.5 bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 shadow-xs"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 sm:right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  title="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* 2. SUMMARY STATS (COMPACT STRIP ON MOBILE, 4 CARDS ON TABLET/DESKTOP) */}
          {/* Mobile Single-Row Compact Strip */}
          <div className="flex sm:hidden items-center justify-between gap-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/90 text-[11px] font-bold">
            <div className="flex items-center gap-1.5 text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <span>{kpiMetrics.openCount} Open</span>
            </div>
            <span className="text-slate-300">•</span>
            <div className="flex items-center gap-1.5 text-rose-600">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
              <span>{kpiMetrics.closingSoonCount} Closing Soon</span>
            </div>
            <span className="text-slate-300">•</span>
            <div className="flex items-center gap-1.5 text-indigo-700">
              <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
              <span>{kpiMetrics.startingSoonCount} Upcoming</span>
            </div>
          </div>

          {/* Desktop/Tablet 4 Smart Summary Cards */}
          <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto pt-4">
            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex items-center space-x-3.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase text-slate-400 block tracking-wider">
                  Open Applications
                </span>
                <span className="text-xl sm:text-2xl font-black text-emerald-600">
                  {kpiMetrics.openCount} Open
                </span>
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex items-center space-x-3.5">
              <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <Clock className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase text-slate-400 block tracking-wider">
                  Closing Soon
                </span>
                <span className="text-xl sm:text-2xl font-black text-rose-600">
                  {kpiMetrics.closingSoonCount} Closing ≤ 3 Days
                </span>
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex items-center space-x-3.5">
              <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Calendar className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase text-slate-400 block tracking-wider">
                  Starting Soon
                </span>
                <span className="text-xl sm:text-2xl font-black text-indigo-700">
                  {kpiMetrics.startingSoonCount} Opening Soon
                </span>
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex items-center space-x-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase text-slate-400 block tracking-wider">
                  New This Week
                </span>
                <span className="text-xl sm:text-2xl font-black text-slate-900">
                  {kpiMetrics.newThisWeekCount} New This Week
                </span>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 3. MAIN SECTION BODY */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-8 space-y-6 sm:space-y-8">
        
        {dontMissTheseForms.length > 0 && selectedStatus !== 'closed' && (
          <section className="p-6 sm:p-7 rounded-3xl bg-slate-900 text-white shadow-xl space-y-4 border border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Flame className="w-5 h-5 text-amber-400 fill-amber-400" />
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                  Don&apos;t Miss These
                </h3>
              </div>
              <span className="text-xs font-extrabold text-amber-400 uppercase tracking-wider bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
                Closing Soonest
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {dontMissTheseForms.map((form) => {
                const deadline = getLiveFormLifecycleStatus(form);
                const catTheme = getCategoryTheme(form.category);
                const CatIcon = catTheme.icon;
                const { text: vacancyText } = formatVacanciesDisplay(form.vacancies);

                return (
                  <div
                    key={`dont-miss-${form.id}`}
                    className="group rounded-2xl bg-white/5 border border-white/10 hover:border-amber-400/50 hover:bg-white/[0.07] transition-all flex flex-col justify-between space-y-4 overflow-hidden relative"
                  >
                    <div className={`h-1 w-full bg-gradient-to-r ${catTheme.gradientBar}`} />
                    
                    <div className="p-4 sm:p-5 pt-3 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-white/10 text-white border border-white/15 flex items-center gap-1">
                          <CatIcon className="w-3 h-3" />
                          <span>{form.category}</span>
                        </span>
                        <span className="text-xs font-black text-rose-400 flex items-center gap-1.5 bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 rounded-full">
                          <span className="relative flex h-1.5 w-1.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-rose-500"></span>
                          </span>
                          <span>{deadline.timeRemainingText}</span>
                        </span>
                      </div>

                      <div>
                        <h4 className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors line-clamp-2 leading-snug">
                          <Link href={`/live-forms/${form.slug}`}>
                            {form.title}
                          </Link>
                        </h4>
                        
                        <p className="text-xs text-slate-400 truncate pt-1">
                          {form.organization}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-xs text-amber-300 font-bold bg-white/5 p-2 rounded-xl border border-white/10">
                        <span className="truncate">{vacancyText}</span>
                        <span className="text-[11px] text-slate-300 shrink-0 font-normal">Closes {formatIndianDate(form.application_last_date)}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 p-4 sm:p-5 pt-0">
                      <Link
                        href={`/live-forms/${form.slug}`}
                        className="py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold text-center transition-colors"
                      >
                        View Details
                      </Link>
                      {(() => {
                        const safeApply = getSafeUrl(form.official_application_url || form.apply_url);
                        return safeApply ? (
                          <a
                            href={safeApply}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 text-xs font-black text-center flex items-center justify-center space-x-1 transition-all shadow-sm"
                          >
                            <span>Apply</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : null;
                      })()}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Filter Toolbar */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs space-y-4">
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
            {CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat;
              const catTheme = cat !== 'All' ? getCategoryTheme(cat) : null;
              const CatIcon = catTheme?.icon;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 shadow-2xs ${
                    isSelected
                      ? 'bg-slate-900 text-white shadow-xs ring-2 ring-slate-900/10'
                      : 'bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/90'
                  }`}
                >
                  {CatIcon && (
                    <CatIcon className={`w-3.5 h-3.5 ${isSelected ? 'text-amber-300' : 'text-slate-400'}`} />
                  )}
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none text-xs">
              <span className="text-xs font-bold text-slate-500 mr-1 hidden sm:inline">Status:</span>
              {STATUS_FILTERS.map((s) => {
                const isSelected = selectedStatus === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => setSelectedStatus(s.id)}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all whitespace-nowrap text-xs ${
                      isSelected
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <div className="flex items-center space-x-1.5">
                <span className="font-bold text-slate-500">Qualification:</span>
                <select
                  value={selectedQualification}
                  onChange={(e) => setSelectedQualification(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-brand-500"
                >
                  {QUALIFICATION_FILTERS.map((q) => (
                    <option key={q} value={q}>{q}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center space-x-1.5">
                <span className="font-bold text-slate-500">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-brand-500"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>
              </div>

              {/* Optional Section Grouping Toggle when on All */}
              {selectedCategory === 'All' && (
                <button
                  type="button"
                  onClick={() => setGroupByCategory(!groupByCategory)}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all text-xs flex items-center gap-1.5 border shadow-2xs ${
                    groupByCategory
                      ? 'bg-slate-900 text-white border-slate-900 ring-2 ring-slate-900/10'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                  title={groupByCategory ? "Switch to single unified grid" : "Group recruitments into category sections"}
                >
                  <Layers className={`w-3.5 h-3.5 ${groupByCategory ? 'text-amber-300' : 'text-slate-500'}`} />
                  <span>{groupByCategory ? 'Grouped Sections' : 'Group by Section'}</span>
                </button>
              )}

              {(selectedCategory !== 'All' || selectedStatus !== 'open' || selectedQualification !== 'All Qualifications' || searchQuery || groupByCategory) && (
                <button
                  onClick={() => {
                    setSelectedCategory('All');
                    setSelectedStatus('open');
                    setSelectedQualification('All Qualifications');
                    setSortBy('deadline_soonest');
                    setSearchQuery('');
                    setGroupByCategory(false);
                  }}
                  className="px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-lg transition-colors flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Applications Cards Grid */}
        {loading ? (
          <div className="py-20 text-center text-slate-400 space-y-3">
            <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-bold">Loading active government applications...</p>
          </div>
        ) : filteredAndSortedForms.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-4 max-w-md mx-auto shadow-2xs">
            <FileCheck className="w-12 h-12 text-slate-300 mx-auto" />
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">No applications found</h3>
              <p className="text-xs text-slate-500">
                {searchQuery
                  ? `No recruitment matches your search "${searchQuery}".`
                  : 'Try changing your status or qualification filters.'}
              </p>
            </div>
            <button
              onClick={() => {
                setSelectedCategory('All');
                setSelectedStatus('open');
                setSelectedQualification('All Qualifications');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-sm"
            >
              Reset Filters
            </button>
          </div>
        ) : selectedCategory === 'All' && !groupByCategory ? (
          /* Default for All: Single unified continuous compact 4-col grid */
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-slate-900 tracking-tight">
                  All Active Recruitments
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs">
                  {filteredAndSortedForms.length} {filteredAndSortedForms.length === 1 ? 'Opening' : 'Openings'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4">
              {filteredAndSortedForms.map((form) => (
                <LiveFormCard
                  key={form.id}
                  form={form}
                  catTheme={getCategoryTheme(form.category)}
                  isSaved={bookmarkedFormIds.has(form.id)}
                  onToggleBookmark={toggleBookmark}
                  onReport={(f) => {
                    setReportingForm(f);
                    setReportModalOpen(true);
                  }}
                />
              ))}
            </div>
          </div>
        ) : selectedCategory !== 'All' ? (
          /* Filtered to a specific category (e.g. Banking, SSC, Railways, etc.) */
          <div className="space-y-4">
            {(() => {
              const catTheme = getCategoryTheme(selectedCategory);
              const CatIcon = catTheme.icon;
              return (
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/90">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-xl ${catTheme.avatarBg} ${catTheme.avatarText} border ${catTheme.avatarBorder} flex items-center justify-center shadow-2xs`}>
                      <CatIcon className="w-4 h-4" />
                    </div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                        {selectedCategory} Recruitments
                      </h2>
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${catTheme.badgeBg} border shadow-2xs`}>
                        {filteredAndSortedForms.length} {filteredAndSortedForms.length === 1 ? 'Opening' : 'Openings'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4">
              {filteredAndSortedForms.map((form) => (
                <LiveFormCard
                  key={form.id}
                  form={form}
                  catTheme={getCategoryTheme(form.category)}
                  isSaved={bookmarkedFormIds.has(form.id)}
                  onToggleBookmark={toggleBookmark}
                  onReport={(f) => {
                    setReportingForm(f);
                    setReportModalOpen(true);
                  }}
                />
              ))}
            </div>
          </div>
        ) : (
          /* When in All AND groupByCategory is toggled ON */
          <div className="space-y-8">
            {groupedFormsByCategory.map((section) => {
              const catTheme = getCategoryTheme(section.category);
              const CatIcon = catTheme.icon;

              return (
                <section key={section.category} className="space-y-3.5">
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/90">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-xl ${catTheme.avatarBg} ${catTheme.avatarText} border ${catTheme.avatarBorder} flex items-center justify-center shadow-2xs`}>
                        <CatIcon className="w-4 h-4" />
                      </div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                          {section.category} Recruitments
                        </h2>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${catTheme.badgeBg} border shadow-2xs`}>
                          {section.forms.length} {section.forms.length === 1 ? 'Opening' : 'Openings'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4">
                    {section.forms.map((form) => (
                      <LiveFormCard
                        key={form.id}
                        form={form}
                        catTheme={catTheme}
                        isSaved={bookmarkedFormIds.has(form.id)}
                        onToggleBookmark={toggleBookmark}
                        onReport={(f) => {
                          setReportingForm(f);
                          setReportModalOpen(true);
                        }}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}

      </main>

      {/* 7. REPORT AN ERROR MODAL */}
      {reportModalOpen && reportingForm && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-4 animate-in fade-in duration-150">
            
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center space-x-2">
                <Flag className="w-4 h-4 text-rose-600" />
                <h3 className="text-sm font-bold text-slate-900">Report Form Error</h3>
              </div>
              <button
                onClick={() => setReportModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reportSubmitted ? (
              <div className="p-6 text-center space-y-2 bg-emerald-50 rounded-2xl">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <h4 className="text-sm font-bold text-emerald-900">Report Submitted</h4>
                <p className="text-xs text-emerald-700">Thank you! Our verification team will review this notice.</p>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="space-y-3.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Recruitment</label>
                  <input
                    type="text"
                    disabled
                    value={reportingForm.title}
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-600"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Issue Type</label>
                  <select
                    value={reportType}
                    onChange={(e) => setReportType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                  >
                    <option value="date_discrepancy">Incorrect Deadline / Dates</option>
                    <option value="broken_apply_link">Broken Official Apply Link</option>
                    <option value="eligibility_error">Wrong Eligibility / Age Limit</option>
                    <option value="fee_or_vacancy">Incorrect Vacancy or Fee Structure</option>
                    <option value="other">Other Information Discrepancy</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Details / Official Source</label>
                  <textarea
                    required
                    rows={3}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Provide details or official notification link..."
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>

                <div className="flex items-center justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReport || !reportDetails.trim()}
                    className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-bold shadow-sm"
                  >
                    {submittingReport ? 'Submitting...' : 'Submit Report'}
                  </button>
                </div>
              </form>
            )}

          </div>
        </div>
      )}

    </div>
  );
}

export function LiveFormsCatalogClient({ initialForms }: { initialForms?: LiveForm[] } = {}) {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-20 text-center text-slate-400 text-sm">Loading Live Government Applications...</div>}>
      <LiveFormsContent initialForms={initialForms} />
    </Suspense>
  );
}

export default LiveFormsCatalogClient;
