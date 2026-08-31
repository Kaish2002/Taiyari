'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  BookOpen, 
  Download, 
  FileText, 
  Layers, 
  ExternalLink,
  Sparkles,
  Calculator,
  Compass,
  Cpu
} from 'lucide-react';

export const SSCResources: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<'quant' | 'reasoning' | 'english' | 'ga' | 'computer'>('quant');

  const resourceData = {
    quant: [
      { title: 'SSC Complete Advanced Math Formula & Identity Handbook', type: 'PDF Guide', size: '3.8 MB', tag: 'High Yield', desc: 'All standard identities in Algebra, Geometry theorems, Circle chords, and Trigonometric values with shortcut tricks.' },
      { title: 'Arithmetic Master Drill: 500 Speed Calculation Questions', type: 'Practice Set', size: '2.5 MB', tag: 'Speed Drills', desc: 'Percentages, Profit & Loss, Simple/Compound Interest, and Time-Speed-Distance timed questions.' },
    ],
    reasoning: [
      { title: 'General Intelligence: Non-Verbal Pattern & Matrix Manual', type: 'Cheat Sheet', size: '2.1 MB', tag: 'Visual Reasoning', desc: 'Paper folding, figure completion, mirror images, embedded figures, and counting geometric shapes.' },
      { title: 'Syllogism & Critical Statement Reasoning Guide', type: 'Concept Book', size: '1.9 MB', tag: 'Logical Reasoning', desc: '100% accurate Venn diagram techniques to solve 3-statement and 4-statement syllogisms quickly.' },
    ],
    english: [
      { title: 'SSC 2000 High-Frequency One-Word Substitutions & Idioms', type: 'Vocabulary Bank', size: '3.1 MB', tag: 'Repeated PYQs', desc: 'Alphabetical collection of all words repeatedly asked in CGL, CHSL, MTS, and CPO from 2018 to 2025.' },
      { title: '100 Golden Grammar Rules for Spotting Errors & Cloze Tests', type: 'Grammar Capsule', size: '2.2 MB', tag: 'Grammar Core', desc: 'Subject-verb agreement, participle rules, inversion rules, and preposition exceptions.' },
    ],
    ga: [
      { title: 'Indian Polity & Constitutional Articles Pocket Capsule', type: 'Revision Notes', size: '2.4 MB', tag: 'Polity Special', desc: 'Summary of all fundamental rights, articles, schedules, and landmark constitutional amendments.' },
      { title: 'SSC Static GK Master Digest: Art, Culture, Dances & Rivers', type: 'GK Digest', size: '4.2 MB', tag: 'Static GK', desc: 'Folk dances, classical musicians, awards, UNESCO sites, biosphere reserves, and national parks.' },
    ],
    computer: [
      { title: 'Computer Knowledge Module (Tier-II Complete Notes)', type: 'Module Notes', size: '2.7 MB', tag: 'Tier-II Mandatory', desc: 'Hardware, Memory hierarchy, Windows OS, MS Word/Excel shortcuts, Networking protocols, and Cyber security.' },
      { title: 'Data Entry Speed Test (DEST) & Typing Guidelines', type: 'Manual', size: '1.1 MB', tag: 'Skill Test', desc: 'Key depression calculation methods, error percentage tolerances, and software practice instructions.' },
    ],
  };

  return (
    <section id="ssc-resources-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
              Comprehensive Academic Vault
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            SSC Preparation Resources
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Exam-specific study notes, formula books, vocabulary digests, and computer knowledge modules.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto pb-1 scrollbar-none">
          {([
            { id: 'quant', label: 'Quant Formulas' },
            { id: 'reasoning', label: 'Reasoning' },
            { id: 'english', label: 'English Vocab' },
            { id: 'ga', label: 'Static GK & CA' },
            { id: 'computer', label: 'Computer & DEST' },
          ] as const).map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                activeCategory === cat.id ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {resourceData[activeCategory].map((res, idx) => (
          <div
            key={idx}
            className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                  {res.type}
                </span>
                <span className="text-[11px] font-extrabold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 border border-indigo-200">
                  {res.tag}
                </span>
              </div>

              <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-indigo-600 transition-colors">
                {res.title}
              </h3>

              <p className="text-xs text-slate-600 leading-relaxed">
                {res.desc}
              </p>

              <div className="text-[11px] text-slate-400 font-medium pt-1">
                File Size ({res.size}) • Free PDF Download
              </div>
            </div>

            <div className="pt-2">
              <Link
                href="/study-material"
                className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Study Material</span>
              </Link>
            </div>
          </div>
        ))}
      </div>

    </section>
  );
};

export default SSCResources;
