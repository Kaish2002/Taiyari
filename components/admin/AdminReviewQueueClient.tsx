'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  CheckSquare, 
  Square,
  Search, 
  Filter, 
  Clock, 
  Sparkles, 
  FileQuestion, 
  BookOpen, 
  FolderPlus, 
  FileCheck, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Eye, 
  MessageSquare, 
  Send, 
  ChevronLeft, 
  ChevronRight, 
  User, 
  Calendar, 
  Tag, 
  Layers, 
  RotateCcw,
  Check,
  ArrowRight,
  ShieldCheck,
  Archive,
  ExternalLink,
  AlertTriangle
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { publishDraftQuestions } from '@/lib/questions/questionContainers';
import { useAuth } from '@/lib/context/AuthContext';
import { logAdminActivity } from '@/lib/admin/rbac';
import { ContentStatus, ContentReview } from '@/lib/types';
import { formatDate } from '@/lib/utils/formatters';
import { attachAdminCodes, attachAnswers } from '@/lib/admin/browserColumns';

export interface ReviewQueueItem {
  id: string;
  contentType: 'current_affairs' | 'questions' | 'study_materials' | 'mock_tests' | 'practice_sets' | 'live_forms';
  title: string;
  subtitle?: string;
  category?: string;
  examName?: string;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
  created_by?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  published_by?: string | null;
  published_at?: string | null;
  review_feedback?: string | null;
  rawItem: any;
}

