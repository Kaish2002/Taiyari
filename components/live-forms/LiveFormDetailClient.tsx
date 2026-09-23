'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Building2, 
  Calendar, 
  Clock, 
  ExternalLink, 
  GraduationCap, 
  IndianRupee, 
  ShieldCheck, 
  Users, 
  Download, 
  Share2, 
  Bookmark, 
  Layers, 
  ArrowRight, 
  AlertCircle, 
  Globe, 
  ChevronRight 
} from 'lucide-react';
import { DocumentsSection } from './DocumentsSection';
import { ResultsUpdatesSection } from './ResultsUpdatesSection';
import { CutoffTrendsSection } from './CutoffTrendsSection';
import { ApplicationQuizSection } from './ApplicationQuizSection';
import { AgeEligibilityCalculator } from '@/components/eligibility/AgeEligibilityCalculator';
import { UsefulTools } from '@/components/tools/UsefulTools';
import { supabase } from '@/lib/supabase/client';
import { LiveForm } from '@/lib/types';
import { calculateFormDeadline, formatIndianDate } from '@/lib/utils/deadlineHelper';
import { useAuth } from '@/lib/context/AuthContext';
import { getSafeUrl } from '@/lib/live-forms/liveFormSchema';

export function LiveFormDetailClient({
  slug,
  initialForm,
}: {
  slug: string;
  initialForm?: LiveForm | null;
}) {
  const { profile } = useAuth();

  const [form, setForm] = useState<LiveForm | null>(initialForm || null);
  const [loading, setLoading] = useState<boolean>(!initialForm);
  const [copied, setCopied] = useState<boolean>(false);
  const [isBookmarked, setIsBookmarked] = useState<boolean>(false);

  useEffect(() => {
    if (initialForm) {
      setForm(initialForm);
      setLoading(false);
      return;
    }
    if (!slug) return;
    const fetchFormDetails = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('live_forms')
          .select('*')
          .eq('slug', slug)
          .eq('status', 'published')
          .single();

        if (error) throw error;
        if (data) {
          setForm(data);

          if (profile?.id) {
            const { data: bm } = await supabase
              .from('bookmarks')
              .select('id')
              .eq('user_id', profile.id)
              .eq('content_id', data.id)
              .maybeSingle();

            if (bm) setIsBookmarked(true);
          }
        }
      } catch (err) {
        console.error('Error fetching form details:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchFormDetails();
  }, [slug, initialForm, profile?.id]);

  const handleShare = () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({
        title: form?.title || 'Live Government Form',
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const toggleBookmark = async () => {
    if (!form || !profile?.id) return;
    if (isBookmarked) {
      setIsBookmarked(false);
      await supabase
        .from('bookmarks')
        .delete()
        .eq('user_id', profile.id)
        .eq('content_id', form.id);
    } else {
      setIsBookmarked(true);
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
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-3">
        <div className="w-10 h-10 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto animate-spin">
          <Clock className="w-5 h-5" />
        </div>
        <p className="text-sm font-bold text-slate-500">Loading live form details...</p>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-4 shadow-sm">
        <AlertCircle className="w-12 h-12 text-slate-300 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">Recruitment Form Not Found</h2>
        <p className="text-xs text-slate-500">
          The requested recruitment notification may have expired or been archived.
        </p>
        <Link
          href="/live-forms"
          className="inline-block px-5 py-2.5 rounded-xl bg-brand-600 text-white font-bold text-xs"
        >
          View All Live Forms
        </Link>
      </div>
    );
  }

  const deadline = calculateFormDeadline(form.application_start_date, form.application_last_date);

  const safeOfficialWebsite = getSafeUrl(form.official_website);
  const safeApplyUrl = getSafeUrl(form.official_application_url || form.apply_url);
  const safeNotificationUrl = getSafeUrl(form.notification_file || form.notification_url);
  const safeAdmitCardUrl = getSafeUrl(form.admit_card_url);
  const safeResultUrl = getSafeUrl(form.result_url);

  const examSlugMap: Record<string, string> = {
    'SSC': '/exams/ssc',
    'UPSC': '/exams/upsc',
    'CUET': '/exams/cuet',
    'NEET': '/exams/neet',
  };
  const ecosystemRoute = examSlugMap[form.category];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      
      {/* 1. TOP BREADCRUMB & TOOLBAR */}
      <div className="bg-white border-b border-slate-200/90 py-3 sm:py-4">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 min-w-0">
          <nav aria-label="Breadcrumb" className="flex items-center space-x-1.5 sm:space-x-2 text-xs text-slate-500 min-w-0 flex-1 overflow-hidden">
            <Link href="/" className="hover:text-slate-900 transition-colors shrink-0">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <Link href="/live-forms" className="hover:text-slate-900 transition-colors shrink-0">Live Forms</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="text-brand-600 font-semibold truncate min-w-0 flex-1">{form.title}</span>
          </nav>

          <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
            <button
              onClick={toggleBookmark}
              className={`p-2 rounded-xl border transition-colors shrink-0 ${
                isBookmarked ? 'bg-rose-50 border-rose-200 text-rose-600' : 'border-slate-200 hover:bg-slate-50 text-slate-600'
              }`}
              title={isBookmarked ? 'Saved to Bookmarks' : 'Save Form'}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-rose-500' : ''}`} />
            </button>

            <button
              onClick={handleShare}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center space-x-1 sm:space-x-1.5 transition-all shadow-2xs shrink-0"
            >
              <Share2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{copied ? 'Copied!' : 'Share'}</span>
            </button>
          </div>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6 sm:space-y-8 min-w-0 w-full">
        
        {/* A. HERO HEADER CARD */}
        <div className="p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-5 sm:space-y-6 min-w-0 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
              <span className="px-2.5 sm:px-3 py-1 rounded-xl text-xs font-extrabold uppercase bg-brand-50 text-brand-700 border border-brand-200/80 shrink-0">
                {form.category}
              </span>
              <span className="text-xs text-slate-400 hidden sm:inline">•</span>
              <span className="text-xs font-bold text-slate-700 break-words">{form.organization}</span>
            </div>

            <span
              className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase border shrink-0 ${deadline.badgeStyle.bg} ${deadline.badgeStyle.text} ${deadline.badgeStyle.border}`}
            >
              <span className={`w-2 h-2 rounded-full ${deadline.badgeStyle.dot}`} />
              <span>{deadline.timeRemainingText}</span>
            </span>
          </div>

          <div className="space-y-2 min-w-0">
            <h1 className="text-xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight leading-tight break-words">
              {form.title}
            </h1>
            {form.description && (
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl break-words">
                {form.description}
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center space-x-2 text-xs text-slate-500 min-w-0">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="break-words">Official Government Portal: <strong>{form.organization}</strong></span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
              {safeOfficialWebsite && (
                <a
                  href={safeOfficialWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center text-center transition-all"
                >
                  Official Website
                </a>
              )}

              {!deadline.isClosed ? (
                safeApplyUrl ? (
                  <a
                    href={safeApplyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto min-h-[44px] px-5 sm:px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-black text-xs text-center shadow-md shadow-brand-500/20 flex items-center justify-center space-x-2 transition-all"
                  >
                    <span>Apply Officially Online</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                ) : (
                  <span className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-100 text-slate-500 font-bold text-xs flex items-center justify-center text-center">
                    Link Not Available
                  </span>
                )
              ) : (
                <span className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-100 text-slate-500 font-bold text-xs flex items-center justify-center text-center">
                  Application Closed
                </span>
              )}
            </div>
          </div>
        </div>

        {/* B. IMPORTANT DATES & TIMELINE */}
        <div className="p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-4 min-w-0 overflow-hidden">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-brand-600" />
            <span>Important Dates & Recruitment Schedule</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1 text-xs">
            {form.notification_date && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Notification Date</span>
                <span className="text-sm font-black text-slate-900">
                  {formatIndianDate(form.notification_date)}
                </span>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Application Starts</span>
              <span className="text-sm font-black text-slate-900">{formatIndianDate(form.application_start_date)}</span>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50/80 border border-rose-200 space-y-1">
              <span className="text-[10px] font-extrabold uppercase text-rose-700 block">Last Date to Apply</span>
              <span className="text-sm font-black text-rose-950">{formatIndianDate(form.application_last_date)}</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Exam Date</span>
              <span className="text-sm font-black text-brand-700">{form.exam_date || 'To be notified'}</span>
            </div>

            {form.fee_payment_last_date && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Fee Payment Last Date</span>
                <span className="text-sm font-bold text-slate-800">{formatIndianDate(form.fee_payment_last_date)}</span>
              </div>
            )}

            {(form.correction_start_date || form.correction_last_date) && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1 sm:col-span-2">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Application Correction Window</span>
                <span className="text-sm font-bold text-slate-800">
                  {formatIndianDate(form.correction_start_date)} – {formatIndianDate(form.correction_last_date)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* C, D, E & F. ELIGIBILITY, AGE LIMIT & VACANCY / FEE */}
        <div className="flex flex-col gap-4 md:grid md:grid-cols-3 md:gap-6 items-start min-w-0">
          {/* LEFT COLUMN: ELIGIBILITY, VACANCY, APPLICATION FEE (INDEPENDENT VERTICAL STACK ON DESKTOP) */}
          <div className="contents md:flex md:flex-col md:col-span-2 md:gap-6 min-w-0">
            {/* C. ELIGIBILITY & QUALIFICATION */}
            <div className="order-1 md:order-none w-full p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-3 min-w-0 overflow-hidden">
              <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <GraduationCap className="w-5 h-5 text-indigo-600 shrink-0" />
                <span>Eligibility & Educational Qualification</span>
              </h2>

              <div className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
                <div className="p-3 sm:p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-100 font-medium break-words">
                  <strong>Minimum Qualification:</strong> {form.qualification || form.eligibility}
                </div>

                {form.educational_qualification && (
                  <div className="text-slate-600 whitespace-pre-line text-xs pt-1 break-words">
                    <strong>Detailed Criteria:</strong> {form.educational_qualification}
                  </div>
                )}
              </div>
            </div>

            {/* E. TOTAL VACANCY BREAKDOWN */}
            <div className="order-4 md:order-none w-full p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-3 min-w-0 overflow-hidden">
              <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <Building2 className="w-5 h-5 text-purple-600 shrink-0" />
                <span>Total Vacancy Breakdown</span>
              </h2>

              <div className="p-3 sm:p-3.5 rounded-2xl bg-purple-50/70 border border-purple-200 text-xs font-bold text-purple-950">
                <span className="text-lg sm:text-xl font-black block break-words">{form.vacancies || 'As announced in notification'}</span>
                <span className="text-[11px] font-normal text-purple-800 block mt-0.5">Refer to official notice for post-wise and category-wise quotas</span>
              </div>
            </div>

            {/* F. APPLICATION FEE STRUCTURE */}
            <div className="order-5 md:order-none w-full p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-2.5 min-w-0 overflow-hidden">
              <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <IndianRupee className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Application Fee Structure</span>
              </h2>

              <div className="p-3 sm:p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs font-semibold text-emerald-950 leading-relaxed break-words">
                {form.application_fee}
              </div>
              <span className="text-[10px] text-slate-400 block">
                Payment via Net Banking, Debit/Credit Card, UPI or SBI Challan.
              </span>
            </div>

            {/* USEFUL TOOLS */}
            <div className="order-6 md:order-none w-full min-w-0">
              <UsefulTools />
            </div>
          </div>

          {/* RIGHT COLUMN: AGE LIMIT & CALCULATOR (INDEPENDENT VERTICAL STACK ON DESKTOP) */}
          <div className="contents md:flex md:flex-col md:col-span-1 md:gap-6 min-w-0">
            {/* D. AGE LIMIT */}
            <div className="order-2 md:order-none w-full p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-3 min-w-0 overflow-hidden">
              <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <Users className="w-5 h-5 text-amber-600 shrink-0" />
                <span>Age Limit</span>
              </h2>

              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 font-extrabold text-amber-950 text-sm">
                  {form.age_min} to {form.age_max} Years
                </div>

                {form.age_relaxation && (
                  <div className="space-y-1 text-[11px] text-slate-600 leading-tight pt-1 break-words">
                    <span className="font-bold text-slate-900 block">Age Relaxation:</span>
                    <p>{form.age_relaxation}</p>
                  </div>
                )}
              </div>
            </div>

            {/* AGE CALCULATOR */}
            {((form.age_min !== undefined && form.age_min > 0) || (form.age_max !== undefined && form.age_max > 0)) && (
              <div className="order-3 md:order-none w-full min-w-0">
                <AgeEligibilityCalculator
                  minAge={form.age_min}
                  maxAge={form.age_max}
                  ageAsOnDate={form.age_as_on_date}
                  ageRelaxationText={form.age_relaxation}
                  eligibilityText={form.eligibility}
                  descriptionText={form.description}
                  applicationLastDate={form.application_last_date}
                  examTitle={form.title}
                />
              </div>
            )}
          </div>
        </div>

        {/* G. SELECTION PROCESS & EXAM PATTERN */}
        {(form.selection_process || form.exam_pattern) && (
          <div className="p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-4 sm:space-y-5 min-w-0 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center space-x-2">
              <Layers className="w-5 h-5 text-brand-600 shrink-0" />
              <span>Selection Process & Examination Scheme</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 text-xs sm:text-sm leading-relaxed">
              {form.selection_process && (
                <div className="space-y-2 p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-100 min-w-0">
                  <span className="font-bold text-slate-900 block text-xs uppercase tracking-wider">
                    Stages of Selection:
                  </span>
                  <p className="text-slate-700 text-xs break-words">{form.selection_process}</p>
                </div>
              )}

              {form.exam_pattern && (
                <div className="space-y-2 p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-100 min-w-0">
                  <span className="font-bold text-slate-900 block text-xs uppercase tracking-wider">
                    Exam Pattern Scheme:
                  </span>
                  <p className="text-slate-700 text-xs break-words">{form.exam_pattern}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 6. OFFICIAL DOCUMENTS & DOWNLOADS */}
        <DocumentsSection form={form} />

        {/* 7. RESULTS & EXAM UPDATES */}
        <ResultsUpdatesSection form={form} />

        {/* 8. PREVIOUS YEAR CUTOFF TRENDS */}
        <CutoffTrendsSection form={form} />

        {/* 9. TEST YOUR PREPARATION */}
        <ApplicationQuizSection form={form} />

        {/* 9. IMPORTANT OFFICIAL LINKS & DOWNLOADS */}
        <div className="p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-4 min-w-0 overflow-hidden">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center space-x-2">
            <Globe className="w-5 h-5 text-brand-600 shrink-0" />
            <span>Important Official Links & Downloads</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3 text-xs">
            {safeApplyUrl && (
              <a
                href={safeApplyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] p-3 sm:p-3.5 rounded-2xl bg-brand-50 hover:bg-brand-100 border border-brand-200 text-brand-900 font-bold flex items-center justify-between gap-2 transition-colors min-w-0"
              >
                <span className="truncate min-w-0">Apply Online (Official)</span>
                <ExternalLink className="w-4 h-4 text-brand-600 shrink-0" />
              </a>
            )}

            {safeNotificationUrl && (
              <a
                href={safeNotificationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] p-3 sm:p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-bold flex items-center justify-between gap-2 transition-colors min-w-0"
              >
                <span className="truncate min-w-0">Download Notification PDF</span>
                <Download className="w-4 h-4 text-slate-500 shrink-0" />
              </a>
            )}

            {safeOfficialWebsite && (
              <a
                href={safeOfficialWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] p-3 sm:p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-bold flex items-center justify-between gap-2 transition-colors min-w-0"
              >
                <span className="truncate min-w-0">Official Commission Website</span>
                <ExternalLink className="w-4 h-4 text-slate-500 shrink-0" />
              </a>
            )}

            {safeAdmitCardUrl && (
              <a
                href={safeAdmitCardUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] p-3 sm:p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-bold flex items-center justify-between gap-2 transition-colors min-w-0"
              >
                <span className="truncate min-w-0">Download Admit Card</span>
                <ExternalLink className="w-4 h-4 text-slate-500 shrink-0" />
              </a>
            )}

            {safeResultUrl && (
              <a
                href={safeResultUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] p-3 sm:p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-bold flex items-center justify-between gap-2 transition-colors min-w-0"
              >
                <span className="truncate min-w-0">Check Official Result</span>
                <ExternalLink className="w-4 h-4 text-slate-500 shrink-0" />
              </a>
            )}
          </div>
        </div>

        {/* I. VERIFIED SOURCE CERTIFICATION FOOTER */}
        <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs min-w-0">
          <div className="flex items-center space-x-2 min-w-0">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <span className="font-bold text-emerald-950 block truncate">Official Source Verified Notice</span>
              <span className="text-[11px] text-emerald-800 block break-words">
                Verified from {form.source_name || form.organization} • Last Verified: {formatIndianDate(form.last_verified_at || form.updated_at)}
              </span>
            </div>
          </div>

          <Link
            href="/support"
            className="text-xs font-bold text-emerald-900 hover:underline shrink-0"
          >
            Report Information Discrepancy →
          </Link>
        </div>

        {/* J. PREPARE FOR THIS EXAM ON TAIYARIBOOK */}
        <div className="p-5 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl bg-slate-900 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 border border-slate-800 min-w-0 overflow-hidden">
          <div className="space-y-2 min-w-0">
            <span className="inline-block px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold uppercase tracking-wider">
              Complete Preparation Hub
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-white break-words">
              Prepare for {form.title} on TaiyariBook
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
              Attempt real-pattern mock tests, solve official shift PYQs with step-by-step verified solutions, and access formula sheets.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 w-full md:w-auto shrink-0">
            {ecosystemRoute && (
              <Link
                href={ecosystemRoute}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-md transition-all flex items-center justify-center space-x-1.5 text-center"
              >
                <span>Open {form.category} Hub</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </Link>
            )}

            <Link
              href="/mock-tests"
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center space-x-1.5 text-center"
            >
              <span>Attempt Mock Tests</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>

            <Link
              href="/pyqs"
              className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-all flex items-center justify-center text-center"
            >
              Explore PYQs
            </Link>
          </div>
        </div>

      </main>

    </div>
  );
}

export default LiveFormDetailClient;
