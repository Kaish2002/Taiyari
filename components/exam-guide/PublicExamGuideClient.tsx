'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Download,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  ChevronRight,
  Sparkles,
  Layers,
  Target,
  Clock,
  FileCheck,
  ArrowRight,
  HardDrive,
  FileText,
  TrendingUp,
  Award,
  ListOrdered,
  AlertCircle,
  HelpCircle,
  BarChart3,
} from 'lucide-react';
import { ExamGuideRecord } from '@/lib/exam-guides/types';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';

interface Props {
  guide: ExamGuideRecord;
}

export function PublicExamGuideClient({ guide }: Props) {
  const data = guide.guide_data;
  const meta = data.metadata;
  const examSlug = guide.exam_slug;

  const [activeSectionTab, setActiveSectionTab] = useState<string>('snapshot');

  // A guide can be published before its PDF has been made
  const downloadUrl = guide.pdf_path ? `/api/exam-guides/${guide.slug}/download` : null;

  return (
    <div className="min-h-screen bg-slate-50/50 pb-20">
      {/* Top Breadcrumb & Brand Strip */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 font-medium">
          <div className="flex items-center gap-2">
            <Link href="/" className="hover:text-brand-700">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link href={`/exams/${examSlug}`} className="hover:text-brand-700">{guide.exam_slug.toUpperCase()}</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-bold text-slate-800">Exam Intelligence Guide</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Official Intelligence Report</span>
            </span>
            <span>Version {guide.version}</span>
          </div>
        </div>
      </div>

      {/* Hero Banner */}
      <section className="bg-gradient-to-b from-white to-slate-50 border-b border-slate-200 pt-10 pb-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-extrabold uppercase tracking-wider mb-4 shadow-2xs">
            <Sparkles className="w-3.5 h-3.5" />
            <span>TaiyariBook Research & Exam Intelligence</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-tight mb-3">
            {guide.title}
          </h1>

          <p className="text-base sm:text-lg font-bold text-brand-700 mb-4">
            {meta.subtitle}
          </p>

          <p className="text-sm sm:text-base text-slate-600 max-w-3xl mx-auto leading-relaxed mb-8">
            {meta.shortDescription}
          </p>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto mb-8">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
              <div className="text-xl sm:text-2xl font-black text-slate-900">
                {data.vacancies?.totalVacancies || '14,000+'}
              </div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-0.5">
                Total Posts
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
              <div className="text-xl sm:text-2xl font-black text-brand-700">
                {data.examPattern?.tiers?.[0]?.totalQuestions || 100} Qs
              </div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-0.5">
                CBT Format
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
              <div className="text-xl sm:text-2xl font-black text-slate-900">
                {data.examPattern?.tiers?.length || 2} Stages
              </div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-0.5">
                Selection Process
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
              <div className="text-xl sm:text-2xl font-black text-amber-600">
                90 Days
              </div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-0.5">
                Master Roadmap
              </div>
            </div>
          </div>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            {downloadUrl && (
              <a
                href={downloadUrl}
                download
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-sm transition-all shadow-md hover:shadow-lg"
              >
                <Download className="w-4 h-4" />
                <span>Download Official PDF Guide</span>
              </a>
            )}

            <a
              href="#toc"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-100 text-slate-700 font-bold text-sm border border-slate-200 transition-colors shadow-xs"
            >
              <ListOrdered className="w-4 h-4" />
              <span>Browse Sections</span>
            </a>
          </div>

          <div className="flex items-center justify-center gap-4 mt-4 text-xs text-slate-500">
            {downloadUrl && <span>• Free Instant Download</span>}
            <span>• Official Verified Marking Scheme</span>
            <span>• Includes Topic Trends & Cutoffs</span>
          </div>
        </div>
      </section>

      {/* Main Content Layout */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 mt-10 space-y-10" id="toc">
        {/* "What's Inside" Overview Pills */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
          <h2 className="text-lg font-black text-slate-900 mb-2">What&apos;s Inside This Intelligence Guide</h2>
          <p className="text-xs text-slate-500 mb-6">
            A comprehensive, data-driven preparation blueprint covering all 22 critical exam facets.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              { icon: Target, title: 'Official Exam Pattern', desc: 'Section marks, negative marking, and duration' },
              { icon: Layers, title: 'Authoritative Syllabus', desc: 'Subject-wise and topic-wise scope' },
              { icon: BarChart3, title: 'PYQ Shift Trends', desc: 'Empirical questions weightage and repeat patterns' },
              { icon: TrendingUp, title: 'Historical Cutoffs', desc: 'UR, OBC, SC, ST, EWS normalized qualifying scores' },
              { icon: Calendar, title: '30/60/90 Day Roadmap', desc: 'Phase-wise study timetable and daily hours' },
              { icon: Clock, title: 'Mock Test Protocol', desc: 'Frequency, target accuracy, and 3-step autopsy' },
            ].map((item, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-3">
                <item.icon className="w-5 h-5 text-brand-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-slate-900">{item.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Intelligence Sections Showcase */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-8">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-lg font-black text-slate-900">Key Intelligence Chapters</h2>
              <p className="text-xs text-slate-500">Preview excerpts from the full downloadable publication.</p>
            </div>
          </div>

          {/* Section 1: Snapshot */}
          <div className="space-y-3">
            <h3 className="text-sm font-extrabold text-brand-800 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brand-600"></span>
              <span>1. Exam Snapshot & Structure</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                <span className="text-slate-500 block text-[11px]">Conducting Body</span>
                <span className="font-bold text-slate-900">{data.snapshot.conductingBody}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                <span className="text-slate-500 block text-[11px]">Exam Format</span>
                <span className="font-bold text-slate-900">{data.snapshot.examMode}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                <span className="text-slate-500 block text-[11px]">Negative Marking</span>
                <span className="font-bold text-amber-700">-{data.examPattern?.tiers?.[0]?.negativeMarking || 0.33} Mark</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                <span className="text-slate-500 block text-[11px]">Academic Eligibility</span>
                <span className="font-bold text-slate-900">{data.eligibility.ageMin} - {data.eligibility.ageMax} Years</span>
              </div>
            </div>
          </div>

          {/* Section 2: Pattern & Marking */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <h3 className="text-sm font-extrabold text-brand-800 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brand-600"></span>
              <span>2. Stage-Wise Marking Scheme</span>
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3">Stage / Tier</th>
                    <th className="p-3">Duration</th>
                    <th className="p-3">Questions</th>
                    <th className="p-3">Total Marks</th>
                    <th className="p-3">Mode</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {data.examPattern.tiers.map((t, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-slate-900">{t.tierName}</td>
                      <td className="p-3">{t.durationMinutes} Mins</td>
                      <td className="p-3 font-bold">{t.totalQuestions}</td>
                      <td className="p-3 font-bold text-brand-700">{t.totalMarks}</td>
                      <td className="p-3">{t.mode}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 3: Cutoff Trends Preview */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <h3 className="text-sm font-extrabold text-brand-800 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brand-600"></span>
              <span>3. Historical Cutoff Trends</span>
              {data.cutoffs.sourceType === 'mock_demo' && (
                <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  Phase 1 Demo Analytics
                </span>
              )}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3">Cycle / Post</th>
                    <th className="p-3">Stage</th>
                    <th className="p-3 text-center">UR</th>
                    <th className="p-3 text-center">OBC</th>
                    <th className="p-3 text-center">SC</th>
                    <th className="p-3 text-center">ST</th>
                    <th className="p-3 text-center">EWS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {data.cutoffs.rows.map((r, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-slate-900">{r.examYearOrCycle}</td>
                      <td className="p-3">{r.tier}</td>
                      <td className="p-3 text-center font-bold text-brand-700">{r.urCutoff}</td>
                      <td className="p-3 text-center">{r.obcCutoff || '—'}</td>
                      <td className="p-3 text-center">{r.scCutoff || '—'}</td>
                      <td className="p-3 text-center">{r.stCutoff || '—'}</td>
                      <td className="p-3 text-center">{r.ewsCutoff || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 4: 90-Day Roadmap Preview */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <h3 className="text-sm font-extrabold text-brand-800 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brand-600"></span>
              <span>4. Phased Preparation Roadmap</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {data.prepStrategy.phases.map((ph, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-brand-700 uppercase">{ph.timeframe}</span>
                    <h4 className="text-xs font-extrabold text-slate-900 mt-0.5 mb-1">{ph.phase}</h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{ph.objective}</p>
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-200 text-[10px] font-bold text-amber-700">
                    Mocks: {ph.mockFrequency}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Download Callout Card */}
        {downloadUrl && (
          <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-brand-700 to-indigo-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-md">
            <div className="space-y-1.5 max-w-xl">
              <div className="text-xs font-extrabold uppercase tracking-widest text-brand-200">
                Complete A4 PDF Publication
              </div>
              <h3 className="text-xl sm:text-2xl font-black">
                Get the Complete {guide.title}
              </h3>
              <p className="text-xs sm:text-sm text-brand-100 leading-relaxed">
                Includes all 22 chapters with complete topic frequency charts, formula techniques, cutoff analysis, and mock autopsy guides.
              </p>
            </div>

            <a
              href={downloadUrl}
              download
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-brand-900 hover:bg-brand-50 rounded-xl font-bold text-sm transition-all shadow-sm shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Download Official PDF</span>
            </a>
          </div>
        )}

        {/* Continue Your Preparation Section */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="text-center max-w-xl mx-auto mb-8">
            <span className="text-xs font-extrabold uppercase tracking-wider text-brand-700">
              TaiyariBook Ecosystem
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
              Continue Your Preparation on TaiyariBook
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Everything you need to master your competitive examination.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.links.map((link, idx) => (
              <a
                key={idx}
                href={link.url}
                className="p-5 rounded-2xl bg-slate-50/70 hover:bg-brand-50/40 border border-slate-200 hover:border-brand-200 transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-900 group-hover:text-brand-800 transition-colors">
                      {link.label}
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-brand-600 transition-transform group-hover:translate-x-0.5" />
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {link.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/60 text-[11px] font-bold text-brand-700 flex items-center gap-1">
                  <span>Explore Now</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