const CONTENT_TYPE_CONFIG = {
  current_affairs: { label: 'Current Affairs', icon: Sparkles, color: 'text-amber-600 bg-amber-50 border-amber-200' },
  questions: { label: 'Question Bank', icon: FileQuestion, color: 'text-blue-600 bg-blue-50 border-blue-200' },
  study_materials: { label: 'Study Material', icon: BookOpen, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  mock_tests: { label: 'Mock Test', icon: Clock, color: 'text-purple-600 bg-purple-50 border-purple-200' },
  practice_sets: { label: 'Practice Set', icon: FolderPlus, color: 'text-indigo-600 bg-indigo-50 border-indigo-200' },
  live_forms: { label: 'Live Govt Form', icon: FileCheck, color: 'text-rose-600 bg-rose-50 border-rose-200' },
};

const STATUS_BADGE = {
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  in_review: 'bg-amber-100 text-amber-800 border-amber-200 animate-pulse',
  changes_requested: 'bg-rose-100 text-rose-800 border-rose-200',
  approved: 'bg-blue-100 text-blue-800 border-blue-200',
  published: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  archived: 'bg-slate-200 text-slate-600 border-slate-300',
};

export function AdminReviewQueueClient() {
  const { user, isSuperAdmin, isAdmin, can } = useAuth();
  const [items, setItems] = useState<ReviewQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ContentStatus | 'all'>('in_review');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [notification, setNotification] = useState<{ message: string; error?: boolean } | null>(null);

  // Bulk Selection & Action States
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [bulkProcessing, setBulkProcessing] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [bulkFeedbackText, setBulkFeedbackText] = useState('');
  const [validationIssues, setValidationIssues] = useState<{ itemId: string; title: string; adminCode?: string; issues: string[] }[]>([]);
  const [pendingBulkAction, setPendingBulkAction] = useState<'approve' | 'publish' | 'approve_and_publish' | null>(null);
  const [showPreFlightModal, setShowPreFlightModal] = useState(false);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({
    in_review: 0,
    changes_requested: 0,
    approved: 0,
    draft: 0,
    published: 0,
    all: 0,
  });

  // Review & Preview Modal
  const [selectedItem, setSelectedItem] = useState<ReviewQueueItem | null>(null);
  const [reviewHistory, setReviewHistory] = useState<ContentReview[]>([]);
  const [reviewComment, setReviewComment] = useState('');
  const [actionProcessing, setActionProcessing] = useState(false);

  // Pagination
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const canReview = isSuperAdmin || isAdmin || can('review_content');
  const canPublish = isSuperAdmin || isAdmin || can('publish_content');

  useEffect(() => {
    fetchReviewQueue();
    fetchStatusCounts();
  }, [activeTab, typeFilter, searchQuery]);

  const showNotification = (message: string, error = false) => {
    setNotification({ message, error });
    setTimeout(() => setNotification(null), 3500);
  };

  const fetchStatusCounts = async () => {
    try {
      const statuses: ContentStatus[] = ['in_review', 'changes_requested', 'approved', 'draft', 'published'];
      const countsMap: Record<string, number> = { all: 0 };

      await Promise.all(
        statuses.map(async (st) => {
          const { count } = await supabase
            .from('questions')
            .select('*', { count: 'exact', head: true })
            .eq('status', st);
          countsMap[st] = count || 0;
          countsMap.all = (countsMap.all || 0) + (count || 0);
        })
      );
      setStatusCounts(countsMap);
    } catch (e) {
      console.error('Error fetching status counts:', e);
    }
  };

  const fetchReviewQueue = async () => {
    setLoading(true);
    try {
      const queueList: ReviewQueueItem[] = [];

      // Helper to query each content table
      const queryTable = async (
        tableName: string, 
        contentType: ReviewQueueItem['contentType'], 
        titleField: string, 
        extraFields = ''
      ) => {
        let q = supabase
          .from(tableName)
          .select(`id, ${titleField}, status, created_at, updated_at, created_by, reviewed_by, reviewed_at, published_by, published_at, review_feedback ${extraFields}`);

        if (activeTab !== 'all') {
          q = q.eq('status', activeTab);
        }
        if (searchQuery.trim()) {
          q = q.ilike(titleField, `%${searchQuery.trim()}%`);
        }

        const { data: rawData, error } = await q.order('updated_at', { ascending: false }).limit(200);
        if (error) console.error(`Review queue: could not load ${tableName}:`, error);
        const data = !error && rawData && tableName === 'questions'
          ? await attachAdminCodes('questions', await attachAnswers(rawData as any[]))
          : rawData;
        if (!error && data) {
          data.forEach((row: any) => {
            queueList.push({
              id: row.id,
              contentType,
              title: row[titleField] || 'Untitled Item',
              subtitle: row.description || row.explanation || row.organization || null,
              category: row.category || row.resource_type || null,
              status: (row.status as ContentStatus) || 'published',
              created_at: row.created_at,
              updated_at: row.updated_at,
              created_by: row.created_by,
              reviewed_by: row.reviewed_by,
              reviewed_at: row.reviewed_at,
              published_by: row.published_by,
              published_at: row.published_at,
              review_feedback: row.review_feedback,
              rawItem: row,
            });
          });
        }
      };

      const promises = [];
      if (typeFilter === 'all' || typeFilter === 'current_affairs') {
        promises.push(queryTable('current_affairs', 'current_affairs', 'title', ', category, content, youtube_url'));
      }
      if (typeFilter === 'all' || typeFilter === 'questions') {
        promises.push(queryTable('questions', 'questions', 'question_text', ', difficulty, pyq_paper_id, question_number, job_id'));
      }
      if (typeFilter === 'all' || typeFilter === 'study_materials') {
        promises.push(queryTable('study_materials', 'study_materials', 'title', ', description, resource_type, file_url'));
      }
      if (typeFilter === 'all' || typeFilter === 'mock_tests') {
        promises.push(queryTable('mock_tests', 'mock_tests', 'title', ', description, duration_minutes, total_marks'));
      }
      if (typeFilter === 'all' || typeFilter === 'practice_sets') {
        promises.push(queryTable('practice_sets', 'practice_sets', 'title', ', description, difficulty, total_questions'));
      }
      if (typeFilter === 'all' || typeFilter === 'live_forms') {
        promises.push(queryTable('live_forms', 'live_forms', 'title', ', organization, category, application_last_date'));
      }

      await Promise.all(promises);

      // Sort aggregated list by updated_at descending
      queueList.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
      setItems(queueList);
      setPage(1);
    } catch (err) {
      console.error('Error fetching review queue:', err);
      showNotification('Failed to fetch review queue items', true);
    } finally {
      setLoading(false);
    }
  };

  const toggleItemSelect = (id: string) => {
    const next = new Set(selectedItemIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedItemIds(next);
  };

  const handleSelectAllCurrentPage = () => {
    if (paginatedItems.length === 0) return;
    const allPageSelected = paginatedItems.every((item) => selectedItemIds.has(item.id));
    const next = new Set(selectedItemIds);
    if (allPageSelected) {
      paginatedItems.forEach((item) => next.delete(item.id));
    } else {
      paginatedItems.forEach((item) => next.add(item.id));
    }
    setSelectedItemIds(next);
  };

  const handleSelectAllQueue = () => {
    if (items.length === 0) return;
    const allSelected = items.length > 0 && items.every((item) => selectedItemIds.has(item.id));
    if (allSelected) {
      setSelectedItemIds(new Set());
    } else {
      setSelectedItemIds(new Set(items.map((i) => i.id)));
    }
  };

  const handleInitiateBulkAction = (action: 'approve' | 'publish' | 'approve_and_publish') => {
    if (selectedItemIds.size === 0) return;

    // Run Pre-Flight Validation across selected items
    const detectedIssues: { itemId: string; title: string; adminCode?: string; issues: string[] }[] = [];
    selectedItemIds.forEach((id) => {
      const item = items.find((i) => i.id === id);
      if (!item) return;

      const itemIssues: string[] = [];
      const raw = item.rawItem;

      if (item.contentType === 'questions') {
        if (!raw?.correct_option || String(raw.correct_option).trim() === '') {
          itemIssues.push('Missing correct answer option (Key)');
        }
        if (!raw?.explanation || String(raw.explanation).trim() === '') {
          itemIssues.push('Missing explanation');
        }
        if (!item.title || item.title.trim().length < 5) {
          itemIssues.push('Incomplete or missing question text');
        }
      } else {
        if (!item.title || item.title.trim().length < 3) {
          itemIssues.push('Title is missing or too short');
        }
      }

      if (itemIssues.length > 0) {
        detectedIssues.push({
          itemId: item.id,
          title: item.title,
          adminCode: raw?.admin_code,
          issues: itemIssues,
        });
      }
    });

    if (detectedIssues.length > 0) {
      setValidationIssues(detectedIssues);
      setPendingBulkAction(action);
      setShowPreFlightModal(true);
    } else {
      handleExecuteBulkAction(action);
    }
  };

  const handleExecuteBulkAction = async (action: 'approve' | 'publish' | 'approve_and_publish' | 'request_changes') => {
    if (selectedItemIds.size === 0) return;

    if (action === 'request_changes' && !bulkFeedbackText.trim()) {
      showNotification('Please enter feedback explaining the changes required.', true);
      return;
    }

    setBulkProcessing(true);
    try {
      // The endpoint updates one kind of content at a time
      const groups = new Map<string, string[]>();
      for (const item of items) {
        if (selectedItemIds.has(item.id)) {
          groups.set(item.contentType, [...(groups.get(item.contentType) || []), item.id]);
        }
      }
      const messages: string[] = [];
      for (const [contentType, itemIds] of groups) {
        const res = await fetch('/api/admin/content/bulk-action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, contentType, itemIds, feedback: bulkFeedbackText.trim() || undefined }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data?.error || `Bulk action failed with status ${res.status}`);
        }
        messages.push(data.message);
      }

      showNotification(messages.filter(Boolean).join(' ') || `Successfully processed ${selectedItemIds.size} item(s)!`);
      setSelectedItemIds(new Set());
      setShowFeedbackModal(false);
      setBulkFeedbackText('');
      await Promise.all([fetchReviewQueue(), fetchStatusCounts()]);
    } catch (err: any) {
      showNotification(err.message || 'Bulk action failed', true);
    } finally {
      setBulkProcessing(false);
    }
  };

  const handleSessionBulkAction = async (action: 'approve' | 'publish' | 'approve_and_publish', jobId?: string, paperId?: string) => {
    setBulkProcessing(true);
    try {
      const res = await fetch('/api/admin/content/bulk-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          jobId,
          paperId,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data?.error || `Session action failed with status ${res.status}`);
      }

      showNotification(data.message || `Session action ${action.replace('_', ' ')} completed successfully!`);
      await Promise.all([fetchReviewQueue(), fetchStatusCounts()]);
    } catch (err: any) {
      showNotification(err.message || 'Session action failed', true);
    } finally {
      setBulkProcessing(false);
    }
  };

  // Detect PYQ papers/jobs among items currently loaded
  const pyqSessionsInView = React.useMemo(() => {
    const map = new Map<string, { paperId?: string; jobId?: string; count: number; title: string; adminCode?: string }>();
    items.forEach((item) => {
      const raw = item.rawItem;
      const key = raw?.pyq_paper_id || raw?.job_id;
      if (key) {
        if (!map.has(key)) {
          map.set(key, {
            paperId: raw?.pyq_paper_id,
            jobId: raw?.job_id,
            count: 0,
            title: raw?.pyq_paper_id ? `PYQ Paper (${raw?.admin_code || 'Paper'})` : 'PYQ Ingestion Session',
            adminCode: raw?.admin_code,
          });
        }
        map.get(key)!.count++;
      }
    });
    return Array.from(map.values());
  }, [items]);

  const openReviewModal = async (item: ReviewQueueItem) => {
    setSelectedItem(item);
    setReviewComment('');
    // Fetch review history
    try {
      const { data } = await supabase
        .from('content_reviews')
        .select('*')
        .eq('content_type', item.contentType)
        .eq('content_id', item.id)
        .order('created_at', { ascending: false });

      setReviewHistory(data || []);
    } catch (e) {
      console.error(e);
      setReviewHistory([]);
    }
  };

  const handleReviewAction = async (nextAction: ContentStatus) => {
    if (!selectedItem) return;

    if (nextAction === 'changes_requested' && !reviewComment.trim()) {
      showNotification('Please enter specific feedback explaining what changes are needed.', true);
      return;
    }

    setActionProcessing(true);
    try {
      const now = new Date().toISOString();
      const updatePayload: Record<string, any> = {
        status: nextAction,
        updated_at: now,
      };

      if (nextAction === 'changes_requested' || nextAction === 'approved') {
        updatePayload.reviewed_by = user?.id;
        updatePayload.reviewed_at = now;
        updatePayload.review_feedback = reviewComment.trim() || null;
      }

      if (nextAction === 'published') {
        updatePayload.published_by = user?.id;
        updatePayload.published_at = now;
      }

      // 1. Update the content table
      const { error: updateErr } = await supabase
        .from(selectedItem.contentType)
        .update(updatePayload)
        .eq('id', selectedItem.id);

      if (updateErr) throw updateErr;

      if (nextAction === 'published' && selectedItem.contentType === 'mock_tests') {
        await publishDraftQuestions(supabase, 'mock_test', selectedItem.id);
      }
      if (nextAction === 'published' && selectedItem.contentType === 'practice_sets') {
        await publishDraftQuestions(supabase, 'practice_set', selectedItem.id);
      }

      // 2. Insert into content_reviews log
      await supabase.from('content_reviews').insert([
        {
          content_type: selectedItem.contentType,
          content_id: selectedItem.id,
          reviewer_id: user?.id || null,
          reviewer_email: user?.email || 'admin',
          action: nextAction,
          comment: reviewComment.trim() || null,
          created_at: now,
        },
      ]);

      // 3. Log to admin activity logs
      await logAdminActivity(
        `content.${nextAction}`,
        selectedItem.contentType,
        selectedItem.id,
        {
          title: selectedItem.title,
          comment: reviewComment.trim() || null,
        }
      );

      showNotification(`Item successfully transitioned to ${nextAction.replace('_', ' ')}!`);
      setSelectedItem(null);
      fetchReviewQueue();
    } catch (err: any) {
      console.error(err);
      showNotification(err.message || 'Failed to update content status', true);
    } finally {
      setActionProcessing(false);
    }
  };

  const paginatedItems = items.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.ceil(items.length / pageSize);

  return (
    <div className="space-y-6">
      
      {/* Toast Notification */}
      {notification && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs font-bold shadow-lg animate-in fade-in duration-150 ${
            notification.error ? 'bg-rose-50 text-rose-800 border border-rose-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
          }`}
        >
          <div className="flex items-center space-x-2">
            {notification.error ? <AlertCircle className="w-4 h-4 text-rose-600" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            <span>{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <CheckSquare className="w-6 h-6 text-brand-600" />
            <span>Content Production & Review Queue</span>
          </h1>
          <p className="text-xs text-slate-500">
            Multi-stage editorial pipeline for review, quality feedback, approval, and safe publishing of educational materials.
          </p>
        </div>

        <button
          onClick={fetchReviewQueue}
          disabled={loading}
          className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center space-x-1.5 transition-all self-start sm:self-auto shadow-2xs"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Queue</span>
        </button>
      </div>

      {/* Workflow Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 text-xs font-bold border-b border-slate-200">
        {[
          { id: 'in_review', label: 'Pending Review', count: statusCounts.in_review || items.filter((i) => i.status === 'in_review').length },
          { id: 'changes_requested', label: 'Changes Requested', count: statusCounts.changes_requested || items.filter((i) => i.status === 'changes_requested').length },
          { id: 'approved', label: 'Approved & Ready', count: statusCounts.approved || items.filter((i) => i.status === 'approved').length },
          { id: 'draft', label: 'Drafts', count: statusCounts.draft || items.filter((i) => i.status === 'draft').length },
          { id: 'published', label: 'Published', count: statusCounts.published || items.filter((i) => i.status === 'published').length },
          { id: 'all', label: 'All Items' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl whitespace-nowrap transition-all flex items-center space-x-1.5 ${
              activeTab === tab.id
                ? 'bg-brand-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-brand-100 text-brand-700'
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Session Quick-Action Banners for Ingested PYQs */}
      {pyqSessionsInView.length > 0 && (
        <div className="space-y-3">
          {pyqSessionsInView.map((sess) => (
            <div
              key={sess.paperId || sess.jobId}
              className="p-4 rounded-2xl bg-indigo-50/90 border border-indigo-200 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs"
            >
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-xs shrink-0 shadow-xs">
                  PYQ
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-black text-slate-900 flex items-center space-x-2">
                    <span>{sess.title}</span>
                    <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                      {sess.count} Questions in queue
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-500 truncate">
                    One-click bulk approval & publication for all questions in this session.
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2 shrink-0 flex-wrap gap-y-1">
                <button
                  type="button"
                  onClick={() => handleSessionBulkAction('approve', sess.jobId, sess.paperId)}
                  disabled={bulkProcessing}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center space-x-1 transition-all shadow-xs"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve Entire PYQ</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSessionBulkAction('publish', sess.jobId, sess.paperId)}
                  disabled={bulkProcessing}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center space-x-1 transition-all shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Publish Entire PYQ</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSessionBulkAction('approve_and_publish', sess.jobId, sess.paperId)}
                  disabled={bulkProcessing}
                  className="px-3 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs flex items-center space-x-1 transition-all shadow-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Approve & Publish Session</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full md:w-auto md:flex-1">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search submitted title, question text, or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white font-medium"
            />
          </div>

          <div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-200 bg-white font-semibold"
            >
              <option value="all">All Content Types</option>
              <option value="questions">Question Bank</option>
              <option value="current_affairs">Current Affairs</option>
              <option value="study_materials">Study Materials</option>
              <option value="mock_tests">Mock Tests</option>
              <option value="practice_sets">Practice Sets</option>
              <option value="live_forms">Live Govt Forms</option>
            </select>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0 self-end md:self-center">
          <button
            type="button"
            onClick={handleSelectAllQueue}
            className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center space-x-1.5 transition-all bg-white shadow-2xs"
          >
            {items.length > 0 && items.every((item) => selectedItemIds.has(item.id)) ? (
              <CheckSquare className="w-4 h-4 text-brand-600" />
            ) : (
              <Square className="w-4 h-4 text-slate-400" />
            )}
            <span>
              {items.length > 0 && items.every((item) => selectedItemIds.has(item.id))
                ? `Deselect All (${items.length})`
                : `Select All in Queue (${items.length})`}
            </span>
          </button>

          <button
            type="button"
            onClick={handleSelectAllCurrentPage}
            className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center space-x-1.5 transition-all bg-white shadow-2xs"
          >
            {paginatedItems.length > 0 && paginatedItems.every((item) => selectedItemIds.has(item.id)) ? (
              <CheckSquare className="w-4 h-4 text-brand-600" />
            ) : (
              <Square className="w-4 h-4 text-slate-400" />
            )}
            <span>
              {paginatedItems.length > 0 && paginatedItems.every((item) => selectedItemIds.has(item.id))
                ? 'Deselect Page'
                : 'Select Page'}
            </span>
          </button>
        </div>
      </div>

      {/* Queue Grid */}
      {loading ? (
        <div className="p-16 text-center text-xs text-slate-400">Loading review queue items...</div>
      ) : paginatedItems.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {paginatedItems.map((item) => {
            const config = CONTENT_TYPE_CONFIG[item.contentType] || CONTENT_TYPE_CONFIG.questions;
            const Icon = config.icon;
            const isSelected = selectedItemIds.has(item.id);

            return (
              <div
                key={`${item.contentType}-${item.id}`}
                className={`bg-white p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-4 ${
                  isSelected
                    ? 'border-brand-500 bg-brand-50/20 shadow-md ring-2 ring-brand-500/20'
                    : 'border-slate-200 shadow-xs hover:border-brand-300'
                }`}
              >
                <div className="space-y-3">
                  {/* Category & Status Pill */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleItemSelect(item.id);
                        }}
                        className="text-slate-400 hover:text-brand-600 transition-colors"
                        title={isSelected ? 'Deselect item' : 'Select item'}
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-brand-600" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-300" />
                        )}
                      </button>

                      <span className={`px-2.5 py-1 rounded-lg text-[11px] font-black border flex items-center space-x-1.5 ${config.color}`}>
                        <Icon className="w-3.5 h-3.5" />
                        <span>{config.label}</span>
                      </span>
                    </div>

                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border ${STATUS_BADGE[item.status] || STATUS_BADGE.published}`}>
                      {item.status.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Title & Preview Snippet */}
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug">
                      {item.title}
                    </h3>
                    {item.subtitle && (
                      <p className="text-xs text-slate-400 line-clamp-2 mt-1">
                        {item.subtitle}
                      </p>
                    )}
                  </div>

                  {/* Latest Feedback note if changes requested */}
                  {item.status === 'changes_requested' && item.review_feedback && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] space-y-0.5">
                      <div className="font-bold flex items-center space-x-1">
                        <MessageSquare className="w-3 h-3" />
                        <span>Revision Feedback:</span>
                      </div>
                      <p className="line-clamp-2 italic">{item.review_feedback}</p>
                    </div>
                  )}
                </div>

                {/* Footer Metadata & Review Button */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="flex items-center space-x-1">
                    <Calendar className="w-3 h-3" />
                    <span>{formatDate(item.updated_at)}</span>
                  </span>

                  <button
                    onClick={() => openReviewModal(item)}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-brand-600 text-white font-bold text-xs transition-colors flex items-center space-x-1"
                  >
                    <span>Inspect</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-16 text-center bg-white rounded-3xl border border-dashed border-slate-300 space-y-2">
          <CheckSquare className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700">Queue is Clear</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            No items currently found matching the status filter &quot;{activeTab.replace('_', ' ')}&quot;.
          </p>
        </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="p-4 bg-white rounded-2xl border border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <div>
            Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, items.length)} of {items.length}
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-bold text-slate-800">Page {page} of {totalPages}</span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* REVIEW & INSPECTION MODAL */}
      {/* ========================================================================= */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-3xl w-full shadow-2xl space-y-6 my-8">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b pb-4">
              <div className="flex items-center space-x-2.5">
                <span className={`px-2.5 py-1 rounded-lg text-xs font-black border ${CONTENT_TYPE_CONFIG[selectedItem.contentType]?.color}`}>
                  {CONTENT_TYPE_CONFIG[selectedItem.contentType]?.label}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border ${STATUS_BADGE[selectedItem.status]}`}>
                  {selectedItem.status.replace('_', ' ')}
                </span>
              </div>

              <button onClick={() => setSelectedItem(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Realistic Content Preview */}
            <div className="space-y-4">
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Student-Facing Content Preview
                </div>
                <h2 className="text-lg font-black text-slate-900 leading-snug">
                  {selectedItem.title}
                </h2>

                {selectedItem.rawItem.content && (
                  <div className="text-xs text-slate-700 leading-relaxed max-h-60 overflow-y-auto whitespace-pre-wrap p-3 bg-white rounded-xl border border-slate-200">
                    {selectedItem.rawItem.content}
                  </div>
                )}

                {selectedItem.rawItem.explanation && (
                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1 text-xs">
                    <span className="font-bold text-brand-600">Explanation & Answer:</span>
                    <p className="text-slate-700">{selectedItem.rawItem.explanation}</p>
                    {selectedItem.rawItem.correct_option && (
                      <div className="font-black text-emerald-700 mt-1">
                        Correct Option: {selectedItem.rawItem.correct_option}
                      </div>
                    )}
                  </div>
                )}

                {selectedItem.rawItem.description && !selectedItem.rawItem.content && (
                  <p className="text-xs text-slate-600">{selectedItem.rawItem.description}</p>
                )}
              </div>

              {/* Creator & Review Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-100/80 space-y-0.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Created</span>
                  <div className="font-medium text-slate-800">{formatDate(selectedItem.created_at)}</div>
                </div>

                <div className="p-3 rounded-xl bg-slate-100/80 space-y-0.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Last Updated</span>
                  <div className="font-medium text-slate-800">{formatDate(selectedItem.updated_at)}</div>
                </div>

                <div className="p-3 rounded-xl bg-slate-100/80 space-y-0.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Current Status</span>
                  <div className="font-bold text-slate-900 capitalize">{selectedItem.status.replace('_', ' ')}</div>
                </div>
              </div>

              {/* Review Timeline History */}
              {reviewHistory.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Review History & Feedback Log
                  </div>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {reviewHistory.map((rev) => (
                      <div key={rev.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-slate-800">{rev.reviewer_email}</span>
                          <span className="font-mono text-slate-400">{formatDate(rev.created_at)}</span>
                        </div>
                        <span className="inline-block px-1.5 py-0.2 rounded text-[10px] font-extrabold uppercase bg-slate-200 text-slate-700">
                          {rev.action.replace('_', ' ')}
                        </span>
                        {rev.comment && <p className="text-slate-600 italic">&quot;{rev.comment}&quot;</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Reviewer Action Area */}
              {canReview && (
                <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-200 space-y-3">
                  <div className="text-xs font-bold text-purple-900 flex items-center space-x-1.5">
                    <MessageSquare className="w-4 h-4 text-purple-600" />
                    <span>Editorial Review Feedback / Revision Note</span>
                  </div>

                  <textarea
                    rows={2}
                    placeholder="Provide specific feedback, corrections needed, or approval comments..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-purple-200 bg-white text-xs font-medium focus:ring-purple-500"
                  />

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        disabled={actionProcessing}
                        onClick={() => handleReviewAction('changes_requested')}
                        className="px-4 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold text-xs transition-colors"
                      >
                        Request Changes
                      </button>

                      <button
                        type="button"
                        disabled={actionProcessing}
                        onClick={() => handleReviewAction('approved')}
                        className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors shadow-xs"
                      >
                        Approve Content
                      </button>
                    </div>

                    {canPublish && (
                      <button
                        type="button"
                        disabled={actionProcessing}
                        onClick={() => handleReviewAction('published')}
                        className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors shadow-md shadow-emerald-500/20 flex items-center space-x-1.5"
                      >
                        <Check className="w-4 h-4" />
                        <span>Publish to Live Site</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

            </div>

            <div className="flex justify-end pt-2 border-t">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Sticky Bottom Bulk-Action Toolbar */}
      {selectedItemIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white px-6 py-3.5 rounded-3xl shadow-2xl backdrop-blur-md border border-slate-700 flex flex-wrap items-center justify-between gap-3 max-w-2xl w-[92%] mx-auto animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-center space-x-2 text-xs font-black">
            <span className="w-2.5 h-2.5 rounded-full bg-brand-500 animate-pulse" />
            <span>{selectedItemIds.size} item{selectedItemIds.size === 1 ? '' : 's'} selected</span>
          </div>

          <div className="flex items-center space-x-2 flex-wrap gap-y-1">
            <button
              type="button"
              onClick={() => handleInitiateBulkAction('approve')}
              disabled={bulkProcessing}
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs flex items-center space-x-1 transition-all"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Approve Selected</span>
            </button>

            <button
              type="button"
              onClick={() => handleInitiateBulkAction('publish')}
              disabled={bulkProcessing}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs flex items-center space-x-1 transition-all"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Publish Selected</span>
            </button>

            <button
              type="button"
              onClick={() => handleInitiateBulkAction('approve_and_publish')}
              disabled={bulkProcessing}
              className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-xs flex items-center space-x-1 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Approve & Publish</span>
            </button>

            <button
              type="button"
              onClick={() => setShowFeedbackModal(true)}
              disabled={bulkProcessing}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs flex items-center space-x-1 transition-all"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Request Changes</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedItemIds(new Set())}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-xs transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Bulk Feedback Modal for Request Changes */}
      {showFeedbackModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-black text-slate-900">Request Changes</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Provide feedback explaining what needs to be changed across the <span className="font-bold text-slate-900">{selectedItemIds.size} selected items</span>:
              </p>
            </div>

            <textarea
              rows={3}
              value={bulkFeedbackText}
              onChange={(e) => setBulkFeedbackText(e.target.value)}
              placeholder="E.g., Option formatting issue, missing Hindi translation, or incorrect answer key..."
              className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:bg-white focus:ring-rose-500"
            />

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowFeedbackModal(false);
                  setBulkFeedbackText('');
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleExecuteBulkAction('request_changes')}
                disabled={bulkProcessing || !bulkFeedbackText.trim()}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-rose-600/20 transition-all"
              >
                {bulkProcessing ? 'Submitting...' : 'Submit Feedback'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pre-Flight Validation Warning Modal */}
      {showPreFlightModal && pendingBulkAction && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-start space-x-3.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-black text-slate-900 tracking-tight">
                  Pre-Flight Quality Warning
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  <span className="font-bold text-amber-700">{validationIssues.length}</span> out of{' '}
                  <span className="font-bold text-slate-900">{selectedItemIds.size}</span> selected items have potential quality issues:
                </p>
              </div>
            </div>

            {/* List of issues */}
            <div className="max-h-60 overflow-y-auto space-y-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200">
              {validationIssues.map((v) => (
                <div key={v.itemId} className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                    <span className="truncate max-w-[280px]">{v.title}</span>
                    {v.adminCode && (
                      <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 text-[10px] font-black shrink-0">
                        {v.adminCode}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {v.issues.map((iss, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 text-[10px] font-bold">
                        ⚠️ {iss}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-slate-500">
              Publishing items with missing answers or explanations may lead to student error reports. Do you want to proceed anyway or review them first?
            </p>

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowPreFlightModal(false);
                  setPendingBulkAction(null);
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-all"
              >
                Review Items First
              </button>
              <button
                type="button"
                onClick={() => {
                  const action = pendingBulkAction;
                  setShowPreFlightModal(false);
                  setPendingBulkAction(null);
                  if (action) {
                    handleExecuteBulkAction(action);
                  }
                }}
                disabled={bulkProcessing}
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-md shadow-amber-600/20 transition-all"
              >
                {bulkProcessing ? 'Processing...' : `Proceed & ${pendingBulkAction.replace('_', ' ')} Anyway`}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default AdminReviewQueueClient;
