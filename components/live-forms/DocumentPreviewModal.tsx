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
  FileText, 
  ShieldCheck, 
  RotateCcw
} from 'lucide-react';
import { LiveFormDocument } from '@/lib/types';

interface DocumentPreviewModalProps {
  document: LiveFormDocument | null;
  isOpen: boolean;
  onClose: () => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({ document, isOpen, onClose }) => {
  const [zoom, setZoom] = useState<number>(100);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setZoom(100);
    }
  }, [isOpen, document]);

  if (!isOpen || !document) return null;

  const docUrl = document.url || document.download_url || '';
  const downloadUrl = document.download_url || document.url || '';

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 25, 200));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 25, 50));

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 md:p-6 animate-in fade-in duration-200">
      <div 
        className={`bg-white rounded-3xl shadow-2xl flex flex-col transition-all duration-200 overflow-hidden border border-slate-200 ${
          isFullscreen 
            ? 'w-full h-full fixed inset-0 rounded-none z-50' 
            : 'w-full max-w-5xl h-[88vh] max-h-[850px]'
        }`}
      >
        {/* Header */}
        <div className="px-4 py-3 sm:px-6 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center space-x-3 min-w-0 pr-2">
            <div className="w-8 h-8 rounded-xl bg-brand-500/20 text-brand-400 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white truncate max-w-md sm:max-w-xl">
                  {document.title}
                </h3>
                {document.is_verified && (
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    <ShieldCheck className="w-3 h-3" /> Official
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {document.type} {document.file_size ? `• ${document.file_size}` : ''} {document.updated_date ? `• Updated ${document.updated_date}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 shrink-0">
            {docUrl && (
              <a
                href={docUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
                title="Open in new tab"
              >
                <ExternalLink className="w-4 h-4" />
                <span className="hidden sm:inline">New Tab</span>
              </a>
            )}

            {downloadUrl && (
              <a
                href={downloadUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm"
                title="Download Document"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </a>
            )}

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors ml-1"
              title="Close viewer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Zoom & View Controls */}
        <div className="px-4 py-2 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-2 text-xs text-slate-700 shrink-0">
          <div className="flex items-center space-x-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Document Reader</span>
          </div>

          <div className="flex items-center space-x-2">
            <div className="flex items-center bg-white border border-slate-200 rounded-xl p-0.5 shadow-2xs">
              <button
                onClick={handleZoomOut}
                disabled={zoom <= 50}
                className="p-1 text-slate-600 hover:text-slate-900 disabled:opacity-40 rounded-lg transition-colors"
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
                className="p-1 text-slate-600 hover:text-slate-900 disabled:opacity-40 rounded-lg transition-colors"
                title="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={() => setZoom(100)}
              className="p-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl transition-colors"
              title="Reset Zoom"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl transition-colors"
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Embedded Document Frame */}
        <div className="flex-1 bg-slate-200/80 overflow-auto flex items-center justify-center p-2 sm:p-4">
          {docUrl ? (
            <div 
              className="w-full h-full bg-white shadow-md rounded-2xl overflow-hidden flex flex-col transition-all duration-200"
              style={{ 
                maxWidth: zoom === 100 ? '100%' : `${zoom}%`,
                maxHeight: zoom === 100 ? '100%' : `${zoom}%`
              }}
            >
              <iframe
                src={`${docUrl}#toolbar=0&navpanes=0&scrollbar=1`}
                className="w-full h-full border-0 rounded-2xl"
                title={document.title}
              />
            </div>
          ) : (
            <div className="max-w-md w-full p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-4 shadow-sm">
              <FileText className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-xs text-slate-500">Document URL is not directly previewable.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 bg-white border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
          <span>Verified recruitment resource via TaiyariBook Cloud</span>
          <span>{document.type}</span>
        </div>
      </div>
    </div>
  );
};
