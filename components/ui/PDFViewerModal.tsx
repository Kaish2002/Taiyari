'use client';

import React, { useState, useEffect } from 'react';
import { 
  X, 
  Download, 
  ExternalLink, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  Minimize2, 
  ChevronLeft, 
  ChevronRight, 
  FileText, 
  ShieldCheck, 
  CheckCircle2,
  Search,
  RotateCcw
} from 'lucide-react';
import { PYQPaper } from '@/lib/types';

interface PDFViewerModalProps {
  paper: PYQPaper | null;
  isOpen: boolean;
  onClose: () => void;
}

export const PDFViewerModal: React.FC<PDFViewerModalProps> = ({ paper, isOpen, onClose }) => {
  const [zoom, setZoom] = useState<number>(100);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages] = useState<number>(paper?.question_count ? Math.ceil(paper.question_count / 10) + 2 : 12);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showSearch, setShowSearch] = useState<boolean>(false);
  const [resolvedPdfUrl, setResolvedPdfUrl] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState<boolean>(true);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Reset state when opening a new paper and resolve signed URL
  useEffect(() => {
    if (isOpen && paper) {
      setZoom(100);
      setCurrentPage(1);
      setShowSearch(false);
      setSearchTerm('');
      
      let isMounted = true;
      const resolveUrl = async () => {
        setLoadingPdf(true);
        setDownloadUrl(null);
        try {
          // The server signs reading links; storage itself is closed to students
          if (paper.id) {
            try {
              const file = `/api/pyq/download/${encodeURIComponent(paper.id)}`;
              const res = await fetch(`${file}?format=json&view=1`);
              if (res.ok) {
                const apiData = await res.json();
                if (apiData.downloadUrl && isMounted) {
                  setResolvedPdfUrl(apiData.downloadUrl);
                  // Saving goes through the server too, which counts it and honours the paper's switch
                  setDownloadUrl(apiData.allowDownload ? file : null);
                  return;
                }
              }
            } catch {
              // Ignore and proceed to fallback
            }
          }
          if (paper.pdf_url && paper.pdf_url.startsWith('http')) {
            if (isMounted) {
              setResolvedPdfUrl(paper.pdf_url);
              setDownloadUrl(paper.pdf_url);
            }
            return;
          }
          if (isMounted) setResolvedPdfUrl(null);
        } catch (err) {
          console.error('Error resolving signed PDF URL:', err);
          if (isMounted) setResolvedPdfUrl(null);
        } finally {
          if (isMounted) setLoadingPdf(false);
        }
      };

      resolveUrl();
      return () => {
        isMounted = false;
      };
    } else {
      setResolvedPdfUrl(null);
    }
  }, [isOpen, paper]);

  if (!isOpen || !paper) return null;

  const pdfSrc = resolvedPdfUrl;

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev + 25, 200));
  };

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(prev - 25, 50));
  };

  const handlePrevPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages));
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 md:p-6 animate-in fade-in duration-200">
      
      {/* Modal Container */}
      <div 
        className={`bg-white rounded-2xl shadow-2xl flex flex-col transition-all duration-200 overflow-hidden border border-slate-200 ${
          isFullscreen 
            ? 'w-full h-full fixed inset-0 rounded-none z-50' 
            : 'w-full max-w-5xl h-[90vh] max-h-[900px]'
        }`}
      >
        
        {/* 1. TOP HEADER & DOCUMENT METADATA */}
        <div className="px-4 py-3 sm:px-6 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center space-x-3 min-w-0 pr-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white truncate max-w-md sm:max-w-xl">
                  {paper.title}
                </h3>
                {paper.is_verified && (
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    <ShieldCheck className="w-3 h-3" /> Verified Official
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {paper.year} • {paper.subject || 'All Subjects'} • {paper.shift || 'Official Shift'} • {paper.language || 'English & Hindi'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 shrink-0">
            {pdfSrc && (
              <>
                <a
                  href={pdfSrc}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                  title="Open in new window"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span className="hidden sm:inline">New Tab</span>
                </a>

                {downloadUrl && (
                  <a
                    href={downloadUrl}
                    download={paper.slug ? `${paper.slug}.pdf` : 'question-paper.pdf'}
                    className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm"
                    title="Download PDF"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </a>
                )}
              </>
            )}

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors ml-1"
              title="Close viewer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 2. VIEWER TOOLBAR (Page nav, Zoom, Search, Fullscreen) */}
        <div className="px-4 py-2 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 shrink-0">
          
          {/* Page Navigation */}
          <div className="flex items-center space-x-1.5">
            <button
              onClick={handlePrevPage}
              disabled={currentPage <= 1}
              className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            
            <div className="flex items-center space-x-1 px-2 font-medium">
              <span>Page</span>
              <span className="font-bold text-slate-900">{currentPage}</span>
              <span>of</span>
              <span className="font-bold text-slate-900">{totalPages}</span>
            </div>

            <button
              onClick={handleNextPage}
              disabled={currentPage >= totalPages}
              className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Zoom & View Controls */}
          <div className="flex items-center space-x-2">
            <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5 shadow-2xs">
              <button
                onClick={handleZoomOut}
                disabled={zoom <= 50}
                className="p-1 text-slate-600 hover:text-slate-900 disabled:opacity-40 rounded transition-colors"
                title="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              
              <span className="px-2 font-mono font-bold text-[11px] min-w-[45px] text-center">
                {zoom}%
              </span>

              <button
                onClick={handleZoomIn}
                disabled={zoom >= 200}
                className="p-1 text-slate-600 hover:text-slate-900 disabled:opacity-40 rounded transition-colors"
                title="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={() => setZoom(100)}
              className="p-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg transition-colors"
              title="Reset Zoom"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => setShowSearch(!showSearch)}
              className={`p-1.5 rounded-lg border transition-colors ${
                showSearch ? 'bg-brand-50 border-brand-300 text-brand-600' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
              title="Search in PDF"
            >
              <Search className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg transition-colors"
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>

        </div>

        {/* 3. OPTIONAL IN-DOC SEARCH BAR */}
        {showSearch && (
          <div className="px-4 py-2 bg-indigo-50/70 border-b border-indigo-100 flex items-center justify-between gap-3 text-xs animate-in fade-in duration-150">
            <div className="flex items-center space-x-2 flex-1 max-w-md">
              <Search className="w-4 h-4 text-indigo-500 shrink-0" />
              <input 
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Find keyword in question paper..."
                className="w-full bg-white border border-indigo-200 rounded-lg px-2.5 py-1 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-500"
                autoFocus
              />
            </div>
            <span className="text-[11px] text-indigo-700 font-medium hidden sm:inline">
              {searchTerm ? `Searching for "${searchTerm}"...` : 'Type keywords (e.g. "Physics", "Q.24", "Formula")'}
            </span>
          </div>
        )}

        {/* 4. MAIN EMBEDDED PDF VIEWER CANVAS */}
        <div className="flex-1 bg-slate-200/80 overflow-auto flex items-center justify-center p-2 sm:p-4">
          {loadingPdf ? (
            <div className="text-center space-y-3 py-12">
              <RotateCcw className="w-8 h-8 text-brand-600 animate-spin mx-auto" />
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Loading Official Document...</p>
            </div>
          ) : pdfSrc ? (
            <div 
              className="w-full h-full bg-white shadow-md rounded-xl overflow-hidden flex flex-col transition-all duration-200"
              style={{ 
                maxWidth: zoom === 100 ? '100%' : `${zoom}%`,
                maxHeight: zoom === 100 ? '100%' : `${zoom}%`
              }}
            >
              <iframe
                src={`${pdfSrc}#toolbar=0&navpanes=0&scrollbar=1&page=${currentPage}`}
                className="w-full h-full border-0 rounded-xl"
                title={paper.title}
              />
            </div>
          ) : (
            <div className="max-w-md w-full p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-4 shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-base font-bold text-slate-900">Document Processing</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  The verified official PDF for this paper is currently being digitized and formatted. You can still practice individual questions online.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 5. FOOTER STATUS BAR */}
        <div className="px-4 py-2 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 shrink-0">
          <div className="flex items-center space-x-3">
            <span>Source: <strong className="text-slate-800">{paper.source || 'Editorial & Official Research'}</strong></span>
            <span>•</span>
            <span>Language: <strong className="text-slate-800">{paper.language || 'English & Hindi'}</strong></span>
            {paper.has_answer_key && (
              <>
                <span>•</span>
                <span className="text-emerald-600 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Answer Key Included
                </span>
              </>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <span>{paper.file_size_bytes ? `${(paper.file_size_bytes / (1024 * 1024)).toFixed(1)} MB` : '2.4 MB'}</span>
            <span>•</span>
            <span>{typeof paper.download_count === 'number' ? `${paper.download_count.toLocaleString()} Downloads` : '0 Downloads'}</span>
          </div>
        </div>

      </div>
    </div>
  );
};

export default PDFViewerModal;
