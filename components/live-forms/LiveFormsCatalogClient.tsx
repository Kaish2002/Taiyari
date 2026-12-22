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
  isFormPublished,
  formatVacanciesDisplay
} from '@/lib/live-forms/liveFormsService';
import { useAuth } from '@/lib/context/AuthContext';
import { LiveFormListCard } from './LiveFormListCard';
import { getCategoryLook } from './liveFormUi';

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
        .not('publication_status', 'eq', 'draft')
        .order('application_last_date', { ascending: true });

      if (error) throw error;
      if (data) {
        const published = data.filter((f) => isFormPublished(f));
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
      await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profile?.name || 'Aspirant',
          email: profile?.email || 'aspirant@taiyaribook.com',
          query_type: 'other',
          message: `[Live Form: ${reportingForm.title} (ID: ${reportingForm.id})] Type: ${reportType}. Details: ${reportDetails}`,
        }),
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
      
      {/* 1. HERO: search + live counts */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-indigo-800 text-white">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-saffron-400/20 blur-3xl tb-drift" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-indigo-400/20 blur-3xl tb-drift" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-6 sm:pt-8 sm:pb-12">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] sm:text-xs text-white/60">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">Live Forms</span>
          </nav>

          <div className="mt-3 sm:mt-6 grid lg:grid-cols-[1.25fr_1fr] gap-4 sm:gap-6 lg:gap-10 items-end">
            <div className="space-y-3 sm:space-y-4">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 ring-1 ring-white/15 text-[11px] sm:text-xs font-semibold">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75 animate-ping" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
                </span>
                <span className="sm:hidden">Live govt forms</span>
                <span className="hidden sm:inline">Live government forms, checked against official notices</span>
              </span>
              <h1 className="font-display text-[26px] sm:text-4xl lg:text-[44px] font-extrabold tracking-tight leading-[1.1]">
                Every open form with its <span className="text-saffron-300">dates and fees</span> up front
              </h1>
              <p className="hidden sm:block text-sm sm:text-base text-white/70 max-w-xl">
                See when each application opens, when it closes and what it costs. Open any form for the full notice: eligibility, vacancies, selection process and official links.
              </p>
              <div className="relative max-w-xl">
                <Search className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by exam, post or organisation"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-11 sm:pl-12 pr-10 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl bg-white text-sm text-slate-900 placeholder-slate-400 shadow-xl shadow-brand-950/30 focus:outline-none focus:ring-4 focus:ring-saffron-300/40"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    title="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-4 lg:grid-cols-2 gap-2 sm:gap-3">
              {[
                { id: 'open', label: 'Open now', value: kpiMetrics.openCount, icon: CheckCircle2, tone: 'text-emerald-300' },
                { id: 'closing_soon', label: 'Closing in 3 days', value: kpiMetrics.closingSoonCount, icon: Clock, tone: 'text-rose-300' },
                { id: 'upcoming', label: 'Opening soon', value: kpiMetrics.startingSoonCount, icon: Calendar, tone: 'text-sky-300' },
                { id: 'all', label: 'New this week', value: kpiMetrics.newThisWeekCount, icon: Sparkles, tone: 'text-saffron-300' },
              ].map((stat) => {
                const StatIcon = stat.icon;
                const active = selectedStatus === stat.id && stat.id !== 'all';
                return (
                  <button
                    key={stat.label}
                    type="button"
                    onClick={() => setSelectedStatus(stat.id)}
                    className={`text-left rounded-2xl p-2.5 sm:p-4 ring-1 transition-colors ${active ? 'bg-white/20 ring-white/40' : 'bg-white/[0.07] ring-white/10 hover:bg-white/[0.12]'}`}
                  >
                    <StatIcon className={`hidden sm:block w-5 h-5 ${stat.tone}`} />
                    <div className="sm:mt-3 font-display text-xl sm:text-3xl font-extrabold leading-none">{stat.value}</div>
                    <div className="mt-1 text-[10px] sm:text-xs text-white/65 leading-tight">{stat.label}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 2. MAIN */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-4 sm:-mt-6 relative space-y-6 sm:space-y-8">

        {/* Filter toolbar */}
        <div className="relative z-20 bg-white rounded-2xl border border-slate-200/90 shadow-lg shadow-slate-900/5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 p-1.5 border-b border-slate-100">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none min-w-0">
            {STATUS_FILTERS.map((s) => {
              const isSelected = selectedStatus === s.id;
              const count = s.id === 'open' ? kpiMetrics.openCount : s.id === 'closing_soon' ? kpiMetrics.closingSoonCount : s.id === 'upcoming' ? kpiMetrics.startingSoonCount : s.id === 'all' ? forms.length : null;
              return (
                <button
                  key={s.id}
                  onClick={() => setSelectedStatus(s.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
                    isSelected ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {s.id === 'closing_soon' && <Flame className={`w-3.5 h-3.5 ${isSelected ? 'text-saffron-300' : 'text-rose-500'}`} />}
                  {s.label}
                  {count !== null && (
                    <span className={`px-1.5 py-px rounded-md text-[10px] font-black ${isSelected ? 'bg-white/20' : 'bg-slate-100 text-slate-500'}`}>{count}</span>
                  )}
                </button>
              );
            })}
          </div>
            <div className="flex items-center gap-2 text-xs shrink-0 overflow-x-auto scrollbar-none px-1.5 pb-1.5 lg:p-0 lg:pr-1">
              <label className="inline-flex items-center gap-1.5 pl-3 pr-1 py-1 rounded-xl bg-slate-50 border border-slate-200">
                <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={selectedQualification}
                  onChange={(e) => setSelectedQualification(e.target.value)}
                  aria-label="Qualification"
                  className="bg-transparent py-1 pr-1 font-semibold text-slate-700 focus:outline-none"
                >
                  {QUALIFICATION_FILTERS.map((q) => (
                    <option key={q} value={q}>{q}</option>
                  ))}
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 pl-3 pr-1 py-1 rounded-xl bg-slate-50 border border-slate-200">
                <LayoutList className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort"
                  className="bg-transparent py-1 pr-1 font-semibold text-slate-700 focus:outline-none"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>
              </label>

              {selectedCategory === 'All' && (
                <button
                  type="button"
                  onClick={() => setGroupByCategory(!groupByCategory)}
                  className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl font-semibold border transition-colors ${
                    groupByCategory ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                  title={groupByCategory ? 'Show one list' : 'Group forms by category'}
                >
                  <Layers className={`w-3.5 h-3.5 ${groupByCategory ? 'text-saffron-300' : 'text-slate-400'}`} />
                  Group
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
                  className="inline-flex items-center gap-1 px-2.5 py-2 font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="px-3 pb-3 pt-1 sm:p-4">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none min-w-0">
              {CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat;
                const look = cat !== 'All' ? getCategoryLook(cat) : null;
                const CatIcon = look?.icon;
                return (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors ${
                      isSelected
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                    }`}
                  >
                    {CatIcon && <CatIcon className={`w-3.5 h-3.5 ${isSelected ? 'text-saffron-300' : look?.text}`} />}
                    {cat}
                  </button>
                );
              })}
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
                <span className="font-display text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                  {selectedStatus === 'closing_soon' ? 'Closing soon' : selectedStatus === 'upcoming' ? 'Opening soon' : selectedStatus === 'closed' ? 'Closed forms' : selectedStatus === 'all' ? 'All forms' : 'Open now'}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs">
                  {filteredAndSortedForms.length} {filteredAndSortedForms.length === 1 ? 'Opening' : 'Openings'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
              {filteredAndSortedForms.map((form) => (
                <LiveFormListCard
                  key={form.id}
                  form={form}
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

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
              {filteredAndSortedForms.map((form) => (
                <LiveFormListCard
                  key={form.id}
                  form={form}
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

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                    {section.forms.map((form) => (
                      <LiveFormListCard
                        key={form.id}
                        form={form}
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
    // The fallback is what the server sends (the filters read the URL), so it carries the heading and links
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-12">
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900">Live government exam application forms</h1>
          <p className="mt-2 text-sm text-slate-600">Last dates, fees, eligibility, vacancies and official apply links.</p>
          <ul className="mt-6 space-y-2">
            {initialForms?.map((form) => (
              <li key={form.slug}>
                <a href={`/live-forms/${form.slug}`} className="text-sm font-semibold text-brand-700 hover:underline">{form.title}</a>
              </li>
            ))}
          </ul>
        </div>
      }
    >
      <LiveFormsContent initialForms={initialForms} />
    </Suspense>
  );
}

export default LiveFormsCatalogClient;
