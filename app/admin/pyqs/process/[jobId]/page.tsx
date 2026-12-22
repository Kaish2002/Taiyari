'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, 
  RefreshCw, 
  Send, 
  AlertTriangle, 
  CheckCircle2, 
  FileText, 
  AlertCircle, 
  Edit2, 
  Trash2, 
  Plus, 
  HelpCircle, 
  Clock, 
  Sparkles, 
  Download, 
  ExternalLink, 
  FileCheck2, 
  ChevronDown, 
  ChevronUp,
  Eye,
  Check,
  Layers
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { withoutInventedAnswer } from '@/lib/pyq/guessedAnswer';
import { PYQProcessingJob, ExtractedQuestionData, PYQValidationReport } from '@/lib/pyq/types';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { attachAdminCodes } from '@/lib/admin/browserColumns';

interface PageProps {
  params: Promise<{ jobId: string }>;
}

interface LinkedPaperInfo {
  id: string;
  slug: string;
  title: string;
  status: string;
  admin_code?: string;
  total_questions?: number;
}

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

export default function AdminPyqProcessPage({ params }: PageProps) {

  const resolvedParams = use(params);
  const jobId = resolvedParams.jobId;
  const router = useRouter();

  const [job, setJob] = useState<PYQProcessingJob | null>(null);
  const [questions, setQuestions] = useState<ExtractedQuestionData[]>([]);
  const [validationReport, setValidationReport] = useState<PYQValidationReport | null>(null);
  const [rawText, setRawText] = useState('');
  const [activeTab, setActiveTab] = useState<'editor' | 'raw_pdf' | 'validation'>('editor');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [linkedPaper, setLinkedPaper] = useState<LinkedPaperInfo | null>(null);
  const [pdfDownloadUrl, setPdfDownloadUrl] = useState<string | null>(null);
  const [pdfInfo, setPdfInfo] = useState<{
    filename?: string;
    size?: number;
    generatedAt?: string;
    storagePath?: string;
  } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    message: string;
    actual: number;
    expected: number;
  } | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [isValidationExpanded, setIsValidationExpanded] = useState(false);

  // Post-publish live result banner state
  const [publishResult, setPublishResult] = useState<{
    liveUrl: string;
    paperSlug: string;
    liveQuestionsCount: number;
    insertedQuestions: number;
    updatedQuestions: number;
    verifiedLive: boolean;
  } | null>(null);

  // Active question being edited
  const [editingIndex, setEditingIndex] = useState<number | null>(0);

  useEffect(() => {
    loadJobDetails();
  }, [jobId]);

  const loadJobDetails = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('pyq_processing_jobs')
        .select('*, exam:exams(name, slug)')
        .eq('id', jobId)
        .single();

      if (error || !data) {
        alert('Job not found.');
        router.push('/admin/pyqs/manage');
        return;
      }

      setJob(data as PYQProcessingJob);
      const structuredQs = Array.isArray(data.structured_questions) ? data.structured_questions : [];
      setQuestions(structuredQs.map(withoutInventedAnswer));
      setValidationReport(data.validation_report && typeof data.validation_report === 'object' ? data.validation_report : null);
      setRawText(data.raw_extracted_text || '');

      // Load linked paper record
      let pData: LinkedPaperInfo | null = null;
      if (data.pyq_paper_id) {
        const { data: p } = await supabase
          .from('pyq_papers')
          .select('id, slug, title, status, total_questions')
          .eq('id', data.pyq_paper_id)
          .maybeSingle();
        pData = p;
      }
      if (!pData) {
        const { data: pList } = await supabase
          .from('pyq_papers')
          .select('id, slug, title, status, total_questions')
          .or(`job_id.eq.${jobId},id.eq.${jobId},pdf_storage_path.eq.${data.pdf_storage_path || 'none'}`)
          .limit(1);
        pData = pList && pList.length > 0 ? pList[0] : null;
      }
      if (pData) {
        const [withCode] = await attachAdminCodes('pyq_papers', [pData as LinkedPaperInfo]);
        pData = withCode;
      }
      setLinkedPaper(pData);
    } finally {
      setLoading(false);
    }
  };

  const handleRunAiExtraction = async () => {
    if (!rawText && (!job?.raw_extracted_text || job.raw_extracted_text.trim() === '')) {
      alert('Cannot re-run AI extraction: source document text is not available. Please upload a new document if you wish to run extraction again.');
      return;
    }

    setProcessing(true);
    try {
      const res = await fetch('/api/admin/pyq/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, rawText: rawText || undefined }),
      });
      const data = await safeParseApiResponse(res);
      if (!res.ok) throw new Error(data?.error || `Extraction failed (HTTP ${res.status})`);

      const extractedQs = Array.isArray(data.structuredQuestions) ? data.structuredQuestions : [];
      setQuestions(extractedQs);
      setValidationReport(data.validationReport || null);
      if (job) {
        setJob({ ...job, status: data.status || 'in_review' });
      }
      if (extractedQs.length > 0) {
        setEditingIndex(0);
      }
      alert(`AI extraction complete! Extracted ${extractedQs.length} questions.`);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  const handlePublish = async (forceParam?: boolean | unknown, confirmReplParam?: boolean | unknown) => {
    const allowForcePublish = typeof forceParam === 'boolean' ? forceParam : false;
    const confirmReplacements = typeof confirmReplParam === 'boolean' ? confirmReplParam : false;

    if (questions.length === 0) {
      alert('No structured questions available to publish.');
      return;
    }

    setPublishing(true);
    try {
      const res = await fetch('/api/admin/pyq/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, questions, allowForcePublish, confirmReplacements }),
      });

      const data = await safeParseApiResponse(res);

      if (data?.code === 'MISSING_ANSWERS') throw new Error(data.error);

      if (res.status === 422 && !allowForcePublish) {
        const confirmForce = window.confirm(
          `${data?.error || 'Validation warnings detected.'}\n\nDo you want to override and publish anyway?`
        );
        if (confirmForce) {
          return handlePublish(true, true);
        }
        return;
      }

      if (data?.requiresConfirmation && !confirmReplacements) {
        const confirmRepl = window.confirm(
          `${data?.error || 'Re-publish review required.'}\n\nDo you want to confirm replacing questions and publishing?`
        );
        if (confirmRepl) {
          return handlePublish(allowForcePublish, true);
        }
        return;
      }

      if (!res.ok) throw new Error(data?.error || `Publish failed (HTTP ${res.status})`);

      // Show the ✓ LIVE banner and reload job data instead of navigating away
      setPublishResult({
        liveUrl: data.liveUrl || `/pyqs/${data.paperSlug}`,
        paperSlug: data.paperSlug || '',
        liveQuestionsCount: data.liveQuestionsCount || 0,
        insertedQuestions: data.insertedQuestions ?? 0,
        updatedQuestions: data.updatedQuestions ?? 0,
        verifiedLive: Boolean(data.verifiedLive),
      });
      await loadJobDetails();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setPublishing(false);
    }
  };

  const handleGeneratePdf = async (allowIncompleteParam?: boolean | unknown) => {
    const allowIncomplete = typeof allowIncompleteParam === 'boolean' ? allowIncompleteParam : false;
    setGeneratingPdf(true);
    try {
      const res = await fetch('/api/admin/pdf/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paperId: jobId,
          allowIncomplete,
          options: {
            includeExplanations: true,
            includeAnswerKey: true,
          },
        }),
      });

      const data = await safeParseApiResponse(res);

      if (res.status === 422 && data?.requiresConfirmation) {
        setConfirmModal({
          open: true,
          message: data.error,
          actual: data.validation?.actualQuestions || questions.length,
          expected: data.validation?.expectedQuestions || 0,
        });
        return;
      }

      if (!res.ok) {
        throw new Error(data?.error || `Failed to generate PDF (HTTP ${res.status})`);
      }

      setPdfDownloadUrl(data.downloadUrl);
      setPdfInfo({
        filename: data.filename,
        size: data.size,
        generatedAt: data.generatedAt,
        storagePath: data.storagePath,
      });
      setConfirmModal(null);
      alert(`Success! Solved PDF generated and saved (${(data.size / 1024).toFixed(1)} KB).`);
      loadJobDetails();
    } catch (err: any) {
      alert(`PDF Generation Error: ${err.message}`);
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleApproveAllQuestions = async () => {
    setActionLoading(true);
    try {
      const res = await fetch('/api/admin/content/bulk-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'approve',
          jobId,
          paperId: linkedPaper?.id,
        }),
      });
      const data = await safeParseApiResponse(res);
      if (!res.ok) throw new Error(data?.error || `Approval failed (HTTP ${res.status})`);
      alert(data.message || 'All questions approved successfully!');
      await loadJobDetails();
    } catch (err: any) {
      alert(`Approval Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnpublishFromLive = async () => {
    if (!window.confirm('Are you sure you want to unpublish this paper from the live student site? It will become a draft.')) {
      return;
    }
    setActionLoading(true);
    try {
      const res = await fetch('/api/admin/content/bulk-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'unpublish',
          jobId,
          paperId: linkedPaper?.id,
        }),
      });
      const data = await safeParseApiResponse(res);
      if (!res.ok) throw new Error(data?.error || `Unpublish failed (HTTP ${res.status})`);
      alert(data.message || 'Paper successfully unpublished from live site.');
      await loadJobDetails();
    } catch (err: any) {
      alert(`Unpublish Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteJob = async () => {
    setDeleting(true);
    try {
      const res = await fetch('/api/admin/pyq/remove-source', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId }),
      });
      const data = await safeParseApiResponse(res);
      if (!res.ok) {
        throw new Error(data?.error || `Failed to remove file (HTTP ${res.status})`);
      }

      setIsDeleteModalOpen(false);
      alert(data.message || 'Source file successfully removed. Questions preserved.');
      router.refresh();
      router.push('/admin/pyqs/manage');
    } catch (err: any) {
      alert(`Deletion Error: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const handleUpdateQuestion = (index: number, updatedField: Partial<ExtractedQuestionData>) => {
    const next = [...questions];
    next[index] = { ...next[index], ...updatedField };
    setQuestions(next);
  };

  // Safe normalized validation issues array
  const validationIssues = Array.isArray(validationReport?.issues) ? validationReport.issues : [];

  if (loading || !job) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Loading PYQ Processing Console...</p>
        </div>
      </div>
    );
  }

  const currentQ = editingIndex !== null && questions[editingIndex] ? questions[editingIndex] : null;
  const isLive = job.status === 'published' || linkedPaper?.status === 'published';
  const isSourceRemoved = Boolean(job.is_source_removed || job.error_message?.includes('Source document removed'));
  const livePaperSlug = linkedPaper?.slug;

  return (
    <div className="space-y-6 pb-20">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <Link
            href="/admin/pyqs/manage"
            className="inline-flex items-center space-x-1 text-xs font-bold text-slate-500 hover:text-brand-600 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Ingestion Jobs</span>
          </Link>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2 flex-wrap gap-y-1">
            <span>Admin Review Console</span>
            <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-brand-50 border border-brand-200 text-brand-700 uppercase">
              {job.status.replace('_', ' ')}
            </span>
            {isLive && (
              <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-800 flex items-center space-x-1 uppercase">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                <span>Live on Student Site</span>
              </span>
            )}
            {isSourceRemoved && (
              <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-300 text-slate-700 uppercase">
                Source Removed
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500">
            File: <span className="font-bold text-slate-800">{job.pdf_filename}</span> • {job.year} ({job.tier}) {job.shift}
            {linkedPaper?.admin_code && <span className="font-mono ml-2 px-1.5 py-0.5 rounded bg-slate-100 border text-[11px] text-slate-700">Paper: {linkedPaper.admin_code}</span>}
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0 flex-wrap gap-y-2">
          {livePaperSlug && (
            <Link
              href={`/pyqs/${livePaperSlug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 flex items-center space-x-1.5 transition-all"
              title="Open live student test interface"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Live Site ↗</span>
            </Link>
          )}

          {isLive && (
            <button
              type="button"
              onClick={handleUnpublishFromLive}
              disabled={actionLoading}
              className="px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-xs transition-all"
              title="Unpublish this paper from live student site"
            >
              <span>Unpublish</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleApproveAllQuestions}
            disabled={actionLoading || questions.length === 0}
            className="px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold text-xs flex items-center space-x-1.5 transition-all"
          >
            <Check className="w-3.5 h-3.5 text-blue-600" />
            <span>Approve All</span>
          </button>

          <button
            type="button"
            onClick={handleRunAiExtraction}
            disabled={processing || (!rawText && !job.raw_extracted_text)}
            title={
              !rawText && !job.raw_extracted_text
                ? 'Source document is not available'
                : 'Re-run AI Structuring on source document'
            }
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all"
          >
            <RefreshCw className={`w-4 h-4 text-brand-600 ${processing ? 'animate-spin' : ''}`} />
            <span>{processing ? 'Extracting...' : questions.length === 0 ? 'AI Extract' : 'Re-extract'}</span>
          </button>

          <button
            type="button"
            onClick={() => handlePublish()}
            disabled={publishing || questions.length === 0}
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-1.5 transition-all"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{publishing ? 'Publishing...' : isLive ? 'Re-publish' : `Publish (${questions.length} Qs)`}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsDeleteModalOpen(true)}
            disabled={deleting}
            title="Remove source document and ingestion record"
            className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100 disabled:opacity-40 text-rose-700 font-bold text-xs flex items-center space-x-1.5 transition-all"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
            <span>Remove Source</span>
          </button>
        </div>
      </div>

      {/* ✓ LIVE Banner — shown immediately after a successful publish */}
      {publishResult && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <div className="font-black text-emerald-900 text-sm flex items-center space-x-2">
                <span>✓ Successfully Published to Live Site</span>
                {publishResult.verifiedLive && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-200 border border-emerald-400 text-emerald-900 text-[10px] font-extrabold uppercase">Verified Live</span>
                )}
              </div>
              <p className="text-xs text-emerald-700 mt-0.5">
                {publishResult.insertedQuestions} questions inserted · {publishResult.updatedQuestions} updated · {publishResult.liveQuestionsCount} total live
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-emerald-200">
            <a
              href={publishResult.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 flex items-center space-x-1.5 transition-all"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>View Live PYQ ↗</span>
            </a>

            <Link
              href="/admin/pyqs/manage"
              className="px-4 py-2 rounded-xl bg-white border border-emerald-300 hover:bg-emerald-50 text-emerald-800 font-bold text-xs flex items-center space-x-1.5 transition-all"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>PYQ Content Management</span>
            </Link>

            <button
              type="button"
              onClick={() => setPublishResult(null)}
              className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold text-xs transition-all"
            >
              Dismiss
            </button>
          </div>

          <div className="text-[11px] text-emerald-600 font-mono bg-emerald-100/60 rounded-xl px-3 py-1.5 break-all">
            {typeof window !== 'undefined' ? `${window.location.origin}${publishResult.liveUrl}` : publishResult.liveUrl}
          </div>
        </div>
      )}

      {/* Solved PDF Production Studio Card (Streamlined & Compact) */}
      {(() => {
        const hasSolvedPdf = Boolean(pdfDownloadUrl || (job.pdf_storage_path && job.pdf_storage_path.startsWith('exam-pdfs/')));
        return (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-brand-600 shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                  <h3 className="font-bold text-slate-900 text-xs">Solved PDF Document</h3>
                  {hasSolvedPdf ? (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-extrabold text-[10px] uppercase flex items-center space-x-1">
                      <CheckCircle2 className="w-2.5 h-2.5" />
                      <span>Attached</span>
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-500 font-bold text-[10px] uppercase">
                      Not Generated
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate max-w-xl mt-0.5">
                  {hasSolvedPdf
                    ? `Ready in storage (${job.storage_bucket || 'documents'}). Solved booklet with KaTeX formulas and answer key.`
                    : 'Compile an official branded A4 booklet directly from current structured questions.'}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              {hasSolvedPdf && (
                <>
                  <a
                    href={pdfDownloadUrl || `/api/admin/pdf/download?jobId=${jobId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center space-x-1 transition-all"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>View PDF</span>
                  </a>

                  <a
                    href={`/api/admin/pdf/download?jobId=${jobId}&download=true`}
                    download
                    className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs flex items-center space-x-1 transition-all shadow-xs"
                  >
                    <Download className="w-3 h-3 text-emerald-600" />
                    <span>Download PDF</span>
                  </a>
                </>
              )}

              <button
                type="button"
                onClick={() => handleGeneratePdf(false)}
                disabled={generatingPdf || questions.length === 0}
                className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs shadow-sm flex items-center space-x-1.5 transition-all"
              >
                <Download className={`w-3 h-3 ${generatingPdf ? 'animate-bounce' : ''}`} />
                <span>
                  {generatingPdf
                    ? 'Compiling...'
                    : hasSolvedPdf
                    ? 'Regenerate PDF'
                    : 'Generate Solved PDF'}
                </span>
              </button>
            </div>
          </div>
        );
      })()}

      {/* Incomplete Question Count Confirmation Modal */}
      {confirmModal?.open && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-black text-slate-900">Question Count Mismatch</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                This paper contains <span className="font-bold text-amber-700">{confirmModal.actual} questions</span>, while the configured exam pattern expects <span className="font-bold text-slate-800">{confirmModal.expected} questions</span>.
              </p>
              <p className="text-[11px] text-slate-500 pt-1">
                Generating an incomplete paper will produce an official document with fewer questions than standard. Do you wish to proceed anyway?
              </p>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmModal(null);
                  handleGeneratePdf(true);
                }}
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-md shadow-amber-600/20 transition-all"
              >
                Generate Anyway (Confirm Incomplete)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remove File Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-black text-slate-900">Remove source document?</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                This safely removes the raw uploaded source PDF and temporary extraction staging files. Your published questions and generated solved PDF will remain live and preserved.
              </p>
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-xs space-y-1.5 font-medium text-slate-700">
                <div className="flex items-center space-x-2">
                  <span className="text-slate-400 font-bold">Source File:</span>
                  <span className="font-bold text-slate-900 truncate">{job.pdf_filename}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-slate-400 font-bold">Exam Session:</span>
                  <span>{job.year} • {job.tier} • {job.shift}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-slate-400 font-bold">Paper Status:</span>
                  <span className="font-bold text-slate-900 capitalize">{job.status.replace('_', ' ')}</span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50/90 border border-emerald-200 text-[11px] text-emerald-900 space-y-1">
                <div className="font-extrabold flex items-center space-x-1.5 text-emerald-800">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Preservation Guarantee:</span>
                </div>
                <p className="text-emerald-700 leading-normal">
                  All {questions.length} published questions, A/B codes, options, solutions, and generated solved PDF booklets remain permanently preserved in the official student catalog.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={deleting}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteJob}
                disabled={deleting}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-rose-600/20 flex items-center space-x-1.5 transition-all"
              >
                {deleting ? (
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

      {/* Validation Alert Banner (Collapsible) */}
      {validationIssues.length > 0 && (
        <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-3 text-xs text-amber-900 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="font-bold text-amber-950 text-xs">
                {validationIssues.length} validation {validationIssues.length === 1 ? 'issue' : 'issues'} detected in extracted questions
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsValidationExpanded(!isValidationExpanded)}
              className="text-[11px] font-bold text-amber-800 hover:text-amber-950 flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-amber-100/70 hover:bg-amber-100 transition-all cursor-pointer"
            >
              <span>{isValidationExpanded ? 'Hide Details' : 'View Details'}</span>
              {isValidationExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {isValidationExpanded && (
            <div className="mt-3 pt-2.5 border-t border-amber-200/80 space-y-2">
              <p className="text-[11px] text-amber-700">
                Click any issue below to inspect and correct the question directly in the editor:
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1">
                {validationIssues.map((iss, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (typeof iss.questionNumber === 'number' && iss.questionNumber > 0 && iss.questionNumber <= questions.length) {
                        setEditingIndex(iss.questionNumber - 1);
                        setActiveTab('editor');
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 hover:border-amber-400 text-left font-medium text-[11px] text-amber-900 shadow-2xs hover:bg-amber-50 transition-all cursor-pointer"
                  >
                    <span className="font-bold text-amber-800 mr-1">Q#{iss.questionNumber}:</span>
                    <span>{iss.message}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Processing State Notice */}
      {processing && (
        <div className="p-8 rounded-3xl bg-brand-50/70 border border-brand-200 text-center space-y-3">
          <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <div className="font-bold text-brand-950 text-sm">Processing Document & Structuring Questions...</div>
          <p className="text-xs text-brand-700 max-w-md mx-auto">
            Extracting mathematical formulas, options, solutions, and applying deterministic solvers.
          </p>
        </div>
      )}

      {/* Empty / Unextracted Document State */}
      {!processing && questions.length === 0 && (
        <div className="p-8 rounded-3xl bg-slate-50 border border-slate-200 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-brand-100 text-brand-600 flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-base font-black text-slate-900">Document Uploaded & Ready for AI Extraction</h3>
            <p className="text-xs text-slate-500">
              Questions have not been extracted yet. Click the button below to parse the questions, mathematical expressions, options, and solutions.
            </p>
          </div>
          <div className="flex justify-center space-x-3">
            <button
              type="button"
              onClick={handleRunAiExtraction}
              className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/25 flex items-center space-x-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>Start AI Extraction Now</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('raw_pdf')}
              className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs"
            >
              View Extracted PDF Text
            </button>
          </div>
        </div>
      )}

      {/* Dual Pane Grid: Left Questions List / Right Active Question Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Questions List (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 shadow-sm p-4 space-y-3 h-[750px] flex flex-col">
          <div className="flex items-center justify-between border-b pb-3 shrink-0">
            <h3 className="font-extrabold text-slate-900 text-xs uppercase">
              Extracted Questions ({questions.length})
            </h3>
            <span className="text-[10px] font-extrabold text-slate-400">Click to Edit</span>
          </div>

          <div className="overflow-y-auto space-y-2 flex-1 pr-1">
            {questions.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs font-bold">
                No questions extracted yet.
              </div>
            ) : (
              questions.map((q, idx) => {
                const isSelected = editingIndex === idx;
                const isLowConf = q.confidence < 0.85 || q.requires_review;

                return (
                  <div
                    key={idx}
                    onClick={() => setEditingIndex(idx)}
                    className={`p-3 rounded-2xl border-2 cursor-pointer transition-all space-y-1.5 text-xs ${
                      isSelected
                        ? 'border-brand-600 bg-brand-50/40 shadow-xs'
                        : isLowConf
                        ? 'border-amber-200 bg-amber-50/30 hover:bg-amber-50/70'
                        : 'border-slate-200 bg-slate-50 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-slate-900">Q{q.question_number || idx + 1}</span>
                      <div className="flex items-center space-x-1">
                        {isLowConf && (
                          <span className="px-1.5 py-0.5 rounded-full bg-amber-200 text-amber-900 text-[9px] font-black">
                            Review
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-md bg-white border text-slate-600 text-[10px]">
                          {q.subject || 'General'}
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-600 line-clamp-2 font-medium">
                      {q.question_text || 'Empty question text'}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Interactive Editor / Raw PDF / Validation Pane (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-5">
          {/* Tab Bar */}
          <div className="flex items-center space-x-2 border-b border-slate-200 pb-3 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('editor')}
              className={`px-3.5 py-1.5 rounded-xl transition-all ${
                activeTab === 'editor' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Question Editor
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('raw_pdf')}
              className={`px-3.5 py-1.5 rounded-xl transition-all flex items-center space-x-1.5 ${
                activeTab === 'raw_pdf' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Original Extracted PDF Text</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('validation')}
              className={`px-3.5 py-1.5 rounded-xl transition-all flex items-center space-x-1.5 ${
                activeTab === 'validation' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Validation Report ({validationIssues.length})</span>
            </button>
          </div>

          {activeTab === 'raw_pdf' ? (
            <div className="space-y-3">
              <label className="font-extrabold text-slate-900 text-xs block">
                Raw Extracted PDF Content (Page-Indexed):
              </label>
              <textarea
                rows={22}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                className="w-full p-4 rounded-2xl border border-slate-200 font-mono text-xs bg-slate-50 text-slate-800 leading-relaxed focus:bg-white"
                placeholder="Raw PDF text stream content..."
              />
              <p className="text-[11px] text-slate-400">
                You can edit raw text above and click &quot;Re-run AI Structuring&quot; to re-extract questions.
              </p>
            </div>
          ) : activeTab === 'validation' ? (
            <div className="space-y-4 text-xs">
              <h4 className="font-extrabold text-slate-900 text-sm">Full Validation Audit Report</h4>
              {validationIssues.length > 0 ? (
                <div className="space-y-2">
                  {validationIssues.map((iss, idx) => (
                    <div
                      key={idx}
                      onClick={() => {
                        const targetIdx = questions.findIndex((q) => (q.question_number || 1) === iss.questionNumber);
                        if (targetIdx !== -1) {
                          setEditingIndex(targetIdx);
                          setActiveTab('editor');
                        }
                      }}
                      className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer hover:shadow-xs transition-all ${
                        iss.severity === 'error' ? 'bg-rose-50 border-rose-200 text-rose-950' : 'bg-amber-50 border-amber-200 text-amber-950'
                      }`}
                    >
                      <div className="font-bold">
                        <span className="uppercase text-[10px] px-1.5 py-0.5 rounded bg-white mr-2 border">
                          {iss.code}
                        </span>
                        Question #{iss.questionNumber}: {iss.message}
                      </div>
                      <span className="font-extrabold text-[11px] text-brand-600 underline">Fix in Editor →</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-emerald-700 bg-emerald-50 rounded-2xl font-bold border border-emerald-200">
                  ✓ All validation checks passed! 0 errors detected.
                </div>
              )}
            </div>
          ) : currentQ ? (
            <div className="space-y-4">
              
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center space-x-2 font-extrabold text-slate-900 text-sm">
                  <Edit2 className="w-4 h-4 text-brand-600" />
                  <span>Editing Question #{currentQ.question_number}</span>
                </div>
                <span className="text-xs font-bold text-slate-400">
                  Page {currentQ.source_page} • AI Confidence: {(currentQ.confidence * 100).toFixed(0)}%
                </span>
              </div>

              {/* Subject, Topic, Difficulty Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="font-extrabold text-slate-700 block mb-1">Subject / Section</label>
                  <input
                    type="text"
                    value={currentQ.subject}
                    onChange={(e) => handleUpdateQuestion(editingIndex!, { subject: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  />
                </div>
                <div>
                  <label className="font-extrabold text-slate-700 block mb-1">Topic</label>
                  <input
                    type="text"
                    value={currentQ.topic}
                    onChange={(e) => handleUpdateQuestion(editingIndex!, { topic: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  />
                </div>
                <div>
                  <label className="font-extrabold text-slate-700 block mb-1">Difficulty</label>
                  <select
                    value={currentQ.difficulty || 'medium'}
                    onChange={(e) => handleUpdateQuestion(editingIndex!, { difficulty: e.target.value as any })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              {/* Question Text */}
              <div>
                <label className="font-extrabold text-slate-900 text-xs block mb-1">
                  Question Text (KaTeX Math Supported):
                </label>
                <textarea
                  rows={4}
                  value={currentQ.question_text}
                  onChange={(e) => handleUpdateQuestion(editingIndex!, { question_text: e.target.value })}
                  className="w-full p-3 rounded-2xl border border-slate-200 font-medium text-xs focus:ring-2 focus:ring-brand-500"
                />
              </div>

              {/* Options Editor */}
              <div className="space-y-2">
                <label className="font-extrabold text-slate-900 text-xs block">Options & Answer Key:</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {['A', 'B', 'C', 'D'].map((key) => {
                    const isCorrect = currentQ.correct_option === key;

                    return (
                      <div
                        key={key}
                        className={`p-2.5 rounded-xl border-2 space-y-1 text-xs ${
                          isCorrect ? 'border-emerald-500 bg-emerald-50/50' : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span className="text-slate-900">Option ({key})</span>
                          <button
                            type="button"
                            onClick={() => handleUpdateQuestion(editingIndex!, { correct_option: key as any })}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                              isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                            }`}
                          >
                            {isCorrect ? 'Correct Key ✓' : 'Set as Correct'}
                          </button>
                        </div>
                        <input
                          type="text"
                          value={currentQ.options[key] || ''}
                          onChange={(e) => {
                            const newOpts = { ...currentQ.options, [key]: e.target.value };
                            handleUpdateQuestion(editingIndex!, { options: newOpts });
                          }}
                          className="w-full p-2 rounded-lg border border-slate-200 bg-white font-semibold text-xs"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Detailed Explanation */}
              <div>
                <label className="font-extrabold text-slate-900 text-xs block mb-1">
                  Detailed Step-by-Step Explanation:
                </label>
                <textarea
                  rows={4}
                  value={currentQ.explanation}
                  onChange={(e) => handleUpdateQuestion(editingIndex!, { explanation: e.target.value })}
                  className="w-full p-3 rounded-2xl border border-slate-200 font-medium text-xs focus:ring-2 focus:ring-brand-500"
                />
              </div>

              {/* Live Preview Card */}
              <div className="pt-3 border-t">
                <label className="font-extrabold text-slate-400 text-[10px] uppercase block mb-2">Live Rendered Preview:</label>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 space-y-2">
                  <MathRenderer content={currentQ.question_text} />
                </div>
              </div>

            </div>
          ) : (
            <div className="p-12 text-center text-slate-400 text-xs font-bold">
              Select a question from the left panel to edit.
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
