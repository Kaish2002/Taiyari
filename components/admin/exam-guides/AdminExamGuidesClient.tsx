'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Plus,
  Search,
  RefreshCw,
  FileText,
  Eye,
  Edit3,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Archive,
  Copy,
  Download,
  Clock,
  HardDrive,
  Calendar,
  XCircle,
  ExternalLink,
} from 'lucide-react';
import { ExamGuideRecord, GuideStatus } from '@/lib/exam-guides/types';

export function AdminExamGuidesClient() {
  const [guides, setGuides] = useState<ExamGuideRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | GuideStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionInProgressId, setActionInProgressId] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    isDestructive?: boolean;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: '',
    onConfirm: () => {},
  });

  const fetchGuides = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (activeTab !== 'all') params.set('status', activeTab);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const res = await fetch(`/api/admin/exam-guides?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to load guides');
      }

      setGuides(data.guides || []);
    } catch (err: any) {
      console.error('[AdminExamGuidesClient] Error loading guides:', err);
      setError(err.message || 'Error connecting to server.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, searchQuery]);

  useEffect(() => {
    fetchGuides();
  }, [fetchGuides]);

  const handleGeneratePdf = async (id: string) => {
    try {
      setActionInProgressId(id);
      const res = await fetch(`/api/admin/exam-guides/${id}/generate`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate PDF');
      await fetchGuides();
    } catch (err: any) {
      alert(`Generation failed: ${err.message}`);
    } finally {
      setActionInProgressId(null);
    }
  };

  const handlePublish = async (id: string) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Publish Exam Guide',
      message: 'Are you sure you want to make this guide publicly accessible? This will set it as the active version for this exam.',
      confirmLabel: 'Publish Now',
      isDestructive: false,
      onConfirm: async () => {
        try {
          setActionInProgressId(id);
          const res = await fetch(`/api/admin/exam-guides/${id}/publish`, {
            method: 'POST',
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to publish');
          await fetchGuides();
        } catch (err: any) {
          alert(`Publishing failed: ${err.message}`);
        } finally {
          setActionInProgressId(null);
        }
      },
    });
  };

  const handleUnpublish = async (id: string) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Unpublish Exam Guide',
      message: 'This guide will no longer be visible on the public website. Are you sure?',
      confirmLabel: 'Unpublish',
      isDestructive: true,
      onConfirm: async () => {
        try {
          setActionInProgressId(id);
          const res = await fetch(`/api/admin/exam-guides/${id}/unpublish`, {
            method: 'POST',
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to unpublish');
          await fetchGuides();
        } catch (err: any) {
          alert(`Unpublishing failed: ${err.message}`);
        } finally {
          setActionInProgressId(null);
        }
      },
    });
  };

  const handleDuplicate = async (id: string) => {
    try {
      setActionInProgressId(id);
      const res = await fetch(`/api/admin/exam-guides/${id}/duplicate`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to duplicate');
      await fetchGuides();
    } catch (err: any) {
      alert(`Duplication failed: ${err.message}`);
    } finally {
      setActionInProgressId(null);
    }
  };

  const handleArchive = async (id: string) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Archive Exam Guide',
      message: 'This guide will be archived and hidden from student search surfaces. Proceed?',
      confirmLabel: 'Archive Guide',
      isDestructive: true,
      onConfirm: async () => {
        try {
          setActionInProgressId(id);
          const res = await fetch(`/api/admin/exam-guides/${id}`, {
            method: 'DELETE',
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to archive');
          await fetchGuides();
        } catch (err: any) {
          alert(`Archiving failed: ${err.message}`);
        } finally {
          setActionInProgressId(null);
        }
      },
    });
  };

  const getStatusBadge = (status: GuideStatus) => {
    switch (status) {
      case 'published':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Published
          </span>
        );
      case 'generated':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            Generated
          </span>
        );
      case 'review':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
            <Eye className="w-3.5 h-3.5 text-purple-600" />
            Under Review
          </span>
        );
      case 'archived':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-300">
            <Archive className="w-3.5 h-3.5 text-slate-500" />
            Archived
          </span>
        );
      case 'draft':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            Draft
          </span>
        );
    }
  };

  const formatBytes = (bytes?: number | null) => {
    if (!bytes) return null;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-200 text-brand-700 flex items-center justify-center shadow-xs">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Exam Intelligence Guides
              </h1>
              <p className="text-sm text-slate-600">
                Create, analyse, publish and manage complete exam intelligence guides.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchGuides}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-xs"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <Link
            href="/admin/exam-guides/new"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold text-white bg-brand-700 hover:bg-brand-800 rounded-xl transition-all shadow-sm hover:shadow"
          >
            <Plus className="w-4 h-4" />
            <span>+ Create Guide</span>
          </Link>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 sm:pb-0 scrollbar-none border-b sm:border-b-0 border-slate-200">
          {(['all', 'draft', 'generated', 'published', 'archived'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap capitalize ${
                activeTab === tab
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {tab === 'all' ? 'All Guides' : tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by title or exam..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition-all shadow-xs"
          />
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Guides List / Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 bg-slate-50 border border-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : guides.length === 0 ? (
        <div className="text-center py-16 px-4 bg-white border border-dashed border-slate-200 rounded-2xl">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Exam Guides Found</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1 mb-6">
            Get started by creating your first complete exam intelligence report.
          </p>
          <Link
            href="/admin/exam-guides/new"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold text-white bg-brand-700 hover:bg-brand-800 rounded-xl transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Guide</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {guides.map((guide) => {
            const isProcessing = actionInProgressId === guide.id;

            return (
              <div
                key={guide.id}
                className="bg-white border border-slate-200/90 rounded-2xl p-5 hover:border-slate-300 hover:shadow-md transition-all flex flex-col justify-between group"
              >
                <div>
                  {/* Top Bar: Exam Slug & Status */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-0.5 rounded-md text-[11px] font-extrabold uppercase bg-brand-50 text-brand-700 border border-brand-100 tracking-wider">
                      {guide.exam_slug.toUpperCase()}
                    </span>

                    <div className="flex items-center gap-2">
                      {getStatusBadge(guide.status)}
                    </div>
                  </div>

                  {/* Title & Subtitle */}
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-brand-900 transition-colors line-clamp-1">
                    {guide.title}
                  </h3>
                  {guide.subtitle && (
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                      {guide.subtitle}
                    </p>
                  )}

                  {guide.description && (
                    <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                      {guide.description}
                    </p>
                  )}

                  {/* Metadata Chips */}
                  <div className="flex flex-wrap items-center gap-2.5 mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500 font-medium">
                    <span className="flex items-center gap-1">
                      <span className="font-bold text-slate-700">{guide.version}</span>
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      <span>{new Date(guide.updated_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                    </span>
                    {guide.page_count && (
                      <>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <FileText className="w-3 h-3 text-slate-400" />
                          <span>{guide.page_count} Pages</span>
                        </span>
                      </>
                    )}
                    {guide.pdf_size && (
                      <>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <HardDrive className="w-3 h-3 text-slate-400" />
                          <span>{formatBytes(guide.pdf_size)}</span>
                        </span>
                      </>
                    )}
                  </div>

                  {/* Data Source Mode Badge */}
                  <div className="mt-2.5">
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600">
                      {guide.data_source_mode === 'demo_sample'
                        ? '⚡ Phase 1 Demo Analytics'
                        : '✓ Live Connected Data'}
                    </span>
                  </div>
                </div>

                {/* Actions Bar */}
                <div className="mt-5 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <Link
                      href={`/admin/exam-guides/${guide.id}`}
                      className="p-1.5 text-slate-600 hover:text-brand-700 hover:bg-slate-100 rounded-lg transition-colors"
                      title="Edit Guide"
                    >
                      <Edit3 className="w-4 h-4" />
                    </Link>

                    <Link
                      href={`/admin/exam-guides/${guide.id}/preview`}
                      className="p-1.5 text-slate-600 hover:text-brand-700 hover:bg-slate-100 rounded-lg transition-colors"
                      title="Preview Guide"
                    >
                      <Eye className="w-4 h-4" />
                    </Link>

                    {guide.status === 'published' && (
                      <Link
                        href={`/exam-guides/${guide.exam_slug}`}
                        target="_blank"
                        className="p-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                        title="View Public Page"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                    )}

                    <button
                      onClick={() => handleDuplicate(guide.id)}
                      disabled={isProcessing}
                      className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                      title="Duplicate as New Draft"
                    >
                      <Copy className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleArchive(guide.id)}
                      disabled={isProcessing}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Archive Guide"
                    >
                      <Archive className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* PDF Generation Button */}
                    <button
                      onClick={() => handleGeneratePdf(guide.id)}
                      disabled={isProcessing}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50"
                      title="Generate PDF publication"
                    >
                      <Sparkles className={`w-3 h-3 text-brand-600 ${isProcessing ? 'animate-spin' : ''}`} />
                      <span>{isProcessing ? 'Working...' : 'Generate PDF'}</span>
                    </button>

                    {/* Publish / Unpublish Toggle Button */}
                    {guide.status === 'published' ? (
                      <button
                        onClick={() => handleUnpublish(guide.id)}
                        disabled={isProcessing}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors disabled:opacity-50"
                      >
                        <XCircle className="w-3 h-3" />
                        <span>Unpublish</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handlePublish(guide.id)}
                        disabled={isProcessing}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors disabled:opacity-50 shadow-xs"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Publish</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmDialog.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900">{confirmDialog.title}</h3>
            <p className="text-sm text-slate-600 mt-2">{confirmDialog.message}</p>
            <div className="flex items-center justify-end gap-3 mt-6">
              <button
                onClick={() => setConfirmDialog({ ...confirmDialog, isOpen: false })}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setConfirmDialog({ ...confirmDialog, isOpen: false });
                  confirmDialog.onConfirm();
                }}
                className={`px-4 py-2 text-sm font-bold text-white rounded-xl transition-colors ${
                  confirmDialog.isDestructive ? 'bg-red-600 hover:bg-red-700' : 'bg-brand-700 hover:bg-brand-800'
                }`}
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
