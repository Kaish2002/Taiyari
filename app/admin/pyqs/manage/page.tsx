'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { 
  Layers, 
  Search, 
  Filter, 
  Calendar, 
  FileText, 
  CheckSquare, 
  Square, 
  Trash2, 
  Eye, 
  Download, 
  ExternalLink, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  RefreshCw, 
  ChevronRight, 
  Plus, 
  FileCode, 
  Sparkles,
  ChevronDown,
  ChevronUp,
  X,
  FileCheck
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { Exam } from '@/lib/types';
import { PYQProcessingJob } from '@/lib/pyq/types';
import { formatPyqTimestamp, matchesDateFilter, DateQuickFilter } from '@/lib/pyq/dateUtils';
import { StructuredImportModal } from '@/components/admin/pyq/StructuredImportModal';
import { attachAdminCodes } from '@/lib/admin/browserColumns';
import { launchedExamsOnly } from '@/lib/exams/launchedExams';

interface PyqPaperRecord {
  id: string;
  exam_id: string;
  title: string;
  slug: string;
  admin_code?: string;
  year: number;
  shift: string;
  tier: string;
  exam_date?: string;
  pdf_storage_path?: string;
  storage_bucket?: string;
  total_questions: number;
  status: string;
  job_id?: string;
  is_archived?: boolean;
  archived_at?: string;
}

interface EnrichedPyqSession {
  job: PYQProcessingJob & {
    is_source_removed?: boolean;
    source_removed_at?: string;
    is_archived?: boolean;
    archived_at?: string;
    pyq_paper_id?: string;
  };
  examName: string;
  examSlug: string;
  formattedCreatedAt: { date: string; time: string; combined: string; iso: string };
  questionCount: number;
  linkedPaper: PyqPaperRecord | null;
  hasSolvedPdf: boolean;
  pdfStoragePath: string;
  classification: 'PUBLISHED_WITH_PDF' | 'PUBLISHED' | 'DRAFT' | 'PROCESSING' | 'FAILED' | 'SOURCE_REMOVED' | 'ARCHIVED';
}

async function safeParseApiResponse(res: Response): Promise<any> {
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      return await res.json();
    } catch {
      // JSON parse fallback
    }
  }
  const text = await res.text().catch(() => '');
  return {
    error: text || `Server returned HTTP ${res.status}: ${res.statusText}`,
    success: false,
  };
}

