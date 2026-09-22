'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Sparkles,
  Download,
  CheckCircle2,
  Edit3,
  RefreshCw,
  Printer,
  Globe,
  FileText,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { ExamGuideRecord } from '@/lib/exam-guides/types';
import { buildExamGuidePdfHtml } from '@/lib/exam-guides/examGuidePdfBuilder';

interface Props {
  guideId: string;
}

export function PreviewExamGuideClient({ guideId }: Props) {
  const [guide, setGuide] = useState<ExamGuideRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'html_preview' | 'print_a4'>('print_a4');
  const [generating, setGenerating] = useState(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  const fetchGuide = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/admin/exam-guides/${guideId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch guide');
      setGuide(data.guide);
    } catch (err: any) {
      console.error('[PreviewExamGuideClient] Error:', err);
      setError(err.message || 'Could not load guide details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGuide();
  }, [guideId]);

  const handleGeneratePdf = async () => {
    try {
      setGenerating(true);
      setActionSuccessMsg(null);
      setError(null);

      const res = await fetch(`/api/admin/exam-guides/${guideId}/generate`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'PDF compilation failed');

      setActionSuccessMsg('PDF generated and published to storage successfully!');
      await fetchGuide();
    } catch (err: any) {
      setError(err.message || 'Generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handlePublish = async () => {
    try {
      setGenerating(true);
      setActionSuccessMsg(null);
      setError(null);

      const res = await fetch(`/api/admin/exam-guides/${guideId}/publish`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Publish failed');

      setActionSuccessMsg('Guide is now published and live on the public website!');
      await fetchGuide();
    } catch (err: any) {
      setError(err.message || 'Publishing failed.');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <RefreshCw className="w-8 h-8 animate-spin text-brand-600" />
          <p className="text-sm font-semibold">Loading Exam Guide Preview...</p>
        </div>
      </div>
    );
  }

  if (error && !guide) {
    return (
      <div className="max-w-xl mx-auto my-12 p-6 bg-red-50 border border-red-200 rounded-2xl text-center">
        <AlertCircle className="w-10 h-10 text-red-600 mx-auto mb-2" />
        <h2 className="text-lg font-bold text-red-900">Unable to load guide</h2>
        <p className="text-sm text-red-700 mt-1">{error}</p>
        <Link
          href="/admin/exam-guides"
          className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Guides List</span>
        </Link>
      </div>
    );
  }

  if (!guide) return null;

  const htmlContent = buildExamGuidePdfHtml(guide.guide_data);

  return (
    <div className="min-h-screen bg-slate-100/60 pb-16">
      {/* Top Toolbar */}
      <div className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-xs px-4 sm:px-8 py-3">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/admin/exam-guides"
              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
              title="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-900 line-clamp-1">
                  {guide.title}
                </h1>
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-brand-50 text-brand-700 border border-brand-200">
                  {guide.version}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                    guide.status === 'published'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {guide.status}
                </span>
              </div>
              <div className="text-xs text-slate-500">
                {guide.exam_slug.toUpperCase()} • {guide.guide_data.enabledSections.length} Sections Active
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* View Mode Toggle */}
            <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs font-bold">
              <button
                onClick={() => setViewMode('print_a4')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                  viewMode === 'print_a4'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>A4 Booklet</span>
              </button>
              <button
                onClick={() => setViewMode('html_preview')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                  viewMode === 'html_preview'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Responsive</span>
              </button>
            </div>

            {/* Edit Button */}
            <Link
              href={`/admin/exam-guides/${guide.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors shadow-xs"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </Link>

            {/* Public Link */}
            {guide.status === 'published' && (
              <Link
                href={`/exam-guides/${guide.exam_slug}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Public Page</span>
              </Link>
            )}

            {/* Download PDF button if pdf exists */}
            {guide.pdf_path && (
              <a
                href={`/api/exam-guides/${guide.exam_slug}/download`}
                target="_blank"
                download
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </a>
            )}

            {/* Generate PDF Button */}
            <button
              onClick={handleGeneratePdf}
              disabled={generating}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-xs disabled:opacity-50"
            >
              <Sparkles className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
              <span>{generating ? 'Compiling...' : 'Generate PDF'}</span>
            </button>

            {/* Publish Button */}
            {guide.status !== 'published' && (
              <button
                onClick={handlePublish}
                disabled={generating}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all shadow-xs disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Publish</span>
              </button>
            )}
          </div>
        </div>

        {actionSuccessMsg && (
          <div className="max-w-7xl mx-auto mt-2 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg py-1.5 px-3">
            ✓ {actionSuccessMsg}
          </div>
        )}
      </div>

      {/* Main Preview Container */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 mt-6">
        {viewMode === 'print_a4' ? (
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs text-slate-500 font-medium">
              <span className="flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-brand-600" />
                <span>Standard A4 Commercial Publication (210mm × 297mm)</span>
              </span>
              <span>All 22 Structured Modules With Clickable Links & QR Codes</span>
            </div>
            <iframe
              srcDoc={htmlContent}
              title="A4 Print Preview"
              className="w-full h-[900px] border-0"
            />
          </div>
        ) : (
          <div
            className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 sm:p-12 prose prose-slate max-w-none"
            dangerouslySetInnerHTML={{ __html: htmlContent }}
          />
        )}
      </div>
    </div>
  );
}
