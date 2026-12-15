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
  CheckCircle2,
  XCircle,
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

const EXAM_PRESETS = [
  { id: 'ssc-cgl', label: 'SSC CGL', min: 18, max: 32 },
  { id: 'ssc-chsl', label: 'SSC CHSL', min: 18, max: 27 },
  { id: 'ssc-gd', label: 'SSC GD', min: 18, max: 23 },
  { id: 'upsc-cse', label: 'UPSC CSE', min: 21, max: 32 },
  { id: 'rrb-ntpc', label: 'RRB NTPC', min: 18, max: 33 },
  { id: 'ibps-po', label: 'IBPS PO', min: 20, max: 30 },
  { id: 'ibps-clerk', label: 'IBPS Clerk', min: 20, max: 28 },
  { id: 'custom', label: 'Custom', min: 18, max: 30 },
];

const CATEGORIES = [
  { id: 'UR', label: 'General / UR', relax: 0 },
  { id: 'EWS', label: 'EWS', relax: 0 },
  { id: 'OBC', label: 'OBC (NCL)', relax: 3 },
  { id: 'SCST', label: 'SC / ST', relax: 5 },
  { id: 'PWD-UR', label: 'PwBD (UR / EWS)', relax: 10 },
  { id: 'PWD-OBC', label: 'PwBD (OBC)', relax: 13 },
  { id: 'PWD-SCST', label: 'PwBD (SC / ST)', relax: 15 },
];

