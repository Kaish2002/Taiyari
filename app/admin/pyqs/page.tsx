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
  FileCode
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { Exam } from '@/lib/types';
import { PYQProcessingJob } from '@/lib/pyq/types';
import { StructuredImportModal } from '@/components/admin/pyq/StructuredImportModal';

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
          .select('id, exam_id, year, tier, shift, exam_date, pdf_filename, pdf_storage_path, status, created_at, updated_at, validation_report, error_message')
          .order('created_at', { ascending: false }),
      ]);

      if (eRes.data) {
        setExams(eRes.data as Exam[]);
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

        <div className="flex items-center space-x-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsStructuredModalOpen(true)}
            className="px-4 py-2.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs border border-slate-300 shadow-sm flex items-center space-x-2 transition-all"
          >
            <FileCode className="w-4 h-4 text-brand-600" />
            <span>Import Questions JSON</span>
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
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs font-bold">
            Loading PYQ Processing Jobs...
          </div>
        ) : jobs.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FileText className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No PYQ papers processed yet</p>
            <p className="text-xs text-slate-400">Click &quot;Upload PYQ PDF&quot; or &quot;Import Questions JSON&quot; to process your first exam paper.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-extrabold border-b border-slate-200/80">
                <tr>
                  <th className="p-4">PDF Document</th>
                  <th className="p-4">Exam Session</th>
                  <th className="p-4">Questions</th>
                  <th className="p-4">Validation Status</th>
                  <th className="p-4">Uploaded At</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-semibold text-slate-800">
                {jobs.map((job) => {
                  const examName = exams.find((e) => e.id === job.exam_id)?.name || 'Exam';
                  const qCount = job.structured_questions?.length || 0;
                  const passedValidation = job.validation_report?.passed;

                  return (
                    <tr key={job.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-4">
                        <div className="font-bold text-slate-900 flex items-center space-x-2">
                          <FileText className="w-4 h-4 text-brand-600 shrink-0" />
                          <span>{job.pdf_filename}</span>
                        </div>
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
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase border ${statusBadges[job.status] || 'bg-slate-100'}`}>
                          {job.status.replace('_', ' ')}
                        </span>
                      </td>

                      <td className="p-4 text-slate-500 text-[11px]">
                        {new Date(job.created_at).toLocaleDateString()}
                      </td>

                      <td className="p-4 text-right">
                        <Link
                          href={`/admin/pyqs/process/${job.id}`}
                          className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center space-x-1 transition-all"
                        >
                          <span>Review & Publish</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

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
