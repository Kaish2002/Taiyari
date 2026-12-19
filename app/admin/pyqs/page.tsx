'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  FileText, 
  Upload, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  ArrowRight, 
  Plus, 
  RotateCcw,
  Search,
  ChevronRight,
  Eye,
  FileCheck,
  FileCode,
  Layers,
  Trash2,
  ExternalLink
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { Exam } from '@/lib/types';
import { PYQProcessingJob } from '@/lib/pyq/types';
import { StructuredImportModal } from '@/components/admin/pyq/StructuredImportModal';
import { formatPyqTimestamp } from '@/lib/pyq/dateUtils';
import { launchedExamsOnly } from '@/lib/exams/launchedExams';

async function safeParseApiResponse(res: Response): Promise<any> {
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      return await res.json();
    } catch {
      // JSON parse error fallback
    }
  }
  const text = await res.text().catch(() => '');
  return {
    error: text || `Server returned HTTP ${res.status}: ${res.statusText}`,
    success: false,
  };
}

export default function AdminPyqJobsPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<PYQProcessingJob[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [showRemovedSessions, setShowRemovedSessions] = useState(false);

  // Upload Modal State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isStructuredModalOpen, setIsStructuredModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [year, setYear] = useState(2024);
  const [tier, setTier] = useState('Tier 1');
  const [shift, setShift] = useState('Shift 1');
  const [examDate, setExamDate] = useState('9 September 2024');
  const [isUploading, setIsUploading] = useState(false);

  // Single Job Removal State
  const [selectedJobToRemove, setSelectedJobToRemove] = useState<PYQProcessingJob | null>(null);
  const [isRemovingSource, setIsRemovingSource] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [eRes, jRes] = await Promise.all([
        supabase
          .from('exams')
          .select('*')
          .order('name', { ascending: true }),
        supabase
          .from('pyq_processing_jobs')
          .select('id, exam_id, year, tier, shift, exam_date, pdf_filename, pdf_storage_path, status, created_at, updated_at, validation_report, error_message, structured_questions, is_source_removed, source_removed_at, pyq_paper_id')
          .order('created_at', { ascending: false }),
      ]);

      if (eRes.data) {
        setExams(launchedExamsOnly(eRes.data as Exam[]));
        if (eRes.data.length > 0) setSelectedExamId(eRes.data[0].id);
      }

      if (jRes.data) {
        setJobs(jRes.data as PYQProcessingJob[]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !selectedExamId) {
      alert('Please select a PDF file and exam target.');
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('exam_id', selectedExamId);
      formData.append('year', year.toString());
      formData.append('tier', tier);
      formData.append('shift', shift);
      formData.append('exam_date', examDate);

      const res = await fetch('/api/admin/pyq/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await safeParseApiResponse(res);
      if (!res.ok) throw new Error(data?.error || `Upload failed (HTTP ${res.status})`);

      setIsUploadModalOpen(false);
      setSelectedFile(null);

      // Trigger automatic AI extraction step immediately
      await fetch('/api/admin/pyq/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: data.jobId }),
      });

      // Redirect to Admin Review page
      router.push(`/admin/pyqs/process/${data.jobId}`);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleConfirmRemoveSource = async () => {
    if (!selectedJobToRemove) return;

    setIsRemovingSource(true);
    try {
      const res = await fetch('/api/admin/pyq/remove-source', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: selectedJobToRemove.id }),
      });

      const data = await safeParseApiResponse(res);
      if (!res.ok) throw new Error(data?.error || `Failed to remove source (HTTP ${res.status})`);

      alert(data.message || 'Source document successfully removed.');
      setSelectedJobToRemove(null);
      await loadData();
    } catch (err: any) {
      alert(`Removal Error: ${err.message}`);
    } finally {
      setIsRemovingSource(false);
    }
  };

  const statusBadges: Record<string, string> = {
    uploaded: 'bg-slate-100 text-slate-700 border-slate-300',
    extracting: 'bg-blue-50 text-blue-700 border-blue-200 animate-pulse',
    structured: 'bg-purple-50 text-purple-700 border-purple-200',
    validating: 'bg-amber-50 text-amber-700 border-amber-200',
    in_review: 'bg-amber-100 text-amber-900 border-amber-300',
    published: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    failed: 'bg-rose-50 text-rose-700 border-rose-200',
  };

  return (
    <div className="space-y-6 pb-20">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-[11px] font-extrabold uppercase tracking-wider mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Taiyari AI Extraction Engine</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            PYQ Document Ingestion & AI Processing Studio
          </h1>
          <p className="text-xs text-slate-500">
            Upload official PDF question papers, extract & structure questions via AI, validate math expressions, and review before publishing.
          </p>
        </div>

        <div className="flex items-center space-x-2.5 shrink-0 flex-wrap gap-y-2">
          <Link
            href="/admin/pyqs/manage"
            className="px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm flex items-center space-x-2 transition-all"
          >
            <Layers className="w-4 h-4 text-brand-400" />
            <span>PYQ Content Management</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsStructuredModalOpen(true)}
            className="px-4 py-2.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs border border-slate-300 shadow-sm flex items-center space-x-2 transition-all"
          >
            <FileCode className="w-4 h-4 text-brand-600" />
            <span>Import JSON</span>
          </button>

          <button
            type="button"
            onClick={() => setIsUploadModalOpen(true)}
            className="px-5 py-2.5 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-lg shadow-brand-500/25 flex items-center space-x-2 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Upload PYQ PDF</span>
          </button>
        </div>
      </div>

      {/* Processing Jobs Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-extrabold text-slate-900 text-sm flex items-center space-x-2">
            <FileText className="w-4 h-4 text-brand-600" />
            <span>Recent PYQ Extraction Jobs ({jobs.length})</span>
          </h3>
          <Link
            href="/admin/pyqs/manage"
            className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center space-x-1"
          >
            <span>Open Full Content Management</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs font-bold">
            Loading PYQ Processing Jobs...
          </div>
        ) : jobs.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FileText className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No PYQ papers processed yet</p>
            <p className="text-xs text-slate-400">Click &quot;Upload PYQ PDF&quot; or &quot;Import JSON&quot; to process your first exam paper.</p>
          </div>
        ) : (() => {
          const activeJobs = jobs.filter((j) => !j.is_source_removed);
          const removedJobs = jobs.filter((j) => j.is_source_removed);
          const displayedJobs = showRemovedSessions ? jobs : activeJobs;

          return (
            <>
              {/* Filter toggle bar */}
              <div className="px-5 py-2.5 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-semibold">
                  Showing <strong className="text-slate-900">{displayedJobs.length}</strong> session{displayedJobs.length !== 1 ? 's' : ''}
                  {removedJobs.length > 0 && !showRemovedSessions && (
                    <span className="ml-1 text-slate-400">({removedJobs.length} source-removed hidden)</span>
                  )}
                </span>
                {removedJobs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowRemovedSessions((v) => !v)}
                    className="px-3 py-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold transition-all"
                  >
                    {showRemovedSessions ? 'Hide Removed Sessions' : `Show Removed (${removedJobs.length})`}
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase font-extrabold border-b border-slate-200/80">
                    <tr>
                      <th className="p-4">PDF / Source Document</th>
                      <th className="p-4">Exam Session</th>
                      <th className="p-4">Questions</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Uploaded At</th>
                      <th className="p-4">PDF Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-semibold text-slate-800">
                    {displayedJobs.map((job) => {
                      const examName = exams.find((e) => e.id === job.exam_id)?.name || 'Exam';
                      const qCount = job.structured_questions?.length || 0;
                      const formattedTime = formatPyqTimestamp(job.created_at);
                      const isPublished = job.status === 'published';
                      // Use the DB column — no longer rely on error_message text matching
                      const isSourceRemoved = Boolean(job.is_source_removed);
                      const hasPdf = Boolean(job.pdf_storage_path && job.pdf_storage_path.startsWith('exam-pdfs/')) || isPublished;

                      return (
                        <tr
                          key={job.id}
                          className={`hover:bg-slate-50/80 transition-colors ${isSourceRemoved ? 'opacity-60' : ''}`}
                        >
                          <td className="p-4">
                            <div className="font-bold text-slate-900 flex items-center space-x-2">
                              <FileText className="w-4 h-4 text-brand-600 shrink-0" />
                              <span className="truncate max-w-[180px]">{job.pdf_filename}</span>
                            </div>
                            {isSourceRemoved && (
                              <div className="text-[10px] text-slate-400 font-medium mt-0.5">Source removed · Paper active</div>
                            )}
                          </td>

                          <td className="p-4">
                            <div className="space-y-0.5">
                              <div className="font-extrabold text-slate-900">{examName}</div>
                              <div className="text-[11px] text-slate-400">
                                {job.year} • {job.tier} • {job.shift}
                              </div>
                            </div>
                          </td>

                          <td className="p-4 font-bold text-slate-900">
                            {qCount > 0 
                              ? `${qCount} MCQs` 
                              : job.status === 'uploaded' 
                              ? 'Ready for Extraction' 
                              : job.status === 'extracting' 
                              ? 'Extracting...' 
                              : '0 MCQs'}
                          </td>

                          <td className="p-4">
                            {isSourceRemoved ? (
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase border bg-slate-100 text-slate-600 border-slate-300">
                                Source Removed
                              </span>
                            ) : (
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase border ${statusBadges[job.status] || 'bg-slate-100'}`}>
                                {job.status.replace('_', ' ')}
                              </span>
                            )}
                          </td>

                          <td className="p-4 text-slate-600 text-[11px] font-medium whitespace-nowrap">
                            <div className="font-bold text-slate-900">{formattedTime.date}</div>
                            <div className="text-[10px] text-slate-400">{formattedTime.time}</div>
                          </td>

                          <td className="p-4">
                            {hasPdf ? (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-extrabold text-[10px] uppercase inline-flex items-center space-x-1">
                                <CheckCircle2 className="w-2.5 h-2.5" />
                                <span>Attached</span>
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-500 font-bold text-[10px] uppercase">
                                Not Generated
                              </span>
                            )}
                          </td>

                          <td className="p-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end space-x-1.5">
                              {isPublished && hasPdf && (
                                <a
                                  href={`/api/admin/pdf/download?jobId=${job.id}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs inline-flex items-center space-x-1 transition-all"
                                  title="View Solved PDF"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  <span>View PDF</span>
                                </a>
                              )}

                              {isPublished && (
                                <Link
                                  href={`/admin/pyqs/process/${job.id}`}
                                  className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs inline-flex items-center space-x-1 transition-all"
                                  title="Open live student page via Review Console"
                                >
                                  <Eye className="w-3 h-3 text-emerald-600" />
                                  <span>Live ↗</span>
                                </Link>
                              )}

                              <Link
                                href={`/admin/pyqs/process/${job.id}`}
                                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center space-x-1 transition-all"
                              >
                                <span>{isPublished ? 'Review' : 'Review & Publish'}</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </Link>

                              <button
                                type="button"
                                onClick={() => setSelectedJobToRemove(job)}
                                className="p-1.5 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-700 transition-colors"
                                title="Remove uploaded source document"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          );
        })()}
      </div>

      {/* Remove Source Confirmation Modal */}
      {selectedJobToRemove && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-black text-slate-900">Remove source file?</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                This removes the uploaded source document ({selectedJobToRemove.pdf_filename}) from storage.
              </p>

              <div className="p-3.5 rounded-2xl bg-emerald-50/90 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <div className="font-extrabold flex items-center space-x-1.5 text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Preservation Guarantee:</span>
                </div>
                <p className="text-emerald-700 leading-normal text-[11px]">
                  Published questions, question UUIDs, A-codes, B-codes, images, and generated solved PDFs will <strong>NOT</strong> be deleted.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedJobToRemove(null)}
                disabled={isRemovingSource}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRemoveSource}
                disabled={isRemovingSource}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-rose-600/20 flex items-center space-x-1.5 transition-all"
              >
                {isRemovingSource ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Removing...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Source File</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PDF Upload Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleUploadSubmit} className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5">
            <h3 className="text-lg font-black text-slate-900 border-b pb-3 flex items-center space-x-2">
              <Upload className="w-5 h-5 text-brand-600" />
              <span>Upload Official PYQ PDF</span>
            </h3>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Target Exam *</label>
                <select
                  value={selectedExamId}
                  onChange={(e) => setSelectedExamId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  required
                >
                  {exams.map((e) => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Exam Year *</label>
                  <input
                    type="number"
                    value={year}
                    onChange={(e) => setYear(parseInt(e.target.value, 10))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tier / Stage</label>
                  <input
                    type="text"
                    value={tier}
                    onChange={(e) => setTier(e.target.value)}
                    placeholder="e.g. Tier 1 or Prelims"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Shift</label>
                  <input
                    type="text"
                    value={shift}
                    onChange={(e) => setShift(e.target.value)}
                    placeholder="e.g. Shift 1"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Exam Date</label>
                  <input
                    type="text"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    placeholder="e.g. 9 September 2024"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Upload Official PDF Document *</label>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-xs"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t">
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                className="px-4 py-2 font-bold text-slate-600 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isUploading}
                className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-1.5"
              >
                {isUploading ? <span>Uploading & Processing...</span> : <span>Start AI Extraction</span>}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Structured / ZIP Questions Import Modal */}
      <StructuredImportModal
        isOpen={isStructuredModalOpen}
        onClose={() => setIsStructuredModalOpen(false)}
        exams={exams}
        onImportComplete={loadData}
      />

    </div>
  );
}