function AdminPyqContentManagementInner() {
  const searchParams = useSearchParams();
  const urlExam = searchParams.get('examId') || searchParams.get('exam') || 'ALL';

  const [jobs, setJobs] = useState<any[]>([]);
  const [papers, setPapers] = useState<PyqPaperRecord[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters State (defaults to active sessions)
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedExamFilter, setSelectedExamFilter] = useState(urlExam);
  const [selectedYearFilter, setSelectedYearFilter] = useState('ALL');
  const [selectedTierFilter, setSelectedTierFilter] = useState('ALL');
  const [selectedShiftFilter, setSelectedShiftFilter] = useState('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('active');
  const [dateQuickFilter, setDateQuickFilter] = useState<DateQuickFilter>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  // Bulk Selection State (strictly by immutable job UUIDs)
  const [selectedJobIds, setSelectedJobIds] = useState<Set<string>>(new Set());

  // Removal Modal State
  const [isRemoveModalOpen, setIsRemoveModalOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [targetRemovalSessions, setTargetRemovalSessions] = useState<EnrichedPyqSession[]>([]);

  // Import Modal State
  const [isStructuredModalOpen, setIsStructuredModalOpen] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [eRes, jRes, pRes] = await Promise.all([
        supabase.from('exams').select('*').order('name', { ascending: true }),
        supabase
          .from('pyq_processing_jobs')
          .select('id, exam_id, year, tier, shift, exam_date, pdf_filename, pdf_storage_path, storage_bucket, status, created_at, updated_at, structured_questions, validation_report, error_message, is_source_removed, source_removed_at, is_archived, archived_at, pyq_paper_id')
          .order('created_at', { ascending: false }),
        supabase
          .from('pyq_papers')
          .select('id, exam_id, title, slug, year, shift, tier, exam_date, pdf_storage_path, storage_bucket, total_questions, status, job_id, is_archived, archived_at')
          .order('year', { ascending: false }),
      ]);

      if (eRes.data) setExams(launchedExamsOnly(eRes.data as Exam[]));
      if (jRes.data) setJobs(jRes.data);
      if (pRes.error) console.error('Error loading PYQ papers:', pRes.error);
      if (pRes.data) setPapers(await attachAdminCodes('pyq_papers', pRes.data as PyqPaperRecord[]));
    } finally {
      setLoading(false);
    }
  };

  // Enrich each job with exam metadata, formatted timestamps, and linked paper information
  const enrichedSessions: EnrichedPyqSession[] = useMemo(() => {
    return jobs.map((job) => {
      const exam = exams.find((e) => e.id === job.exam_id);
      const examName = exam?.name || 'Competitive Exam';
      const examSlug = exam?.slug || 'exam';

      // Match linked paper by pyq_paper_id (most reliable), then job_id, then exact id, then exact PDF path.
      // NEVER fall back to exam+year+tier+shift — that would merge two separate sessions for the same exam.
      const linkedPaper =
        (job.pyq_paper_id ? papers.find((p) => p.id === job.pyq_paper_id) : null) ||
        papers.find((p) => p.job_id === job.id) ||
        papers.find((p) => p.id === job.id) ||
        (job.pdf_storage_path && job.pdf_storage_path.trim() !== ''
          ? papers.find((p) => p.pdf_storage_path && p.pdf_storage_path === job.pdf_storage_path)
          : null) ||
        null;

      const isPublished = job.status === 'published' || linkedPaper?.status === 'published';
      const hasSolvedPdf = Boolean(
        linkedPaper?.pdf_storage_path ||
        (job.pdf_storage_path && job.pdf_storage_path.startsWith('exam-pdfs/'))
      );

      let classification: EnrichedPyqSession['classification'] = 'DRAFT';
      if (job.is_archived || linkedPaper?.is_archived) {
        classification = 'ARCHIVED';
      } else if (job.is_source_removed || job.error_message?.includes('Source document removed')) {
        classification = 'SOURCE_REMOVED';
      } else if ((job.status as string) === 'extracting' || (job.status as string) === 'publishing') {
        classification = 'PROCESSING';
      } else if (job.status === 'failed') {
        classification = 'FAILED';
      } else if (isPublished && hasSolvedPdf) {
        classification = 'PUBLISHED_WITH_PDF';
      } else if (isPublished) {
        classification = 'PUBLISHED';
      }

      const qCount = Array.isArray(job.structured_questions)
        ? job.structured_questions.length
        : linkedPaper?.total_questions || 0;

      return {
        job,
        examName,
        examSlug,
        formattedCreatedAt: formatPyqTimestamp(job.created_at),
        questionCount: qCount,
        linkedPaper,
        hasSolvedPdf,
        pdfStoragePath: linkedPaper?.pdf_storage_path || job.pdf_storage_path || '',
        classification,
      };
    });
  }, [jobs, papers, exams]);

  // Unique lists for filter dropdowns
  const availableYears = useMemo(() => {
    const set = new Set<number>();
    jobs.forEach((j) => {
      if (j.year) set.add(j.year);
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [jobs]);

  const availableTiers = useMemo(() => {
    const set = new Set<string>();
    jobs.forEach((j) => {
      if (j.tier) set.add(j.tier);
    });
    return Array.from(set);
  }, [jobs]);

  const availableShifts = useMemo(() => {
    const set = new Set<string>();
    jobs.forEach((j) => {
      if (j.shift) set.add(j.shift);
    });
    return Array.from(set);
  }, [jobs]);

  // Filtered Sessions
  const filteredSessions = useMemo(() => {
    return enrichedSessions.filter((session) => {
      const { job, examName, linkedPaper } = session;

      // 1. Search Query (Filename, Exam Name, Paper Title, Slug, Job ID)
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const matchesFilename = job.pdf_filename.toLowerCase().includes(q);
        const matchesExam = examName.toLowerCase().includes(q);
        const matchesTitle = linkedPaper?.title?.toLowerCase().includes(q) || false;
        const matchesSlug = linkedPaper?.slug?.toLowerCase().includes(q) || false;
        const matchesJobId = job.id.toLowerCase().includes(q);
        const matchesBCode = linkedPaper?.admin_code?.toLowerCase().includes(q) || false;

        if (!matchesFilename && !matchesExam && !matchesTitle && !matchesSlug && !matchesJobId && !matchesBCode) {
          return false;
        }
      }

      // 2. Exam Filter
      if (selectedExamFilter !== 'ALL' && job.exam_id !== selectedExamFilter) {
        return false;
      }

      // 3. Year Filter
      if (selectedYearFilter !== 'ALL' && String(job.year) !== selectedYearFilter) {
        return false;
      }

      // 4. Tier Filter
      if (selectedTierFilter !== 'ALL' && job.tier !== selectedTierFilter) {
        return false;
      }

      // 5. Shift Filter
      if (selectedShiftFilter !== 'ALL' && job.shift !== selectedShiftFilter) {
        return false;
      }

      // 6. Status Filter
      if (selectedStatusFilter === 'active') {
        if (session.classification === 'SOURCE_REMOVED' || session.job.is_source_removed || session.job.is_archived || session.classification === 'ARCHIVED') {
          return false;
        }
      } else if (selectedStatusFilter !== 'ALL') {
        if (selectedStatusFilter === 'published' && session.classification !== 'PUBLISHED' && session.classification !== 'PUBLISHED_WITH_PDF') {
          return false;
        }
        if (selectedStatusFilter === 'draft' && session.classification !== 'DRAFT') {
          return false;
        }
        if (selectedStatusFilter === 'failed' && session.classification !== 'FAILED') {
          return false;
        }
        if (selectedStatusFilter === 'source_removed' && session.classification !== 'SOURCE_REMOVED') {
          return false;
        }
        if (selectedStatusFilter === 'archived' && session.classification !== 'ARCHIVED') {
          return false;
        }
      }

      // 7. Date Filter (Independent session timestamp evaluation)
      const matchesDate = matchesDateFilter(job.created_at, dateQuickFilter, {
        start: customStartDate,
        end: customEndDate,
      });
      if (!matchesDate) return false;

      return true;
    });
  }, [
    enrichedSessions,
    searchQuery,
    selectedExamFilter,
    selectedYearFilter,
    selectedTierFilter,
    selectedShiftFilter,
    selectedStatusFilter,
    dateQuickFilter,
    customStartDate,
    customEndDate,
  ]);

  // Group filtered sessions strictly by Exam (while keeping every session independent inside)
  const groupedByExam = useMemo(() => {
    const map = new Map<string, { examId: string; examName: string; sessions: EnrichedPyqSession[] }>();

    filteredSessions.forEach((session) => {
      const examId = session.job.exam_id;
      if (!map.has(examId)) {
        map.set(examId, {
          examId,
          examName: session.examName,
          sessions: [],
        });
      }
      map.get(examId)!.sessions.push(session);
    });

    return Array.from(map.values());
  }, [filteredSessions]);

  // Selection Handlers
  const handleToggleSession = (jobId: string) => {
    const next = new Set(selectedJobIds);
    if (next.has(jobId)) {
      next.delete(jobId);
    } else {
      next.add(jobId);
    }
    setSelectedJobIds(next);
  };

  const handleSelectAllFiltered = () => {
    if (selectedJobIds.size === filteredSessions.length && filteredSessions.length > 0) {
      setSelectedJobIds(new Set());
    } else {
      const allIds = new Set(filteredSessions.map((s) => s.job.id));
      setSelectedJobIds(allIds);
    }
  };

  const handleSelectAllInExam = (examSessions: EnrichedPyqSession[]) => {
    const next = new Set(selectedJobIds);
    const allInExamSelected = examSessions.every((s) => next.has(s.job.id));

    if (allInExamSelected) {
      examSessions.forEach((s) => next.delete(s.job.id));
    } else {
      examSessions.forEach((s) => next.add(s.job.id));
    }
    setSelectedJobIds(next);
  };

  // Modal Triggers
  const handleTriggerBulkRemoval = () => {
    const targets = enrichedSessions.filter((s) => selectedJobIds.has(s.job.id));
    if (targets.length === 0) return;
    setTargetRemovalSessions(targets);
    setIsRemoveModalOpen(true);
  };

  const handleTriggerSingleRemoval = (session: EnrichedPyqSession) => {
    setTargetRemovalSessions([session]);
    setIsRemoveModalOpen(true);
  };

  // Removal Execution
  const handleConfirmRemoval = async () => {
    if (targetRemovalSessions.length === 0) return;

    setRemoving(true);
    try {
      const jobIds = targetRemovalSessions.map((s) => s.job.id);
      const res = await fetch('/api/admin/pyq/remove-source', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobIds }),
      });

      const data = await safeParseApiResponse(res);
      if (!res.ok) {
        throw new Error(data?.error || `Removal failed (HTTP ${res.status})`);
      }

      alert(data.message || `Successfully processed ${jobIds.length} source session(s).`);
      setIsRemoveModalOpen(false);
      setSelectedJobIds(new Set());
      await loadData();
    } catch (err: any) {
      alert(`Removal Error: ${err.message}`);
    } finally {
      setRemoving(false);
    }
  };

  const handleArchiveSession = async (jobId: string, paperId?: string) => {
    if (!window.confirm('Are you sure you want to archive this session? It will be hidden from the active management view.')) return;
    try {
      const res = await fetch('/api/admin/content/bulk-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'archive',
          jobId,
          paperId,
        }),
      });
      const data = await safeParseApiResponse(res);
      if (!res.ok) throw new Error(data?.error || 'Failed to archive session');
      alert('Session archived successfully.');
      await loadData();
    } catch (e: any) {
      alert(`Archive error: ${e.message}`);
    }
  };

  const handleBulkArchive = async () => {
    if (selectedJobIds.size === 0) return;
    if (!window.confirm(`Are you sure you want to archive ${selectedJobIds.size} selected session(s)?`)) return;
    try {
      for (const jId of selectedJobIds) {
        await fetch('/api/admin/content/bulk-action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'archive',
            jobId: jId,
          }),
        });
      }
      alert(`Successfully archived ${selectedJobIds.size} session(s).`);
      setSelectedJobIds(new Set());
      await loadData();
    } catch (e: any) {
      alert(`Archive error: ${e.message}`);
    }
  };

  return (
    <div className="space-y-6 pb-28">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-[11px] font-extrabold uppercase tracking-wider mb-1">
            <Layers className="w-3.5 h-3.5" />
            <span>Content Session Management</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Earlier PDF imports
          </h1>
          <p className="text-xs text-slate-500">
            Organized exam-wise and upload-session-wise. Manage import sessions, inspect published question papers, and safely remove source assets.
          </p>
        </div>

        <div className="flex items-center space-x-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsStructuredModalOpen(true)}
            className="px-4 py-2.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs border border-slate-300 shadow-xs flex items-center space-x-2 transition-all"
          >
            <FileCode className="w-4 h-4 text-brand-600" />
            <span>Import JSON / ZIP</span>
          </button>

          <Link
            href="/admin/questions/import?type=pyq"
            className="px-4 py-2.5 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/25 flex items-center space-x-2 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Upload PYQ PDF</span>
          </Link>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by filename, exam name, B-code, or session ID..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900 focus:bg-white focus:border-brand-500 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Quick Date Filters */}
          <div className="flex items-center space-x-1 overflow-x-auto pb-1 md:pb-0">
            {(
              [
                { key: 'all', label: 'All Dates' },
                { key: 'today', label: 'Today' },
                { key: 'yesterday', label: 'Yesterday' },
                { key: 'last_7_days', label: 'Last 7 Days' },
                { key: 'this_month', label: 'This Month' },
                { key: 'custom', label: 'Custom' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setDateQuickFilter(tab.key)}
                className={`px-3 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
                  dateQuickFilter === tab.key
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Date Range Row */}
        {dateQuickFilter === 'custom' && (
          <div className="flex items-center space-x-3 pt-2 border-t border-slate-100 text-xs">
            <span className="font-bold text-slate-600">Custom Date Range:</span>
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="p-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="p-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
            />
          </div>
        )}

        {/* Secondary Filters Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-3 border-t border-slate-100 text-xs">
          
          {/* Target Exam Filter */}
          <div>
            <label className="font-extrabold text-slate-600 block mb-1">Target Exam</label>
            <select
              value={selectedExamFilter}
              onChange={(e) => setSelectedExamFilter(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-800"
            >
              <option value="ALL">All Exams ({exams.length})</option>
              {exams.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </div>

          {/* Year Filter */}
          <div>
            <label className="font-extrabold text-slate-600 block mb-1">Year</label>
            <select
              value={selectedYearFilter}
              onChange={(e) => setSelectedYearFilter(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-800"
            >
              <option value="ALL">All Years</option>
              {availableYears.map((y) => (
                <option key={y} value={String(y)}>{y}</option>
              ))}
            </select>
          </div>

          {/* Tier / Stage Filter */}
          <div>
            <label className="font-extrabold text-slate-600 block mb-1">Tier / Stage</label>
            <select
              value={selectedTierFilter}
              onChange={(e) => setSelectedTierFilter(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-800"
            >
              <option value="ALL">All Tiers</option>
              {availableTiers.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          {/* Shift Filter */}
          <div>
            <label className="font-extrabold text-slate-600 block mb-1">Shift</label>
            <select
              value={selectedShiftFilter}
              onChange={(e) => setSelectedShiftFilter(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-800"
            >
              <option value="ALL">All Shifts</option>
              {availableShifts.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="font-extrabold text-slate-600 block mb-1">Status</label>
            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-800"
            >
              <option value="active">Active Sessions</option>
              <option value="ALL">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft / In Review</option>
              <option value="source_removed">Source Removed</option>
              <option value="archived">Archived</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>

        {/* Action Header bar inside filters */}
        <div className="flex items-center justify-between pt-2 text-xs font-bold text-slate-500">
          <div className="flex items-center space-x-2">
            <span>Showing <strong className="text-slate-900">{filteredSessions.length}</strong> independent content session(s) across <strong className="text-slate-900">{groupedByExam.length}</strong> exam(s)</span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleSelectAllFiltered}
              className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center space-x-1.5 transition-all"
            >
              {selectedJobIds.size === filteredSessions.length && filteredSessions.length > 0 ? (
                <CheckSquare className="w-3.5 h-3.5 text-brand-600" />
              ) : (
                <Square className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>{selectedJobIds.size === filteredSessions.length && filteredSessions.length > 0 ? 'Deselect All' : 'Select All'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Sessions Grouped by Exam */}
      {loading ? (
        <div className="p-16 text-center space-y-3 bg-white rounded-3xl border border-slate-200">
          <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Loading Exam Content Sessions...</p>
        </div>
      ) : groupedByExam.length === 0 ? (
        <div className="p-16 text-center space-y-3 bg-white rounded-3xl border border-slate-200">
          <FileText className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-black text-slate-800">No Content Sessions Found</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            No imported PYQ papers matched your active search or filters. Try adjusting your search query or upload a new PDF.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByExam.map((examGroup) => {
            const allInExamSelected = examGroup.sessions.every((s) => selectedJobIds.has(s.job.id));

            return (
              <div
                key={examGroup.examId}
                className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden"
              >
                {/* Exam Section Header */}
                <div className="bg-slate-50/80 px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center space-x-3">
                    <button
                      type="button"
                      onClick={() => handleSelectAllInExam(examGroup.sessions)}
                      className="text-slate-600 hover:text-brand-600 transition-colors"
                      title={allInExamSelected ? 'Deselect all in this exam' : 'Select all in this exam'}
                    >
                      {allInExamSelected ? (
                        <CheckSquare className="w-5 h-5 text-brand-600" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-400" />
                      )}
                    </button>
                    <div>
                      <h2 className="text-base font-black text-slate-900 tracking-tight flex items-center space-x-2">
                        <span>{examGroup.examName}</span>
                        <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                          {examGroup.sessions.length} session{examGroup.sessions.length === 1 ? '' : 's'}
                        </span>
                      </h2>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 text-xs">
                    <button
                      type="button"
                      onClick={() => handleSelectAllInExam(examGroup.sessions)}
                      className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold transition-all text-xs"
                    >
                      {allInExamSelected ? 'Deselect Exam' : `Select All in ${examGroup.examName}`}
                    </button>
                  </div>
                </div>

                {/* Independent Session Items (NEVER MERGED) */}
                <div className="divide-y divide-slate-100">
                  {examGroup.sessions.map((session) => {
                    const { job, linkedPaper, formattedCreatedAt, questionCount, classification, hasSolvedPdf } = session;
                    const isSelected = selectedJobIds.has(job.id);

                    const statusBadgeColors: Record<string, string> = {
                      PUBLISHED_WITH_PDF: 'bg-emerald-50 text-emerald-800 border-emerald-300',
                      PUBLISHED: 'bg-blue-50 text-blue-800 border-blue-300',
                      DRAFT: 'bg-amber-50 text-amber-900 border-amber-300',
                      PROCESSING: 'bg-purple-50 text-purple-700 border-purple-200 animate-pulse',
                      FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
                      SOURCE_REMOVED: 'bg-slate-100 text-slate-700 border-slate-300',
                      ARCHIVED: 'bg-slate-200 text-slate-700 border-slate-300',
                    };

                    const statusLabels: Record<string, string> = {
                      PUBLISHED_WITH_PDF: 'Published · PDF Attached',
                      PUBLISHED: 'Published',
                      DRAFT: 'Draft / In Review',
                      PROCESSING: 'Processing AI',
                      FAILED: 'Failed',
                      SOURCE_REMOVED: 'Source Removed · Published Preserved',
                      ARCHIVED: 'Archived Session',
                    };

                    return (
                      <div
                        key={job.id}
                        className={`p-5 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                          isSelected ? 'bg-brand-50/30' : 'hover:bg-slate-50/50'
                        }`}
                      >
                        {/* Left Info Column */}
                        <div className="flex items-start space-x-3.5 min-w-0">
                          {/* Individual Session Checkbox */}
                          <button
                            type="button"
                            onClick={() => handleToggleSession(job.id)}
                            className="mt-1 shrink-0 text-slate-400 hover:text-brand-600 transition-colors"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-5 h-5 text-brand-600" />
                            ) : (
                              <Square className="w-5 h-5 text-slate-300" />
                            )}
                          </button>

                          <div className="space-y-1.5 min-w-0">
                            {/* Timestamp & Exam Session */}
                            <div className="flex items-center space-x-2 flex-wrap gap-y-1 text-xs">
                              <span className="font-black text-slate-900 flex items-center space-x-1.5">
                                <Clock className="w-3.5 h-3.5 text-slate-400" />
                                <span>{formattedCreatedAt.combined}</span>
                              </span>
                              <span className="text-slate-300">•</span>
                              <span className="font-extrabold text-slate-700">
                                {job.year} · {job.tier} · {job.shift}
                              </span>
                              {job.exam_date && (
                                <>
                                  <span className="text-slate-300">•</span>
                                  <span className="text-slate-500 font-medium">Exam Date: {job.exam_date}</span>
                                </>
                              )}
                            </div>

                            {/* Source File Info & Question Count */}
                            <div className="flex items-center space-x-2 text-xs text-slate-500 flex-wrap gap-y-1">
                              <div className="font-bold text-slate-800 flex items-center space-x-1 truncate max-w-md">
                                <FileText className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                                <span className="truncate">Source: {job.pdf_filename}</span>
                              </div>
                              <span className="text-slate-300">•</span>
                              <span className="font-extrabold text-slate-800">
                                {questionCount > 0 ? `${questionCount} Questions` : '0 Questions'}
                              </span>
                              {linkedPaper?.admin_code && (
                                <>
                                  <span className="text-slate-300">•</span>
                                  <span className="px-1.5 py-0.5 rounded bg-slate-100 border text-[10px] font-mono text-slate-600">
                                    Paper: {linkedPaper.admin_code}
                                  </span>
                                </>
                              )}
                            </div>

                            {/* Status Pills */}
                            <div className="flex items-center space-x-2 pt-0.5 flex-wrap gap-y-1">
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${statusBadgeColors[classification] || 'bg-slate-100'}`}>
                                {statusLabels[classification] || classification}
                              </span>

                              {hasSolvedPdf ? (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-extrabold text-[10px] uppercase flex items-center space-x-1">
                                  <CheckCircle2 className="w-2.5 h-2.5" />
                                  <span>Solved PDF Ready</span>
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-500 font-bold text-[10px] uppercase">
                                  PDF Not Generated
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right Action Buttons */}
                        <div className="flex items-center space-x-2 shrink-0 self-end md:self-center">
                          {hasSolvedPdf && (
                            <>
                              <a
                                href={`/api/admin/pdf/download?jobId=${job.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center space-x-1 transition-all"
                                title="View official solved PDF booklet"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>View PDF</span>
                              </a>

                              <a
                                href={`/api/admin/pdf/download?jobId=${job.id}&download=true`}
                                download
                                className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs flex items-center space-x-1 transition-all shadow-2xs"
                                title="Download official solved PDF booklet"
                              >
                                <Download className="w-3 h-3 text-emerald-600" />
                                <span>Download</span>
                              </a>
                            </>
                          )}

                          {linkedPaper?.slug && (session.classification === 'PUBLISHED' || session.classification === 'PUBLISHED_WITH_PDF' || session.classification === 'SOURCE_REMOVED') && (
                            <Link
                              href={`/pyqs/${linkedPaper.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs flex items-center space-x-1 transition-all shadow-2xs"
                              title="Open live student test interface"
                            >
                              <Eye className="w-3 h-3 text-emerald-600" />
                              <span>Live Site ↗</span>
                            </Link>
                          )}

                          <Link
                            href={`/admin/pyqs/process/${job.id}`}
                            className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center space-x-1 transition-all"
                          >
                            <span>Review</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleTriggerSingleRemoval(session)}
                            title="Remove uploaded source document and staging data"
                            className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-700 font-bold text-xs flex items-center space-x-1 transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                            <span>Remove Source</span>
                          </button>

                          {!session.job.is_archived && session.classification !== 'ARCHIVED' && (
                            <button
                              type="button"
                              onClick={() => handleArchiveSession(session.job.id, linkedPaper?.id)}
                              title="Archive this session"
                              className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs flex items-center space-x-1 transition-all"
                            >
                              <span>Archive</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sticky Bottom Bulk-Action Toolbar */}
      {selectedJobIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white px-6 py-3.5 rounded-3xl shadow-2xl backdrop-blur-md border border-slate-700 flex flex-wrap items-center justify-between gap-3 max-w-2xl w-[92%] mx-auto animate-in fade-in slide-in-from-bottom-4">
          <div className="flex-1 font-extrabold text-xs flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-brand-500 animate-pulse" />
            <span>{selectedJobIds.size} session{selectedJobIds.size === 1 ? '' : 's'} selected</span>
          </div>

          <div className="flex items-center space-x-2 flex-wrap gap-y-1">
            <button
              type="button"
              onClick={handleTriggerBulkRemoval}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/30 flex items-center space-x-1.5 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove Source Files</span>
            </button>

            <button
              type="button"
              onClick={handleBulkArchive}
              className="px-3.5 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs shadow-md flex items-center space-x-1.5 transition-all"
            >
              <span>Archive Selected</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedJobIds(new Set())}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-xs transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Safety Confirmation Modal for Source Removal */}
      {isRemoveModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 max-h-[90vh] flex flex-col">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="space-y-2 min-w-0">
              <h3 className="text-lg font-black text-slate-900">
                Remove {targetRemovalSessions.length} source session{targetRemovalSessions.length === 1 ? '' : 's'}?
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                The following uploaded source documents and temporary ingestion staging data will be safely removed:
              </p>
            </div>

            {/* List of Affected Sessions */}
            <div className="overflow-y-auto max-h-52 space-y-2 pr-1 border border-slate-100 rounded-2xl p-2 bg-slate-50 text-xs">
              {targetRemovalSessions.map((session) => (
                <div
                  key={session.job.id}
                  className="p-3 bg-white rounded-xl border border-slate-200/80 shadow-2xs space-y-1"
                >
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span>{session.examName} ({session.job.year} · {session.job.shift})</span>
                    <span className="text-[10px] text-slate-400 font-mono">{session.formattedCreatedAt.combined}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    File: <span className="font-semibold text-slate-700">{session.job.pdf_filename}</span>
                  </div>
                  <div className="flex items-center space-x-2 text-[10px]">
                    <span className="font-bold text-slate-600">{session.questionCount} Questions</span>
                    <span className="text-slate-300">•</span>
                    <span className="font-bold text-emerald-700 capitalize">{session.classification.replace(/_/g, ' ')}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Strict Preservation Notice */}
            <div className="p-3.5 rounded-2xl bg-emerald-50/90 border border-emerald-200 text-xs text-emerald-900 space-y-1 shrink-0">
              <div className="font-extrabold flex items-center space-x-1.5 text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Published Content & PDF Protection Guarantee:</span>
              </div>
              <p className="text-emerald-700 leading-normal text-[11px]">
                Published questions, question UUIDs, A-codes, B-codes, option images, explanation images, and generated solved PDF booklets will <strong>NOT</strong> be deleted and remain active for students.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100 shrink-0">
              <button
                type="button"
                onClick={() => setIsRemoveModalOpen(false)}
                disabled={removing}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRemoval}
                disabled={removing}
                className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-rose-600/25 flex items-center space-x-2 transition-all"
              >
                {removing ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Removing Sources...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Selected Sources ({targetRemovalSessions.length})</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Structured / ZIP Import Modal */}
      <StructuredImportModal
        isOpen={isStructuredModalOpen}
        onClose={() => setIsStructuredModalOpen(false)}
        exams={exams}
        onImportComplete={loadData}
      />

    </div>
  );
}

export default function AdminPyqContentManagementPage() {
  return (
    <React.Suspense
      fallback={
        <div className="p-16 text-center space-y-3 bg-white rounded-3xl border border-slate-200">
          <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Loading Content Management...</p>
        </div>
      }
    >
      <AdminPyqContentManagementInner />
    </React.Suspense>
  );
}
