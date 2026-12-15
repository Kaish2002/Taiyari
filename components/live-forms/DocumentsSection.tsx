'use client';

import React, { useState } from 'react';
import { 
  FileText, 
  Download, 
  BookOpen, 
  Eye, 
  Sparkles, 
  HardDrive, 
  Calendar,
  Layers,
  ArrowRight
} from 'lucide-react';
import { LiveForm, LiveFormDocument } from '@/lib/types';
import { DocumentItem } from './DocumentItem';
import { DocumentPreviewModal } from './DocumentPreviewModal';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';

interface DocumentsSectionProps {
  form: LiveForm;
}

export const DocumentsSection: React.FC<DocumentsSectionProps> = ({ form }) => {
  const [previewDoc, setPreviewDoc] = useState<LiveFormDocument | null>(null);

  // 1. Normalize official documents list
  let docList: LiveFormDocument[] = [];

  if (Array.isArray(form.documents) && form.documents.length > 0) {
    docList = form.documents;
  } else if (form.notification_file || form.notification_url) {
    // Fallback: If no explicit documents array exists, include official notification PDF
    docList = [
      {
        id: `doc-notif-${form.id}`,
        title: `${form.title} Official Notification`,
        description: `Official detailed recruitment notification published by ${form.organization}.`,
        type: 'Official Notification',
        url: form.notification_file || form.notification_url || '#',
        download_url: form.notification_file || form.notification_url || '#',
        is_verified: form.is_verified ?? true,
      },
    ];
  }

  // 2. Check if TaiyariBook Complete Exam Guide exists
  const examGuide = form.exam_guide && form.exam_guide.is_published !== false ? form.exam_guide : null;

  // Gracefully hide entire container if neither official documents nor exam guide exist
  if (docList.length === 0 && !examGuide) {
    return null;
  }

  const handlePreviewGuide = () => {
    if (!examGuide) return;
    setPreviewDoc({
      id: `guide-${form.id}`,
      title: examGuide.title || `${form.title} Complete Exam Guide`,
      description: examGuide.description,
      type: 'TaiyariBook Complete Exam Guide',
      url: examGuide.file_url,
      download_url: examGuide.file_url,
      file_size: examGuide.file_size,
      updated_date: examGuide.updated_date,
      is_verified: true,
    });
  };

  return (
    <>
      <div className="space-y-6">
        
        {/* ============================================================== */}
        {/* GROUP 1: OFFICIAL DOCUMENTS & GAZETTES                         */}
        {/* ============================================================== */}
        {docList.length > 0 && (
          <div className="p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4 sm:space-y-5 min-w-0 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 min-w-0">
              <div className="flex items-center space-x-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 leading-tight truncate">
                    Official Documents & Downloads
                  </h2>
                  <p className="text-xs text-slate-500 line-clamp-1">
                    Verified official recruitment PDFs, detailed syllabus, and official commission gazettes.
                  </p>
                </div>
              </div>

              <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-slate-100 text-slate-700 shrink-0">
                {docList.length} {docList.length === 1 ? 'Official Document' : 'Official Documents'}
              </span>
            </div>

            {/* Official Documents Stack */}
            <div className="space-y-3 min-w-0">
              {docList.map((doc, idx) => (
                <DocumentItem
                  key={doc.id || `doc-${idx}`}
                  document={doc}
                  onPreview={(d) => setPreviewDoc(d)}
                />
              ))}
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* GROUP 2: TAIYARIBOOK RESOURCES (COMPLETE EXAM GUIDE)           */}
        {/* ============================================================== */}
        {examGuide && (
          <div className="p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-indigo-900 via-slate-900 to-brand-950 text-white shadow-lg border border-indigo-500/30 space-y-4 sm:space-y-5 relative min-w-0 overflow-hidden">
            
            {/* Background Accent Glow */}
            <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex flex-wrap items-center justify-between gap-3 relative z-10 min-w-0">
              <div className="flex items-center space-x-2 shrink-0">
                <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase bg-indigo-500/25 text-indigo-300 border border-indigo-400/30 flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  <span>TaiyariBook Resource</span>
                </span>
                {examGuide.version && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-slate-300">
                    {examGuide.version}
                  </span>
                )}
              </div>

              {(examGuide.file_size || examGuide.updated_date) && (
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-indigo-200/80 shrink-0">
                  {examGuide.file_size && (
                    <span className="flex items-center space-x-1">
                      <HardDrive className="w-3.5 h-3.5" />
                      <span>{examGuide.file_size}</span>
                    </span>
                  )}
                  {examGuide.file_size && examGuide.updated_date && <span>•</span>}
                  {examGuide.updated_date && (
                    <span className="flex items-center space-x-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Updated {formatIndianDate(examGuide.updated_date)}</span>
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2 relative z-10 max-w-3xl min-w-0">
              <div className="flex items-center space-x-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <h3 className="text-lg sm:text-xl font-black text-white tracking-tight leading-snug break-words">
                  {examGuide.title || `${form.title} — Complete Exam Guide`}
                </h3>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed pl-0 sm:pl-11 break-words">
                {examGuide.description || 
                  'All-in-one preparation dossier covering vacancy breakdown, qualification standards, syllabus, CBT pattern, previous cutoff benchmarks, and step-by-step strategy.'
                }
              </p>
            </div>

            {/* Action Bar */}
            <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-t border-white/10 relative z-10 min-w-0">
              <div className="text-[11px] text-indigo-200/80 flex flex-wrap items-center gap-1.5 min-w-0">
                <Layers className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <span className="break-words">Eligibility • Vacancies • Exam Pattern • Syllabus • Cutoff Trends • Preparation Roadmap</span>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto shrink-0">
                <button
                  type="button"
                  onClick={handlePreviewGuide}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 flex items-center justify-center space-x-1.5 transition-all text-center"
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span>View Guide</span>
                </button>

                <a
                  href={examGuide.file_url}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-600/30 flex items-center justify-center space-x-1.5 transition-all text-center"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Download Guide PDF</span>
                </a>
              </div>
            </div>

          </div>
        )}

      </div>

      {/* Document Preview Modal */}
      {previewDoc && (
        <DocumentPreviewModal
          document={previewDoc}
          formSlug={form.slug}
          isOpen={Boolean(previewDoc)}
          onClose={() => setPreviewDoc(null)}
        />
      )}
    </>
  );
};

export default DocumentsSection;
