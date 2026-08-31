'use client';

import React, { useState } from 'react';
import { 
  BookOpen, 
  Search, 
  ChevronRight, 
  FileText, 
  Award, 
  Zap, 
  CheckCircle2, 
  Layers,
  Sparkles,
  Compass
} from 'lucide-react';
import { CUET_SUBJECTS, CUETSubject } from './cuetData';

export const CUETSubjectExplorer: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<'all' | 'language' | 'domain' | 'gat'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('eng');

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const filteredSubjects = CUET_SUBJECTS.filter((s) => {
    const matchCat = activeCategory === 'all' || s.category === activeCategory;
    const matchSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const activeSubject = CUET_SUBJECTS.find((s) => s.id === selectedSubjectId) || CUET_SUBJECTS[0];

  return (
    <section id="subject-explorer-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              Complete 37 Subjects Structure
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            CUET UG Subject-Wise Preparation
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Choose from 13 Languages, 23 NCERT-mapped Domain Subjects, and the General Aptitude Test.
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-200 text-right shrink-0">
          <span className="text-[11px] font-bold uppercase text-indigo-800 block">Maximum Choice Limit</span>
          <span className="text-lg font-black text-indigo-900">5 Subjects Total</span>
        </div>
      </div>

      {/* Category Tabs & Search */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3 mb-6">
        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 scrollbar-none">
          {([
            { id: 'all', label: 'All 37 Subjects' },
            { id: 'language', label: '13 Languages' },
            { id: 'domain', label: '23 Domain Subjects' },
            { id: 'gat', label: '1 General Aptitude Test' },
          ] as const).map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeCategory === cat.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search subject or topic..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          />
        </div>
      </div>

      {/* Grid Layout: Subject List + Selected Subject Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Scrollable Subject Chips (7 Cols) */}
        <div className="lg:col-span-7 space-y-2.5 max-h-[500px] overflow-y-auto pr-1 scrollbar-thin">
          {filteredSubjects.map((s) => {
            const isSelected = selectedSubjectId === s.id;
            return (
              <div
                key={s.id}
                onClick={() => setSelectedSubjectId(s.id)}
                className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-indigo-50/70 border-indigo-300 shadow-xs ring-1 ring-indigo-400/20'
                    : 'bg-slate-50/60 hover:bg-slate-50 border-slate-200/80 hover:border-indigo-200'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-slate-900 text-sm truncate">
                      {s.name}
                    </span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded uppercase ${
                      s.category === 'language' 
                        ? 'bg-blue-100 text-blue-800' 
                        : s.category === 'domain' 
                        ? 'bg-amber-100 text-amber-800' 
                        : 'bg-purple-100 text-purple-800'
                    }`}>
                      Code {s.code}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-1">
                    {s.description}
                  </p>
                </div>

                <ChevronRight className={`w-4 h-4 shrink-0 transition-transform ${isSelected ? 'text-indigo-600 translate-x-0.5' : 'text-slate-400'}`} />
              </div>
            );
          })}
        </div>

        {/* Right: Active Subject Inspector (5 Cols) */}
        <div className="lg:col-span-5 rounded-2xl border border-indigo-200 bg-gradient-to-b from-indigo-50/30 to-white p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3.5">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded">
                {activeSubject.category === 'language' ? 'Language Paper (Section IA)' : activeSubject.category === 'domain' ? 'Domain Specific Subject (Section II)' : 'General Aptitude Test (Section III)'}
              </span>
              <h3 className="text-xl font-black text-slate-900 mt-1">
                {activeSubject.name}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {activeSubject.category === 'domain' ? 'Based on the applicable NCERT syllabus.' : activeSubject.category === 'language' ? 'Reading comprehension, literary aptitude and vocabulary.' : 'General knowledge, current affairs, mental ability, numerical ability, quantitative reasoning, logical and analytical reasoning.'}
              </p>
            </div>

            {/* Pattern Metrics */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-3 rounded-xl bg-white border border-slate-200">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Questions</span>
                <span className="font-black text-slate-900 text-sm">50 Compulsory MCQs</span>
                <span className="text-[10.5px] text-slate-500 block mt-0.5">Duration: 60 Minutes</span>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Marks</span>
                <span className="font-black text-indigo-600 text-sm">250 Max Marks</span>
                <span className="text-[10.5px] text-slate-500 block mt-0.5">+5 Correct / -1 Negative</span>
              </div>
            </div>

            {/* Syllabus Snapshot */}
            <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Syllabus Coverage ({activeSubject.ncertClass})
              </span>
              <p className="text-xs text-slate-700 leading-relaxed font-medium">
                {activeSubject.syllabusOverview}
              </p>
            </div>
          </div>

          {/* Action Trigger Buttons */}
          <div className="space-y-2 pt-2 border-t border-slate-200">
            <button
              onClick={() => scrollTo('pyqs-section')}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Practice {activeSubject.name} PYQs</span>
            </button>
            <button
              onClick={() => scrollTo('mock-tests-section')}
              className="w-full py-2 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <Award className="w-3.5 h-3.5 text-slate-600" />
              <span>Attempt Full 50-Q Subject Mock</span>
            </button>
          </div>
        </div>

      </div>
    </section>
  );
};

export default CUETSubjectExplorer;
