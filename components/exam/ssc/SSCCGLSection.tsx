'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Building2, 
  Award, 
  Clock, 
  CheckCircle2, 
  FileText, 
  ArrowRight, 
  Sparkles, 
  Layers,
  AlertCircle,
  Briefcase
} from 'lucide-react';
import { SSC_MAJOR_EXAMS } from './sscData';

export const SSCCGLSection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'pattern' | 'posts' | 'strategy'>('pattern');
  const cglConfig = SSC_MAJOR_EXAMS.find((e) => e.id === 'cgl')!;

  return (
    <section id="exam-hub-cgl" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Award className="w-3.5 h-3.5 text-indigo-600" />
              Premier Graduate Level Hub
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            SSC CGL 2026 Examination Hub
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Combined Graduate Level Examination for Group B Gazetted/Non-Gazetted & Group C officer cadres across Central Government Ministries.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
          <button
            onClick={() => setActiveTab('pattern')}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition-all ${
              activeTab === 'pattern' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            TIER-I & TIER-II PATTERN
          </button>
          <button
            onClick={() => setActiveTab('posts')}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition-all ${
              activeTab === 'posts' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            POSTS & PAY LEVELS
          </button>
        </div>
      </div>

      {activeTab === 'pattern' ? (
        <div className="space-y-6">
          
          {/* Tier-I vs Tier-II 2-Column Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left: Tier-I Screening (5 Cols) */}
            <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-900 bg-white border border-slate-200 px-3 py-1 rounded-lg">
                  Tier-I Examination
                </span>
                <span className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                  Screening / Qualifying
                </span>
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-900">Computer Based Examination</h3>
                <p className="text-xs text-slate-500">100 Questions • 200 Marks • 60 Minutes Duration</p>
              </div>

              <div className="space-y-2 text-xs">
                {cglConfig.tier1Pattern.sections.map((sec, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{sec.name}</span>
                    <span className="font-bold text-indigo-700">{sec.qCount} Qs / {sec.marks} M</span>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-[11px] text-slate-600 space-y-1">
                <p>• <strong>Negative Marking:</strong> 0.50 marks deducted for each wrong answer.</p>
                <p>• <strong>Marks Usage:</strong> Tier-I marks are used solely to shortlist candidates for Tier-II.</p>
              </div>
            </div>

            {/* Right: Tier-II Merit Architecture (7 Cols) */}
            <div className="lg:col-span-7 p-5 rounded-2xl bg-gradient-to-br from-indigo-50/50 to-white border border-indigo-200 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-indigo-900 bg-indigo-100 border border-indigo-200 px-3 py-1 rounded-lg">
                  Tier-II Examination (Paper-I & Paper-II)
                </span>
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                  Final Merit Determination
                </span>
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-900">Paper-I (Compulsory For All Posts)</h3>
                <p className="text-xs text-slate-600">Comprises Session-I & Session-II with distinct Merit vs Qualifying modules.</p>
              </div>

              {/* Sections Breakdown */}
              <div className="space-y-2.5 text-xs">
                <div className="p-3 rounded-xl bg-white border border-indigo-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">Section-I: Math (30 Qs) + Reasoning (30 Qs)</span>
                    <span className="font-black text-indigo-700">180 Marks (Merit)</span>
                  </div>
                  <p className="text-[11px] text-slate-500">60 Questions • 1 Hour duration • 3 marks per correct answer, -1 negative marking.</p>
                </div>

                <div className="p-3 rounded-xl bg-white border border-indigo-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">Section-II: English (45 Qs) + General Awareness (25 Qs)</span>
                    <span className="font-black text-indigo-700">210 Marks (Merit)</span>
                  </div>
                  <p className="text-[11px] text-slate-500">70 Questions • 1 Hour duration • 3 marks per correct answer, -1 negative marking.</p>
                </div>

                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-900">Section-III: Computer Knowledge Test (20 Qs / 60 Marks)</span>
                    <span className="font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded text-[10px]">QUALIFYING</span>
                  </div>
                  <p className="text-[11px] text-amber-800">15 Minutes duration. Qualifying in nature, but higher standards apply for posts like ASO, Inspector & Assistant.</p>
                </div>

                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-900">Section-IV: Data Entry Speed Test (DEST)</span>
                    <span className="font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded text-[10px]">QUALIFYING</span>
                  </div>
                  <p className="text-[11px] text-amber-800">2000 key depressions in 15 minutes. Mandatory for all posts to ensure basic typing proficiency.</p>
                </div>

                <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-purple-900">Paper-II: Statistics (100 Qs / 200 Marks)</span>
                    <span className="font-bold text-purple-800 bg-purple-100 px-2 py-0.5 rounded text-[10px]">POST SPECIFIC</span>
                  </div>
                  <p className="text-[11px] text-purple-800">For candidates who applied for Junior Statistical Officer (JSO) & Statistical Investigator Grade-II only.</p>
                </div>
              </div>

              {/* Total Merit Formula Box */}
              <div className="p-3.5 rounded-xl bg-indigo-900 text-white flex items-center justify-between text-xs">
                <div>
                  <span className="font-extrabold text-indigo-300 block text-[10px] uppercase">Final Merit Score Basis (General Posts)</span>
                  <span className="font-black text-sm text-white">Section-I (180M) + Section-II (210M) = 390 Total Marks</span>
                </div>
                <span className="text-[11px] bg-indigo-800 px-2.5 py-1 rounded-lg border border-indigo-700 font-bold">
                  + Qualifying Computer & DEST
                </span>
              </div>
            </div>

          </div>

        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { role: 'Assistant Section Officer (ASO)', dept: 'Central Secretariat Service (CSS) / MEA / IB / MoD', level: 'Pay Level 7 (₹44,900 - ₹1,42,400)', grade: 'Group B Non-Gazetted', color: 'border-blue-200 bg-blue-50/40 text-blue-900' },
              { role: 'Inspector of Income Tax', dept: 'Central Board of Direct Taxes (CBDT)', level: 'Pay Level 7 (₹44,900 - ₹1,42,400)', grade: 'Group B Non-Gazetted', color: 'border-emerald-200 bg-emerald-50/40 text-emerald-900' },
              { role: 'Inspector (Central Excise / GST)', dept: 'Central Board of Indirect Taxes & Customs (CBIC)', level: 'Pay Level 7 (₹44,900 - ₹1,42,400)', grade: 'Group B Non-Gazetted', color: 'border-amber-200 bg-amber-50/40 text-amber-900' },
              { role: 'Assistant Enforcement Officer (AEO)', dept: 'Directorate of Enforcement (ED), Dept of Revenue', level: 'Pay Level 7 (₹44,900 - ₹1,42,400)', grade: 'Group B Non-Gazetted', color: 'border-indigo-200 bg-indigo-50/40 text-indigo-900' },
              { role: 'Sub-Inspector in CBI', dept: 'Central Bureau of Investigation (DoPT)', level: 'Pay Level 7 (₹44,900 - ₹1,42,400)', grade: 'Group B Non-Gazetted', color: 'border-purple-200 bg-purple-50/40 text-purple-900' },
              { role: 'Inspector (Preventive Officer / Examiner)', dept: 'CBIC (Customs Ports & Airports)', level: 'Pay Level 7 (₹44,900 - ₹1,42,400)', grade: 'Group B Non-Gazetted', color: 'border-rose-200 bg-rose-50/40 text-rose-900' },
              { role: 'Auditor', dept: 'CAG / CGA / CGDA', level: 'Pay Level 5 (₹29,200 - ₹92,300)', grade: 'Group C', color: 'border-slate-200 bg-slate-50 text-slate-900' },
              { role: 'Tax Assistant (TA)', dept: 'CBDT / CBIC', level: 'Pay Level 4 (₹25,500 - ₹81,100)', grade: 'Group C', color: 'border-slate-200 bg-slate-50 text-slate-900' },
              { role: 'Junior Statistical Officer (JSO)', dept: 'Ministry of Statistics & Programme Implementation', level: 'Pay Level 6 (₹35,400 - ₹1,12,400)', grade: 'Group B Non-Gazetted', color: 'border-blue-200 bg-blue-50/40 text-blue-900' }
            ].map((p, idx) => (
              <div key={idx} className={`p-4 rounded-2xl border ${p.color} space-y-2`}>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                    {p.grade}
                  </span>
                  <span className="text-xs font-black text-indigo-700">{p.level.split(' ')[0]} {p.level.split(' ')[1]} {p.level.split(' ')[2]}</span>
                </div>
                <h4 className="font-black text-slate-900 text-sm">{p.role}</h4>
                <p className="text-xs text-slate-600 font-medium">{p.dept}</p>
                <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200/60">
                  Basic Pay: {p.level.split('(')[1]?.replace(')', '')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Footer */}
      <div className="pt-4 mt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-slate-500 font-medium">
          Source: Official Staff Selection Commission CGL Examination Notification & Scheme.
        </span>
        <div className="flex items-center gap-2">
          <Link
            href="/pyqs"
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Practice CGL PYQs</span>
          </Link>
          <Link
            href="/mock-tests"
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <Award className="w-3.5 h-3.5" />
            <span>Attempt CGL Full Mock</span>
          </Link>
        </div>
      </div>

    </section>
  );
};

export default SSCCGLSection;
