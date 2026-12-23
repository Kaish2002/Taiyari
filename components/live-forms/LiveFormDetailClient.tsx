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
import { testLeadsTo } from '@/lib/live-forms/formFacts';
import { parseFeeRows, summarizeFee } from '@/lib/live-forms/feeSummary';
import { getCategoryLook, applicationWindowProgress, ageLabel } from './liveFormUi';
import { useAuth } from '@/lib/context/AuthContext';
import { getSafeUrl } from '@/lib/live-forms/liveFormSchema';
import { parsePairs, splitSteps } from '@/lib/live-forms/formText';
import { normalizeCutoffDatasets } from '@/lib/cutoffs/cutoffNormalizer';
import { HeroDeadlineArt } from './HeroDeadlineArt';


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

function parsePattern(text?: string | null): { title: string; body: string }[] {
  if (!text) return [];
  // "Tier 1: 100 questions" on each line, as the admin editor writes it
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const pairs = lines.map((l) => l.match(/^([^:]{2,40}):\s*(.+)$/));
  if (pairs.every(Boolean)) return pairs.map((m) => ({ title: m![1].trim(), body: m![2].trim().replace(/\.$/, '') }));
  const chunks = text
    .split(/\s*(?=\b(?:Tier|Paper|Stage|Phase|Part)\s*[-\s]?(?:[IVX]+|\d+)\b\s*:)|\s*(?=\b(?:Prelims|Mains|Interview|Skill Test|Typing Test|PET|PST)\s*:)/)
    .map((c) => c.trim())
    .filter(Boolean);
  const rows = chunks
    .map((c) => {
      const m = c.match(/^([^:]{2,40}):\s*([\s\S]+)$/);
      return m ? { title: m[1].trim(), body: m[2].trim().replace(/\.$/, '') } : null;
    })
    .filter(Boolean) as { title: string; body: string }[];
  return rows.length >= 2 ? rows : [];
}

