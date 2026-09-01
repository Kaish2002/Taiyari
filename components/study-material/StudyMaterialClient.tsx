'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  BookOpen, 
  Download, 
  Eye, 
  Search, 
  Filter, 
  RotateCcw, 
  X 
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { StudyMaterial, Exam, Subject } from '@/lib/types';

export function StudyMaterialClient() {
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedExam, setSelectedExam] = useState<string>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResources = async () => {
      setLoading(true);
      try {
        const [mRes, eRes, sRes] = await Promise.all([
          supabase
            .from('study_materials')
            .select('*, exam:exams(*), section:exam_sections(*, stage:exam_stages(*)), exam_topic:exam_topics(*), subject:subjects(*)')
            .order('created_at', { ascending: false }),
          supabase.from('exams').select('*').eq('active', true).order('name', { ascending: true }),
          supabase.from('subjects').select('*').order('name', { ascending: true }),
        ]);

        if (mRes.data) setMaterials(mRes.data);
        if (eRes.data) setExams(eRes.data);
        if (sRes.data) setSubjects(sRes.data);
      } finally {
        setLoading(false);
      }
    };
    fetchResources();
  }, []);

  const handleDownload = async (item: StudyMaterial) => {
    try {
      await supabase
        .from('study_materials')
        .update({ download_count: (item.download_count || 0) + 1 })
        .eq('id', item.id);
    } catch (e) {
      console.error(e);
    }
  };

  const filteredMaterials = materials.filter((m) => {
    const matchType = selectedType === 'all' || m.resource_type === selectedType;
    const matchExam = selectedExam === 'all' || m.exam?.slug === selectedExam;
    const matchSubject = selectedSubject === 'all' || 
                         (m as any).section?.slug === selectedSubject || 
                         m.subject?.slug === selectedSubject;
    const matchSearch = m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        m.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchType && matchExam && matchSubject && matchSearch;
  });

  const resetFilters = () => {
    setSelectedType('all');
    setSelectedExam('all');
    setSelectedSubject('all');
    setSearchQuery('');
  };

  const hasActiveFilters = selectedType !== 'all' || selectedExam !== 'all' || selectedSubject !== 'all' || searchQuery.trim() !== '';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      
      {/* 1. PAGE HEADER */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold uppercase tracking-wider">
          <BookOpen className="w-3.5 h-3.5" />
          <span>High-Yield Preparation Library</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
          Study Material, Notes & Formula Booklets
        </h1>
        <p className="text-sm sm:text-base text-slate-500">
          Download verified revision capsules, quantitative formula sheets, static GK memory charts, and grammar rules for fast revision.
        </p>

        {/* Search */}
        <div className="relative max-w-md mx-auto pt-2">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-5" />
          <input
            type="text"
            placeholder="Search notes, formulas (e.g. Quant Formula, Static GK)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
          />
        </div>
      </div>

      {/* 2. FILTER TABS & SELECTORS */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
        
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-slate-700">
            <Filter className="w-4 h-4 text-emerald-600" />
            <span>Filter Resources</span>
          </div>

          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="text-xs text-rose-600 hover:text-rose-700 font-bold flex items-center space-x-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Resource Type
            </label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm bg-slate-50 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Resource Types</option>
              <option value="formula_sheet">Formula Sheets</option>
              <option value="capsule">Static GK Capsules</option>
              <option value="notes">Subject Revision Notes</option>
              <option value="pdf">Official Notifications & PDFs</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Target Exam
            </label>
            <select
              value={selectedExam}
              onChange={(e) => setSelectedExam(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm bg-slate-50 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Exams</option>
              {exams.map((e) => (
                <option key={e.id} value={e.slug}>{e.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Subject
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm bg-slate-50 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.slug}>{s.name}</option>
              ))}
            </select>
          </div>
        </div>

      </div>

      {/* 3. STUDY MATERIALS GRID */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-6 rounded-3xl bg-white border border-slate-200 animate-pulse space-y-4">
              <div className="h-5 w-24 bg-slate-200 rounded" />
              <div className="h-6 w-full bg-slate-200 rounded" />
              <div className="h-12 w-full bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : filteredMaterials.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMaterials.map((m) => {
            const fileSizeStr = m.file_size_bytes
              ? `${(m.file_size_bytes / (1024 * 1024)).toFixed(1)} MB`
              : '2.5 MB';

            return (
              <div
                key={m.id}
                className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm hover:border-emerald-300 hover:shadow-xl transition-all flex flex-col justify-between space-y-5 group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      {m.resource_type.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">{fileSizeStr}</span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug">
                    {m.title}
                  </h3>

                  <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">
                    {m.description}
                  </p>

                  <div className="pt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
                    {m.exam && (
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                        {m.exam.name}
                      </span>
                    )}
                    {((m as any).section || m.subject) && (
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                        {(m as any).section?.stage?.name ? `${(m as any).section.stage.name} • ` : ''}
                        {(m as any).section?.name || m.subject?.name}
                      </span>
                    )}
                    {(m as any).exam_topic && (
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                        {(m as any).exam_topic.name}
                      </span>
                    )}
                    {m.download_count && m.download_count > 0 ? (
                      <span className="text-slate-400 text-[11px]">
                        • {m.download_count} Downloads
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center space-x-2">
                  <button
                    onClick={() => {
                      setPreviewPdfUrl(m.file_url);
                      setPreviewTitle(m.title);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center space-x-1.5 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>In-Browser Preview</span>
                  </button>

                  <a
                    href={m.file_url}
                    download
                    onClick={() => handleDownload(m)}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-md shadow-emerald-500/20 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 space-y-3 max-w-md mx-auto">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No study material found</h3>
          <p className="text-xs text-slate-400">Try adjusting your filters or search query.</p>
          <button
            onClick={resetFilters}
            className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* 4. PDF PREVIEW MODAL */}
      {previewPdfUrl && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-4xl h-[85vh] shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <div className="space-y-0.5">
                <span className="text-[10px] uppercase font-bold text-emerald-700 tracking-wider">Document Preview</span>
                <h3 className="text-sm font-bold text-slate-900 line-clamp-1">{previewTitle}</h3>
              </div>
              <button
                onClick={() => setPreviewPdfUrl(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 bg-slate-100 relative">
              <iframe
                src={previewPdfUrl}
                title="PDF Preview"
                className="w-full h-full border-none"
              />
            </div>

            <div className="px-6 py-3 border-t border-slate-100 bg-white flex items-center justify-between">
              <span className="text-xs text-slate-500">Fast preview powered by TaiyariBook Cloud Storage</span>
              <a
                href={previewPdfUrl}
                download
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center space-x-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save to Device</span>
              </a>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default StudyMaterialClient;
