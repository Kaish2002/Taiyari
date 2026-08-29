'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { 
  Building2, 
  Calendar, 
  Clock, 
  ExternalLink, 
  FileText, 
  GraduationCap, 
  IndianRupee, 
  ShieldCheck, 
  Users, 
  ArrowLeft, 
  CheckCircle2, 
  FileCheck, 
  Download, 
  Share2, 
  Bookmark, 
  Zap, 
  AlertTriangle,
  AlertCircle,
  Layers,
  ArrowRight,
  HelpCircle,
  Flag,
  Globe,
  Award,
  ChevronRight,
  BookOpen
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { LiveForm } from '@/lib/types';
import { calculateFormDeadline, formatIndianDate } from '@/lib/utils/deadlineHelper';
import { useAuth } from '@/lib/context/AuthContext';

export default function LiveFormDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug as string;
  const { profile } = useAuth();

  const [form, setForm] = useState<LiveForm | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [isBookmarked, setIsBookmarked] = useState<boolean>(false);

  useEffect(() => {
    if (!slug) return;
    fetchFormDetails();
  }, [slug, profile?.id]);

  const fetchFormDetails = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('live_forms')
        .select('*')
        .eq('slug', slug)
        .single();

      if (error) throw error;
      if (data) {
        setForm(data);

        // Check if bookmarked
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

  // Link to TaiyariBook exam ecosystem if applicable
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
      <div className="bg-white border-b border-slate-200/90 py-4">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <nav aria-label="Breadcrumb" className="flex items-center space-x-2 text-xs text-slate-500">
            <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link href="/live-forms" className="hover:text-slate-900 transition-colors">Live Forms</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-brand-600 font-semibold truncate max-w-[180px] sm:max-w-xs">{form.title}</span>
          </nav>

          <div className="flex items-center space-x-2">
            <button
              onClick={toggleBookmark}
              className={`p-2 rounded-xl border transition-colors ${
                isBookmarked ? 'bg-rose-50 border-rose-200 text-rose-600' : 'border-slate-200 hover:bg-slate-50 text-slate-600'
              }`}
              title={isBookmarked ? 'Saved to Bookmarks' : 'Save Form'}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-rose-500' : ''}`} />
            </button>

            <button
              onClick={handleShare}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center space-x-1.5 transition-all shadow-2xs"
            >
              <Share2 className="w-3.5 h-3.5 text-slate-400" />
              <span>{copied ? 'Copied!' : 'Share'}</span>
            </button>
          </div>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        
        {/* ========================================================================= */}
        {/* A. HERO HEADER CARD */}
        {/* ========================================================================= */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-6">
          
          {/* Badges & Status */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center space-x-2">
              <span className="px-3 py-1 rounded-xl text-xs font-extrabold uppercase bg-brand-50 text-brand-700 border border-brand-200/80">
                {form.category}
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs font-bold text-slate-700">{form.organization}</span>
            </div>

            <span
              className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase border ${deadline.badgeStyle.bg} ${deadline.badgeStyle.text} ${deadline.badgeStyle.border}`}
            >
              <span className={`w-2 h-2 rounded-full ${deadline.badgeStyle.dot}`} />
              <span>{deadline.timeRemainingText}</span>
            </span>
          </div>

          {/* Title & Description */}
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight leading-tight">
              {form.title}
            </h1>
            {form.description && (
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl">
                {form.description}
              </p>
            )}
          </div>

          {/* Primary Action Toolbar */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Official Government Portal: <strong>{form.organization}</strong></span>
            </div>

            <div className="flex items-center space-x-3 w-full sm:w-auto">
              {form.official_website && (
                <a
                  href={form.official_website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs text-center transition-all"
                >
                  Official Website
                </a>
              )}

              {!deadline.isClosed ? (
                <a
                  href={form.official_application_url || form.apply_url || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-black text-xs text-center shadow-md shadow-brand-500/20 flex items-center justify-center space-x-2 transition-all shrink-0"
                >
                  <span>Apply Officially Online</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-100 text-slate-500 font-bold text-xs text-center">
                  Application Closed
                </span>
              )}
            </div>
          </div>

        </div>

        {/* ========================================================================= */}
        {/* B. IMPORTANT DATES & TIMELINE */}
        {/* ========================================================================= */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-brand-600" />
            <span>Important Dates & Recruitment Schedule</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1 text-xs">
            
            {/* Notification Date */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Notification Date</span>
              <span className="text-sm font-black text-slate-900">
                {form.notification_date ? formatIndianDate(form.notification_date) : formatIndianDate(form.created_at)}
              </span>
            </div>

            {/* Application Start */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Application Starts</span>
              <span className="text-sm font-black text-slate-900">{formatIndianDate(form.application_start_date)}</span>
            </div>

            {/* Last Date to Apply */}
            <div className="p-4 rounded-2xl bg-rose-50/80 border border-rose-200 space-y-1">
              <span className="text-[10px] font-extrabold uppercase text-rose-700 block">Last Date to Apply</span>
              <span className="text-sm font-black text-rose-950">{formatIndianDate(form.application_last_date)}</span>
            </div>

            {/* Exam Date */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Exam Date</span>
              <span className="text-sm font-black text-brand-700">{form.exam_date || 'To be notified'}</span>
            </div>

            {/* Fee Payment Last Date */}
            {form.fee_payment_last_date && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Fee Payment Last Date</span>
                <span className="text-sm font-bold text-slate-800">{formatIndianDate(form.fee_payment_last_date)}</span>
              </div>
            )}

            {/* Correction Window */}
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

        {/* ========================================================================= */}
        {/* C & D. ELIGIBILITY & AGE LIMIT */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Educational Qualification */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-3 md:col-span-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <GraduationCap className="w-5 h-5 text-indigo-600" />
              <span>Eligibility & Educational Qualification</span>
            </h2>
            
            <div className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <div className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-100 font-medium">
                <strong>Minimum Qualification:</strong> {form.qualification || form.eligibility}
              </div>

              {form.educational_qualification && (
                <div className="text-slate-600 whitespace-pre-line text-xs pt-1">
                  <strong>Detailed Criteria:</strong> {form.educational_qualification}
                </div>
              )}
            </div>
          </div>

          {/* Age Limit & Relaxation */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <Users className="w-5 h-5 text-amber-600" />
              <span>Age Limit</span>
            </h2>

            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 font-extrabold text-amber-950 text-sm">
                {form.age_min} to {form.age_max} Years
              </div>

              {form.age_relaxation && (
                <div className="space-y-1 text-[11px] text-slate-600 leading-tight pt-1">
                  <span className="font-bold text-slate-900 block">Age Relaxation:</span>
                  <p>{form.age_relaxation}</p>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* ========================================================================= */}
        {/* E & F. VACANCY DETAILS & APPLICATION FEE */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Vacancy Breakdown */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <Building2 className="w-5 h-5 text-purple-600" />
              <span>Total Vacancy Breakdown</span>
            </h2>

            <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200 text-xs font-bold text-purple-950">
              <span className="text-2xl font-black block">{form.vacancies || 'As announced in notification'}</span>
              <span className="text-[11px] font-normal text-purple-800">Refer to official notice for post-wise and category-wise quotas</span>
            </div>
          </div>

          {/* Application Fee */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <IndianRupee className="w-5 h-5 text-emerald-600" />
              <span>Application Fee Structure</span>
            </h2>

            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs font-semibold text-emerald-950 leading-relaxed">
              {form.application_fee}
            </div>
            <span className="text-[10px] text-slate-400 block">
              Payment via Net Banking, Debit/Credit Card, UPI or SBI Challan.
            </span>
          </div>

        </div>

        {/* ========================================================================= */}
        {/* G. SELECTION PROCESS & EXAM PATTERN */}
        {/* ========================================================================= */}
        {(form.selection_process || form.exam_pattern) && (
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-5">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center space-x-2">
              <Layers className="w-5 h-5 text-brand-600" />
              <span>Selection Process & Examination Scheme</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm leading-relaxed">
              {form.selection_process && (
                <div className="space-y-2 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="font-bold text-slate-900 block text-xs uppercase tracking-wider">
                    Stages of Selection:
                  </span>
                  <p className="text-slate-700 text-xs">{form.selection_process}</p>
                </div>
              )}

              {form.exam_pattern && (
                <div className="space-y-2 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="font-bold text-slate-900 block text-xs uppercase tracking-wider">
                    Exam Pattern Scheme:
                  </span>
                  <p className="text-slate-700 text-xs">{form.exam_pattern}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* H. IMPORTANT OFFICIAL LINKS */}
        {/* ========================================================================= */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center space-x-2">
            <Globe className="w-5 h-5 text-brand-600" />
            <span>Important Official Links & Downloads</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            
            {/* 1. Apply Online */}
            <a
              href={form.official_application_url || form.apply_url || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3.5 rounded-2xl bg-brand-50 hover:bg-brand-100 border border-brand-200 text-brand-900 font-bold flex items-center justify-between transition-colors"
            >
              <span>Apply Online (Official)</span>
              <ExternalLink className="w-4 h-4 text-brand-600" />
            </a>

            {/* 2. Notification PDF */}
            {(form.notification_file || form.notification_url) && (
              <a
                href={form.notification_file || form.notification_url || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-bold flex items-center justify-between transition-colors"
              >
                <span>Download Notification PDF</span>
                <Download className="w-4 h-4 text-slate-500" />
              </a>
            )}

            {/* 3. Official Website */}
            {form.official_website && (
              <a
                href={form.official_website}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-bold flex items-center justify-between transition-colors"
              >
                <span>Official Commission Website</span>
                <ExternalLink className="w-4 h-4 text-slate-500" />
              </a>
            )}

            {/* 4. Admit Card Link */}
            {form.admit_card_url && (
              <a
                href={form.admit_card_url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-bold flex items-center justify-between transition-colors"
              >
                <span>Download Admit Card</span>
                <ExternalLink className="w-4 h-4 text-slate-500" />
              </a>
            )}

            {/* 5. Result Link */}
            {form.result_url && (
              <a
                href={form.result_url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-bold flex items-center justify-between transition-colors"
              >
                <span>Check Official Result</span>
                <ExternalLink className="w-4 h-4 text-slate-500" />
              </a>
            )}

          </div>
        </div>

        {/* ========================================================================= */}
        {/* I. VERIFIED SOURCE CERTIFICATION FOOTER */}
        {/* ========================================================================= */}
        <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <span className="font-bold text-emerald-950 block">Official Source Verified Notice</span>
              <span className="text-[11px] text-emerald-800">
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

        {/* ========================================================================= */}
        {/* J. PREPARE FOR THIS EXAM ON TAIYARIBOOK */}
        {/* ========================================================================= */}
        <div className="p-6 sm:p-8 rounded-3xl bg-slate-900 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 border border-slate-800">
          <div className="space-y-2">
            <span className="px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold uppercase tracking-wider">
              Complete Preparation Hub
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-white">
              Prepare for {form.title} on TaiyariBook
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
              Attempt real-pattern mock tests, solve official shift PYQs with step-by-step verified solutions, and access formula sheets.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {ecosystemRoute && (
              <Link
                href={ecosystemRoute}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-md transition-all flex items-center space-x-1.5"
              >
                <span>Open {form.category} Hub</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}

            <Link
              href="/mock-tests"
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md transition-all flex items-center space-x-1.5"
            >
              <span>Attempt Mock Tests</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            <Link
              href="/pyqs"
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-all"
            >
              Explore PYQs
            </Link>
          </div>
        </div>

      </main>

    </div>
  );
}
