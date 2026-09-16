'use client';

import React, { useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Calculator,
  RotateCcw,
  AlertCircle,
  ArrowRight,
  FileCheck,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Calendar,
  Hash,
  Clock,
  Cake,
  Star,
  Zap,
  Sun,
} from 'lucide-react';
import { track } from '@vercel/analytics';
import {
  calculateCompletedAge,
  parseDateParts,
} from '@/lib/utils/ageEligibility';

// ─── Constants ────────────────────────────────────────────────────────────────

const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DAYS_OF_WEEK = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];

// ─── Utilities ────────────────────────────────────────────────────────────────

function getTodayString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function formatLongDate(dateStr: string): string {
  const p = parseDateParts(dateStr);
  if (!p) return dateStr;
  return `${p.day} ${MONTHS_LONG[p.month - 1]} ${p.year}`;
}

function isLeapYear(y: number) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

interface NextBirthdayResult {
  days: number;
  dateFormatted: string;
  isToday: boolean;
  isTomorrow: boolean;
}

function computeNextBirthday(dobStr: string, asOfStr: string): NextBirthdayResult {
  const dob = parseDateParts(dobStr);
  const asOf = parseDateParts(asOfStr);
  if (!dob || !asOf) return { days: 0, dateFormatted: '', isToday: false, isTomorrow: false };

  const asOfDate = new Date(asOf.year, asOf.month - 1, asOf.day);

  const adjustedBday = (year: number): { month: number; day: number } => {
    if (dob.month === 2 && dob.day === 29 && !isLeapYear(year)) {
      return { month: 3, day: 1 };
    }
    return { month: dob.month, day: dob.day };
  };

  let bdYear = asOf.year;
  let { month: bdMonth, day: bdDay } = adjustedBday(bdYear);
  let bdDate = new Date(bdYear, bdMonth - 1, bdDay);

  if (bdDate < asOfDate) {
    bdYear += 1;
    ({ month: bdMonth, day: bdDay } = adjustedBday(bdYear));
    bdDate = new Date(bdYear, bdMonth - 1, bdDay);
  }

  const diffMs = bdDate.getTime() - asOfDate.getTime();
  const days = Math.round(diffMs / 86400000);

  return {
    days,
    dateFormatted: `${bdDay} ${MONTHS_LONG[bdMonth - 1]} ${bdYear}`,
    isToday: days === 0,
    isTomorrow: days === 1,
  };
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface AgeResult {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  totalWeeks: number;
  totalMonths: number;
  birthDayOfWeek: string;
  nextBirthday: NextBirthdayResult;
  asOfFormatted: string;
}

interface FaqItem {
  question: string;
  answer: string;
}

interface Props {
  faqs: FaqItem[];
}

// ─── Component ────────────────────────────────────────────────────────────────

export function AgeCalculatorClient({ faqs }: Props) {
  const [dob, setDob] = useState('');
  const [asOf, setAsOf] = useState(() => getTodayString());
  const [result, setResult] = useState<AgeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const today = getTodayString();

  const handleCalculate = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      setError(null);
      setResult(null);

      if (!dob) { setError('Please enter your date of birth.'); return; }
      if (!asOf) { setError('Please enter the date to calculate age as of.'); return; }
      if (!parseDateParts(dob)) { setError('Date of birth is not a valid calendar date.'); return; }
      if (!parseDateParts(asOf)) { setError('The calculation date is not a valid calendar date.'); return; }

      try {
        const age = calculateCompletedAge(dob, asOf);
        const dobP = parseDateParts(dob)!;
        const asOfP = parseDateParts(asOf)!;
        const dobDate = new Date(dobP.year, dobP.month - 1, dobP.day);
        const asOfDate = new Date(asOfP.year, asOfP.month - 1, asOfP.day);
        const totalDays = Math.floor((asOfDate.getTime() - dobDate.getTime()) / 86400000);

        setResult({
          years: age.years,
          months: age.months,
          days: age.days,
          totalDays,
          totalWeeks: Math.floor(totalDays / 7),
          totalMonths: age.years * 12 + age.months,
          birthDayOfWeek: DAYS_OF_WEEK[dobDate.getDay()],
          nextBirthday: computeNextBirthday(dob, asOf),
          asOfFormatted: formatLongDate(asOf),
        });

        try { track('age_calculator_used'); } catch { /* silent */ }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'An error occurred.';
        if (msg.toLowerCase().includes('future') || msg.toLowerCase().includes('after the reference')) {
          setError('Date of birth cannot be after the calculation date.');
        } else {
          setError(msg);
        }
      }
    },
    [dob, asOf],
  );

  const handleReset = () => {
    setDob('');
    setAsOf(getTodayString());
    setResult(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50">

      {/* ── HERO — Rich gradient ── */}
      <div className="relative overflow-hidden bg-gradient-to-br from-brand-600 via-violet-600 to-cyan-500">
        {/* Decorative blobs */}
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-white/5 blur-3xl" />
        <div className="absolute -bottom-16 -left-10 w-56 h-56 rounded-full bg-white/5 blur-2xl" />
        <div className="absolute top-10 left-1/2 w-40 h-40 rounded-full bg-violet-400/10 blur-2xl" />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex items-center space-x-1.5 text-xs text-white/60 mb-6">
            <Link href="/" className="hover:text-white transition-colors font-medium">Home</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-white/90 font-semibold">Age Calculator</span>
          </nav>

          <div className="max-w-2xl">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center shadow-lg">
                <Calculator className="w-6 h-6 text-white" />
              </div>
              <span className="px-3 py-1.5 rounded-xl bg-white/20 backdrop-blur-sm border border-white/30 text-[11px] font-extrabold uppercase tracking-wider text-white">
                ✦ Free Tool
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-tight mb-4">
              Age Calculator
            </h1>
            <p className="text-base sm:text-lg text-white/80 leading-relaxed max-w-xl">
              Calculate your exact age from your date of birth.
              Find your age in <span className="text-white font-semibold">years, months and days</span> on any date.
            </p>
          </div>
        </div>

        {/* Wave divider */}
        <div className="relative h-10 -mb-1">
          <svg viewBox="0 0 1440 40" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full" preserveAspectRatio="none">
            <path d="M0 40 L1440 40 L1440 20 Q1080 0 720 20 Q360 40 0 20 Z" fill="rgb(248 250 252)" />
          </svg>
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">

        {/* ── CALCULATOR CARD ── */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-lg overflow-hidden -mt-4">
          {/* Rainbow top accent */}
          <div className="h-1.5 bg-gradient-to-r from-brand-500 via-violet-500 via-cyan-400 to-emerald-400" />

          <div className="p-5 sm:p-8">
            <form onSubmit={handleCalculate} noValidate className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* DOB Input */}
                <div>
                  <label htmlFor="age-calc-dob" className="block text-[11px] font-bold text-violet-600 uppercase tracking-widest mb-2">
                    📅 Date of Birth
                  </label>
                  <input
                    id="age-calc-dob"
                    type="date"
                    value={dob}
                    max={asOf || today}
                    onChange={(e) => { setDob(e.target.value); setError(null); if (result) setResult(null); }}
                    onKeyDown={(e) => e.key === 'Enter' && handleCalculate()}
                    aria-required="true"
                    className="w-full px-4 py-3 rounded-xl border-2 border-violet-200 bg-violet-50/40 text-sm font-semibold text-slate-800
                               focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500
                               hover:border-violet-300 transition-all min-h-[48px] cursor-pointer"
                  />
                </div>

                {/* As Of Input */}
                <div>
                  <label htmlFor="age-calc-asof" className="block text-[11px] font-bold text-cyan-600 uppercase tracking-widest mb-2">
                    🗓️ Calculate Age As Of
                  </label>
                  <input
                    id="age-calc-asof"
                    type="date"
                    value={asOf}
                    onChange={(e) => { setAsOf(e.target.value); setError(null); if (result) setResult(null); }}
                    onKeyDown={(e) => e.key === 'Enter' && handleCalculate()}
                    aria-required="true"
                    className="w-full px-4 py-3 rounded-xl border-2 border-cyan-200 bg-cyan-50/40 text-sm font-semibold text-slate-800
                               focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500
                               hover:border-cyan-300 transition-all min-h-[48px] cursor-pointer"
                  />
                </div>
              </div>

              {/* Error */}
              {error && (
                <div role="alert" className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* CTA Row */}
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  className="flex-1 sm:flex-none sm:min-w-[220px] py-3.5 px-6 rounded-xl
                             bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-700 hover:to-violet-700
                             text-white font-bold text-sm flex items-center justify-center gap-2
                             transition-all shadow-lg shadow-brand-500/30 min-h-[48px] cursor-pointer"
                >
                  <Calculator className="w-4 h-4" />
                  Calculate Age
                </button>

                {result && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="py-3 px-4 rounded-xl border-2 border-slate-200 text-slate-600 hover:bg-slate-50
                               font-bold text-sm flex items-center gap-2 transition-all min-h-[48px] cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                )}
              </div>
            </form>

            {/* ── RESULT ── */}
            {result && (
              <div
                role="status"
                aria-live="polite"
                className="mt-7 pt-7 border-t-2 border-dashed border-slate-100 space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300"
              >
                {/* Birthday banner */}
                {result.nextBirthday.isToday && (
                  <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 text-white font-black text-sm text-center shadow-md shadow-amber-300/40">
                    🎂 Happy Birthday! 🎉 Many happy returns of the day!
                  </div>
                )}

                {/* Label */}
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest text-center">
                  ✨ Your Exact Age — as of {result.asOfFormatted}
                </p>

                {/* Primary age chips — each a different colour */}
                <div className="grid grid-cols-3 gap-3">
                  {/* YEARS — brand indigo */}
                  <div className="p-4 sm:p-6 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-center shadow-lg shadow-brand-500/25">
                    <div className="text-3xl sm:text-5xl font-black text-white tabular-nums leading-none">
                      {result.years.toLocaleString('en-IN')}
                    </div>
                    <div className="text-[10px] sm:text-xs font-bold text-brand-200 uppercase tracking-widest mt-2">
                      Years
                    </div>
                  </div>

                  {/* MONTHS — violet */}
                  <div className="p-4 sm:p-6 rounded-2xl bg-gradient-to-br from-violet-500 to-violet-700 text-center shadow-lg shadow-violet-500/25">
                    <div className="text-3xl sm:text-5xl font-black text-white tabular-nums leading-none">
                      {result.months.toLocaleString('en-IN')}
                    </div>
                    <div className="text-[10px] sm:text-xs font-bold text-violet-200 uppercase tracking-widest mt-2">
                      Months
                    </div>
                  </div>

                  {/* DAYS — emerald */}
                  <div className="p-4 sm:p-6 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-center shadow-lg shadow-emerald-500/25">
                    <div className="text-3xl sm:text-5xl font-black text-white tabular-nums leading-none">
                      {result.days.toLocaleString('en-IN')}
                    </div>
                    <div className="text-[10px] sm:text-xs font-bold text-emerald-200 uppercase tracking-widest mt-2">
                      Days
                    </div>
                  </div>
                </div>

                {/* Secondary stats — colourful icon backgrounds */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {[
                    { icon: Hash,     iconBg: 'bg-brand-100 text-brand-600',   label: 'Total Days',           val: result.totalDays.toLocaleString('en-IN') },
                    { icon: Calendar, iconBg: 'bg-violet-100 text-violet-600', label: 'Total Weeks',          val: result.totalWeeks.toLocaleString('en-IN') },
                    { icon: Clock,    iconBg: 'bg-cyan-100 text-cyan-600',     label: 'Total Months',         val: result.totalMonths.toLocaleString('en-IN') },
                    { icon: Sun,      iconBg: 'bg-amber-100 text-amber-600',   label: 'Day of Birth',         val: result.birthDayOfWeek },
                    { icon: Cake,     iconBg: 'bg-rose-100 text-rose-600',     label: 'Next Birthday',        val: result.nextBirthday.dateFormatted },
                    {
                      icon: Star,
                      iconBg: 'bg-emerald-100 text-emerald-600',
                      label: 'Days Until Birthday',
                      val: result.nextBirthday.isToday
                        ? '🎉 Today!'
                        : result.nextBirthday.isTomorrow
                          ? '🎉 Tomorrow!'
                          : `${result.nextBirthday.days.toLocaleString('en-IN')} days`,
                    },
                  ].map(({ icon: Icon, iconBg, label, val }) => (
                    <div key={label} className="p-3 sm:p-4 rounded-xl bg-white border border-slate-200 shadow-xs space-y-2">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${iconBg}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{label}</div>
                      <div className="text-sm font-black text-slate-800 leading-tight">{val}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── HOW IT WORKS ── */}
        <section aria-labelledby="how-it-works-heading">
          <h2 id="how-it-works-heading" className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mb-5">
            How Does the Age Calculator Work?
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {[
              {
                step: '1',
                gradient: 'from-brand-500 to-brand-700',
                bg: 'bg-brand-50',
                border: 'border-brand-100',
                textColor: 'text-brand-900',
                mutedColor: 'text-brand-700/70',
                title: 'Count Full Years',
                desc: 'We find how many complete years have elapsed. A year is only counted once your birthday has fully passed in the current year.',
              },
              {
                step: '2',
                gradient: 'from-violet-500 to-violet-700',
                bg: 'bg-violet-50',
                border: 'border-violet-100',
                textColor: 'text-violet-900',
                mutedColor: 'text-violet-700/70',
                title: 'Count Remaining Months',
                desc: 'After subtracting complete years, we count how many full calendar months remain until the target date.',
              },
              {
                step: '3',
                gradient: 'from-emerald-500 to-emerald-700',
                bg: 'bg-emerald-50',
                border: 'border-emerald-100',
                textColor: 'text-emerald-900',
                mutedColor: 'text-emerald-700/70',
                title: 'Count Remaining Days',
                desc: 'Leftover days are counted precisely from the last full-month mark, accounting for all month lengths — 28, 29, 30, or 31 days.',
              },
              {
                step: '4',
                gradient: 'from-amber-500 to-orange-500',
                bg: 'bg-amber-50',
                border: 'border-amber-100',
                textColor: 'text-amber-900',
                mutedColor: 'text-amber-700/70',
                title: 'Handle Edge Cases',
                desc: 'Feb 29 birthdays, variable month lengths, and all leap-year days are handled with calendar arithmetic — never millisecond division.',
              },
            ].map(({ step, gradient, bg, border, textColor, mutedColor, title, desc }) => (
              <div key={step} className={`flex gap-4 p-5 ${bg} rounded-2xl border ${border} shadow-xs`}>
                <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${gradient} text-white font-black text-sm flex items-center justify-center shrink-0 shadow-md`}>
                  {step}
                </div>
                <div className="min-w-0">
                  <h3 className={`font-bold text-sm mb-1 ${textColor}`}>{title}</h3>
                  <p className={`text-xs sm:text-sm leading-relaxed ${mutedColor}`}>{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── LIVE FORMS CONTEXTUAL CTA ── */}
        <div className="relative overflow-hidden bg-gradient-to-r from-rose-500 to-pink-600 rounded-2xl shadow-lg shadow-rose-500/20 p-5 sm:p-6">
          <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0">
              <FileCheck className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-black text-white text-sm sm:text-base">
                Checking your government exam eligibility?
              </p>
              <p className="text-xs text-white/75 mt-0.5 leading-relaxed">
                Use TaiyariBook Live Forms to check age limits, qualifications, vacancies and application details for current exams.
              </p>
            </div>
            <Link
              href="/live-forms"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-rose-600
                         font-bold text-xs hover:bg-rose-50 transition-all shrink-0 min-h-[40px] shadow-sm"
            >
              View Live Forms
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* ── FAQ ── */}
        <section aria-labelledby="faq-heading">
          <h2 id="faq-heading" className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mb-5">
            Age Calculator FAQs
          </h2>
          <div className="space-y-2.5">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className={`rounded-2xl border overflow-hidden transition-all ${
                  openFaq === idx
                    ? 'bg-brand-50 border-brand-200 shadow-sm'
                    : 'bg-white border-slate-200/90 shadow-xs'
                }`}
              >
                <button
                  type="button"
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  aria-expanded={openFaq === idx}
                  aria-controls={`faq-answer-${idx}`}
                >
                  <span className={`font-bold text-sm ${openFaq === idx ? 'text-brand-800' : 'text-slate-900'}`}>
                    {faq.question}
                  </span>
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    openFaq === idx ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {openFaq === idx
                      ? <ChevronUp className="w-3.5 h-3.5" />
                      : <ChevronDown className="w-3.5 h-3.5" />
                    }
                  </div>
                </button>
                {openFaq === idx && (
                  <div
                    id={`faq-answer-${idx}`}
                    className="px-5 pb-4 pt-1 text-sm text-brand-900/70 leading-relaxed border-t border-brand-200/60 animate-in fade-in duration-150"
                  >
                    {faq.answer}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ── RELATED TOOLS ── */}
        <section aria-labelledby="related-tools-heading">
          <h2 id="related-tools-heading" className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mb-5">
            Related Tools & Resources
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              { emoji: '📋', color: 'from-rose-400 to-pink-500',   title: 'Live Government Forms',  desc: 'Track active recruitment deadlines',          href: '/live-forms' },
              { emoji: '🎓', color: 'from-brand-500 to-violet-500', title: 'Exam Hub',               desc: 'Eligibility, syllabus and mock tests',         href: '/exams' },
              { emoji: '⏱️', color: 'from-cyan-500 to-blue-500',    title: 'CBT Mock Tests',         desc: 'All-India test series with real CBT interface', href: '/mock-tests' },
              { emoji: '📄', color: 'from-amber-400 to-orange-500', title: 'Previous Year Papers',   desc: 'Shift-wise verified PYQ question papers',      href: '/pyqs' },
              { emoji: '📚', color: 'from-emerald-500 to-teal-500', title: 'Study Materials',        desc: 'Revision capsules and formula sheets',         href: '/study-material' },
              { emoji: '⚡', color: 'from-violet-500 to-purple-600', title: 'Daily Current Affairs',  desc: 'News digest and retention quizzes',            href: '/current-affairs' },
            ].map(({ emoji, color, title, desc, href }) => (
              <Link
                key={href}
                href={href}
                className="group flex items-center gap-3.5 p-4 bg-white rounded-2xl border border-slate-200/90 shadow-xs
                           hover:shadow-md hover:-translate-y-0.5 hover:border-transparent transition-all"
              >
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center text-lg shrink-0 shadow-sm`}>
                  {emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-slate-900 text-sm group-hover:text-brand-700 transition-colors truncate">{title}</div>
                  <div className="text-xs text-slate-400 truncate mt-0.5">{desc}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-brand-500 group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            ))}
          </div>
        </section>

      </div>
    </div>
  );
}

export default AgeCalculatorClient;
