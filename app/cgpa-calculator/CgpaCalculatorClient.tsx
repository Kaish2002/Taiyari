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
  CheckCircle2,
  Info,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Sparkles,
  BookOpen,
  Award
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
    let divisionColor = 'text-amber-700 bg-amber-50 border-amber-200';
    if (percentage >= 75) {
      division = 'First Division with Distinction';
      divisionColor = 'text-emerald-700 bg-emerald-50 border-emerald-200';
    } else if (percentage >= 60) {
      division = 'First Division';
      divisionColor = 'text-blue-700 bg-blue-50 border-blue-200';
    } else if (percentage >= 50) {
      division = 'Second Division';
      divisionColor = 'text-slate-700 bg-slate-100 border-slate-200';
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
            <Link href="/" className="hover:text-slate-900 transition-colors shrink-0">
              Home
            </Link>
            <span className="text-slate-300">/</span>
            <span className="text-brand-600 font-semibold truncate">CGPA Calculator</span>
          </nav>
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6 sm:space-y-8 min-w-0 w-full">
        {/* HERO TITLE CARD */}
        <div className="p-5 sm:p-7 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-3 min-w-0">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Award className="w-3.5 h-3.5" />
            <span>Academic & Exam Eligibility Tool</span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
            CGPA Calculator & Percentage Converter
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl">
            Convert CGPA to exact percentage for UPSC, SSC, Banking, and State Government job application forms using official CBSE/AICTE formulas.
          </p>

          {/* TAB SELECTOR */}
          <div className="pt-2 flex flex-wrap gap-2 border-t border-slate-100">
            <button
              onClick={() => setActiveTab('cgpa-to-percentage')}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center space-x-2 transition-all cursor-pointer ${
                activeTab === 'cgpa-to-percentage'
                  ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/20'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Percent className="w-4 h-4 shrink-0" />
              <span>CGPA to Percentage</span>
            </button>
            <button
              onClick={() => setActiveTab('sgpa-to-cgpa')}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center space-x-2 transition-all cursor-pointer ${
                activeTab === 'sgpa-to-cgpa'
                  ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/20'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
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
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center space-x-2">
                <Calculator className="w-5 h-5 text-brand-600" />
                <span>Enter Your CGPA</span>
              </h2>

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
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-brand-500 text-base font-black text-slate-900 bg-slate-50/50"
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
                      className={`min-h-[44px] p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                        multiplierMode === '9.5'
                          ? 'border-brand-500 bg-brand-50/70 text-brand-700 font-black'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-bold'
                      }`}
                    >
                      <span className="block text-xs">× 9.5</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">CBSE / AICTE</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMultiplierMode('10')}
                      className={`min-h-[44px] p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                        multiplierMode === '10'
                          ? 'border-brand-500 bg-brand-50/70 text-brand-700 font-black'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-bold'
                      }`}
                    >
                      <span className="block text-xs">× 10.0</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">Direct 10x</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMultiplierMode('custom')}
                      className={`min-h-[44px] p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                        multiplierMode === 'custom'
                          ? 'border-brand-500 bg-brand-50/70 text-brand-700 font-black'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-bold'
                      }`}
                    >
                      <span className="block text-xs">Custom</span>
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
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800"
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
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Result Card */}
            <div className="md:col-span-5 p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-4 min-w-0 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                  Equivalent Percentage
                </h3>

                {percentageResult && !('error' in percentageResult) && (
                  <div className="space-y-3">
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-1">
                      <span className="text-3xl sm:text-4xl font-black text-emerald-800">
                        {percentageResult.percentage}%
                      </span>
                      <span className="text-[11px] font-bold text-emerald-600 block">
                        Calculated using standard formula
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                      <span className="text-[10px] font-extrabold uppercase text-slate-400 block">
                        Formula Applied:
                      </span>
                      <span className="font-mono font-bold text-slate-800 text-xs block break-all">
                        {percentageResult.formulaText}
                      </span>
                    </div>

                    <div className={`p-2.5 rounded-xl border text-xs font-bold text-center ${percentageResult.divisionColor}`}>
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
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-400 text-center">
                    Please enter a valid CGPA number.
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 leading-normal">
                <span className="font-bold text-slate-700">Exam Form Tip:</span> Most SSC & UPSC notification forms ask for percentage rounded up to 2 decimal places.
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SEMESTER SGPA TO CGPA */}
        {activeTab === 'sgpa-to-cgpa' && (
          <div className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-5 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center space-x-2">
                  <GraduationCap className="w-5 h-5 text-brand-600" />
                  <span>Semester SGPA Calculator</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter your Semester Grade Point Average (SGPA) for each completed semester.
                </p>
              </div>

              <label className="flex items-center space-x-2 text-xs font-bold text-slate-700 select-none cursor-pointer">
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
                  className="grid grid-cols-12 gap-2 items-center p-2 rounded-xl bg-slate-50 border border-slate-100"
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
                      className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-900 bg-white"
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
                        className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-900 bg-white"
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
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-dashed border-slate-300 hover:border-brand-500 hover:text-brand-600 text-xs font-bold text-slate-600 flex items-center space-x-1.5 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Next Semester</span>
              </button>
            </div>

            {/* Calculated Result */}
            {semesterCgpaResult && (
              <div className="mt-4 p-4 sm:p-5 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 block">
                    Cumulative Grade Point Average (CGPA)
                  </span>
                  <div className="text-2xl sm:text-3xl font-black text-emerald-950 mt-0.5">
                    {semesterCgpaResult.cgpa} <span className="text-sm font-normal text-emerald-700">/ 10.0</span>
                  </div>
                  <span className="text-xs text-emerald-700">
                    Across {semesterCgpaResult.count} semesters
                    {semesterCgpaResult.totalCredits ? ` (${semesterCgpaResult.totalCredits} total credits)` : ''}
                  </span>
                </div>

                <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-emerald-200/80 pt-3 sm:pt-0 sm:pl-6 w-full sm:w-auto">
                  <span className="text-[10px] font-extrabold uppercase text-emerald-800 block">
                    Equivalent Percentage (× 9.5)
                  </span>
                  <span className="text-xl sm:text-2xl font-black text-emerald-950 block">
                    {semesterCgpaResult.percentage}%
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* RELATED TOOLS CARD */}
        <div className="p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-3 min-w-0">
          <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-brand-600" />
            <span>More Aspirant Tools</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              href="/age-calculator"
              className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50 hover:border-brand-200 transition-all flex items-center justify-between group"
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 border border-indigo-100">
                  <Calculator className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 group-hover:text-brand-600 transition-colors block">
                    Age Calculator
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Exact age by DOB for exam cutoff eligibility
                  </span>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-brand-600 group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
            </Link>

            <Link
              href="/live-forms"
              className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50 hover:border-brand-200 transition-all flex items-center justify-between group"
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-100">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 group-hover:text-brand-600 transition-colors block">
                    Live Government Forms
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Active notifications, deadlines & portals
                  </span>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-brand-600 group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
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
