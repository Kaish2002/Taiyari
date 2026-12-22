'use client';

import React from 'react';
import { 
  FileText, 
  Download, 
  Eye, 
  ShieldCheck, 
  Calendar, 
  HardDrive 
} from 'lucide-react';
import { LiveFormDocument } from '@/lib/types';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';
import { getSafeUrl } from '@/lib/live-forms/liveFormSchema';
import { canShowInViewer } from '@/lib/live-forms/formFacts';

interface DocumentItemProps {
  document: LiveFormDocument;
  onPreview?: (document: LiveFormDocument) => void;
}

export const DocumentItem: React.FC<DocumentItemProps> = ({ document, onPreview }) => {
  const isImage = document.mime_type?.startsWith('image/') ||
                  /\.(webp|png|jpe?g|gif|svg)(\?|$)/i.test(document.storage_path || document.url || '');
  const isPdf = !isImage && (
    document.type?.toLowerCase().includes('pdf') ||
    document.mime_type === 'application/pdf' ||
    /\.pdf(\?|$)/i.test(document.storage_path || document.url || '') ||
    Boolean(document.storage_path)
  );

  // A file on another website opens in a new tab through the link itself.
  const inViewer = canShowInViewer(document);
  const handleView = (e: React.MouseEvent) => {
    if (onPreview && inViewer) {
      e.preventDefault();
      onPreview(document);
    }
  };

  const safeDocUrl = getSafeUrl(document.url || document.download_url);
  const safeDownloadUrl = getSafeUrl(document.download_url || document.url);

  return (
    <div className="p-3.5 sm:p-5 rounded-2xl bg-slate-50/80 hover:bg-slate-50 border border-slate-200/90 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 group min-w-0 overflow-hidden">
      
      {/* Document Icon & Details */}
      <div className="flex items-start space-x-3 sm:space-x-3.5 min-w-0 flex-1">
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-brand-50 border border-brand-200/60 text-brand-600 flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 group-hover:bg-brand-100 transition-all">
          <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>

        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-slate-200/80 text-slate-700 tracking-wider shrink-0">
              {document.type || (isPdf ? 'PDF Document' : 'Official Notice')}
            </span>

            {document.is_verified && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60 shrink-0">
                <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                <span>Verified</span>
              </span>
            )}
          </div>

          <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug group-hover:text-brand-900 transition-colors break-words">
            {document.title}
          </h3>

          {document.description && (
            <p className="text-xs text-slate-600 leading-relaxed max-w-2xl line-clamp-2 break-words">
              {document.description}
            </p>
          )}

          {/* Metadata badges: File size, Updated Date */}
          {(document.file_size || document.updated_date) && (
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 pt-0.5 text-[11px] text-slate-400 font-medium">
              {document.file_size && (
                <span className="flex items-center space-x-1 shrink-0">
                  <HardDrive className="w-3 h-3 text-slate-400 shrink-0" />
                  <span>{document.file_size}</span>
                </span>
              )}
              {document.file_size && document.updated_date && <span>•</span>}
              {document.updated_date && (
                <span className="flex items-center space-x-1 shrink-0">
                  <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                  <span>Updated {formatIndianDate(document.updated_date)}</span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons: View & Download */}
      <div className="flex items-center space-x-2 shrink-0 self-stretch sm:self-center w-full sm:w-auto pt-2.5 sm:pt-0 border-t sm:border-t-0 border-slate-200/60 min-w-0">
        {safeDocUrl ? (
          <a
            href={safeDocUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleView}
            className="flex-1 sm:flex-initial min-h-[40px] px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center space-x-1.5 transition-all shadow-2xs text-center"
            title={inViewer ? 'View document' : 'Opens the official file in a new tab'}
          >
            <Eye className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>View</span>
          </a>
        ) : onPreview ? (
          <button
            type="button"
            onClick={handleView}
            className="flex-1 sm:flex-initial min-h-[40px] px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center space-x-1.5 transition-all shadow-2xs text-center"
            title="View document"
          >
            <Eye className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>View</span>
          </button>
        ) : null}

        {safeDownloadUrl && (
          <a
            href={safeDownloadUrl}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 sm:flex-initial min-h-[40px] px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs flex items-center justify-center space-x-1.5 transition-all shadow-md shadow-brand-500/15 shrink-0 text-center"
            title="Download document file"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Download</span>
          </a>
        )}
      </div>

    </div>
  );
};

export default DocumentItem;
