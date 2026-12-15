'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Building2,
  CalendarCheck2,
  CalendarDays,
  CalendarX2,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  IndianRupee,
  Info,
  Layers,
  ListChecks,
  Share2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { DocumentsSection } from './DocumentsSection';
import { ResultsUpdatesSection } from './ResultsUpdatesSection';
import { CutoffTrendsSection } from './CutoffTrendsSection';
import { ApplicationQuizSection } from './ApplicationQuizSection';
import { AgeEligibilityCalculator } from '@/components/eligibility/AgeEligibilityCalculator';
import { UsefulTools } from '@/components/tools/UsefulTools';
import { supabase } from '@/lib/supabase/client';
import { LiveForm } from '@/lib/types';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';
import { getLiveFormLifecycleStatus, formatVacanciesDisplay } from '@/lib/live-forms/liveFormsService';
import { parseFeeRows, summarizeFee } from '@/lib/live-forms/feeSummary';
import { getCategoryLook, applicationWindowProgress, ageLabel } from './liveFormUi';
import { useAuth } from '@/lib/context/AuthContext';
import { getSafeUrl } from '@/lib/live-forms/liveFormSchema';


type StepState = 'done' | 'current' | 'next';

interface TimelineStep {
  label: string;
  value: string;
  state: StepState;
  highlight?: boolean;
}

function dayValue(value?: string | null): number | null {
  if (!value) return null;
  const m = String(value).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return null;
}

function istToday(): number {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return dayValue(parts) ?? Date.now();
}

function displayDate(value?: string | null, fallback = 'To be notified'): string {
  if (!value) return fallback;
  return dayValue(value) !== null ? formatIndianDate(value) : value;
}

function splitSteps(text?: string | null): string[] {
  if (!text) return [];
  const parts = text
    .split(/\s*(?:→|->|>|\n|;|,|\bfollowed by\b|\bthen\b)\s*/i)
    .map((p) => p.replace(/^\d+[.)]\s*/, '').trim())
    .filter(Boolean);
  return parts.length >= 2 && parts.every((p) => p.length <= 70) ? parts : [];
}

