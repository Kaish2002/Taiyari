'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Atom, 
  FlaskConical, 
  Dna, 
  CheckCircle2, 
  FileText, 
  Award, 
  ChevronRight,
  BookOpen,
  Sparkles
} from 'lucide-react';
import { NEET_SUBJECTS, NEETSubject } from './neetData';

export const NEETSubjectPreparation: React.FC = () => {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('physics');

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const activeSubject = NEET_SUBJECTS.find((s) => s.id === selectedSubjectId) || NEET_SUBJECTS[0];

  const getSubjectIcon = (id: string) => {
    switch (id) {
      case 'physics': return Atom;
      case 'chemistry': return FlaskConical;
      case 'botany': return Dna;
      case 'zoology': return Dna;
      default: return BookOpen;
    }
  };

  return (
    <section id="subject-prep-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
              4 Core Examination Disciplines
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            NEET UG Subject-Wise Preparation
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Master 100% NCERT-aligned chapters for Physics, Chemistry, Botany, and Zoology (45 Questions & 180 Marks each).
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-200 text-right shrink-0">
          <span className="text-[11px] font-bold uppercase text-indigo-800 block">Total Structure</span>
          <span className="text-lg font-black text-indigo-900">4 × 180 = 720 Marks</span>
        </div>
      </div>

      {/* Subject Selectors (4 Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-6">
        {NEET_SUBJECTS.map((subj) => {
          const Icon = getSubjectIcon(subj.id);
          const isSelected = selectedSubjectId === subj.id;

          return (
            <button
              key={subj.id}
              onClick={() => setSelectedSubjectId(subj.id)}
              className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between space-y-2 ${
                isSelected
                  ? 'bg-slate-900 text-white shadow-md ring-2 ring-indigo-500 border-slate-900'
                  : 'bg-slate-50/70 hover:bg-slate-100/80 border-slate-200 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <Icon className={`w-5 h-5 ${isSelected ? 'text-amber-400' : 'text-indigo-600'}`} />
                <span className={`text-[10px] font-black px-2 py-0.5 rounded ${isSelected ? 'bg-slate-800 text-slate-300' : 'bg-white border border-slate-200 text-slate-600'}`}>
                  {subj.code}
                </span>
              </div>
              <div>
                <h3 className="font-black text-base">{subj.name}</h3>
                <span className={`text-xs font-semibold ${isSelected ? 'text-indigo-300' : 'text-slate-500'}`}>
                  45 Qs • 180 Marks
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Subject Breakdown Box */}
      <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-50 to-indigo-50/30 border border-indigo-200 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-md border ${activeSubject.badgeColor}`}>
              {activeSubject.ncertScope}
            </span>
            <h3 className="text-xl font-black text-slate-900 mt-2">
              {activeSubject.name} High-Yield NCERT Chapters
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => scrollTo('pyqs-section')}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-400" />
              <span>Practice {activeSubject.name} PYQs</span>
            </button>
            <button
              onClick={() => scrollTo('mock-tests-section')}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <Award className="w-3.5 h-3.5" />
              <span>180-Mark Test</span>
            </button>
          </div>
        </div>

        {/* Topics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2">
          {activeSubject.topics.map((topic, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-white border border-slate-200/90 text-xs font-semibold text-slate-800 flex items-center gap-2.5 shadow-2xs hover:border-indigo-300 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">{topic}</span>
            </div>
          ))}
        </div>

        <div className="p-3 rounded-xl bg-white border border-indigo-200 text-xs text-slate-600 flex items-center justify-between">
          <span className="font-semibold text-slate-900">Official Marking Standard:</span>
          <span>45 Questions × 4 Marks = 180 Marks (-1 Mark Negative per incorrect attempt)</span>
        </div>
      </div>

    </section>
  );
};

export default NEETSubjectPreparation;
