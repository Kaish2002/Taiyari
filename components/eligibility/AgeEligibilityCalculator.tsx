'use client';

import React, { useState, useId, useMemo } from 'react';
import Link from 'next/link';
import {
  Calculator,
  CheckCircle2,
  XCircle,
  Calendar,
  AlertCircle,
  RotateCcw,
  Sparkles,
  ChevronDown,
  Info
} from 'lucide-react';
import {
  evaluateAgeEligibility,
  parseAgeRelaxationRules,
  resolveOfficialCutoffDate,
  AgeRelaxationRule,
  AgeEligibilityEvaluation
} from '@/lib/utils/ageEligibility';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';

export interface AgeEligibilityCalculatorProps {
  minAge?: number | null;
  maxAge?: number | null;
  ageAsOnDate?: string | null;
  relaxations?: Array<{
    category: string;
    years: number;
    description?: string;
  }> | null;
  ageRelaxationText?: string | null;
  eligibilityText?: string | null;
  descriptionText?: string | null;
  applicationLastDate?: string | null;
  examTitle?: string;
  className?: string;
  /** Two columns, for the main column of a page instead of a sidebar. */
  isWide?: boolean;
}

export function AgeEligibilityCalculator({
  minAge,
  maxAge,
  ageAsOnDate,
  relaxations,
  ageRelaxationText,
  eligibilityText,
  descriptionText,
  applicationLastDate,
  examTitle,
  className = '',
  isWide = false,
}: AgeEligibilityCalculatorProps) {
  const hasMinAge = typeof minAge === 'number' && minAge > 0;
  const hasMaxAge = typeof maxAge === 'number' && maxAge > 0;

  // Resolve official cutoff date
  const cutoffInfo = useMemo(() => {
    return resolveOfficialCutoffDate({
      ageAsOnDate,
      ageRelaxation: ageRelaxationText,
      eligibility: eligibilityText,
      description: descriptionText,
      applicationLastDate,
    });
  }, [ageAsOnDate, ageRelaxationText, eligibilityText, descriptionText, applicationLastDate]);

  // Resolve category relaxation rules
  const categoryRules: AgeRelaxationRule[] = useMemo(() => {
    if (relaxations && relaxations.length > 0) {
      const hasGeneral = relaxations.some(
        (r) => r.category.toLowerCase().includes('general') || r.category.toLowerCase().includes('ur')
      );
      if (!hasGeneral) {
        return [{ category: 'General / UR (Unreserved)', years: 0 }, ...relaxations];
      }
      return relaxations;
    }
    return parseAgeRelaxationRules(ageRelaxationText);
  }, [relaxations, ageRelaxationText]);

  // Form states
  const [dob, setDob] = useState<string>('');
  const [selectedCategoryIdx, setSelectedCategoryIdx] = useState<number>(0);
  const [evaluation, setEvaluation] = useState<AgeEligibilityEvaluation | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const dobInputId = useId();
  const categorySelectId = useId();

  // If no age limit information is configured at all, do not render
  if (!hasMinAge && !hasMaxAge) {
    return null;
  }

  const handleCheck = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setValidationError(null);

    if (!dob || !dob.trim()) {
      setValidationError('Please enter your date of birth.');
      return;
    }

    const rule = categoryRules[selectedCategoryIdx] || categoryRules[0];
    const result = evaluateAgeEligibility({
      dob,
      asOnDate: cutoffInfo.cutoffDate,
      minAge: minAge || null,
      baseMaxAge: maxAge || null,
      selectedCategory: rule.category,
      relaxationYears: rule.years,
      isOfficialCutoffDate: cutoffInfo.isOfficial,
      cutoffSourceNote: cutoffInfo.sourceLabel,
    });

    if (!result.isValid) {
      setValidationError(result.error || result.message);
      setEvaluation(null);
    } else {
      setEvaluation(result);
    }
  };

  const handleReset = () => {
    setDob('');
    setSelectedCategoryIdx(0);
    setEvaluation(null);
    setValidationError(null);
  };

  return (
    <div className={`p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-rose-50/30 via-white to-white border border-slate-200/90 shadow-2xs min-w-0 overflow-hidden relative ${isWide ? 'sm:p-6 grid gap-4 md:grid-cols-2 md:gap-x-8 content-start' : 'space-y-3.5'} ${className}`}>
      {/* Top Accent Gradient Bar (Rose to Brand Purple) */}
      <div className="h-[2.5px] w-full bg-gradient-to-r from-rose-500 via-rose-400 to-brand-500 absolute top-0 left-0 right-0" />

      <div className="space-y-3.5 min-w-0">
      {/* Header (Fully visible title with zero truncation) */}
      <div className="space-y-1 pt-0.5">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0 shadow-2xs">
            <Calculator className="w-4 h-4 text-rose-600 stroke-[2.2]" />
          </div>
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight leading-snug">
            Check Your Age Eligibility
          </h3>
        </div>
        <p className="text-[11px] sm:text-xs text-slate-500 leading-relaxed pl-10 sm:pl-10.5">
          Enter your date of birth to check whether you meet the age requirement for this recruitment.
        </p>
      </div>

      {/* Official Cutoff Notice (Soft rose-tinted container) */}
      <div className="p-3 rounded-2xl bg-rose-50/60 border border-rose-100/90 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center space-x-1.5 text-[10px] font-extrabold uppercase tracking-wider text-rose-700">
            <Calendar className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            <span>Age Calculated As On</span>
          </div>
          {cutoffInfo.isOfficial && (
            <span className="text-[9px] font-bold text-rose-600/80 bg-rose-100/60 px-1.5 py-0.5 rounded shrink-0">
              Official
            </span>
          )}
        </div>

        <div className="flex items-baseline justify-between gap-2 pt-0.5">
          <span className="text-xs sm:text-sm font-black text-slate-900 tracking-tight">
            {formatIndianDate(cutoffInfo.cutoffDate)}
          </span>
          <span className="text-[10px] font-medium text-slate-500 truncate text-right">
            {cutoffInfo.isOfficial ? 'Date from the notice' : 'Today, as no date is given'}
          </span>
        </div>
      </div>
      </div>

      {/* Inputs Form */}
      <form onSubmit={handleCheck} className="space-y-3">
        {/* Date of Birth Input */}
        <div>
          <label htmlFor={dobInputId} className="flex items-center justify-between text-[11px] sm:text-xs font-bold text-slate-700 mb-1.5">
            <span>Date of Birth</span>
            <span className="text-[10px] text-slate-400 font-normal">DD / MM / YYYY</span>
          </label>
          <div className="relative">
            <input
              id={dobInputId}
              type="date"
              value={dob}
              max={cutoffInfo.cutoffDate}
              onChange={(e) => {
                setDob(e.target.value);
                setValidationError(null);
                if (evaluation) setEvaluation(null);
              }}
              required
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200/90 bg-white hover:border-slate-300 text-xs sm:text-sm font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 shadow-2xs transition-all min-h-[42px]"
            />
          </div>
        </div>

        {/* Category Dropdown */}
        <div>
          <label htmlFor={categorySelectId} className="flex items-center justify-between text-[11px] sm:text-xs font-bold text-slate-700 mb-1.5">
            <span>Category / Quota</span>
            <span className="text-[10px] text-slate-400 font-normal">With Age Relaxation</span>
          </label>
          <div className="relative">
            <select
              id={categorySelectId}
              value={selectedCategoryIdx}
              onChange={(e) => {
                setSelectedCategoryIdx(parseInt(e.target.value, 10));
                if (evaluation) setEvaluation(null);
              }}
              className="w-full px-3 py-2.5 pr-8 rounded-xl border border-slate-200/90 bg-white hover:border-slate-300 text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 shadow-2xs appearance-none transition-all min-h-[42px] cursor-pointer"
            >
              {categoryRules.map((rule, idx) => (
                <option key={idx} value={idx}>
                  {rule.years > 0 ? `${rule.category} (+${rule.years} years)` : rule.category}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Validation Error */}
        {validationError && (
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-1.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Primary CTA (TaiyariBook Purple CTA) */}
        <button
          type="submit"
          className="w-full py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white font-bold text-xs sm:text-sm transition-all shadow-sm shadow-brand-500/20 flex items-center justify-center gap-2 cursor-pointer min-h-[42px]"
        >
          <Sparkles className="w-4 h-4 text-brand-200" />
          <span>Check Eligibility</span>
        </button>
      </form>

      {/* Result Display */}
      {evaluation && (
        <div
          role="status"
          aria-live="polite"
          className={`p-3.5 sm:p-4 rounded-2xl border space-y-2.5 text-xs animate-in fade-in duration-200 ${isWide ? 'md:col-span-2' : ''} ${
            evaluation.isEligible
              ? 'bg-emerald-50/60 border-emerald-200/90 text-emerald-950'
              : 'bg-rose-50/60 border-rose-200/90 text-rose-950'
          }`}
        >
          {/* Status Title & Reset */}
          <div className="flex items-center justify-between gap-2">
            <span className={`font-black text-sm sm:text-base flex items-center gap-1.5 ${
              evaluation.isEligible ? 'text-emerald-800' : 'text-rose-800'
            }`}>
              {evaluation.isEligible ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
              )}
              <span>{evaluation.statusTitle}</span>
            </span>

            <button
              type="button"
              onClick={handleReset}
              className="text-[11px] font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1 py-1 px-2 rounded-lg bg-white/80 hover:bg-white border border-slate-200/70 transition-all shadow-2xs cursor-pointer shrink-0"
              title="Reset and calculate for another date of birth"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          {/* Age Breakdown Grid */}
          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-black/5 text-[11px]">
            <div className="bg-white/90 p-2.5 rounded-xl border border-slate-200/60 shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Your Age</span>
              <span className="font-black text-slate-900 text-xs sm:text-sm block mt-0.5">
                {evaluation.calculatedAge?.formattedAge}
              </span>
            </div>

            <div className="bg-white/90 p-2.5 rounded-xl border border-slate-200/60 shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Maximum Allowed</span>
              <span className="font-black text-slate-900 text-xs sm:text-sm block mt-0.5">
                {evaluation.effectiveMaxAge ? `${evaluation.effectiveMaxAge} Years` : 'No upper limit'}
              </span>
            </div>
          </div>

          {/* Category Relaxation Pill if applicable */}
          {evaluation.relaxationYears > 0 && (
            <div className="text-[11px] font-bold text-emerald-800 bg-emerald-100/70 border border-emerald-200/60 px-2.5 py-1 rounded-lg flex items-center justify-between">
              <span>{evaluation.selectedCategory}</span>
              <span className="text-[10px] font-extrabold uppercase bg-emerald-200/70 px-1.5 py-0.5 rounded">
                +{evaluation.relaxationYears} {evaluation.relaxationYears === 1 ? 'Year' : 'Years'}
              </span>
            </div>
          )}

          {/* Message / Recommendation */}
          <p className={`text-xs font-semibold leading-relaxed ${
            evaluation.isEligible ? 'text-emerald-900' : 'text-rose-900'
          }`}>
            {evaluation.message}
          </p>
        </div>
      )}

      {/* Subtle link to standalone Age Calculator */}
      <div className={`pt-3 border-t border-slate-100 ${isWide ? 'md:col-span-2' : ''}`}>
        <Link href="/age-calculator" className="text-xs font-semibold text-brand-700 hover:underline">
          Find your exact age in years, months and days
        </Link>
      </div>
    </div>
  );
}

export default AgeEligibilityCalculator;