function googleCalendarUrl(title: string, isoDate?: string | null): string | null {
  const m = isoDate ? String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/) : null;
  if (!m) return null;
  const start = `${m[1]}${m[2]}${m[3]}`;
  const next = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + 1));
  const end = `${next.getUTCFullYear()}${String(next.getUTCMonth() + 1).padStart(2, '0')}${String(next.getUTCDate()).padStart(2, '0')}`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Last date: ${title}`,
    dates: `${start}/${end}`,
    details: 'Reminder from TaiyariBook Live Forms. Apply before the last date on the official website.',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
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
  isPreview = false,
}: {
  slug: string;
  initialForm?: LiveForm | null;
  /** Shown inside the admin editor, where the form is not saved yet and there is no site header. */
  isPreview?: boolean;
}) {
  const { profile, openAuthModal } = useAuth();

  const [form, setForm] = useState<LiveForm | null>(initialForm || null);
  const [loading, setLoading] = useState<boolean>(!initialForm);
  const [copied, setCopied] = useState<boolean>(false);
  const [isBookmarked, setIsBookmarked] = useState<boolean>(false);
  const keyFactsRef = useRef<HTMLDivElement | null>(null);
  const [showMobileBar, setShowMobileBar] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<string>('overview');

  const jumpNavRef = useRef<HTMLDivElement | null>(null);

  // Highlight the section being read: the last one whose top has passed under the jump nav.
  useEffect(() => {
    const nav = jumpNavRef.current;
    if (!nav) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = nav.getBoundingClientRect().bottom + 100;
      const ids = Array.from(nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'), (a) => a.hash.slice(1));
      const passed = ids.filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= line);
      setActiveSection(passed[passed.length - 1] ?? ids[0]);
    };
    // Captured on the document, so it also hears the scroll box of the admin preview
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    update();
    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true });
      cancelAnimationFrame(frame);
    };
  }, [form]);

  // On a phone the nav is wider than the screen, so bring the active link into view.
  useEffect(() => {
    const list = jumpNavRef.current?.firstElementChild;
    const link = list?.querySelector<HTMLElement>(`a[href="#${activeSection}"]`);
    if (!list || !link) return;
    list.scrollTo({ left: link.offsetLeft - (list.clientWidth - link.offsetWidth) / 2, behavior: 'smooth' });
  }, [activeSection]);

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
        if (data) setForm(data);
      } catch (err) {
        console.error('Error fetching form details:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchFormDetails();
  }, [slug, initialForm]);

  // Whether this student has saved the form. The page itself is rendered without knowing the student.
  const formId = form?.id;
  useEffect(() => {
    if (isPreview || !formId || !profile?.id) return;
    let isCurrent = true;
    supabase
      .from('bookmarks')
      .select('id')
      .eq('user_id', profile.id)
      .eq('content_id', formId)
      .limit(1)
      .then(({ data }) => {
        if (isCurrent) setIsBookmarked(Boolean(data?.length));
      });
    return () => { isCurrent = false; };
  }, [isPreview, formId, profile?.id]);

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
    if (!form || isPreview) return;
    if (!profile?.id) {
      openAuthModal({ title: 'Sign in to save this form', subtitle: 'Saved forms stay in your account, so you can find them before the last date.' });
      return;
    }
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
  const vacanciesText = vacancies.count ? vacancies.count.toLocaleString('en-IN') : form.vacancies ? vacancies.text : 'See notice';
  const leadsTo = testLeadsTo(form);
  const admissionTest = leadsTo !== null;
  const age = ageLabel(form);
  const progress = applicationWindowProgress(form);
  const selectionSteps = splitSteps(form.selection_process);
  const relaxationRows = (parsePairs(form.age_relaxation, 'relaxation') ?? []).map((r) => ({ group: r.label, value: r.value }));
  const patternRows = parsePattern(form.exam_pattern);
  const calendarUrl = googleCalendarUrl(form.title, form.application_last_date);
  const isFree = (amount: string) => /nil|exempt|free|no fee|₹\s*0\b/i.test(amount);
  const hasFreeCategory = feeRows.some((r) => isFree(r.amount));
  const documents = Array.isArray(form.documents) ? form.documents : [];
  const officialNotice = documents.find((d) => d.type === 'Official Notification' && d.is_verified && (d.url || d.storage_path));
  const hasDocuments = documents.length > 0 || Boolean(form.notification_file || form.notification_url || (form.exam_guide && form.exam_guide.is_published !== false));
  const hasCutoffs = normalizeCutoffDatasets(form.cutoff_datasets).some((ds) => ds.is_enabled !== false && ((ds.records?.length ?? 0) > 0 || ds.source_image_url));
  const hasAgeLimit = Number(form.age_min) > 0 || Number(form.age_max) > 0;

  const safeOfficialWebsite = getSafeUrl(form.official_website);
  const safeApplyUrl = getSafeUrl(form.official_application_url || form.apply_url);
  const safeNotificationUrl = getSafeUrl(form.notification_file || form.notification_url) || getSafeUrl(officialNotice?.download_url || officialNotice?.url);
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
    ...(admissionTest ? [] : [{ label: 'Total vacancies', value: vacancies.count ? vacancies.count.toLocaleString('en-IN') : (form.vacancies ? String(form.vacancies) : 'As per notification') }]),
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
    ...(admissionTest ? [] : [{ id: 'vacancies', label: 'Vacancies' }]),
    ...(form.selection_process || form.exam_pattern ? [{ id: 'selection', label: 'Selection' }] : []),
    { id: 'how-to-apply', label: 'How to apply' },
    ...(hasDocuments ? [{ id: 'documents', label: 'Documents' }] : []),
    { id: 'updates', label: 'Tracker' },
    ...(hasCutoffs ? [{ id: 'cutoff-trends-section', label: 'Cutoffs' }] : []),
    { id: 'links', label: 'Links' },
    { id: 'faq', label: 'FAQs' },
  ];

  const pill = status.isCorrectionWindow
    ? { cls: 'bg-amber-400/15 text-amber-100 ring-amber-300/40', dot: 'bg-amber-300', text: status.timeRemainingText }
    : status.isClosed
    ? { cls: 'bg-white/10 text-white/80 ring-white/20', dot: 'bg-slate-300', text: 'Applications closed' }
    : status.isUpcoming
      ? { cls: 'bg-sky-400/15 text-sky-200 ring-sky-300/30', dot: 'bg-sky-300', text: status.timeRemainingText || 'Opening soon' }
      : status.isUrgent
        ? { cls: 'bg-rose-500/20 text-rose-100 ring-rose-300/40', dot: 'bg-rose-400 animate-pulse', text: status.timeRemainingText }
        : { cls: 'bg-emerald-400/15 text-emerald-100 ring-emerald-300/30', dot: 'bg-emerald-400', text: status.timeRemainingText || 'Applications open' };

  const daysLeft = Math.max(0, status.daysRemaining || 0);
  const canApply = status.isOpen || status.isUpcoming;

  const keyFacts = [
    { icon: CalendarCheck2, label: 'Application starts', value: displayDate(form.application_start_date), sub: status.isUpcoming ? status.timeRemainingText : 'Opened', tone: 'text-slate-900' },
    { icon: CalendarX2, label: 'Last date', value: displayDate(form.application_last_date), sub: !canApply ? 'Closed' : status.isUpcoming ? 'Not open yet' : daysLeft === 0 ? 'Closes today' : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`, tone: status.isUrgent ? 'text-rose-600' : 'text-slate-900', urgent: status.isUrgent },
    { icon: IndianRupee, label: 'Application fee', value: fee.label, sub: fee.hint || 'Pay online', tone: 'text-emerald-700' },
    admissionTest
      ? { icon: GraduationCap, label: 'Exam date', value: displayDate(form.exam_date), sub: leadsTo === 'Certificate' ? 'Gives a certificate, not a job' : 'Entrance test for admission', tone: 'text-slate-900' }
      : { icon: Users, label: 'Vacancies', value: vacanciesText, sub: form.vacancies ? 'Total posts' : 'Number not given yet', tone: 'text-slate-900' },
    { icon: GraduationCap, label: 'Age limit', value: age || 'As per notice', sub: form.age_as_on_date ? `As on ${displayDate(form.age_as_on_date)}` : relaxationRows.length ? 'Relaxation for some groups' : 'See eligibility', tone: 'text-slate-900' },
  ];

  const links = [
    safeApplyUrl && { href: safeApplyUrl, label: 'Apply online', note: 'Official application portal', icon: ExternalLink, primary: true },
    safeNotificationUrl && { href: safeNotificationUrl, label: 'Official notification', note: 'Download the PDF', icon: Download },
    safeOfficialWebsite && { href: safeOfficialWebsite, label: 'Official website', note: form.organization, icon: Globe },
    safeAdmitCardUrl && { href: safeAdmitCardUrl, label: 'Admit card', note: 'Download hall ticket', icon: ExternalLink },
    safeAnswerKeyUrl && { href: safeAnswerKeyUrl, label: 'Answer key', note: 'Check responses', icon: ExternalLink },
    safeResultUrl && { href: safeResultUrl, label: 'Result', note: 'Official result page', icon: ExternalLink },
  ].filter(Boolean) as { href: string; label: string; note: string; icon: React.ComponentType<{ className?: string }>; primary?: boolean }[];

  const applyButton = status.isOpen && safeApplyUrl ? (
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
      {!canApply ? 'Applications closed' : status.isUpcoming ? `Opens ${displayDate(form.application_start_date)}` : 'Apply link coming soon'}
    </span>
  );

  const closesText = !canApply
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
      {status.isOpen && safeApplyUrl ? (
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
          <span className="text-sm font-bold">{!canApply ? 'Closed' : status.isUpcoming ? 'Not open yet' : 'Apply link soon'}</span>
          <span className="text-[11px] truncate">{closesText}</span>
        </span>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-40 lg:pb-20">

      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-indigo-800 text-white">
        <div aria-hidden className={`pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full blur-3xl tb-drift ${look.glow}`} />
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

          <div className="mt-4 sm:mt-8 lg:mt-4 flex items-start lg:items-center justify-between gap-10">
          <div className="flex items-start gap-3 sm:gap-4 min-w-0">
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
                <p className="text-sm text-white/70 max-w-3xl leading-relaxed line-clamp-2">{form.description}</p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ring-1 ${pill.cls}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${pill.dot}`} />
                  {pill.text}
                </span>
                {officialNotice && (
                  <a href="#documents" className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 ring-1 ring-white/15 text-white/85 hover:bg-white/20">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                    Official notice attached
                  </a>
                )}
              </div>
            </div>
          </div>
          <HeroDeadlineArt startDate={form.application_start_date} lastDate={form.application_last_date} status={status} look={look} />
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
      <div ref={jumpNavRef} className={`sticky ${isPreview ? 'top-0' : 'top-14 sm:top-16 lg:top-20'} z-30 mt-5 sm:mt-6 bg-slate-50/90 backdrop-blur border-b border-slate-200/70`}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative flex items-center gap-1 overflow-x-auto scrollbar-none py-2">
          {jumpLinks.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                activeSection === l.id ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:bg-white hover:text-brand-700 hover:shadow-sm'
              }`}
            >
              {l.label}
            </a>
          ))}
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 grid lg:grid-cols-[minmax(0,1fr)_340px] gap-5 sm:gap-6 items-start">
        <div className="space-y-5 sm:space-y-6 min-w-0">

          {/* OVERVIEW: notice summary like Adda247/Testbook, plus quick downloads */}
          <SectionCard
            id="overview"
            icon={Info}
            title="Recruitment overview"
            tint="bg-brand-50 text-brand-600"
            aside={safeNotificationUrl ? (
              <a href={safeNotificationUrl} target="_blank" rel="noopener noreferrer" className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-brand-700 transition-colors">
                <Download className="w-3.5 h-3.5" /> Notification PDF
              </a>
            ) : undefined}
          >
            {/* Plain-language summary: answers the main question in one paragraph (helps search snippets and AI answers) */}
            <div className="mb-4 rounded-xl bg-brand-50/60 ring-1 ring-brand-100 px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-brand-700">In short</p>
              <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                {form.organization} has released the {form.title} notification
                {vacancies.count ? ` for ${vacancies.count.toLocaleString('en-IN')} posts` : ''}.
                {form.application_last_date ? ` Applications ${form.application_start_date ? `${status.isUpcoming ? 'open' : 'opened'} on ${displayDate(form.application_start_date)} and ` : ''}${canApply ? 'close' : 'closed'} on ${displayDate(form.application_last_date)}.` : ''}
                {feeRows.length ? ` Fee: ${feeRows.map((r) => `${r.category} ${r.amount}`).join(', ')}.` : ''}
                {age ? ` Age limit: ${age.replace('yrs', 'years')}.` : ''}
                {(form.qualification || form.eligibility) ? ` Eligibility: ${String(form.qualification || form.eligibility).replace(/\.\s*$/, '')}.` : ''}
              </p>
              {form.updated_at && (
                <p className="mt-1.5 text-[11px] text-slate-400">Last updated {displayDate(form.updated_at)}</p>
              )}
            </div>
            {form.description && form.description.length > 140 && (
              <p className="mb-4 text-sm text-slate-600 leading-relaxed">{form.description}</p>
            )}
            <dl className="grid sm:grid-cols-2 gap-px rounded-xl overflow-hidden bg-slate-200/70 ring-1 ring-slate-200/70">
              {overviewRows.map((row, i) => (
                <div key={row.label} className={`bg-white px-3.5 py-3 flex items-start justify-between gap-4 sm:block ${i === overviewRows.length - 1 && overviewRows.length % 2 === 1 ? 'sm:col-span-2' : ''}`}>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{row.label}</dt>
                  <dd className="sm:mt-1 text-[13px] sm:text-sm font-semibold text-slate-800 text-right sm:text-left break-words min-w-0">{row.value}</dd>
                </div>
              ))}
            </dl>
          </SectionCard>

          {/* DATES: timeline with live state + calendar reminder */}
          <SectionCard
            id="dates"
            icon={CalendarDays}
            title="Important dates"
            tint="bg-rose-50 text-rose-600"
            aside={calendarUrl && canApply ? (
              <a href={calendarUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 ring-1 ring-rose-100 text-xs font-bold hover:bg-rose-100 transition-colors">
                <CalendarCheck2 className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Add last date to</span> Calendar
              </a>
            ) : undefined}
          >
            <ol className="relative">
              {timeline.map((step, i) => (
                <li key={step.label} className="relative flex gap-3 sm:gap-4 pb-3 last:pb-0">
                  {i < timeline.length - 1 && (
                    <span aria-hidden className={`absolute left-[13px] top-7 bottom-0 w-0.5 ${step.state === 'done' ? 'bg-emerald-300' : 'bg-slate-200 [background-image:repeating-linear-gradient(to_bottom,transparent_0_4px,white_4px_8px)]'}`} />
                  )}
                  <span className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center shrink-0 ring-4 ring-white ${
                    step.state === 'done' ? 'bg-emerald-500 text-white' : step.state === 'current' ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/40' : 'bg-white text-slate-400 ring-slate-100 border-2 border-slate-200'
                  }`}>
                    {step.state === 'done' ? <CheckCircle2 className="w-4 h-4" /> : step.state === 'current' ? <Clock className="w-4 h-4" /> : <span className="text-[10px] font-black">{i + 1}</span>}
                  </span>
                  <div className={`flex-1 min-w-0 flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 -mt-1 ${
                    step.highlight ? 'bg-gradient-to-r from-rose-50 to-orange-50 ring-1 ring-rose-200' : step.state === 'current' ? 'bg-amber-50/60 ring-1 ring-amber-100' : 'bg-slate-50/70'
                  }`}>
                    <span className="min-w-0">
                      <span className={`block text-[13px] sm:text-sm font-semibold ${step.highlight ? 'text-rose-900' : 'text-slate-700'}`}>{step.label}</span>
                      {step.highlight && status.isOpen && (
                        <span className="block text-[11px] font-semibold text-rose-600">{daysLeft === 0 ? 'Closes today' : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`}</span>
                      )}
                    </span>
                    <span className={`text-[13px] sm:text-sm font-bold text-right ${step.highlight ? 'text-rose-700' : step.state === 'next' ? 'text-slate-500' : 'text-slate-900'}`}>{step.value}</span>
                  </div>
                </li>
              ))}
            </ol>
          </SectionCard>

          {/* FEE: category table, free badge, payment modes */}
          <SectionCard
            id="fee"
            icon={IndianRupee}
            title="Application fee"
            tint="bg-emerald-50 text-emerald-600"
            aside={hasFreeCategory ? <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 text-white text-[11px] font-bold">Free for some categories</span> : undefined}
          >
            {feeRows.length > 0 ? (
              <div className="grid gap-2">
                {feeRows.map((row) => {
                  const free = isFree(row.amount);
                  return (
                    <div key={row.category} className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl ring-1 ${free ? 'bg-emerald-50/60 ring-emerald-100' : 'bg-white ring-slate-200'}`}>
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${free ? 'bg-emerald-500' : 'bg-brand-500'}`} />
                        <span className="text-[13px] sm:text-sm font-semibold text-slate-700">{row.category}</span>
                      </span>
                      <span className={`shrink-0 font-display text-base font-extrabold ${free ? 'text-emerald-600' : 'text-slate-900'}`}>{free ? 'No fee' : row.amount}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-emerald-50/70 ring-1 ring-emerald-100 text-sm font-semibold text-emerald-950 leading-relaxed break-words">
                {feeText || 'Fee details are given in the official notification.'}
              </div>
            )}
            <div className={`mt-4 flex-col sm:flex-row sm:items-center gap-3 sm:justify-between ${fee.label === 'Free' ? 'hidden' : 'flex'}`}>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-500 mr-1">Usually paid by</span>
                {['UPI', 'Debit card', 'Credit card', 'Net banking'].map((m) => (
                  <span key={m} className="px-2 py-1 rounded-md bg-slate-100 text-[11px] font-semibold text-slate-600">{m}</span>
                ))}
              </div>
              {form.fee_payment_last_date && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                  <Clock className="w-3.5 h-3.5" /> Pay by {displayDate(form.fee_payment_last_date)}
                </span>
              )}
            </div>
          </SectionCard>

          {/* ELIGIBILITY: education, age range bar, relaxation table */}
          <SectionCard id="eligibility" icon={GraduationCap} title="Eligibility" tint="bg-indigo-50 text-indigo-600">
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-50 to-white ring-1 ring-indigo-100">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                  <GraduationCap className="w-3.5 h-3.5" /> Education
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-800 leading-relaxed break-words">{form.qualification || form.eligibility || 'As per notification'}</p>
              </div>
              <div className="p-4 rounded-xl bg-gradient-to-br from-amber-50 to-white ring-1 ring-amber-100">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-amber-600">
                  <Users className="w-3.5 h-3.5" /> Age limit
                </div>
                <p className="mt-1.5 font-display text-2xl font-extrabold text-slate-900">{age ? age.replace('yrs', 'years') : 'As per notification'}</p>
                {(Number(form.age_min) > 0 || Number(form.age_max) > 0) && (
                  <div className="mt-2">
                    <div className="relative h-2 rounded-full bg-amber-100">
                      <div
                        className="absolute inset-y-0 rounded-full bg-gradient-to-r from-amber-400 to-orange-500"
                        style={{
                          left: `${((Math.max(Number(form.age_min) || 15, 15) - 15) / 30) * 100}%`,
                          right: `${100 - ((Math.min(Number(form.age_max) || 45, 45) - 15) / 30) * 100}%`,
                        }}
                      />
                    </div>
                    <div className="mt-1 flex justify-between text-[10px] font-semibold text-slate-400"><span>15</span><span>30</span><span>45</span></div>
                  </div>
                )}
                {form.age_as_on_date && <p className="text-xs text-slate-500 mt-1">Counted as on {displayDate(form.age_as_on_date)}</p>}
              </div>
            </div>

            {relaxationRows.length > 0 ? (
              <div className="mt-4">
                <h3 className="text-sm font-bold text-slate-900">Upper age relaxation</h3>
                <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {relaxationRows.map((r) => (
                    <div key={r.group} className="px-3 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-100">
                      <div className="text-xs font-semibold text-slate-500">{r.group}</div>
                      <div className="text-sm font-bold text-slate-900">{r.value.replace(/\byears?\b/i, (m) => m.toLowerCase())}</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : form.age_relaxation ? (
              <div className="mt-4">
                <h3 className="text-sm font-bold text-slate-900">Age relaxation</h3>
                <p className="mt-1.5 text-sm text-slate-600 whitespace-pre-line leading-relaxed break-words">{form.age_relaxation}</p>
              </div>
            ) : null}

            {form.educational_qualification && (
              <details className="group/q mt-4 rounded-xl ring-1 ring-slate-200 open:bg-slate-50/50">
                <summary className="flex items-center justify-between gap-3 px-4 py-3 cursor-pointer list-none text-sm font-bold text-slate-900">
                  Post-wise qualification
                  <ChevronRight className="w-4 h-4 text-slate-400 transition-transform group-open/q:rotate-90" />
                </summary>
                <ul className="px-4 pb-4 space-y-2">
                  {form.educational_qualification.split(/\n+/).filter(Boolean).map((line) => {
                    const m = line.match(/^([^:]{2,60}):\s*(.+)$/);
                    return (
                      <li key={line} className="text-sm text-slate-600 leading-relaxed">
                        {m ? <><span className="font-semibold text-slate-800">{m[1]}</span>: {m[2]}</> : line}
                      </li>
                    );
                  })}
                </ul>
              </details>
            )}
          </SectionCard>

          {hasAgeLimit && (
            <AgeEligibilityCalculator
              isWide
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

          {/* VACANCIES */}
          {!admissionTest && (
            <SectionCard id="vacancies" icon={Building2} title="Vacancies" tint="bg-purple-50 text-purple-600">
              <div className="relative overflow-hidden flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 p-5 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-700 text-white">
                <div aria-hidden className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" />
                <div className="relative">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-white/70">Total posts</div>
                  <div className="font-display text-4xl font-extrabold">{vacanciesText}</div>
                </div>
                <div className="relative flex-1 sm:border-l sm:border-white/20 sm:pl-6 space-y-3">
                  <p className="text-sm text-white/80">
                    {form.vacancies && !vacancies.count ? String(form.vacancies) : 'The post-wise and category-wise split (UR, OBC, SC, ST, EWS) is given in the official notification.'}
                  </p>
                  {safeNotificationUrl && (
                    <a href={safeNotificationUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-purple-700 text-xs font-bold hover:bg-purple-50">
                      <Download className="w-3.5 h-3.5" /> See vacancy break-up
                    </a>
                  )}
                </div>
              </div>
            </SectionCard>
          )}

          {/* SELECTION: stage stepper + exam pattern cards */}
          {(form.selection_process || form.exam_pattern) && (
            <SectionCard id="selection" icon={Layers} title="Selection process" tint="bg-sky-50 text-sky-600">
              {selectionSteps.length > 0 ? (
                <ol className="flex flex-col sm:flex-row gap-2 sm:gap-0">
                  {selectionSteps.map((stepText, i) => (
                    <li key={stepText} className="relative flex sm:flex-col items-center sm:items-center gap-3 sm:gap-2 flex-1 sm:text-center">
                      {i < selectionSteps.length - 1 && (
                        <>
                          <span aria-hidden className="hidden sm:block absolute top-5 left-1/2 w-full h-0.5 bg-gradient-to-r from-sky-400 to-sky-200" />
                          <span aria-hidden className="sm:hidden absolute left-5 top-10 -bottom-2 w-0.5 bg-sky-200" />
                        </>
                      )}
                      <span className="relative z-10 w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white font-display font-extrabold flex items-center justify-center shadow-md shadow-sky-500/30 shrink-0">{i + 1}</span>
                      <span className="text-sm font-semibold text-slate-800 sm:px-2">{stepText}</span>
                    </li>
                  ))}
                </ol>
              ) : form.selection_process ? (
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line break-words">{form.selection_process}</p>
              ) : null}

              {form.exam_pattern && (
                <div className="mt-5">
                  <h3 className="text-sm font-bold text-slate-900">Exam pattern</h3>
                  {patternRows.length > 0 ? (
                    <div className="mt-2 grid sm:grid-cols-2 gap-2.5">
                      {patternRows.map((r) => (
                        <div key={r.title} className="p-4 rounded-xl bg-slate-50 ring-1 ring-slate-100">
                          <div className="inline-flex px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 text-[11px] font-bold uppercase tracking-wide">{r.title}</div>
                          <p className="mt-2 text-sm text-slate-700 leading-relaxed">{r.body}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1.5 text-sm text-slate-600 whitespace-pre-line leading-relaxed break-words">{form.exam_pattern}</p>
                  )}
                </div>
              )}
            </SectionCard>
          )}

          {/* HOW TO APPLY: every competitor has this; ours links straight to the portal */}
          <SectionCard id="how-to-apply" icon={ListChecks} title="How to apply" tint="bg-amber-50 text-amber-600">
            <ol className="grid sm:grid-cols-2 gap-2.5">
              {[
                { t: 'Register', d: `Create your account on the ${form.organization} portal with mobile number and email.` },
                { t: 'Fill the form', d: 'Enter personal, education and post preference details exactly as in your certificates.' },
                { t: 'Upload photo and signature', d: 'Use a recent photo and signature in the size given in the notice.' },
                { t: 'Pay the fee', d: fee.label === 'Free' ? 'No fee is charged for this form.' : `Pay ${fee.label} online${form.fee_payment_last_date ? ` by ${displayDate(form.fee_payment_last_date)}` : ''}.` },
                { t: 'Submit and save', d: 'Check the preview, submit, and download the confirmation page for your records.' },
              ].map((stepItem, i) => (
                <li key={stepItem.t} className={`flex gap-3 p-3.5 rounded-xl bg-white ring-1 ring-slate-200 ${i === 4 ? 'sm:col-span-2' : ''}`}>
                  <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 text-xs font-black flex items-center justify-center shrink-0">{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-slate-900">{stepItem.t}</span>
                    <span className="block text-[13px] text-slate-600 leading-relaxed">{stepItem.d}</span>
                  </span>
                </li>
              ))}
            </ol>

            {Array.isArray(form.required_documents) && form.required_documents.length > 0 && (
              <div className="mt-4 p-4 rounded-xl bg-amber-50/60 ring-1 ring-amber-100">
                <h3 className="text-sm font-bold text-slate-900">Keep these ready</h3>
                <ul className="mt-2 grid sm:grid-cols-2 gap-x-4 gap-y-2">
                  {form.required_documents.map((doc) => (
                    <li key={doc} className="flex items-start gap-2 text-[13px] text-slate-700">
                      <span className="mt-0.5 w-4 h-4 rounded border-2 border-amber-400 bg-white shrink-0" />
                      {doc}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {status.isOpen && safeApplyUrl && (
              <a href={safeApplyUrl} target="_blank" rel="noopener noreferrer" className="mt-4 hidden lg:inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 text-white text-sm font-bold shadow-lg shadow-brand-600/25 hover:from-brand-500 hover:to-indigo-500">
                Start your application <ArrowUpRight className="w-4 h-4" />
              </a>
            )}
          </SectionCard>

          <DocumentsSection form={form} />
          <ResultsUpdatesSection form={form} />
          <CutoffTrendsSection form={form} />
          <ApplicationQuizSection form={form} />

          {/* LINKS: SarkariResult-style link table, made tappable */}
          <SectionCard id="links" icon={Globe} title="Important links" tint="bg-brand-50 text-brand-600">
            {links.length > 0 ? (
              <div className="rounded-xl ring-1 ring-slate-200 divide-y divide-slate-100 overflow-hidden">
                {links.map((l) => {
                  const LinkIcon = l.icon;
                  return (
                    <a
                      key={l.label}
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group/link flex items-center justify-between gap-3 px-4 py-3 bg-white hover:bg-brand-50/50 transition-colors"
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${l.primary ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500 group-hover/link:bg-brand-100 group-hover/link:text-brand-700'}`}>
                          <LinkIcon className="w-4 h-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-bold text-slate-900">{l.label}</span>
                          <span className="block text-xs text-slate-500 truncate">{l.note}</span>
                        </span>
                      </span>
                      <span className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold ${l.primary ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 group-hover/link:bg-brand-600 group-hover/link:text-white'} transition-colors`}>
                        {l.icon === Download ? 'Download' : 'Open'}
                      </span>
                    </a>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Official links will be added once they are live.</p>
            )}
          </SectionCard>

          {/* FAQ: answers built from the form itself */}
          <SectionCard id="faq" icon={Info} title="Frequently asked questions" tint="bg-slate-100 text-slate-600">
            <div className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200 overflow-hidden">
              {[
                { q: `What is the last date to apply for ${form.title}?`, a: `The last date is ${displayDate(form.application_last_date)}.${form.application_start_date ? ` Applications ${status.isUpcoming ? 'open' : 'opened'} on ${displayDate(form.application_start_date)}.` : ''}` },
                { q: 'What is the application fee?', a: feeRows.length ? feeRows.map((r) => `${r.category}: ${r.amount}`).join('. ') + '.' : (feeText || 'The fee is given in the official notification.') },
                { q: 'What is the age limit?', a: age ? `${age.replace('yrs', 'years')}${form.age_as_on_date ? `, counted as on ${displayDate(form.age_as_on_date)}` : ''}. ${form.age_relaxation ? `Relaxation: ${form.age_relaxation}.` : ''}` : 'The age limit is given in the official notification.' },
                { q: 'Who can apply?', a: form.qualification || form.eligibility || 'See the eligibility section of the official notification.' },
                ...(admissionTest ? [] : [{ q: 'How many vacancies are there?', a: vacancies.count ? `${vacancies.count.toLocaleString('en-IN')} posts in total.` : 'The number of posts is given in the official notification.' }]),
                ...(form.selection_process ? [{ q: 'What is the selection process?', a: form.selection_process.replace(/\s*(→|->)\s*/g, ', then ') + '.' }] : []),
              ].map((item, i) => (
                <details key={item.q} className="group/faq bg-white" open={i === 0}>
                  <summary className="flex items-center justify-between gap-3 px-4 py-3.5 cursor-pointer list-none text-sm font-semibold text-slate-900 hover:bg-slate-50">
                    {item.q}
                    <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center shrink-0 transition-transform group-open/faq:rotate-45 text-slate-500 text-base leading-none">+</span>
                  </summary>
                  <p className="px-4 pb-4 -mt-1 text-sm text-slate-600 leading-relaxed">{item.a}</p>
                </details>
              ))}
            </div>
          </SectionCard>

          {/* Only claims what is true: a check is shown when an official notice is attached */}
          <div className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm ${officialNotice ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950' : 'bg-white border-slate-200 text-slate-700'}`}>
            <div className="flex items-start gap-2.5 min-w-0">
              {officialNotice ? <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" /> : <Info className="w-5 h-5 text-slate-400 shrink-0" />}
              <div className="min-w-0">
                <span className="font-bold block">{officialNotice ? 'The official notice is attached above' : 'Check the official website before you apply'}</span>
                <span className="text-xs opacity-80 block break-words">
                  {officialNotice ? `From ${form.source_name || form.organization}. ` : 'Dates and fees can change after a notice is published. '}
                  {form.updated_at ? `This page was updated on ${formatIndianDate(form.updated_at)}.` : ''}
                </span>
              </div>
            </div>
            <Link href="/support" className="text-xs font-bold text-brand-700 hover:underline shrink-0">
              Spotted a mistake? Tell us
            </Link>
          </div>
        </div>

        {/* SIDEBAR */}
        <aside className={`space-y-5 lg:sticky min-w-0 ${isPreview ? 'lg:top-20' : 'lg:top-36'}`}>
          <div className="hidden lg:block rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-lg shadow-slate-900/5 overflow-hidden">
            <div className={`px-5 py-4 ${status.isUrgent ? 'bg-gradient-to-br from-rose-500 to-orange-500' : !canApply ? 'bg-slate-700' : status.isUpcoming ? 'bg-gradient-to-br from-sky-500 to-indigo-600' : 'bg-gradient-to-br from-emerald-500 to-teal-600'} text-white`}>
              <div className="text-xs font-semibold uppercase tracking-wider text-white/80">
                {!canApply ? 'Application window' : status.isUpcoming ? 'Opens in' : 'Time left to apply'}
              </div>
              <div className="mt-1 font-display text-3xl font-extrabold">
                {!canApply ? 'Closed' : daysLeft === 0 ? 'Last day' : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`}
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

          <UsefulTools isNarrow />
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
