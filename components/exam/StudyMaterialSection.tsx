'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  BookOpen, 
  Download, 
  Eye, 
  FileText, 
  Sparkles, 
  ArrowRight,
  Bookmark,
  Layers
} from 'lucide-react';
import { StudyMaterial, Subject } from '@/lib/types';

interface StudyMaterialSectionProps {
  examSlug: string;
  examName: string;
  studyMaterials: StudyMaterial[];
  subjects: Subject[];
  loading?: boolean;
}

export const StudyMaterialSection: React.FC<StudyMaterialSectionProps> = ({
  examSlug,
  examName,
  studyMaterials,
  subjects,
  loading = false,
}) => {
  const isNeet = examSlug === 'neet' || examName.toLowerCase().includes('neet');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');

  const displayMaterials = studyMaterials.filter((item) => {
    if (selectedSubject === 'all') return true;
    return item.subject?.slug === selectedSubject;
  });

  const getResourceTypeBadge = (type: string) => {
    switch (type) {
      case 'formula_sheet':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'capsule':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'notes':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <section id="study-material-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" />
            <span>High-Yield Revision Notes</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {isNeet ? 'NEET Study Material & NCERT Capsules' : `${examName} Study Material`}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            {isNeet
              ? 'Handcrafted formula sheets, organic reaction charts, and NCERT line-by-line summary books.'
              : `Handcrafted revision notes, formula sheets, and key concept summaries for ${examName}.`}
          </p>
        </div>

        <Link
          href={`/study-material`}
          className="inline-flex items-center space-x-1.5 text-xs sm:text-sm font-bold text-brand-600 hover:text-brand-700 transition-colors self-start sm:self-auto"
        >
          <span>Browse All Study Notes</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Subject Filter Tabs */}
      {subjects && subjects.length > 0 && (
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => setSelectedSubject('all')}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              selectedSubject === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            All Subjects
          </button>
          {subjects.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedSubject(s.slug)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                selectedSubject === s.slug
                  ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/20'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      {/* Materials Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-6 rounded-3xl bg-white border border-slate-200 animate-pulse h-48" />
          ))}
        </div>
      ) : displayMaterials.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayMaterials.map((mat) => (
            <div
              key={mat.id}
              className="clay-card p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-brand-300 hover:shadow-lg transition-all duration-200 flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold uppercase border ${getResourceTypeBadge(mat.resource_type)}`}>
                    {mat.resource_type.replace('_', ' ')}
                  </span>
                  {mat.subject && (
                    <span className="text-xs font-bold text-slate-500">
                      {mat.subject.name}
                    </span>
                  )}
                </div>

                <h3 className="text-base font-black text-slate-900 group-hover:text-brand-600 transition-colors line-clamp-2">
                  {mat.title}
                </h3>

                <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                  {mat.description || 'Verified curated notes with summary tables, derivations, and memorization mnemonics.'}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <a
                  href={mat.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs text-center transition-colors flex items-center justify-center space-x-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview</span>
                </a>
                <a
                  href={mat.file_url}
                  download
                  className="flex-1 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs text-center transition-colors shadow-2xs flex items-center justify-center space-x-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 space-y-3 max-w-md mx-auto p-6">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto" />
          <h4 className="text-base font-bold text-slate-800">
            No {isNeet ? 'NEET' : examName} study material published for this subject yet.
          </h4>
          <p className="text-xs text-slate-400">
            {isNeet
              ? 'Verified NCERT line-by-line summary capsules and formula sheets are being reviewed. Check back soon.'
              : `Verified revision notes and concept sheets for ${examName} are being reviewed. Check back soon.`}
          </p>
        </div>
      )}

    </section>
  );
};

export default StudyMaterialSection;
