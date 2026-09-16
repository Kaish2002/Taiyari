'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  Percent,
  Calculator,
  RotateCcw,
  Plus,
  Trash2,
  Info,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Sparkles,
  BookOpen,
  Award,
  CheckCircle2,
  TrendingUp
} from 'lucide-react';

interface FAQItem {
  question: string;
  answer: string;
}

interface SemesterRow {
  id: number;
  name: string;
  sgpa: string;
  credits: string;
}

export function CgpaCalculatorClient({ faqs }: { faqs: FAQItem[] }) {
  const [activeTab, setActiveTab] = useState<'cgpa-to-percentage' | 'sgpa-to-cgpa'>('cgpa-to-percentage');

  // ─────────────────────────────────────────────────────────────
  // Tab 1: CGPA to Percentage State
  // ─────────────────────────────────────────────────────────────
  const [cgpaInput, setCgpaInput] = useState<string>('8.2');
  const [multiplierMode, setMultiplierMode] = useState<'9.5' | '10' | 'custom'>('9.5');
  const [customMultiplier, setCustomMultiplier] = useState<string>('9.5');

  const effectiveMultiplier = useMemo(() => {
    if (multiplierMode === '9.5') return 9.5;
    if (multiplierMode === '10') return 10.0;
    const num = parseFloat(customMultiplier);
    return isNaN(num) || num <= 0 ? 9.5 : num;
  }, [multiplierMode, customMultiplier]);

  const percentageResult = useMemo(() => {
    const cgpa = parseFloat(cgpaInput);
    if (isNaN(cgpa) || cgpa < 0) return null;
    if (cgpa > 10) return { error: 'CGPA cannot exceed 10.0' };

    const percentage = Number((cgpa * effectiveMultiplier).toFixed(2));

    let division = 'Third Division';
    let divisionColor = 'text-amber-800 bg-amber-50 border-amber-200/90';
    if (percentage >= 75) {
      division = 'First Division with Distinction';
      divisionColor = 'text-emerald-800 bg-emerald-50 border-emerald-200/90';
    } else if (percentage >= 60) {
      division = 'First Division';
      divisionColor = 'text-blue-800 bg-blue-50 border-blue-200/90';
    } else if (percentage >= 50) {
      division = 'Second Division';
      divisionColor = 'text-slate-800 bg-slate-100 border-slate-200';
    }

    return {
      cgpa,
      percentage,
      division,
      divisionColor,
      formulaText: `${cgpa} × ${effectiveMultiplier} = ${percentage}%`,
    };
  }, [cgpaInput, effectiveMultiplier]);

  // ─────────────────────────────────────────────────────────────
  // Tab 2: Semester SGPA to CGPA State
  // ─────────────────────────────────────────────────────────────
  const [useCredits, setUseCredits] = useState<boolean>(false);
  const [semesters, setSemesters] = useState<SemesterRow[]>([
    { id: 1, name: 'Semester 1', sgpa: '8.0', credits: '20' },
    { id: 2, name: 'Semester 2', sgpa: '8.2', credits: '20' },
    { id: 3, name: 'Semester 3', sgpa: '8.4', credits: '22' },
    { id: 4, name: 'Semester 4', sgpa: '8.6', credits: '22' },
  ]);

  const addSemester = () => {
    if (semesters.length >= 12) return;
    const nextNum = semesters.length + 1;
    setSemesters([
      ...semesters,
      { id: Date.now(), name: `Semester ${nextNum}`, sgpa: '', credits: '20' },
    ]);
  };

  const removeSemester = (id: number) => {
    if (semesters.length <= 1) return;
    setSemesters(semesters.filter((s) => s.id !== id));
  };

  const updateSemester = (id: number, field: 'sgpa' | 'credits', value: string) => {
    setSemesters(
      semesters.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  };

  const semesterCgpaResult = useMemo(() => {
    const validRows = semesters.filter((s) => {
      const v = parseFloat(s.sgpa);
      return !isNaN(v) && v >= 0 && v <= 10;
    });

    if (validRows.length === 0) return null;

    if (!useCredits) {
      const sum = validRows.reduce((acc, r) => acc + parseFloat(r.sgpa), 0);
      const cgpa = Number((sum / validRows.length).toFixed(2));
      const percentage = Number((cgpa * 9.5).toFixed(2));
      return { cgpa, percentage, count: validRows.length, totalCredits: null };
    } else {
      let totalWeighted = 0;
      let totalCredits = 0;
      for (const r of validRows) {
        const sgpa = parseFloat(r.sgpa);
        const cr = parseFloat(r.credits) || 1;
        totalWeighted += sgpa * cr;
        totalCredits += cr;
      }
      if (totalCredits === 0) return null;
      const cgpa = Number((totalWeighted / totalCredits).toFixed(2));
      const percentage = Number((cgpa * 9.5).toFixed(2));
      return { cgpa, percentage, count: validRows.length, totalCredits };
    }
  }, [semesters, useCredits]);

  // FAQ Accordion State
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* 1. TOP BREADCRUMB */}
      <div className="bg-white border-b border-slate-200/90 py-3 sm:py-4">
        <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 min-w-0">
          <nav aria-label="Breadcrumb" className="flex items-center space-x-1.5 sm:space-x-2 text-xs text-slate-500 min-w-0">
            <Link href="/" className="hover:text-slate-900 transition-colors shrink-0 font-medium">
              Home
            </Link>
            <span className="text-slate-300">/</span>
            <span className="text-brand-600 font-bold truncate">CGPA Calculator</span>
          </nav>
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6 sm:space-y-8 min-w-0 w-full">
        {/* HERO TITLE CARD WITH RICH ACCENT GRADIENT */}
        <div className="p-5 sm:p-7 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-white via-white to-emerald-50/40 border border-slate-200/90 shadow-2xs space-y-3.5 min-w-0">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs">
            <Award className="w-3.5 h-3.5" />
            <span>Academic & Exam Eligibility Tool</span>
          </div>
          
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight leading-tight">
            CGPA Calculator & <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-600">Percentage Converter</span>
          </h1>
          
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl">
            Convert 10-point CGPA to exact percentage for SSC, UPSC, Banking, and State PSC government job application forms using official CBSE/AICTE formulas.
          </p>

          {/* TAB SELECTOR WITH DISTINCT ACTIVE COLOR */}
          <div className="pt-2 flex flex-wrap gap-2 border-t border-slate-100">
            <button
              onClick={() => setActiveTab('cgpa-to-percentage')}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center space-x-2 transition-all cursor-pointer ${
                activeTab === 'cgpa-to-percentage'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm shadow-emerald-500/25 border border-emerald-600'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              <Percent className="w-4 h-4 shrink-0" />
              <span>CGPA to Percentage</span>
            </button>
            <button
              onClick={() => setActiveTab('sgpa-to-cgpa')}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center space-x-2 transition-all cursor-pointer ${
                activeTab === 'sgpa-to-cgpa'
                  ? 'bg-gradient-to-r from-brand-600 to-indigo-600 text-white shadow-sm shadow-brand-500/25 border border-brand-600'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>Semester SGPA to CGPA</span>
            </button>
          </div>
        </div>

        {/* TAB 1: CGPA TO PERCENTAGE */}
        {activeTab === 'cgpa-to-percentage' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 min-w-0">
            {/* Input Card */}
            <div className="md:col-span-7 p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-5 min-w-0">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/80 flex items-center justify-center shadow-2xs">
                  <Calculator className="w-4 h-4" />
                </div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                  Enter Your CGPA
                </h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="cgpa-input" className="block text-xs font-bold text-slate-700 mb-1.5">
                    Cumulative Grade Point Average (CGPA / 10)
                  </label>
                  <div className="relative">
                    <input
                      id="cgpa-input"
                      type="number"
                      step="0.01"
                      min="0"
                      max="10"
                      value={cgpaInput}
                      onChange={(e) => setCgpaInput(e.target.value)}
                      placeholder="e.g. 8.4"
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-lg font-black text-slate-900 bg-slate-50/60"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      / 10.0
                    </span>
                  </div>
                </div>

                {/* Conversion Formula Selector */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Conversion Formula / Scale
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setMultiplierMode('9.5')}
                      className={`min-h-[48px] p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                        multiplierMode === '9.5'
                          ? 'border-emerald-500 bg-gradient-to-br from-emerald-50 to-teal-50 text-emerald-900 font-black shadow-2xs ring-1 ring-emerald-400'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-bold'
                      }`}
                    >
                      <span className="block text-xs font-bold">× 9.5</span>
                      <span className="text-[10px] text-emerald-700/80 block mt-0.5">CBSE / AICTE</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMultiplierMode('10')}
                      className={`min-h-[48px] p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                        multiplierMode === '10'
                          ? 'border-emerald-500 bg-gradient-to-br from-emerald-50 to-teal-50 text-emerald-900 font-black shadow-2xs ring-1 ring-emerald-400'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-bold'
                      }`}
                    >
                      <span className="block text-xs font-bold">× 10.0</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">Direct 10x</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMultiplierMode('custom')}
                      className={`min-h-[48px] p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                        multiplierMode === 'custom'
                          ? 'border-emerald-500 bg-gradient-to-br from-emerald-50 to-teal-50 text-emerald-900 font-black shadow-2xs ring-1 ring-emerald-400'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-bold'
                      }`}
                    >
                      <span className="block text-xs font-bold">Custom</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">University</span>
                    </button>
                  </div>

                  {multiplierMode === 'custom' && (
                    <div className="pt-2">
                      <label htmlFor="custom-mult" className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Custom Multiplier Value
                      </label>
                      <input
                        id="custom-mult"
                        type="number"
                        step="0.1"
                        value={customMultiplier}
                        onChange={(e) => setCustomMultiplier(e.target.value)}
                        placeholder="e.g. 9.0"
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 text-xs font-bold text-slate-800"
                      />
                    </div>
                  )}
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setCgpaInput('8.0');
                      setMultiplierMode('9.5');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Result Card with Vibrant Emerald Theme */}
            <div className="md:col-span-5 p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-emerald-50/90 via-teal-50/40 to-white border border-emerald-200/90 shadow-2xs space-y-4 min-w-0 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Equivalent Percentage</span>
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200/80">
                    Official Scale
                  </span>
                </div>

                {percentageResult && !('error' in percentageResult) && (
                  <div className="space-y-3">
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-sm shadow-emerald-600/25 text-center space-y-1">
                      <span className="text-3xl sm:text-4xl font-black block tracking-tight">
                        {percentageResult.percentage}%
                      </span>
                      <span className="text-[11px] font-medium text-emerald-100 block">
                        Calculated using standard formula
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-white/90 border border-emerald-200/80 text-xs space-y-1 shadow-2xs">
                      <span className="text-[10px] font-extrabold uppercase text-emerald-700 block">
                        Formula Applied:
                      </span>
                      <span className="font-mono font-bold text-slate-800 text-xs block break-all">
                        {percentageResult.formulaText}
                      </span>
                    </div>

                    <div className={`p-2.5 rounded-xl border text-xs font-black text-center shadow-2xs ${percentageResult.divisionColor}`}>
                      {percentageResult.division}
                    </div>
                  </div>
                )}

                {percentageResult && 'error' in percentageResult && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 text-center">
                    {percentageResult.error}
                  </div>
                )}

                {!percentageResult && (
                  <div className="p-4 rounded-2xl bg-white border border-slate-200 text-xs text-slate-400 text-center">
                    Please enter a valid CGPA number.
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-emerald-100 text-[11px] text-emerald-950/80 leading-normal">
                <span className="font-bold text-emerald-900">Exam Form Tip:</span> Most SSC & UPSC notification forms ask for percentage rounded up to 2 decimal places.
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SEMESTER SGPA TO CGPA */}
        {activeTab === 'sgpa-to-cgpa' && (
          <div className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-5 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200/80 flex items-center justify-center shadow-2xs">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                    Semester SGPA Calculator
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Enter your Semester Grade Point Average (SGPA) for each completed semester.
                  </p>
                </div>
              </div>

              <label className="flex items-center space-x-2 text-xs font-bold text-slate-700 select-none cursor-pointer bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/80">
                <input
                  type="checkbox"
                  checked={useCredits}
                  onChange={(e) => setUseCredits(e.target.checked)}
                  className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 w-4 h-4"
                />
                <span>Include Credits Weightage</span>
              </label>
            </div>

            {/* Semester Rows */}
            <div className="space-y-2.5">
              <div className="grid grid-cols-12 gap-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-1">
                <div className="col-span-5 sm:col-span-4">Semester</div>
                <div className="col-span-4 sm:col-span-4">SGPA (0 - 10)</div>
                {useCredits && <div className="col-span-2 sm:col-span-3">Credits</div>}
                <div className="col-span-1 text-right">Del</div>
              </div>

              {semesters.map((sem, idx) => (
                <div
                  key={sem.id}
                  className="grid grid-cols-12 gap-2 items-center p-2 rounded-xl bg-slate-50/70 border border-slate-200/70"
                >
                  <div className="col-span-5 sm:col-span-4 text-xs font-bold text-slate-800 truncate">
                    Semester {idx + 1}
                  </div>

                  <div className="col-span-4 sm:col-span-4">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="10"
                      value={sem.sgpa}
                      onChange={(e) => updateSemester(sem.id, 'sgpa', e.target.value)}
                      placeholder="e.g. 8.5"
                      className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-900 bg-white focus:ring-2 focus:ring-brand-500"
                    />
                  </div>

                  {useCredits && (
                    <div className="col-span-2 sm:col-span-3">
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={sem.credits}
                        onChange={(e) => updateSemester(sem.id, 'credits', e.target.value)}
                        placeholder="Credits"
                        className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-900 bg-white focus:ring-2 focus:ring-brand-500"
                      />
                    </div>
                  )}

                  <div className="col-span-1 text-right">
                    <button
                      type="button"
                      onClick={() => removeSemester(sem.id)}
                      disabled={semesters.length <= 1}
                      className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                      aria-label="Remove semester"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add Semester Button */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={addSemester}
                disabled={semesters.length >= 12}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-dashed border-slate-300 hover:border-brand-500 hover:text-brand-600 text-xs font-bold text-slate-600 flex items-center space-x-1.5 transition-all cursor-pointer bg-white"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Next Semester</span>
              </button>
            </div>

            {/* Calculated Result */}
            {semesterCgpaResult && (
              <div className="mt-4 p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-indigo-50/90 via-white to-blue-50/50 border border-indigo-200/90 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-2xs">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-800 block">
                    Cumulative Grade Point Average (CGPA)
                  </span>
                  <div className="text-2xl sm:text-3xl font-black text-indigo-950 mt-0.5">
                    {semesterCgpaResult.cgpa} <span className="text-sm font-normal text-indigo-600">/ 10.0</span>
                  </div>
                  <span className="text-xs text-indigo-700">
                    Across {semesterCgpaResult.count} semesters
                    {semesterCgpaResult.totalCredits ? ` (${semesterCgpaResult.totalCredits} total credits)` : ''}
                  </span>
                </div>

                <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-indigo-200/80 pt-3 sm:pt-0 sm:pl-6 w-full sm:w-auto">
                  <span className="text-[10px] font-extrabold uppercase text-indigo-800 block">
                    Equivalent Percentage (× 9.5)
                  </span>
                  <span className="text-xl sm:text-2xl font-black text-indigo-950 block">
                    {semesterCgpaResult.percentage}%
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* COLORFUL RELATED TOOLS CARD */}
        <div className="p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-3 min-w-0">
          <div className="flex items-center space-x-2">
            <div className="w-7 h-7 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center border border-brand-200/80">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <h2 className="text-base font-bold text-slate-900">
              More Aspirant Tools
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              href="/age-calculator"
              className="p-3.5 rounded-xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/80 via-white to-blue-50/40 hover:border-indigo-400 hover:shadow-md hover:shadow-indigo-500/10 transition-all flex items-center justify-between group shadow-2xs"
            >
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs shadow-indigo-500/25 group-hover:scale-105 transition-transform">
                  <Calculator className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 transition-colors block">
                    Age Calculator
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Exact age by DOB for cutoff eligibility
                  </span>
                </div>
              </div>
              <span className="w-7 h-7 rounded-full bg-indigo-100/80 text-indigo-700 border border-indigo-200 group-hover:bg-indigo-600 group-hover:text-white group-hover:border-transparent group-hover:translate-x-0.5 transition-all flex items-center justify-center shrink-0 shadow-2xs ml-2">
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>

            <Link
              href="/live-forms"
              className="p-3.5 rounded-xl border border-rose-200/80 bg-gradient-to-br from-rose-50/80 via-white to-pink-50/40 hover:border-rose-400 hover:shadow-md hover:shadow-rose-500/10 transition-all flex items-center justify-between group shadow-2xs"
            >
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs shadow-rose-500/25 group-hover:scale-105 transition-transform">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 group-hover:text-rose-600 transition-colors block">
                    Live Government Forms
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Active notifications, deadlines & portals
                  </span>
                </div>
              </div>
              <span className="w-7 h-7 rounded-full bg-rose-100/80 text-rose-700 border border-rose-200 group-hover:bg-rose-600 group-hover:text-white group-hover:border-transparent group-hover:translate-x-0.5 transition-all flex items-center justify-center shrink-0 shadow-2xs ml-2">
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          </div>
        </div>

        {/* FREQUENTLY ASKED QUESTIONS */}
        {faqs && faqs.length > 0 && (
          <div className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-4 min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center space-x-2">
              <Info className="w-5 h-5 text-brand-600" />
              <span>Frequently Asked Questions</span>
            </h2>

            <div className="space-y-2">
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx} className="border border-slate-200/80 rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full min-h-[44px] p-3.5 text-left flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <span className="text-xs sm:text-sm font-bold text-slate-900">
                        {faq.question}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-3.5 pb-3.5 pt-1 text-xs text-slate-600 leading-relaxed border-t border-slate-100 bg-slate-50/50">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default CgpaCalculatorClient;