function cutoffChips(): { label: string; value: string }[] {
  const now = new Date();
  const y = now.getFullYear();
  const pad = (n: number) => String(n).padStart(2, '0');
  const today = `${y}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return [
    { label: 'Today', value: today },
    { label: `1 Jan ${y + 1}`, value: `${y + 1}-01-01` },
    { label: `1 Aug ${y + 1}`, value: `${y + 1}-08-01` },
  ];
}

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
  const [presetId, setPresetId] = useState<string | null>(null);
  const [customMin, setCustomMin] = useState<number>(18);
  const [customMax, setCustomMax] = useState<number>(30);
  const [categoryId, setCategoryId] = useState<string>('UR');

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

  const preset = EXAM_PRESETS.find((p) => p.id === presetId) || null;
  const limitMin = preset ? (preset.id === 'custom' ? customMin : preset.min) : null;
  const baseMax = preset ? (preset.id === 'custom' ? customMax : preset.max) : null;
  const category = CATEGORIES.find((c) => c.id === categoryId) || CATEGORIES[0];
  const limitMax = baseMax !== null ? baseMax + category.relax : null;

  let verdict: null | { eligible: boolean; reason: string; overageOn: string | null; ageFloat: number } = null;
  if (result && limitMin !== null && limitMax !== null) {
    const ageFloat = result.years + result.months / 12 + result.days / 365;
    const under = result.years < limitMin;
    const over = result.years > limitMax;
    let overageOn: string | null = null;
    const dp = parseDateParts(dob);
    if (dp) {
      const d = new Date(dp.year + limitMax + 1, dp.month - 1, dp.day);
      d.setDate(d.getDate() - 1);
      overageOn = `${d.getDate()} ${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
    }
    verdict = {
      eligible: !under && !over,
      reason: under
        ? `You are under the minimum age of ${limitMin} on this date.`
        : over
          ? `You are over the upper limit of ${limitMax} years${category.relax ? ` (including ${category.relax} years ${category.label} relaxation)` : ''}.`
          : `You fit the ${limitMin}–${limitMax} years range${category.relax ? `, which includes ${category.relax} years ${category.label} relaxation` : ''}.`,
      overageOn,
      ageFloat,
    };
  }

  return (
    <div className="min-h-screen bg-slate-50">

      {/* ── HERO — Rich gradient ── */}
      <div className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-indigo-800">
        {/* Decorative blobs */}
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-saffron-400/20 blur-3xl tb-drift" />
        <div className="absolute -bottom-16 -left-10 w-56 h-56 rounded-full bg-white/5 blur-2xl" />
        <div className="absolute top-10 left-1/2 w-40 h-40 rounded-full bg-violet-400/10 blur-2xl" />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 sm:pt-8 sm:pb-20">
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

            <h1 className="font-display text-[28px] sm:text-4xl lg:text-[44px] font-extrabold text-white tracking-tight leading-[1.1] mb-3">
              Age calculator for <span className="text-saffron-300">government exams</span>
            </h1>
            <p className="text-base sm:text-lg text-white/80 leading-relaxed max-w-xl">
              Find your exact age on the exam&apos;s cut-off date, then check if you fit the limit for SSC, UPSC, Railways or Banking, with category relaxation.
            </p>
          </div>
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">

        {/* ── CALCULATOR CARD ── */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-xl shadow-slate-900/10 overflow-hidden -mt-20 sm:-mt-24 relative">
          {/* Rainbow top accent */}
          <div className="h-1 bg-gradient-to-r from-saffron-400 via-orange-500 to-rose-500" />

          <div className="p-5 sm:p-8">
            <form onSubmit={handleCalculate} noValidate className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* DOB Input */}
                <div>
                  <label htmlFor="age-calc-dob" className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Date of birth (as on 10th certificate)
                  </label>
                  <input
                    id="age-calc-dob"
                    type="date"
                    value={dob}
                    max={asOf || today}
                    onChange={(e) => { setDob(e.target.value); setError(null); if (result) setResult(null); }}
                    onKeyDown={(e) => e.key === 'Enter' && handleCalculate()}
                    aria-required="true"
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 bg-slate-50/60 text-sm font-semibold text-slate-800
                               focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500
                               hover:border-slate-300 transition-all min-h-[48px] cursor-pointer"
                  />
                </div>

                {/* As Of Input */}
                <div>
                  <label htmlFor="age-calc-asof" className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Age as on (exam cut-off date)
                  </label>
                  <input
                    id="age-calc-asof"
                    type="date"
                    value={asOf}
                    onChange={(e) => { setAsOf(e.target.value); setError(null); if (result) setResult(null); }}
                    onKeyDown={(e) => e.key === 'Enter' && handleCalculate()}
                    aria-required="true"
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 bg-slate-50/60 text-sm font-semibold text-slate-800
                               focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500
                               hover:border-slate-300 transition-all min-h-[48px] cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 -mt-1">
                <span className="text-[11px] font-semibold text-slate-400 mr-1">Quick cut-off:</span>
                {cutoffChips().map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => { setAsOf(c.value); if (result) setResult(null); }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${asOf === c.value ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              {/* Exam eligibility (optional) */}
              <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-200/80 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">Check exam eligibility <span className="font-medium text-slate-400">(optional)</span></span>
                  {presetId && (
                    <button type="button" onClick={() => setPresetId(null)} className="text-xs font-semibold text-slate-500 hover:text-rose-600">Clear</button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {EXAM_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPresetId(p.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold ring-1 transition-colors ${
                        presetId === p.id ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-700 ring-slate-200 hover:ring-slate-300'
                      }`}
                    >
                      {p.label}
                      {p.id !== 'custom' && <span className={`ml-1 font-semibold ${presetId === p.id ? 'text-white/60' : 'text-slate-400'}`}>{p.min}–{p.max}</span>}
                    </button>
                  ))}
                </div>
                {presetId && (
                  <div className="grid sm:grid-cols-[1fr_auto] gap-3 items-end">
                    <label className="block">
                      <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Category</span>
                      <select
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 bg-white text-sm font-semibold text-slate-800 focus:outline-none focus:border-brand-500"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>{c.label}{c.relax ? ` (+${c.relax} yrs)` : ''}</option>
                        ))}
                      </select>
                    </label>
                    {presetId === 'custom' && (
                      <div className="flex items-end gap-2">
                        <label className="block">
                          <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Min age</span>
                          <input type="number" min={14} max={60} value={customMin} onChange={(e) => setCustomMin(Number(e.target.value) || 0)} className="w-20 px-3 py-2.5 rounded-xl border-2 border-slate-200 text-sm font-semibold" />
                        </label>
                        <label className="block">
                          <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Max age</span>
                          <input type="number" min={14} max={70} value={customMax} onChange={(e) => setCustomMax(Number(e.target.value) || 0)} className="w-20 px-3 py-2.5 rounded-xl border-2 border-slate-200 text-sm font-semibold" />
                        </label>
                      </div>
                    )}
                  </div>
                )}
                <p className="text-[11px] text-slate-400">Limits shown are the usual UR ranges. Always confirm with the official notification, as some posts differ.</p>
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
                  Your exact age on {result.asOfFormatted}
                </p>

                {verdict && limitMin !== null && limitMax !== null && (
                  <div className={`rounded-2xl p-4 sm:p-5 ring-1 ${verdict.eligible ? 'bg-emerald-50 ring-emerald-200' : 'bg-rose-50 ring-rose-200'}`}>
                    <div className="flex items-start gap-3">
                      <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white ${verdict.eligible ? 'bg-emerald-500' : 'bg-rose-500'}`}>
                        {verdict.eligible ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                      </span>
                      <div className="min-w-0">
                        <div className={`font-display text-lg font-extrabold ${verdict.eligible ? 'text-emerald-900' : 'text-rose-900'}`}>
                          {verdict.eligible ? `Eligible for ${preset?.label === 'Custom' ? 'this exam' : preset?.label}` : `Not eligible for ${preset?.label === 'Custom' ? 'this exam' : preset?.label}`}
                        </div>
                        <p className={`text-sm ${verdict.eligible ? 'text-emerald-800' : 'text-rose-800'}`}>{verdict.reason}</p>
                      </div>
                    </div>
                    <div className="mt-4">
                      {(() => {
                        const lo = Math.max(0, limitMin - 4);
                        const hi = limitMax + 4;
                        const pos = (x: number) => `${Math.min(100, Math.max(0, ((x - lo) / (hi - lo)) * 100))}%`;
                        return (
                          <>
                            <div className="relative h-3 rounded-full bg-white ring-1 ring-slate-200">
                              <div className="absolute inset-y-0 rounded-full bg-gradient-to-r from-emerald-300 to-emerald-500" style={{ left: pos(limitMin), right: `calc(100% - ${pos(limitMax + 1)})` }} />
                              <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-slate-900 ring-4 ring-white shadow" style={{ left: pos(verdict.ageFloat) }} />
                            </div>
                            <div className="mt-1.5 flex justify-between text-[11px] font-semibold text-slate-500">
                              <span>{lo}</span>
                              <span className="text-emerald-700">{limitMin}–{limitMax} allowed</span>
                              <span>{hi}</span>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                    {verdict.overageOn && verdict.eligible && (
                      <p className="mt-3 text-xs font-semibold text-slate-600">You stay within the upper limit until <span className="text-slate-900">{verdict.overageOn}</span>.</p>
                    )}
                  </div>
                )}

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
