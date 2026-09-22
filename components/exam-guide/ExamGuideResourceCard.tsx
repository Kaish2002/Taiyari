'use client';

import React from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Download,
  Eye,
  ShieldCheck,
  Calendar,
  HardDrive,
  FileText,
  Sparkles,
} from 'lucide-react';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';

export interface ExamGuideResourceCardProps {
  examSlug: string;
  examName: string;
  title?: string;
  description?: string;
  version?: string;
  pageCount?: number | null;
  pdfSize?: number | string | null;
  updatedDate?: string | null;
  downloadUrl?: string | null;
  guideSlug?: string | null;
  className?: string;
}

export const ExamGuideResourceCard: React.FC<ExamGuideResourceCardProps> = ({
  examSlug,
  examName,
  title,
  description,
  version = 'v1.0',
  pageCount,
  pdfSize,
  updatedDate,
  downloadUrl,
  guideSlug,
  className = '',
}) => {
  const guideHref = `/exam-guides/${guideSlug || examSlug}`;
  const effectiveDownloadUrl = downloadUrl || `/api/exam-guides/${guideSlug || examSlug}/download`;

  const formatFileSize = (size?: number | string | null) => {
    if (!size) return null;
    if (typeof size === 'string') return size;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formattedSize = formatFileSize(pdfSize);

  return (
    <div
      className={`p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-brand-50/40 via-white to-slate-50 border border-brand-200/80 hover:border-brand-300 hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 group ${className}`}
    >
      {/* Icon & Content Details */}
      <div className="flex items-start space-x-3.5 min-w-0 flex-1">
        <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs group-hover:scale-105 transition-transform">
          <BookOpen className="w-5 h-5" />
        </div>

        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-brand-100 text-brand-800 tracking-wider">
              TaiyariBook Resource
            </span>

            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/70">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              <span>Official Intelligence</span>
            </span>

            {version && (
              <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-slate-100 text-slate-700">
                {version}
              </span>
            )}
          </div>

          <h3 className="text-base font-extrabold text-slate-900 leading-snug group-hover:text-brand-900 transition-colors">
            {title || `${examName} Complete Exam Guide`}
          </h3>

          <p className="text-xs text-slate-600 leading-relaxed max-w-2xl line-clamp-2">
            {description ||
              'Eligibility • Vacancies • Exam Pattern • Syllabus • PYQ Analysis • Topic Trends • Cutoff Trends • Preparation Roadmap'}
          </p>

          {/* Metadata Badges */}
          <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-500 font-medium">
            {pageCount && (
              <span className="flex items-center space-x-1">
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                <span>{pageCount} Pages</span>
              </span>
            )}

            {formattedSize && (
              <>
                {pageCount && <span>•</span>}
                <span className="flex items-center space-x-1">
                  <HardDrive className="w-3.5 h-3.5 text-slate-400" />
                  <span>{formattedSize}</span>
                </span>
              </>
            )}

            {updatedDate && (
              <>
                {(pageCount || formattedSize) && <span>•</span>}
                <span className="flex items-center space-x-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>Updated {formatIndianDate(updatedDate)}</span>
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Actions: View Guide & Download PDF */}
      <div className="flex items-center space-x-2 shrink-0 self-stretch sm:self-center w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-200">
        <Link
          href={guideHref}
          className="flex-1 sm:flex-initial inline-flex items-center justify-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 transition-colors shadow-2xs"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>View Guide</span>
        </Link>

        <a
          href={effectiveDownloadUrl}
          download
          target="_blank"
          className="flex-1 sm:flex-initial inline-flex items-center justify-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-brand-700 hover:bg-brand-800 transition-colors shadow-sm hover:shadow"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download PDF</span>
        </a>
      </div>
    </div>
  );
};
