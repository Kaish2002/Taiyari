'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { 
  FileCheck, 
  Search, 
  ExternalLink, 
  Calendar, 
  Users, 
  Clock, 
  AlertCircle, 
  Building2, 
  GraduationCap, 
  IndianRupee, 
  ArrowRight, 
  Filter, 
  Sparkles, 
  Download, 
  X, 
  Layers, 
  ChevronRight, 
  ShieldCheck, 
  CheckCircle2,
  Bookmark,
  AlertTriangle,
  RotateCcw,
  Flame,
  Flag,
  Share2,
  ArrowUpDown,
  Send
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { LiveForm, LiveFormCategory } from '@/lib/types';
import { calculateFormDeadline, isNewThisWeek, formatIndianDate } from '@/lib/utils/deadlineHelper';
import { useAuth } from '@/lib/context/AuthContext';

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

function LiveFormsContent() {
  const searchParams = useSearchParams();
  const { profile } = useAuth();

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | LiveFormCategory>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('open'); // Default: 'Open Now'
  const [selectedQualification, setSelectedQualification] = useState<string>('All Qualifications');
  const [sortBy, setSortBy] = useState<string>('deadline_soonest');

  // Data States
  const [forms, setForms] = useState<LiveForm[]>([]);
  const [bookmarkedFormIds, setBookmarkedFormIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState<boolean>(true);

  // Report Modal State
  const [reportModalOpen, setReportModalOpen] = useState<boolean>(false);
  const [reportingForm, setReportingForm] = useState<LiveForm | null>(null);
  const [reportType, setReportType] = useState<string>('date_discrepancy');
  const [reportDetails, setReportDetails] = useState<string>('');
  const [reportSubmitted, setReportSubmitted] = useState<boolean>(false);
  const [submittingReport, setSubmittingReport] = useState<boolean>(false);

  // 1. Fetch Live Forms & User Bookmarks
  useEffect(() => {
    fetchForms();
  }, [profile?.id]);

  const fetchForms = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('live_forms')
        .select('*')
        .eq('status', 'published');

      if (error) throw error;
      if (data) setForms(data);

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

  // 2. Calculate 4 Smart Summary KPI Numbers from live database records
  const kpiMetrics = useMemo(() => {
    let openCount = 0;
    let closingSoonCount = 0;
    let startingSoonCount = 0;
    let newThisWeekCount = 0;

    forms.forEach((form) => {
      const d = calculateFormDeadline(form.application_start_date, form.application_last_date);
      
      if (d.isOpen) openCount++;
      if (d.isUrgent) closingSoonCount++;
      if (d.isUpcoming) startingSoonCount++;
      if (isNewThisWeek(form.created_at)) newThisWeekCount++;
    });

    return {
      openCount,
      closingSoonCount,
      startingSoonCount,
      newThisWeekCount,
    };
  }, [forms]);

  // 3. "Don't Miss These" Top 3 Active Applications Closest to Deadline
  const dontMissTheseForms = useMemo(() => {
    return forms
      .filter((form) => {
        const d = calculateFormDeadline(form.application_start_date, form.application_last_date);
        return d.isOpen && !d.isClosed;
      })
      .sort((a, b) => {
        const dA = calculateFormDeadline(a.application_start_date, a.application_last_date);
        const dB = calculateFormDeadline(b.application_start_date, b.application_last_date);
        return dA.daysRemaining - dB.daysRemaining;
      })
      .slice(0, 3);
  }, [forms]);

  // 4. Dynamic Filter & Sort Engine
  const filteredAndSortedForms = useMemo(() => {
    let list = forms.filter((form) => {
      const deadline = calculateFormDeadline(form.application_start_date, form.application_last_date);

      // Category Filter
      if (selectedCategory !== 'All' && form.category !== selectedCategory) {
        return false;
      }

      // Status Filter
      if (selectedStatus === 'open') {
        if (!deadline.isOpen || deadline.isClosed) return false;
      } else if (selectedStatus === 'closing_soon') {
        if (!deadline.isUrgent) return false;
      } else if (selectedStatus === 'upcoming') {
        if (!deadline.isUpcoming) return false;
      } else if (selectedStatus === 'closed') {
        if (!deadline.isClosed) return false;
      }
      // 'all' includes all open, closing, upcoming, and closed

      // Qualification Filter
      if (selectedQualification !== 'All Qualifications') {
        const qual = (form.qualification || form.educational_qualification || form.eligibility || '').toLowerCase();
        const targetQ = selectedQualification.toLowerCase();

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

      // Dynamic Search Box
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

    // Sorting Engine
    return list.sort((a, b) => {
      const deadlineA = calculateFormDeadline(a.application_start_date, a.application_last_date);
      const deadlineB = calculateFormDeadline(b.application_start_date, b.application_last_date);

      if (sortBy === 'deadline_soonest') {
        // Open/closing first by days remaining, then upcoming, then closed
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

  // Bookmark Toggle Handler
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

  // Report Submission Handler
  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingForm) return;
    setSubmittingReport(true);
    try {
      await supabase.from('support_tickets').insert({
        user_id: profile?.id || null,
        name: profile?.name || 'Aspirant',
        email: profile?.email || 'aspirant@taiyaribook.com',
        query_type: 'Form Discrepancy Report',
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
      <section className="bg-white border-b border-slate-200/90 pt-8 pb-10 sm:pt-12 sm:pb-12 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          
          <nav aria-label="Breadcrumb" className="flex items-center space-x-2 text-xs text-slate-500">
            <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-brand-600 font-semibold">Live Forms</span>
          </nav>

          <div className="text-center max-w-3xl mx-auto space-y-3">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-rose-50 border border-rose-200/80 text-rose-700 text-xs font-bold uppercase tracking-wider shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              <span>Real-Time Government Application Portal</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight">
              Live Government Forms & Applications
            </h1>
            
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Find active government exam applications, check eligibility and deadlines, and apply through official sources.
            </p>

            {/* Dynamic Search Box */}
            <div className="relative max-w-xl mx-auto pt-2">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search exams, recruitment, commission or organization..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-10 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 shadow-sm"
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

          {/* 2. FOUR DYNAMIC SMART SUMMARY CARDS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto pt-4">
            
            {/* Card 1: OPEN APPLICATIONS */}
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

            {/* Card 2: CLOSING SOON */}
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

            {/* Card 3: STARTING SOON */}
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

            {/* Card 4: NEW THIS WEEK */}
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
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        
        {/* 4. "DON'T MISS THESE" HIGHLIGHTED SECTION */}
        {dontMissTheseForms.length > 0 && selectedStatus !== 'closed' && (
          <section className="p-6 sm:p-7 rounded-3xl bg-slate-900 text-white shadow-xl space-y-4 border border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Flame className="w-5 h-5 text-amber-400 fill-amber-400" />
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                  Don't Miss These
                </h3>
              </div>
              <span className="text-xs font-extrabold text-amber-400 uppercase tracking-wider bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
                Closing Soonest
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {dontMissTheseForms.map((form) => {
                const deadline = calculateFormDeadline(form.application_start_date, form.application_last_date);

                return (
                  <div
                    key={`dont-miss-${form.id}`}
                    className="p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/10 hover:border-amber-400/50 transition-all flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-brand-500/20 text-brand-300">
                          {form.category}
                        </span>
                        <span className="text-xs font-extrabold text-rose-400 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                          <span>{deadline.timeRemainingText}</span>
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-white line-clamp-2 leading-snug">
                        {form.title}
                      </h4>
                      
                      <p className="text-xs text-slate-400 truncate">
                        {form.organization}
                      </p>

                      <div className="text-xs text-amber-300 font-bold pt-1">
                        {form.vacancies || 'Official Posts'} • Closes {formatIndianDate(form.application_last_date)}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                      <Link
                        href={`/live-forms/${form.slug}`}
                        className="py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold text-center transition-colors"
                      >
                        View Details
                      </Link>
                      <a
                        href={form.official_application_url || form.apply_url || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black text-center flex items-center justify-center space-x-1 transition-colors"
                      >
                        <span>Apply Officially</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 5. CASCADING FILTER TOOLBAR */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs space-y-4">
          
          {/* Row 1: Category Filter Buttons */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
            {CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    isSelected
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Row 2: Status Filter + Qualification Filter + Sort By */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            
            {/* Status Pills */}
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

            {/* Qualification & Sort Dropdowns */}
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              
              {/* Qualification Filter */}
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

              {/* Sort By Dropdown */}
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

              {/* Reset Filters button if any active */}
              {(selectedCategory !== 'All' || selectedStatus !== 'open' || selectedQualification !== 'All Qualifications' || searchQuery) && (
                <button
                  onClick={() => {
                    setSelectedCategory('All');
                    setSelectedStatus('open');
                    setSelectedQualification('All Qualifications');
                    setSortBy('deadline_soonest');
                    setSearchQuery('');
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

        {/* 6. MAIN APPLICATIONS CARD GRID */}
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
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAndSortedForms.map((form) => {
              const deadline = calculateFormDeadline(form.application_start_date, form.application_last_date);
              const isNew = isNewThisWeek(form.created_at);
              const isSaved = bookmarkedFormIds.has(form.id);

              return (
                <div
                  key={form.id}
                  className="p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-brand-300 hover:shadow-lg transition-all flex flex-col justify-between space-y-5 group relative"
                >
                  <div className="space-y-4">
                    
                    {/* Top Row: Category Badge | New Badge | Deadline Status | Bookmark */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center space-x-1.5">
                        <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold uppercase bg-brand-50 text-brand-700 border border-brand-200/80">
                          {form.category}
                        </span>
                        {isNew && (
                          <span className="px-2 py-0.5 rounded-lg text-[10px] font-black uppercase bg-amber-50 text-amber-800 border border-amber-200">
                            ✨ NEW
                          </span>
                        )}
                      </div>

                      <div className="flex items-center space-x-1.5">
                        <span
                          className={`inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${deadline.badgeStyle.bg} ${deadline.badgeStyle.text} ${deadline.badgeStyle.border}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${deadline.badgeStyle.dot}`} />
                          <span>{deadline.timeRemainingText}</span>
                        </span>

                        <button
                          onClick={() => toggleBookmark(form)}
                          className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
                          title={isSaved ? 'Remove from Saved' : 'Save Application'}
                        >
                          <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {/* Main: Exam / Recruitment Name & Organization */}
                    <div className="space-y-1">
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-brand-600 transition-colors line-clamp-2 leading-snug">
                        <Link href={`/live-forms/${form.slug}`}>
                          {form.title}
                        </Link>
                      </h3>
                      <div className="flex items-center space-x-1.5 text-xs text-slate-500 font-medium">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{form.organization}</span>
                      </div>
                    </div>

                    {/* Information Grid Matrix */}
                    <div className="grid grid-cols-2 gap-2.5 p-3 rounded-2xl bg-slate-50/90 border border-slate-100 text-xs">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Vacancies</span>
                        <span className="font-extrabold text-slate-900 truncate block">
                          {form.vacancies || 'Official Posts'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Age Limit</span>
                        <span className="font-extrabold text-slate-900 block">
                          {form.age_min}–{form.age_max} Years
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Application Fee</span>
                        <span className="font-extrabold text-slate-900 truncate block">
                          {form.application_fee || '₹100 / Category dependent'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Last Date</span>
                        <span className={`font-black truncate block ${deadline.isUrgent ? 'text-rose-600' : 'text-slate-900'}`}>
                          {formatIndianDate(form.application_last_date)}
                        </span>
                      </div>
                    </div>

                    {/* Eligibility Snippet */}
                    <div className="text-xs text-slate-600 line-clamp-2 leading-relaxed flex items-start space-x-1.5">
                      <GraduationCap className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <span><strong>Eligibility:</strong> {form.eligibility || form.educational_qualification || 'Graduation from recognized university.'}</span>
                    </div>

                  </div>

                  {/* Card Action Buttons & Verification Footer */}
                  <div className="pt-3 border-t border-slate-100 space-y-2.5">
                    
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href={`/live-forms/${form.slug}`}
                        className={`w-full py-2.5 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-xs text-center transition-all flex items-center justify-center space-x-1 ${
                          deadline.isClosed ? 'col-span-2' : ''
                        }`}
                      >
                        <span>View Details</span>
                      </Link>

                      {!deadline.isClosed && (
                        <a
                          href={form.official_application_url || form.apply_url || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs text-center transition-all flex items-center justify-center space-x-1 shadow-sm"
                        >
                          <span>Apply Officially</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>

                    {/* Verification & Report Error Footer */}
                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                      <div className="flex items-center space-x-1 text-emerald-700 font-medium text-[10px]">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Official Source Verified</span>
                      </div>

                      <button
                        onClick={() => {
                          setReportingForm(form);
                          setReportModalOpen(true);
                        }}
                        className="text-[10px] text-slate-400 hover:text-rose-600 hover:underline transition-colors"
                      >
                        Report Error
                      </button>
                    </div>

                  </div>

                </div>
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

export default function LiveFormsCatalogPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-20 text-center text-slate-400 text-sm">Loading Live Government Applications...</div>}>
      <LiveFormsContent />
    </Suspense>
  );
}
