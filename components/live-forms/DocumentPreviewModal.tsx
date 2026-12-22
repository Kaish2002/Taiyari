'use client';

import React, { useState, useEffect, useCallback } from 'react';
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
  RotateCcw,
  AlertCircle,
  ImageIcon,
  Globe,
  RefreshCw
} from 'lucide-react';
import { LiveFormDocument } from '@/lib/types';
import { getSafeUrl } from '@/lib/live-forms/liveFormSchema';
import { canShowInViewer } from '@/lib/live-forms/formFacts';

interface DocumentPreviewModalProps {
  document: LiveFormDocument | null;
  formSlug?: string;
  isOpen: boolean;
  onClose: () => void;
}

type DocFormat = 'pdf' | 'image' | 'external';

function detectClientFormat(doc: LiveFormDocument): DocFormat {
  if (!canShowInViewer(doc)) return 'external';

  if (doc.mime_type) {
    const mime = doc.mime_type.toLowerCase();
    if (mime === 'application/pdf') return 'pdf';
    if (mime.startsWith('image/')) return 'image';
  }

  const raw = (doc.storage_path || doc.url || '').split('?')[0].split('#')[0].toLowerCase();
  if (raw.endsWith('.pdf')) return 'pdf';
  if (
    raw.endsWith('.webp') ||
    raw.endsWith('.png') ||
    raw.endsWith('.jpg') ||
    raw.endsWith('.jpeg') ||
    raw.endsWith('.gif') ||
    raw.endsWith('.svg')
  ) {
    return 'image';
  }

  const checkUrl = doc.url || doc.download_url || '';
  if (checkUrl.includes('/storage/v1/object/')) {
    return 'pdf'; // Default storage objects to PDF
  }

  if (checkUrl.startsWith('http://') || checkUrl.startsWith('https://')) {
    return 'external';
  }

  return 'pdf';
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  document,
  formSlug,
  isOpen,
  onClose,
}) => {
  const [zoom, setZoom] = useState<number>(100);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [downloadUrl, setDownloadUrl] = useState<string>('');
  const [format, setFormat] = useState<DocFormat>('pdf');
  const [reloadKey, setReloadKey] = useState<number>(0);

  // Keyboard shortcut (Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Resolve or refresh document URLs
  const resolveDocument = useCallback(async (doc: LiveFormDocument) => {
    setLoading(true);
    setError(null);
    setZoom(100);

    const initialFormat = detectClientFormat(doc);
    setFormat(initialFormat);

    let initialPreview = getSafeUrl(doc.url || doc.download_url) || '';
    let initialDownload = getSafeUrl(doc.download_url || doc.url) || '';

    // Strip any accidental trailing concatenations in the URL (e.g. token=...://domain)
    const accidentalMatch = initialPreview.match(/^(https?:\/\/[^?]+(?:\?[^:]+)?):\/+(?:[a-zA-Z0-9.-]+.*)$/);
    if (accidentalMatch) {
      initialPreview = accidentalMatch[1];
    }

    setPreviewUrl(initialPreview);
    setDownloadUrl(initialDownload);

    // If we have a formSlug and doc ID, verify or refresh signed URL via server resolution endpoint
    if (formSlug && doc.id) {
      try {
        const res = await fetch(
          `/api/live-forms/documents/resolve?slug=${encodeURIComponent(formSlug)}&docId=${encodeURIComponent(doc.id)}`
        );
        if (res.ok) {
          const data = await res.json();
          if (data?.success && data.document) {
            const rd = data.document;
            if (rd.previewUrl) setPreviewUrl(getSafeUrl(rd.previewUrl) || '');
            if (rd.downloadUrl) setDownloadUrl(getSafeUrl(rd.downloadUrl) || '');
            if (canShowInViewer(doc) && (rd.format === 'pdf' || rd.format === 'image' || rd.format === 'external')) {
              setFormat(rd.format);
            }
          }
        }
      } catch (err) {
        console.warn('[DocumentPreviewModal] Resolution API fallback to local URL:', err);
      }
    }

    setLoading(false);
  }, [formSlug]);

  useEffect(() => {
    if (isOpen && document) {
      resolveDocument(document);
    } else {
      setPreviewUrl('');
      setDownloadUrl('');
      setError(null);
      setLoading(false);
    }
  }, [isOpen, document, resolveDocument, reloadKey]);

  if (!isOpen || !document) return null;

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 25, 200));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 25, 50));
  const handleRetry = () => {
    setReloadKey((prev) => prev + 1);
  };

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
              {format === 'image' ? (
                <ImageIcon className="w-4 h-4" />
              ) : format === 'external' ? (
                <Globe className="w-4 h-4" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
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
            {previewUrl && (
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
                title="Open document in new browser tab"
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
                title="Download official file"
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

        {/* Zoom & View Controls Bar (for PDF and Images) */}
        {format !== 'external' && (
          <div className="px-4 py-2 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-2 text-xs text-slate-700 shrink-0">
            <div className="flex items-center space-x-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {format === 'image' ? 'Document Image Viewer' : 'Document PDF Reader'}
              </span>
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
                onClick={handleRetry}
                className="p-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl transition-colors"
                title="Refresh Document"
              >
                <RefreshCw className="w-3.5 h-3.5" />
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
        )}

        {/* Main Content Area */}
        <div className="flex-1 bg-slate-200/80 overflow-auto flex items-center justify-center p-2 sm:p-4 relative">

          {/* Loading State */}
          {loading && (
            <div className="absolute inset-0 bg-white/90 backdrop-blur-xs flex flex-col items-center justify-center z-10 space-y-3">
              <RotateCcw className="w-7 h-7 text-brand-600 animate-spin" />
              <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                Loading official document...
              </p>
            </div>
          )}

          {/* Error State */}
          {error ? (
            <div className="max-w-md w-full p-8 rounded-3xl bg-white border border-rose-200 text-center space-y-4 shadow-xl">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">Document Display Notice</h4>
                <p className="text-xs text-slate-500 leading-relaxed">{error}</p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                {previewUrl && (
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open in New Tab</span>
                  </a>
                )}
                {downloadUrl && (
                  <a
                    href={downloadUrl}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </a>
                )}
                <button
                  onClick={handleRetry}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold"
                >
                  Retry
                </button>
              </div>
            </div>

          ) : format === 'external' ? (
            /* External Portal Card */
            <div className="max-w-lg w-full p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/90 text-center space-y-5 shadow-lg">
              <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto shadow-2xs">
                <Globe className="w-7 h-7" />
              </div>

              <div className="space-y-2">
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-brand-50 text-brand-700 border border-brand-200/60">
                  Official Recruitment Resource
                </div>
                <h4 className="text-lg font-bold text-slate-900 leading-snug">
                  {document.title}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed max-w-md mx-auto">
                  {document.description ||
                    'This recruitment resource is hosted directly on the government commission portal. You can view the live notice or application page directly on the official website.'}
                </p>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  href={previewUrl || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-brand-500/20 transition-all"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open Official Portal</span>
                </a>

                {downloadUrl && downloadUrl !== previewUrl && (
                  <a
                    href={downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download File</span>
                  </a>
                )}
              </div>
            </div>

          ) : format === 'image' ? (
            /* High-Res Image Document Viewer */
            <div 
              className="w-full h-full bg-white shadow-md rounded-2xl overflow-auto flex items-center justify-center p-4 transition-all duration-200"
              style={{ 
                maxWidth: zoom === 100 ? '100%' : `${zoom}%`,
                maxHeight: zoom === 100 ? '100%' : `${zoom}%`
              }}
            >
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt={document.title}
                  className="max-w-full max-h-full object-contain rounded-xl"
                  onError={() => setError('Unable to load document image preview. Please use Open in New Tab or Download.')}
                />
              ) : (
                <p className="text-xs text-slate-500">Image document preview is not available.</p>
              )}
            </div>

          ) : (
            /* PDF Frame Viewer with Native Browser Engine */
            previewUrl ? (
              <div
                className="w-full h-full bg-white shadow-md rounded-2xl overflow-hidden flex flex-col transition-all duration-200"
                style={{
                  maxWidth: zoom === 100 ? '100%' : `${zoom}%`,
                  maxHeight: zoom === 100 ? '100%' : `${zoom}%`
                }}
              >
                <iframe
                  key={`${previewUrl}-${reloadKey}`}
                  src={`${previewUrl}#toolbar=0&navpanes=0&scrollbar=1`}
                  className="w-full h-full border-0 rounded-2xl"
                  title={document.title}
                  onError={() => setError('PDF preview frame could not load. You can open it directly in a new tab or download the file.')}
                />
              </div>
            ) : (
              <div className="max-w-md w-full p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-4 shadow-sm">
                <FileText className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-500">Document URL is not directly previewable.</p>
              </div>
            )
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 bg-white border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
          <div className="flex items-center space-x-2">
            <span>Verified recruitment resource via TaiyariBook Cloud</span>
            {format === 'pdf' && (
              <span className="hidden sm:inline text-slate-400">• Browser Native PDF Viewer</span>
            )}
            {format === 'image' && (
              <span className="hidden sm:inline text-slate-400">• Official Scan / Image</span>
            )}
          </div>
          <span className="font-semibold text-slate-700">{document.type}</span>
        </div>
      </div>
    </div>
  );
};

export default DocumentPreviewModal;