function SectionCard({ id, icon: Icon, title, tint, children, aside }: {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  tint: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-36 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 pt-4 sm:pt-5">
        <h2 className="flex items-center gap-2.5 font-display text-base sm:text-lg font-bold text-slate-900">
          <span className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl flex items-center justify-center ${tint}`}>
            <Icon className="w-4 h-4" />
          </span>
          {title}
        </h2>
        {aside}
      </div>
      <div className="px-4 sm:px-6 pb-4 sm:pb-6 pt-3 sm:pt-4">{children}</div>
    </section>
  );
}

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
  const keyFactsRef = useRef<HTMLDivElement | null>(null);
  const [showMobileBar, setShowMobileBar] = useState<boolean>(false);

  // The mobile apply bar only appears once the key facts card has scrolled out of view.
  useEffect(() => {
    const el = keyFactsRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setShowMobileBar(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [form]);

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

  const status = getLiveFormLifecycleStatus(form);
  const look = getCategoryLook(form.category);
  const CatIcon = look.icon;
  const fee = summarizeFee(form.application_fee, form.fee_details);
  const feeRows = parseFeeRows(form.application_fee, form.fee_details);
  const feeText = (typeof form.application_fee === 'string' && form.application_fee !== '[object Object]' ? form.application_fee : '') || form.fee_details || '';
  const vacancies = formatVacanciesDisplay(form.vacancies ?? form.vacancies_count);
  const age = ageLabel(form);
  const progress = applicationWindowProgress(form);
  const selectionSteps = splitSteps(form.selection_process);

  const safeOfficialWebsite = getSafeUrl(form.official_website);
  const safeApplyUrl = getSafeUrl(form.official_application_url || form.apply_url);
  const safeNotificationUrl = getSafeUrl(form.notification_file || form.notification_url);
  const safeAdmitCardUrl = getSafeUrl(form.admit_card_url);
  const safeResultUrl = getSafeUrl(form.result_url);
  const safeAnswerKeyUrl = getSafeUrl(form.answer_key_url);

  const examSlugMap: Record<string, string> = {
    'SSC': '/exams/ssc',
    'UPSC': '/exams/upsc',
    'CUET': '/exams/cuet',
    'NEET': '/exams/neet',
  };
  const ecosystemRoute = examSlugMap[form.category];

  // Timeline of the recruitment, in order.
  const today = istToday();
  const startDay = dayValue(form.application_start_date);
  const endDay = dayValue(form.application_last_date);
  const stateFor = (from: number | null, to: number | null = from): StepState => {
    if (from === null) return 'next';
    if ((to ?? from) < today) return 'done';
    if (from <= today) return 'current';
    return 'next';
  };
  const timeline: TimelineStep[] = [];
  if (form.notification_date) {
    timeline.push({ label: 'Notification released', value: displayDate(form.notification_date), state: stateFor(dayValue(form.notification_date)) === 'next' ? 'next' : 'done' });
  }
  timeline.push({ label: 'Application starts', value: displayDate(form.application_start_date), state: stateFor(startDay) === 'next' ? 'next' : 'done' });
  timeline.push({ label: 'Last date to apply', value: displayDate(form.application_last_date), state: stateFor(startDay, endDay), highlight: true });
  if (form.fee_payment_last_date) {
    timeline.push({ label: 'Last date for fee payment', value: displayDate(form.fee_payment_last_date), state: stateFor(startDay, dayValue(form.fee_payment_last_date)) });
  }
  if (form.correction_start_date || form.correction_last_date) {
    timeline.push({
      label: 'Correction window',
      value: `${displayDate(form.correction_start_date, '—')} to ${displayDate(form.correction_last_date, '—')}`,
      state: stateFor(dayValue(form.correction_start_date), dayValue(form.correction_last_date)),
    });
  }
  timeline.push({ label: 'Exam date', value: displayDate(form.exam_date), state: stateFor(dayValue(form.exam_date)) });

  const overviewRows: { label: string; value: React.ReactNode }[] = [
    { label: 'Organisation', value: form.organization },
    { label: 'Exam / post', value: form.title },
    { label: 'Category', value: form.subcategory ? `${form.category} · ${form.subcategory}` : form.category },
    { label: 'Total vacancies', value: vacancies.count ? vacancies.count.toLocaleString('en-IN') : (form.vacancies ? String(form.vacancies) : 'As per notification') },
    { label: 'Application mode', value: 'Online' },
    { label: 'Application window', value: `${displayDate(form.application_start_date)} to ${displayDate(form.application_last_date)}` },
    { label: 'Application fee', value: fee.label },
    ...(age ? [{ label: 'Age limit', value: age.replace('yrs', 'years') }] : []),
    ...(form.exam_mode ? [{ label: 'Exam mode', value: form.exam_mode }] : []),
    { label: 'Exam date', value: displayDate(form.exam_date) },
    ...(safeOfficialWebsite ? [{
      label: 'Official website',
      value: (
        <a href={safeOfficialWebsite} target="_blank" rel="noopener noreferrer" className="text-brand-700 font-semibold hover:underline break-all">
          {safeOfficialWebsite.replace(/^https?:\/\//, '').replace(/\/$/, '')}
        </a>
      ),
    }] : []),
  ];

  const jumpLinks = [
    { id: 'overview', label: 'Overview' },
    { id: 'dates', label: 'Dates' },
    { id: 'fee', label: 'Fee' },
    { id: 'eligibility', label: 'Eligibility' },
    { id: 'vacancies', label: 'Vacancies' },
    ...(form.selection_process || form.exam_pattern ? [{ id: 'selection', label: 'Selection' }] : []),
    { id: 'links', label: 'Links' },
  ];

  const pill = status.isClosed
    ? { cls: 'bg-white/10 text-white/80 ring-white/20', dot: 'bg-slate-300', text: 'Applications closed' }
    : status.isUpcoming
      ? { cls: 'bg-sky-400/15 text-sky-200 ring-sky-300/30', dot: 'bg-sky-300', text: status.timeRemainingText || 'Opening soon' }
      : status.isUrgent
        ? { cls: 'bg-rose-500/20 text-rose-100 ring-rose-300/40', dot: 'bg-rose-400 animate-pulse', text: status.timeRemainingText }
        : { cls: 'bg-emerald-400/15 text-emerald-100 ring-emerald-300/30', dot: 'bg-emerald-400', text: status.timeRemainingText || 'Applications open' };

  const daysLeft = Math.max(0, status.daysRemaining || 0);

  const keyFacts = [
    { icon: CalendarCheck2, label: 'Application starts', value: displayDate(form.application_start_date), sub: status.isUpcoming ? status.timeRemainingText : 'Started', tone: 'text-slate-900' },
    { icon: CalendarX2, label: 'Last date', value: displayDate(form.application_last_date), sub: status.isClosed ? 'Closed' : status.isUpcoming ? 'After opening' : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`, tone: status.isUrgent ? 'text-rose-600' : 'text-slate-900', urgent: status.isUrgent },
    { icon: IndianRupee, label: 'Application fee', value: fee.label, sub: fee.hint || 'Pay online', tone: 'text-emerald-700' },
    { icon: Users, label: 'Vacancies', value: vacancies.count ? vacancies.count.toLocaleString('en-IN') : vacancies.text, sub: 'Total posts', tone: 'text-slate-900' },
    { icon: GraduationCap, label: 'Age limit', value: age || 'As per notice', sub: form.age_as_on_date ? `As on ${displayDate(form.age_as_on_date)}` : 'Relaxation as per rules', tone: 'text-slate-900' },
  ];

  const links = [
    safeApplyUrl && { href: safeApplyUrl, label: 'Apply online', note: 'Official application portal', icon: ExternalLink, primary: true },
    safeNotificationUrl && { href: safeNotificationUrl, label: 'Official notification', note: 'Download the PDF', icon: Download },
    safeOfficialWebsite && { href: safeOfficialWebsite, label: 'Official website', note: form.organization, icon: Globe },
    safeAdmitCardUrl && { href: safeAdmitCardUrl, label: 'Admit card', note: 'Download hall ticket', icon: ExternalLink },
    safeAnswerKeyUrl && { href: safeAnswerKeyUrl, label: 'Answer key', note: 'Check responses', icon: ExternalLink },
    safeResultUrl && { href: safeResultUrl, label: 'Result', note: 'Official result page', icon: ExternalLink },
  ].filter(Boolean) as { href: string; label: string; note: string; icon: React.ComponentType<{ className?: string }>; primary?: boolean }[];

  const applyButton = !status.isClosed && safeApplyUrl ? (
    <a
      href={safeApplyUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="tb-shine relative overflow-hidden w-full min-h-[46px] px-5 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-brand-600/25 flex items-center justify-center gap-2 transition-all"
    >
      Apply online
      <ExternalLink className="w-4 h-4" />
    </a>
  ) : (
    <span className="w-full min-h-[46px] px-5 rounded-xl bg-slate-100 text-slate-500 font-bold text-sm flex items-center justify-center">
      {status.isClosed ? 'Applications closed' : status.isUpcoming ? `Opens ${displayDate(form.application_start_date)}` : 'Apply link coming soon'}
    </span>
  );

  const closesText = status.isClosed
    ? 'Applications closed'
    : status.isUpcoming
      ? `Opens ${displayDate(form.application_start_date)}`
      : `Closes ${displayDate(form.application_last_date)}${daysLeft <= 3 ? ` · ${daysLeft === 0 ? 'last day' : `${daysLeft}d left`}` : ''}`;

  const iconBtn = 'shrink-0 w-12 h-12 rounded-xl bg-white ring-1 ring-slate-200 text-slate-600 flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform';

  const mobileActions = (floating: boolean) => (
    <div className={`flex items-stretch gap-2 ${floating ? 'p-1.5 rounded-2xl bg-white/95 backdrop-blur ring-1 ring-slate-200 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.35)]' : ''}`}>
      <button type="button" onClick={toggleBookmark} className={`${iconBtn} ${isBookmarked ? 'text-rose-600 ring-rose-200 bg-rose-50' : ''}`} aria-label={isBookmarked ? 'Saved' : 'Save form'} tabIndex={floating && !showMobileBar ? -1 : 0}>
        <Bookmark className={`w-[18px] h-[18px] ${isBookmarked ? 'fill-rose-500' : ''}`} />
        <span className="text-[9px] font-bold uppercase tracking-wide">{isBookmarked ? 'Saved' : 'Save'}</span>
      </button>
      {safeNotificationUrl && (
        <a href={safeNotificationUrl} target="_blank" rel="noopener noreferrer" className={iconBtn} aria-label="Official notification PDF" tabIndex={floating && !showMobileBar ? -1 : 0}>
          <FileText className="w-[18px] h-[18px]" />
          <span className="text-[9px] font-bold uppercase tracking-wide">PDF</span>
        </a>
      )}
      {!status.isClosed && safeApplyUrl ? (
        <a
          href={safeApplyUrl}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={floating && !showMobileBar ? -1 : 0}
          className="flex-1 min-w-0 h-12 pl-4 pr-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 text-white flex items-center justify-between gap-2 shadow-lg shadow-brand-600/30 active:scale-[0.98] transition-transform"
        >
          <span className="min-w-0 text-left leading-tight">
            <span className="block text-[15px] font-bold">Apply online</span>
            <span className={`block text-[11px] truncate ${status.isUrgent ? 'text-rose-200 font-semibold' : 'text-white/75'}`}>{closesText}</span>
          </span>
          <span className="shrink-0 w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center">
            <ArrowUpRight className="w-5 h-5" />
          </span>
        </a>
      ) : (
        <span className="flex-1 min-w-0 h-12 px-4 rounded-xl bg-slate-100 text-slate-500 flex flex-col justify-center leading-tight">
          <span className="text-sm font-bold">{status.isClosed ? 'Closed' : status.isUpcoming ? 'Not open yet' : 'Apply link soon'}</span>
          <span className="text-[11px] truncate">{closesText}</span>
        </span>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-40 lg:pb-20">

      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-indigo-800 text-white">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-saffron-400/20 blur-3xl tb-drift" />
        <div aria-hidden className="pointer-events-none absolute -bottom-40 left-1/3 w-96 h-96 rounded-full bg-indigo-400/20 blur-3xl tb-drift" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-20 sm:pb-28">
          <div className="flex items-center justify-between gap-3">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] sm:text-xs text-white/60 min-w-0">
              <Link href="/" className="hover:text-white shrink-0">Home</Link>
              <ChevronRight className="w-3 h-3 shrink-0" />
              <Link href="/live-forms" className="hover:text-white shrink-0">Live Forms</Link>
              <ChevronRight className="w-3 h-3 shrink-0" />
              <span className="text-white/90 font-semibold truncate">{form.title}</span>
            </nav>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={toggleBookmark}
                className={`hidden lg:inline-flex p-2 rounded-xl ring-1 transition-colors ${isBookmarked ? 'bg-rose-500/20 ring-rose-300/40 text-rose-100' : 'bg-white/10 ring-white/15 hover:bg-white/20'}`}
                title={isBookmarked ? 'Saved' : 'Save form'}
              >
                <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-rose-300' : ''}`} />
              </button>
              <button
                onClick={handleShare}
                className="px-3 py-2 rounded-xl bg-white/10 ring-1 ring-white/15 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                {copied ? 'Copied' : 'Share'}
              </button>
            </div>
          </div>

          <div className="mt-4 sm:mt-8 flex items-start gap-3 sm:gap-4">
            <span className={`hidden sm:flex w-14 h-14 rounded-2xl bg-gradient-to-br ${look.tile} items-center justify-center shrink-0 shadow-lg ring-4 ring-white/10`}>
              <CatIcon className="w-7 h-7" />
            </span>
            <div className="min-w-0 space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-white/10 ring-1 ring-white/15 font-bold uppercase tracking-wide">{form.category}</span>
                <span className="text-white/70 font-medium">{form.organization}</span>
              </div>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight break-words">{form.title}</h1>
              {form.description && (
                <p className="text-sm text-white/70 max-w-3xl leading-relaxed line-clamp-2 sm:line-clamp-none">{form.description}</p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ring-1 ${pill.cls}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${pill.dot}`} />
                  {pill.text}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 ring-1 ring-white/15 text-white/85">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                  Checked against the official notice
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KEY FACTS: overlaps the hero */}
      <div ref={keyFactsRef} className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 sm:-mt-20">
        <dl className="grid grid-cols-2 lg:grid-cols-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-xl shadow-slate-900/10 overflow-hidden">
          {keyFacts.map((fact, i) => {
            const FactIcon = fact.icon;
            return (
              <div
                key={fact.label}
                className={`p-3.5 sm:p-5 border-slate-100 ${i % 2 === 0 ? 'border-r' : ''} ${i < keyFacts.length - 1 ? 'border-b lg:border-b-0' : ''} lg:border-r lg:last:border-r-0 ${fact.urgent ? 'bg-rose-50/70' : ''} ${i === keyFacts.length - 1 ? 'col-span-2 lg:col-span-1' : ''}`}
              >
                <dt className={`flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider ${fact.urgent ? 'text-rose-500' : 'text-slate-400'}`}>
                  <FactIcon className="w-3.5 h-3.5" />
                  {fact.label}
                </dt>
                <dd className={`mt-1.5 font-display text-base sm:text-xl font-extrabold leading-tight ${fact.tone}`}>{fact.value}</dd>
                <dd className={`mt-0.5 text-[11px] sm:text-xs ${fact.urgent ? 'text-rose-600 font-semibold' : 'text-slate-500'}`}>{fact.sub}</dd>
              </div>
            );
          })}
        </dl>
        <div className="lg:hidden mt-3">{mobileActions(false)}</div>
      </div>

      {/* JUMP NAV */}
      <div className="sticky top-14 sm:top-16 lg:top-20 z-30 mt-5 sm:mt-6 bg-slate-50/90 backdrop-blur border-b border-slate-200/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 overflow-x-auto scrollbar-none py-2">
          {jumpLinks.map((l) => (
            <a key={l.id} href={`#${l.id}`} className="shrink-0 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold text-slate-600 hover:bg-white hover:text-brand-700 hover:shadow-sm transition-all">
              {l.label}
            </a>
          ))}
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 grid lg:grid-cols-[minmax(0,1fr)_340px] gap-5 sm:gap-6 items-start">
        <div className="space-y-5 sm:space-y-6 min-w-0">

          {/* OVERVIEW */}
          <SectionCard id="overview" icon={Info} title="Recruitment overview" tint="bg-brand-50 text-brand-600">
            <dl className="rounded-xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
              {overviewRows.map((row) => (
                <div key={row.label} className="flex items-start justify-between gap-4 sm:grid sm:grid-cols-[32%_1fr] sm:gap-0">
                  <dt className="shrink-0 px-3 sm:px-4 py-2.5 text-xs sm:text-[13px] font-semibold text-slate-500 sm:bg-slate-50/70">{row.label}</dt>
                  <dd className="px-3 sm:px-4 py-2.5 text-xs sm:text-[13px] font-semibold text-slate-800 text-right sm:text-left break-words min-w-0">{row.value}</dd>
                </div>
              ))}
            </dl>
          </SectionCard>

          {/* DATES */}
          <SectionCard id="dates" icon={CalendarDays} title="Important dates" tint="bg-rose-50 text-rose-600">
            <ol className="relative">
              {timeline.map((step, i) => (
                <li key={step.label} className="relative flex gap-3 sm:gap-4 pb-3 sm:pb-4 last:pb-0">
                  {i < timeline.length - 1 && (
                    <span aria-hidden className={`absolute left-[11px] top-6 bottom-0 w-0.5 ${step.state === 'done' ? 'bg-emerald-300' : 'bg-slate-200'}`} />
                  )}
                  <span className={`relative z-10 mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 ring-4 ring-white ${
                    step.state === 'done' ? 'bg-emerald-500 text-white' : step.state === 'current' ? 'bg-rose-500 text-white' : 'bg-slate-200 text-slate-500'
                  }`}>
                    {step.state === 'done' ? <CheckCircle2 className="w-3.5 h-3.5" /> : step.state === 'current' ? <Clock className="w-3.5 h-3.5" /> : <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />}
                  </span>
                  <div className={`flex-1 min-w-0 flex items-center justify-between gap-3 rounded-xl px-3 py-2 -mt-1 ${step.highlight ? 'bg-rose-50 ring-1 ring-rose-100' : ''}`}>
                    <span className={`text-[13px] sm:text-sm font-semibold ${step.highlight ? 'text-rose-900' : 'text-slate-700'}`}>{step.label}</span>
                    <span className={`text-[13px] sm:text-sm font-bold text-right ${step.highlight ? 'text-rose-700' : step.state === 'next' ? 'text-slate-500' : 'text-slate-900'}`}>{step.value}</span>
                  </div>
                </li>
              ))}
            </ol>
          </SectionCard>

          {/* FEE */}
          <SectionCard
            id="fee"
            icon={IndianRupee}
            title="Application fee"
            tint="bg-emerald-50 text-emerald-600"
            aside={<span className="hidden sm:inline-flex px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold">{fee.label}</span>}
          >
            {feeRows.length > 0 ? (
              <div className="rounded-xl border border-slate-200/80 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-3 sm:px-4 py-2 text-left font-semibold">Category</th>
                      <th className="px-3 sm:px-4 py-2 text-right font-semibold">Fee</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {feeRows.map((row) => (
                      <tr key={row.category}>
                        <td className="px-3 sm:px-4 py-2.5 text-[13px] font-medium text-slate-700">{row.category}</td>
                        <td className="px-3 sm:px-4 py-2.5 text-right text-[13px] font-bold text-emerald-700">{row.amount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100 text-sm font-medium text-emerald-950 leading-relaxed break-words">
                {feeText || 'Fee details are given in the official notification.'}
              </div>
            )}
            <p className="mt-3 text-xs text-slate-500 flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 mt-px shrink-0" />
              <span>
                Pay online through debit card, credit card, net banking or UPI.
                {form.fee_payment_last_date && <> Last date for payment is <strong className="text-slate-700">{displayDate(form.fee_payment_last_date)}</strong>.</>}
              </span>
            </p>
          </SectionCard>

          {/* ELIGIBILITY */}
          <SectionCard id="eligibility" icon={GraduationCap} title="Eligibility" tint="bg-indigo-50 text-indigo-600">
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-100">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-500">Education</div>
                <p className="mt-1.5 text-sm font-semibold text-slate-800 leading-relaxed break-words">{form.qualification || form.eligibility || 'As per notification'}</p>
              </div>
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-100">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-600">Age limit</div>
                <p className="mt-1.5 font-display text-xl font-extrabold text-slate-900">{age ? age.replace('yrs', 'years') : 'As per notification'}</p>
                {form.age_as_on_date && <p className="text-xs text-slate-500 mt-0.5">Age counted as on {displayDate(form.age_as_on_date)}</p>}
              </div>
            </div>
            {form.educational_qualification && (
              <div className="mt-4">
                <h3 className="text-sm font-bold text-slate-900">Post-wise qualification</h3>
                <p className="mt-1.5 text-sm text-slate-600 whitespace-pre-line leading-relaxed break-words">{form.educational_qualification}</p>
              </div>
            )}
            {form.age_relaxation && (
              <div className="mt-4">
                <h3 className="text-sm font-bold text-slate-900">Age relaxation</h3>
                <p className="mt-1.5 text-sm text-slate-600 whitespace-pre-line leading-relaxed break-words">{form.age_relaxation}</p>
              </div>
            )}
          </SectionCard>

          {/* VACANCIES */}
          <SectionCard id="vacancies" icon={Building2} title="Vacancies" tint="bg-purple-50 text-purple-600">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 p-4 rounded-xl bg-gradient-to-r from-purple-50 to-white border border-purple-100">
              <div>
                <div className="font-display text-3xl font-extrabold text-purple-900">{vacancies.count ? vacancies.count.toLocaleString('en-IN') : vacancies.text}</div>
                <div className="text-xs font-semibold text-purple-700">Total posts</div>
              </div>
              <p className="text-sm text-slate-600 sm:border-l sm:border-purple-100 sm:pl-6">
                {form.vacancies && !vacancies.count ? String(form.vacancies) : 'Post-wise and category-wise break-up is in the official notification.'}
              </p>
            </div>
          </SectionCard>

          {/* SELECTION */}
          {(form.selection_process || form.exam_pattern) && (
            <SectionCard id="selection" icon={Layers} title="Selection process" tint="bg-sky-50 text-sky-600">
              {selectionSteps.length > 0 ? (
                <ol className="grid sm:grid-cols-2 gap-2">
                  {selectionSteps.map((stepText, i) => (
                    <li key={stepText} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="w-7 h-7 rounded-lg bg-sky-600 text-white text-xs font-black flex items-center justify-center shrink-0">{i + 1}</span>
                      <span className="text-sm font-semibold text-slate-800">{stepText}</span>
                    </li>
                  ))}
                </ol>
              ) : form.selection_process ? (
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line break-words">{form.selection_process}</p>
              ) : null}
              {form.exam_pattern && (
                <div className="mt-4">
                  <h3 className="text-sm font-bold text-slate-900">Exam pattern</h3>
                  <p className="mt-1.5 text-sm text-slate-600 whitespace-pre-line leading-relaxed break-words">{form.exam_pattern}</p>
                </div>
              )}
            </SectionCard>
          )}

          {/* REQUIRED DOCUMENTS */}
          {Array.isArray(form.required_documents) && form.required_documents.length > 0 && (
            <SectionCard id="required-documents" icon={ListChecks} title="Keep these ready" tint="bg-amber-50 text-amber-600">
              <ul className="grid sm:grid-cols-2 gap-2">
                {form.required_documents.map((doc) => (
                  <li key={doc} className="flex items-start gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                    {doc}
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}

          <DocumentsSection form={form} />
          <ResultsUpdatesSection form={form} />
          <CutoffTrendsSection form={form} />
          <ApplicationQuizSection form={form} />

          {/* LINKS */}
          <SectionCard id="links" icon={Globe} title="Important links" tint="bg-brand-50 text-brand-600">
            {links.length > 0 ? (
              <div className="grid sm:grid-cols-2 gap-2.5">
                {links.map((l) => {
                  const LinkIcon = l.icon;
                  return (
                    <a
                      key={l.label}
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`group/link flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-colors ${
                        l.primary ? 'bg-brand-600 border-brand-600 text-white hover:bg-brand-500' : 'bg-white border-slate-200 hover:border-brand-200 hover:bg-brand-50/40'
                      }`}
                    >
                      <span className="min-w-0">
                        <span className={`block text-sm font-bold ${l.primary ? 'text-white' : 'text-slate-900'}`}>{l.label}</span>
                        <span className={`block text-xs truncate ${l.primary ? 'text-white/75' : 'text-slate-500'}`}>{l.note}</span>
                      </span>
                      <LinkIcon className={`w-4 h-4 shrink-0 ${l.primary ? 'text-white' : 'text-slate-400 group-hover/link:text-brand-600'}`} />
                    </a>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Official links will be added once they are live.</p>
            )}
          </SectionCard>

          {/* VERIFIED */}
          <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
              <div className="min-w-0">
                <span className="font-bold text-emerald-950 block">Checked against the official notice</span>
                <span className="text-[11px] text-emerald-800 block break-words">
                  Source: {form.source_name || form.organization} · Last checked {formatIndianDate(form.last_verified_at || form.updated_at)}
                </span>
              </div>
            </div>
            <Link href="/support" className="text-xs font-bold text-emerald-900 hover:underline shrink-0">
              Spotted a mistake? Tell us →
            </Link>
          </div>
        </div>

        {/* SIDEBAR */}
        <aside className="space-y-5 lg:sticky lg:top-36 min-w-0">
          <div className="hidden lg:block rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-lg shadow-slate-900/5 overflow-hidden">
            <div className={`px-5 py-4 ${status.isUrgent ? 'bg-gradient-to-br from-rose-500 to-orange-500' : status.isClosed ? 'bg-slate-700' : status.isUpcoming ? 'bg-gradient-to-br from-sky-500 to-indigo-600' : 'bg-gradient-to-br from-emerald-500 to-teal-600'} text-white`}>
              <div className="text-xs font-semibold uppercase tracking-wider text-white/80">
                {status.isClosed ? 'Application window' : status.isUpcoming ? 'Opens in' : 'Time left to apply'}
              </div>
              <div className="mt-1 font-display text-3xl font-extrabold">
                {status.isClosed ? 'Closed' : status.isUpcoming ? status.timeRemainingText.replace(/^Opens in\s*/i, '') : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`}
              </div>
              {progress !== null && !status.isUpcoming && (
                <div className="mt-3 h-1.5 rounded-full bg-white/25 overflow-hidden">
                  <div className="h-full rounded-full bg-white" style={{ width: `${Math.max(progress, 4)}%` }} />
                </div>
              )}
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Starts</div>
                  <div className="mt-0.5 font-bold text-slate-900">{displayDate(form.application_start_date)}</div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Last date</div>
                  <div className={`mt-0.5 font-bold ${status.isUrgent ? 'text-rose-600' : 'text-slate-900'}`}>{displayDate(form.application_last_date)}</div>
                </div>
                <div className="col-span-2 flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                  <span className="text-xs font-semibold text-emerald-800">Application fee</span>
                  <span className="font-display font-extrabold text-emerald-700">{fee.label}</span>
                </div>
              </div>
              {applyButton}
              <div className="grid grid-cols-2 gap-2">
                {safeNotificationUrl && (
                  <a href={safeNotificationUrl} target="_blank" rel="noopener noreferrer" className="min-h-[40px] px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-slate-400" /> Notification
                  </a>
                )}
                {safeOfficialWebsite && (
                  <a href={safeOfficialWebsite} target="_blank" rel="noopener noreferrer" className={`min-h-[40px] px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 ${!safeNotificationUrl ? 'col-span-2' : ''}`}>
                    <Globe className="w-3.5 h-3.5 text-slate-400" /> Website
                  </a>
                )}
              </div>
            </div>
          </div>

          {((form.age_min !== undefined && form.age_min > 0) || (form.age_max !== undefined && form.age_max > 0)) && (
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
          )}

          <UsefulTools />
        </aside>
      </main>

      {/* PREPARE CTA */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 sm:mt-8">
        <div className="relative overflow-hidden p-5 sm:p-8 rounded-2xl sm:rounded-3xl bg-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 w-64 h-64 rounded-full bg-brand-500/30 blur-3xl" />
          <div className="relative space-y-2 min-w-0">
            <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-saffron-300 text-xs font-bold uppercase tracking-wider">Applied? Start preparing</span>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold break-words">Prepare for {form.title} on TaiyariBook</h3>
            <p className="text-sm text-slate-300 max-w-xl">Real-pattern mock tests, verified shift-wise PYQs with solutions, and formula sheets. Free.</p>
          </div>
          <div className="relative flex flex-col sm:flex-row gap-2.5 shrink-0">
            {ecosystemRoute && (
              <Link href={ecosystemRoute} className="min-h-[44px] px-5 rounded-xl bg-saffron-400 hover:bg-saffron-300 text-slate-950 font-bold text-sm flex items-center justify-center gap-1.5">
                Open {form.category} hub <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            <Link href="/mock-tests" className="min-h-[44px] px-5 rounded-xl bg-brand-600 hover:bg-brand-500 font-bold text-sm flex items-center justify-center gap-1.5">
              Take a mock test <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/pyqs" className="min-h-[44px] px-5 rounded-xl bg-white/10 hover:bg-white/20 ring-1 ring-white/20 font-bold text-sm flex items-center justify-center">
              Explore PYQs
            </Link>
          </div>
        </div>
      </div>

      {/* MOBILE APPLY BAR: floats above the bottom navigation after the key facts scroll away */}
      <div
        aria-hidden={!showMobileBar}
        className={`lg:hidden fixed inset-x-3 bottom-[calc(66px+env(safe-area-inset-bottom,0px))] z-30 transition-all duration-300 ${
          showMobileBar ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0 pointer-events-none'
        }`}
      >
        {mobileActions(true)}
      </div>
    </div>
  );
}

export default LiveFormDetailClient;
