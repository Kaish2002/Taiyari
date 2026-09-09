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
  FileCheck2
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { PYQProcessingJob, ExtractedQuestionData, PYQValidationReport } from '@/lib/pyq/types';
import { MathRenderer } from '@/components/ui/MathRenderer';

interface PageProps {
  params: Promise<{ jobId: string }>;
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
        .select('*, exam:exams(name)')
        .eq('id', jobId)
        .single();

      if (error || !data) {
        alert('Job not found.');
        router.push('/admin/pyqs');
        return;
      }

      setJob(data as PYQProcessingJob);
      const structuredQs = Array.isArray(data.structured_questions) ? data.structured_questions : [];
      setQuestions(structuredQs);
      setValidationReport(data.validation_report && typeof data.validation_report === 'object' ? data.validation_report : null);
      setRawText(data.raw_extracted_text || '');
    } finally {
      setLoading(false);
    }
  };

  const handleRunAiExtraction = async () => {
    setProcessing(true);
    try {
      const res = await fetch('/api/admin/pyq/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, rawText: rawText || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Extraction failed');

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

  const handlePublish = async () => {
    if (questions.length === 0) {
      alert('No structured questions available to publish.');
      return;
    }

    setPublishing(true);
    try {
      const res = await fetch('/api/admin/pyq/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, questions }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Publish failed');

      alert(`Published! ${data.insertedQuestions} questions committed to official paper.`);
      router.push('/admin/pyqs');
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setPublishing(false);
    }
  };

  const handleGeneratePdf = async (allowIncomplete = false) => {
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

      const data = await res.json();

      if (res.status === 422 && data.requiresConfirmation) {
        setConfirmModal({
          open: true,
          message: data.error,
          actual: data.validation?.actualQuestions || questions.length,
          expected: data.validation?.expectedQuestions || 0,
        });
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate PDF');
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

  return (
    <div className="space-y-6 pb-20">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <Link
            href="/admin/pyqs"
            className="inline-flex items-center space-x-1 text-xs font-bold text-slate-500 hover:text-brand-600 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Ingestion Jobs</span>
          </Link>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <span>Admin Review Console</span>
            <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-brand-50 border border-brand-200 text-brand-700 uppercase">
              {job.status.replace('_', ' ')}
            </span>
          </h1>
          <p className="text-xs text-slate-500">
            File: <span className="font-bold text-slate-800">{job.pdf_filename}</span> • {job.year} ({job.tier}) {job.shift}
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            type="button"
            onClick={handleRunAiExtraction}
            disabled={processing}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all"
          >
            <RefreshCw className={`w-4 h-4 text-brand-600 ${processing ? 'animate-spin' : ''}`} />
            <span>{processing ? 'Extracting...' : questions.length === 0 ? 'Start AI Extraction' : 'Re-run AI Structuring'}</span>
          </button>

          <button
            type="button"
            onClick={handlePublish}
            disabled={publishing || questions.length === 0}
            className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-1.5 transition-all"
          >
            <Send className="w-4 h-4" />
            <span>{publishing ? 'Publishing...' : `Publish Solved Paper (${questions.length} Qs)`}</span>
          </button>
        </div>
      </div>

      {/* Solved PDF Production Studio Card */}
      {(() => {
        const hasSolvedPdf = Boolean(pdfDownloadUrl || (job.pdf_storage_path && job.pdf_storage_path.startsWith('exam-pdfs/')));
        return (
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start space-x-3.5">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-brand-600 shrink-0 mt-0.5">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="font-black text-slate-900 text-sm">Solved PDF Document</h3>
                  {hasSolvedPdf ? (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-extrabold text-[10px] uppercase flex items-center space-x-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Generated & Attached</span>
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-600 font-bold text-[10px] uppercase">
                      Not Generated
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {hasSolvedPdf
                    ? `Attached to Supabase Storage (${job.storage_bucket || 'documents'}). Ready for public download and instant print preview.`
                    : 'Compile an official branded A4 PDF with KaTeX formulas, verified explanations, and booklet layout directly from live database questions.'}
                </p>
                {hasSolvedPdf && job.updated_at && (
                  <div className="text-[11px] text-slate-400 mt-1 font-mono">
                    Last updated: {new Date(job.updated_at).toLocaleString()}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-2.5 shrink-0">
              {hasSolvedPdf && (
                <a
                  href={`/api/pyq/download/${jobId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center space-x-1.5 transition-all"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>View PDF</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => handleGeneratePdf(false)}
                disabled={generatingPdf || questions.length === 0}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-slate-900/10 flex items-center space-x-2 transition-all"
              >
                <Download className={`w-3.5 h-3.5 ${generatingPdf ? 'animate-bounce' : ''}`} />
                <span>
                  {generatingPdf
                    ? 'Compiling & Storing PDF...'
                    : hasSolvedPdf
                    ? 'Regenerate Solved PDF'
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

      {/* Validation Alert Banner */}
      {validationIssues.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-start space-x-3 text-xs text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-extrabold text-amber-950">
              Validation Notice: {validationIssues.length} potential issues detected across extracted questions.
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {validationIssues.slice(0, 5).map((iss, idx) => (
                <span key={idx} className="px-2 py-0.5 rounded-md bg-white border border-amber-200 font-bold text-[11px]">
                  Q#{iss.questionNumber}: {iss.message}
                </span>
              ))}
              {validationIssues.length > 5 && (
                <span className="font-bold text-amber-800 text-[11px] self-center">
                  +{validationIssues.length - 5} more
                </span>
              )}
            </div>
          </div>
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
                You can edit raw text above and click "Re-run AI Structuring" to re-extract questions.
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
