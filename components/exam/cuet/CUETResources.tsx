'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  BookOpen, 
  Download, 
  FileText, 
  Layers, 
  CheckCircle2, 
  ExternalLink,
  Sparkles,
  Building
} from 'lucide-react';

export const CUETResources: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'exam' | 'admission'>('exam');

  const examResources = [
    { title: 'Official NTA CUET UG Information Bulletin', type: 'PDF Document', size: '4.5 MB', tag: 'Official NTA', desc: 'Complete testing rules, 37 subject codes, examination fee structure, and list of exam cities across India.' },
    { title: 'NCERT Class 12 Domain Master Formula & Reaction Sheets', type: 'Formula Book', size: '3.2 MB', tag: 'High Yield', desc: 'Physics formulas, Chemistry organic mechanisms, Math integration shortcuts, and Accountancy journal entries.' },
    { title: 'General Aptitude Test (GAT) 500 Practice Questions Bank', type: 'Practice Set', size: '2.8 MB', tag: 'Section III', desc: 'Class 8-level quantitative math drills, coding-decoding puzzles, and recent national/international current affairs.' },
    { title: 'CUET English Language: 1000 High-Frequency Vocabulary & Idioms', type: 'Vocabulary Bank', size: '1.9 MB', tag: 'Section IA', desc: 'Synonyms, antonyms, one-word substitutions, analogies, and reading comprehension passage strategies.' },
  ];

  const admissionResources = [
    { title: 'Delhi University (DU) CSAS Admission Portal User Manual', type: 'Counselling Guide', size: '2.1 MB', tag: 'DU CSAS', desc: 'Step-by-step preference filling, simulated ranks calculation, seat acceptance, freeze vs upgrade rules.' },
    { title: 'BHU Undergraduate Entrance Guide & Subject Combinations', type: 'Counselling Guide', size: '3.4 MB', tag: 'BHU UET', desc: 'Subject eligibility for B.A., B.Sc., B.Com., faculty allocations, and fee schedules at Varanasi campus.' },
    { title: 'CUET Subject Mapping Matrix for Top 50 Central Universities', type: 'Mapping Matrix', size: '2.6 MB', tag: 'Must Read', desc: 'Quick reference sheet showing which CUET subjects you must appear in for 100+ popular degree courses.' },
    { title: 'Document Verification & Caste/EWS Certificate Checklist', type: 'Checklist', size: '1.2 MB', tag: 'Mandatory', desc: 'OBC-NCL, EWS financial year validity guidelines, Class 10/12 marksheets, and migration certificate formats.' },
  ];

  return (
    <section id="resources-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
              Preparation & Counselling Materials
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            CUET Preparation & Admission Resources
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Distinctly separated into Exam Preparation Resources and University Admission Guides.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
          <button
            onClick={() => setActiveTab('exam')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-all ${
              activeTab === 'exam' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            EXAM RESOURCES (NCERT & GAT)
          </button>
          <button
            onClick={() => setActiveTab('admission')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-all ${
              activeTab === 'admission' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ADMISSION RESOURCES (CSAS & Portals)
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {(activeTab === 'exam' ? examResources : admissionResources).map((item, idx) => (
          <div
            key={idx}
            className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                  {item.type}
                </span>
                <span className="text-[11px] font-extrabold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 border border-indigo-200">
                  {item.tag}
                </span>
              </div>

              <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-indigo-600 transition-colors">
                {item.title}
              </h3>

              <p className="text-xs text-slate-600 leading-relaxed">
                {item.desc}
              </p>

              <div className="flex items-center gap-3 text-[11px] text-slate-400 font-medium pt-1">
                <span>PDF Download</span>
                <span>•</span>
                <span>File Size ({item.size})</span>
                <span>•</span>
                <span className="text-emerald-600 font-semibold">Official NTA & University Format</span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center gap-2">
              <Link
                href="/study-material"
                className="flex-1 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Resource Guide</span>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default CUETResources;
