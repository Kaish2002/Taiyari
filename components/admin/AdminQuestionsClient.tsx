'use client';

import React, { useCallback, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { FileQuestion, Plus, Trash2, Edit3, CheckCircle2, Sparkles, Upload, AlertCircle, AlertTriangle, ChevronLeft, ChevronRight, FolderPlus, Clock, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { useAdminQuestionList } from '@/lib/admin/useAdminQuestionList';
import { getNextQuestionOrder, linkQuestions } from '@/lib/questions/questionContainers';
import { Question, Subject, Topic, Exam, ExamSection, ExamTopic, PracticeSet, MockTest } from '@/lib/types';
import { getExamSections, getExamTopics } from '@/lib/taxonomy';
import { useAuth } from '@/lib/context/AuthContext';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { BulkActionToolbar } from '@/components/admin/BulkActionToolbar';
import { QuestionEditor } from '@/components/admin/QuestionEditor';
import { ClearQuestionBankModal } from '@/components/admin/ClearQuestionBankModal';
import { QuestionBankFilters, type BankFilterChange } from '@/components/admin/QuestionBankFilters';
import { launchedExamsOnly } from '@/lib/exams/launchedExams';
import { isQuestionCheck } from '@/lib/admin/questionChecks';
import type { QuestionCounts } from '@/lib/admin/overview';

export default function AdminQuestionsClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isSuperAdmin } = useAuth();

  // URL Query Parameters
  const examParam = searchParams.get('exam') || searchParams.get('examId') || '';
  const subjectParam = searchParams.get('subject') || searchParams.get('section') || '';
  const topicParam = searchParams.get('topic') || '';
  const searchParam = searchParams.get('search') || '';
  const difficulty = searchParams.get('difficulty') || '';
  const source = searchParams.get('source') || '';
  const paperId = searchParams.get('paper') || '';
  // Old links use ?mode=unclassified
  const show = searchParams.get('check') || searchParams.get('status') || (searchParams.get('mode') === 'unclassified' ? 'topic' : '');

  // Global taxonomy catalogs
  const [exams, setExams] = useState<Exam[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [practiceSets, setPracticeSets] = useState<{ id: string; title: string }[]>([]);
  const [mockTests, setMockTests] = useState<MockTest[]>([]);

  // Active Context Resolution
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [activeSection, setActiveSection] = useState<ExamSection | null>(null);
  const [activeTopic, setActiveTopic] = useState<ExamTopic | null>(null);
  const [contextLoading, setContextLoading] = useState(true);

  const [counts, setCounts] = useState<QuestionCounts | null>(null);
  const [catalogsLoaded, setCatalogsLoaded] = useState(false);
  const [paperTitle, setPaperTitle] = useState('');

  useEffect(() => {
    setPaperTitle('');
    if (!paperId) return;
    supabase.from('pyq_papers').select('title').eq('id', paperId).maybeSingle().then(({ data }) => setPaperTitle(data?.title || ''));
  }, [paperId]);

  // Notifications
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isClearBankModalOpen, setIsClearBankModalOpen] = useState(false);

  // Dependency Warning State (Checking Container References)
  const [dependencyModalOpen, setDependencyModalOpen] = useState(false);
  const [dependencyTargetIds, setDependencyTargetIds] = useState<string[]>([]);
  const [dependencyData, setDependencyData] = useState<{
    questionId: string;
    adminCode?: string;
    publishedMockTests: { id: string; title: string }[];
    publishedPracticeSets: { id: string; title: string }[];
    publishedPyqPaper: { id: string; title: string; slug: string } | null;
  }[]>([]);
  const [checkingDependencies, setCheckingDependencies] = useState(false);
  const [isActionProcessing, setIsActionProcessing] = useState(false);

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState(searchParam);
  useEffect(() => setSearchQuery(searchParam), [searchParam]);
  const [availableSections, setAvailableSections] = useState<ExamSection[]>([]);
  const [availableTopics, setAvailableTopics] = useState<ExamTopic[]>([]);
  const [pageSize, setPageSize] = useState(20);

  const {
    questions,
    totalCount,
    totalPages,
    page: currentPage,
    setPage: setCurrentPage,
    loading: listLoading,
    error: listError,
    reload: reloadList,
  } = useAdminQuestionList(
    {
      check: isQuestionCheck(show) ? show : undefined,
      status: show === 'published' ? show : undefined,
      paperId,
      examId: activeExam?.id,
      sectionId: activeSection?.id,
      topicId: activeTopic?.id,
      difficulty,
      source,
      search: searchQuery,
    },
    pageSize,
    !contextLoading
  );
  // The numbers on the lists follow the same filters as the questions below them
  const countQuery = new URLSearchParams(
    Object.entries({ paperId, examId: activeExam?.id, sectionId: activeSection?.id, topicId: activeTopic?.id, difficulty, source, search: searchQuery.trim() })
      .filter((entry): entry is [string, string] => Boolean(entry[1]))
  ).toString();
  const latestCount = useRef(0);
  const loadCounts = useCallback(async () => {
    const request = ++latestCount.current;
    const res = await fetch(`/api/admin/questions/counts?${countQuery}`).catch(() => null);
    const data = await res?.json().catch(() => null);
    // A slow answer to earlier filters must not replace the current one
    if (request === latestCount.current) setCounts(data?.success ? data.counts : null);
  }, [countQuery]);
  useEffect(() => {
    if (contextLoading) return;
    const timer = setTimeout(loadCounts, 300);
    return () => clearTimeout(timer);
  }, [loadCounts, contextLoading]);
  const reloadQuestions = () => {
    reloadList();
    loadCounts();
  };

  const loadingQuestions = contextLoading || listLoading;

  // Questions stay selected while the admin moves between pages, so remember their content
  const seenQuestions = useRef(new Map<string, Question>());
  useEffect(() => {
    questions.forEach((q) => seenQuestions.current.set(q.id, q));
  }, [questions]);

  // Multi-Selection State
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<Set<string>>(new Set());

  // Modals
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [isBulkAddToSetModalOpen, setIsBulkAddToSetModalOpen] = useState(false);
  const [isBulkAddToTestModalOpen, setIsBulkAddToTestModalOpen] = useState(false);
  const [isBulkEditMetadataModalOpen, setIsBulkEditMetadataModalOpen] = useState(false);
  const [isBulkAssignTaxonomyModalOpen, setIsBulkAssignTaxonomyModalOpen] = useState(false);

  // Bulk Modal Form States
  const [targetSetIdForBulk, setTargetSetIdForBulk] = useState('');
  const [targetTestIdForBulk, setTargetTestIdForBulk] = useState('');
  const [targetSectionForBulk, setTargetSectionForBulk] = useState('General Section');
  const [bulkEditDifficulty, setBulkEditDifficulty] = useState('');

  // Bulk Assign Taxonomy State (for unclassified backlog)
  const [assignExamId, setAssignExamId] = useState('');
  const [assignSectionId, setAssignSectionId] = useState('');
  const [assignTopicId, setAssignTopicId] = useState('');
  const [assignSectionsList, setAssignSectionsList] = useState<ExamSection[]>([]);
  const [assignTopicsList, setAssignTopicsList] = useState<ExamTopic[]>([]);

  const showNotification = (msg: string, isError = false) => {
    if (isError) {
      setActionError(msg);
      setTimeout(() => setActionError(null), 5000);
    } else {
      setActionSuccess(msg);
      setTimeout(() => setActionSuccess(null), 4000);
    }
  };

  // 1. Initial Load: Load exams and background references
  useEffect(() => {
    const loadCatalogs = async () => {
      try {
        const [eRes, sRes, tRes, pRes, mRes] = await Promise.all([
          supabase.from('exams').select('*').order('name', { ascending: true }),
          supabase.from('subjects').select('*').order('name', { ascending: true }),
          supabase.from('topics').select('*').order('name', { ascending: true }),
          supabase.from('practice_sets').select('id, title').order('title', { ascending: true }),
          supabase.from('mock_tests').select('id, title, sections_config').order('title', { ascending: true }),
        ]);

        if (eRes.data) setExams(launchedExamsOnly(eRes.data));
        if (sRes.data) setSubjects(sRes.data);
        if (tRes.data) setTopics(tRes.data);
        if (pRes.data) {
          setPracticeSets(pRes.data);
          if (pRes.data.length > 0) setTargetSetIdForBulk(pRes.data[0].id);
        }
        if (mRes.data) {
          setMockTests(mRes.data as any);
          if (mRes.data.length > 0) setTargetTestIdForBulk(mRes.data[0].id);
        }
      } catch (err: any) {
        console.error('Failed to load catalogs:', err);
      } finally {
        setCatalogsLoaded(true);
      }
    };

    loadCatalogs();
  }, []);

  // 2. The exam, subject and topic named in the address
  useEffect(() => {
    if (!catalogsLoaded) return;
    let isCancelled = false;
    const same = (item: { id: string; slug?: string | null; name: string }, param: string) =>
      item.id === param || item.slug === param || item.name.toLowerCase() === param.toLowerCase();

    (async () => {
      const exam = (examParam && exams.find((e) => same(e, examParam))) || null;
      let sections: ExamSection[] = [];
      let topicList: ExamTopic[] = [];
      let section: ExamSection | null = null;
      try {
        if (exam) sections = await getExamSections(exam.id);
        section = (subjectParam && sections.find((s) => same(s, subjectParam))) || null;
        if (section) topicList = await getExamTopics(section.id);
      } catch (err) {
        console.error('Could not load subjects or topics:', err);
      }
      if (isCancelled) return;
      setActiveExam(exam);
      setAvailableSections(sections);
      setActiveSection(section);
      setAvailableTopics(topicList);
      setActiveTopic((topicParam && topicList.find((t) => same(t, topicParam))) || null);
      setContextLoading(false);
    })();

    return () => {
      isCancelled = true;
    };
  }, [examParam, subjectParam, topicParam, exams, catalogsLoaded]);

  // 3. A different list starts with a clean selection
  useEffect(() => {
    setSelectedQuestionIds(new Set());
  }, [examParam, subjectParam, topicParam, show, paperId]);

  // Large selections are sent in batches: the ids travel in the request URL
  const updateQuestionsInBatches = async (ids: string[], updates: Record<string, unknown>) => {
    for (let i = 0; i < ids.length; i += 100) {
      const { error } = await supabase.from('questions').update(updates).in('id', ids.slice(i, i + 100));
      if (error) throw error;
    }
  };

  /** The filters live in the address, so a list can be bookmarked and Back works. */
  const changeFilters = (change: BankFilterChange & { paper?: string }) => {
    const next = { exam: examParam, subject: subjectParam, topic: topicParam, difficulty, source, show, paper: paperId, ...change };
    const params = new URLSearchParams();
    for (const key of ['exam', 'subject', 'topic', 'difficulty', 'source', 'paper'] as const) if (next[key]) params.set(key, next[key]!);
    if (next.show) params.set(isQuestionCheck(next.show) ? 'check' : 'status', next.show);
    if (searchQuery.trim()) params.set('search', searchQuery.trim());
    router.push(params.size ? `${pathname}?${params}` : pathname, { scroll: false });
  };

  // Save / Update Single Question via QuestionEditor
  const handleSaveQuestion = async (
    payload: any,
    options: { option_key: string; option_text: string; option_text_hi?: string | null; option_image: string | null }[]
  ) => {
    try {
      let qId = editingQuestion?.id;

      // Immutability protection: Never allow client payload to touch admin_code or id
      delete payload.admin_code;
      delete payload.id;

      if (editingQuestion) {
        const { error: qErr } = await supabase.from('questions').update(payload).eq('id', editingQuestion.id);
        if (qErr) throw qErr;

        await supabase.from('question_options').delete().eq('question_id', editingQuestion.id);
      } else {
        const { data: newQ, error: qErr } = await supabase.from('questions').insert(payload).select('id').single();
        if (qErr) throw qErr;
        qId = newQ.id;
      }

      if (qId && options.length > 0) {
        const opts = options.map((o) => ({
          question_id: qId,
          option_key: o.option_key,
          option_text: o.option_text,
          option_text_hi: o.option_text_hi || null,
          option_image: o.option_image,
        }));
        const { error: optErr } = await supabase.from('question_options').insert(opts);
        if (optErr) throw optErr;
      }

      showNotification(editingQuestion ? 'Question updated successfully!' : 'Question added to bank!');
      setIsEditorOpen(false);
      setEditingQuestion(null);
      
      // Reload current scoped questions
      reloadQuestions();
    } catch (err: any) {
      console.error('Error in handleSaveQuestion:', err);
      showNotification(err.message || 'Failed to save question', true);
      throw err;
    }
  };

  const executeArchiveQuestions = async (ids: string[]) => {
    await updateQuestionsInBatches(ids, { status: 'archived', updated_at: new Date().toISOString() });

    showNotification(`Archived ${ids.length} question(s). Historical student attempts preserved.`);
    reloadQuestions();
    setSelectedQuestionIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
  };

  const initiateDeleteQuestions = async (ids: string[]) => {
    if (ids.length === 0) return;
    setCheckingDependencies(true);
    try {
      const res = await fetch('/api/admin/questions/dependencies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionIds: ids }),
      });
      const data = await res.json();
      if (data.success && data.hasPublishedDependencies) {
        // Collect dependency info
        const depList: {
          questionId: string;
          adminCode?: string;
          publishedMockTests: { id: string; title: string }[];
          publishedPracticeSets: { id: string; title: string }[];
          publishedPyqPaper: { id: string; title: string; slug: string } | null;
        }[] = [];

        for (const id of ids) {
          const d = data.dependencies[id];
          if (d && d.hasPublishedDependencies) {
            const q = seenQuestions.current.get(id);
            depList.push({
              questionId: id,
              adminCode: q?.admin_code,
              publishedMockTests: d.publishedMockTests,
              publishedPracticeSets: d.publishedPracticeSets,
              publishedPyqPaper: d.publishedPyqPaper,
            });
          }
        }
        setDependencyTargetIds(ids);
        setDependencyData(depList);
        setDependencyModalOpen(true);
        return;
      }

      // No published dependencies: standard confirmation
      if (ids.length === 1) {
        if (!confirm('Are you sure you want to archive this question? (Historical student attempts and test answers will be preserved)')) return;
      } else {
        if (!confirm(`Are you sure you want to archive ${ids.length} questions? (Historical student attempts and test answers will be preserved)`)) return;
      }

      await executeArchiveQuestions(ids);
    } catch (err: any) {
      console.error('Error checking dependencies:', err);
      if (confirm(`Archive ${ids.length} question(s)?`)) {
        await executeArchiveQuestions(ids);
      }
    } finally {
      setCheckingDependencies(false);
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    await initiateDeleteQuestions([id]);
  };

  const handleRemoveFromContainersOnly = async () => {
    setIsActionProcessing(true);
    try {
      const ids = dependencyTargetIds;
      // 1. Delete from mock_test_questions
      await supabase.from('mock_test_questions').delete().in('question_id', ids);
      // 2. Delete from practice_set_questions
      await supabase.from('practice_set_questions').delete().in('question_id', ids);
      // 3. Unlink from pyq_paper_id
      await supabase.from('questions').update({ pyq_paper_id: null, updated_at: new Date().toISOString() }).in('id', ids);

      showNotification(`Removed ${ids.length} question(s) from published containers. Canonical questions remain preserved in Question Bank.`);
      setDependencyModalOpen(false);
      setDependencyTargetIds([]);
      setDependencyData([]);
    } catch (err: any) {
      showNotification(err.message || 'Failed to remove questions from containers', true);
    } finally {
      setIsActionProcessing(false);
    }
  };

  const handleArchiveAcrossAllContainers = async () => {
    setIsActionProcessing(true);
    try {
      const ids = dependencyTargetIds;
      await executeArchiveQuestions(ids);
      setDependencyModalOpen(false);
      setDependencyTargetIds([]);
      setDependencyData([]);
    } catch (err: any) {
      showNotification(err.message || 'Failed to archive questions', true);
    } finally {
      setIsActionProcessing(false);
    }
  };

  // Multi-select toggle
  const toggleSelectQuestion = (id: string) => {
    setSelectedQuestionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const isPageSelected = questions.length > 0 && questions.every((q) => selectedQuestionIds.has(q.id));
  const toggleSelectPage = (select: boolean) => {
    setSelectedQuestionIds((prev) => {
      const next = new Set(prev);
      questions.forEach((q) => (select ? next.add(q.id) : next.delete(q.id)));
      return next;
    });
  };

  // Adds the selection after the questions already in the set or test, in the order it was made
  const addSelectionTo = async (container: 'practice_set' | 'mock_test', containerId: string, sectionName?: string) => {
    const links = Array.from(selectedQuestionIds).map((id) => ({
      question_id: id,
      section_name: sectionName,
      marks: 2.0,
      negative_marks: 0.5,
    }));
    const startOrder = await getNextQuestionOrder(supabase, container, containerId);
    const added = await linkQuestions(supabase, container, containerId, links, startOrder);
    const already = links.length - added;
    return `Added ${added} questions${already > 0 ? ` (${already} were already there)` : ''}`;
  };

  // Bulk Operations
  const handleExecuteBulkAddToSet = async () => {
    if (!targetSetIdForBulk || selectedQuestionIds.size === 0) return;
    try {
      const summary = await addSelectionTo('practice_set', targetSetIdForBulk);
      showNotification(`${summary} to practice set.`);
      setIsBulkAddToSetModalOpen(false);
      setSelectedQuestionIds(new Set());
    } catch (err: any) {
      showNotification(err.message || 'Failed to add questions to practice set', true);
    }
  };

  const handleExecuteBulkAddToTest = async () => {
    if (!targetTestIdForBulk || selectedQuestionIds.size === 0) return;
    try {
      const summary = await addSelectionTo('mock_test', targetTestIdForBulk, targetSectionForBulk || 'General Section');
      showNotification(`${summary} to mock test.`);
      setIsBulkAddToTestModalOpen(false);
      setSelectedQuestionIds(new Set());
    } catch (err: any) {
      showNotification(err.message || 'Failed to add questions to mock test', true);
    }
  };

  const handleExecuteBulkEditMetadata = async () => {
    if (selectedQuestionIds.size === 0) return;
    try {
      const updates: any = {};
      if (bulkEditDifficulty) updates.difficulty = bulkEditDifficulty;

      if (Object.keys(updates).length === 0) {
        showNotification('Please select at least one field to update.', true);
        return;
      }

      updates.updated_at = new Date().toISOString();
      const ids = Array.from(selectedQuestionIds);

      await updateQuestionsInBatches(ids, updates);

      showNotification(`Updated metadata for ${ids.length} questions!`);
      setIsBulkEditMetadataModalOpen(false);
      setSelectedQuestionIds(new Set());
      reloadQuestions();
    } catch (err: any) {
      showNotification(err.message || 'Failed to update metadata', true);
    }
  };

  // Bulk Assign Taxonomy to Unclassified Questions
  const handleOpenBulkAssignModal = () => {
    if (selectedQuestionIds.size === 0) {
      showNotification('Please select questions first to assign taxonomy.', true);
      return;
    }
    // Starts from the exam on screen; the subject is always chosen on purpose
    setAssignExamId(activeExam?.id || '');
    setAssignSectionId('');
    setAssignTopicId('');
    setAssignSectionsList(availableSections);
    setAssignTopicsList([]);
    setIsBulkAssignTaxonomyModalOpen(true);
  };

  const handleExecuteBulkAssignTaxonomy = async () => {
    if (!assignExamId || !assignSectionId || selectedQuestionIds.size === 0) {
      showNotification('Please select an Exam and Subject/Section.', true);
      return;
    }

    try {
      const ids = Array.from(selectedQuestionIds);
      const updates: any = {
        exam_id: assignExamId,
        section_id: assignSectionId,
        exam_topic_id: assignTopicId || null,
        updated_at: new Date().toISOString(),
      };

      await updateQuestionsInBatches(ids, updates);

      showNotification(`Changed ${ids.length} questions.`);
      setIsBulkAssignTaxonomyModalOpen(false);
      setSelectedQuestionIds(new Set());
      
      reloadQuestions();
    } catch (err: any) {
      showNotification(err.message || 'Failed to bulk assign taxonomy', true);
    }
  };

  const handleExecuteBulkDelete = async () => {
    const ids = Array.from(selectedQuestionIds);
    await initiateDeleteQuestions(ids);
  };

  const handleExportSelected = (type: 'csv' | 'json') => {
    const targetQs = Array.from(selectedQuestionIds).flatMap((id) => seenQuestions.current.get(id) || []);
    if (targetQs.length === 0) return;

    if (type === 'json') {
      const dataStr = JSON.stringify(targetQs, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `taiyaribook_questions_export_${Date.now()}.json`;
      a.click();
    } else {
      const header = ['question_id', 'exam', 'section', 'topic', 'question', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_option', 'solution', 'difficulty', 'year', 'shift'];
      const rows = [header.map((h) => `"${h}"`).join(',')];

      for (const q of targetQs) {
        const escape = (val: string) => `"${(val || '').replace(/"/g, '""')}"`;
        const optA = q.options?.find((o) => o.option_key === 'A')?.option_text || '';
        const optB = q.options?.find((o) => o.option_key === 'B')?.option_text || '';
        const optC = q.options?.find((o) => o.option_key === 'C')?.option_text || '';
        const optD = q.options?.find((o) => o.option_key === 'D')?.option_text || '';

        rows.push([
          q.id,
          escape(q.exam?.name || ''),
          escape(q.section?.name || q.subject?.name || ''),
          escape(q.exam_topic?.name || q.topic?.name || ''),
          escape(q.question_text),
          escape(optA),
          escape(optB),
          escape(optC),
          escape(optD),
          q.correct_option,
          escape(q.explanation),
          q.difficulty || '',
          q.year || '',
          escape(q.shift || ''),
        ].join(','));
      }

      const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `taiyaribook_questions_export_${Date.now()}.csv`;
      a.click();
    }
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Notifications */}
      {actionSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}
      {actionError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-bold text-slate-900">Question bank</h1>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingQuestion(null);
                setIsEditorOpen(true);
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> Add one question
            </button>
            <Link
              href={`/admin/questions/import${activeExam ? `?examId=${activeExam.id}` : ''}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-bold text-white hover:bg-brand-700"
            >
              <Upload className="h-4 w-4" aria-hidden="true" /> Upload questions
            </Link>
          </div>
        </div>

        <div className="space-y-5">
          <QuestionBankFilters
            exams={exams}
            sections={availableSections}
            topics={availableTopics}
            examId={activeExam?.id || ''}
            sectionId={activeSection?.id || ''}
            topicId={activeTopic?.id || ''}
            difficulty={difficulty}
            source={source}
            show={show}
            search={searchQuery}
            counts={counts}
            onChange={changeFilters}
            onSearch={setSearchQuery}
          />

          {paperId && (
            <p className="flex flex-wrap items-center gap-3 rounded-xl bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-900">
              Only questions of {paperTitle || 'one PYQ paper'}
              <button type="button" onClick={() => changeFilters({ paper: '' })} className="min-h-10 underline">Show all questions</button>
            </p>
          )}

          {/* 4. Select All & Pagination Ribbon */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-bold text-slate-500 px-1">
            <div className="flex items-center space-x-3">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPageSelected}
                  onChange={(e) => toggleSelectPage(e.target.checked)}
                  className="rounded text-brand-600"
                />
                <span>Select this page ({questions.length} of {totalCount})</span>
              </label>

              {selectedQuestionIds.size > 0 && (
                <span className="text-brand-600 font-extrabold bg-brand-50 px-2 py-0.5 rounded-full">
                  {selectedQuestionIds.size} Selected
                </span>
              )}
              {selectedQuestionIds.size > 0 && (
                <button type="button" onClick={handleOpenBulkAssignModal} className="min-h-10 rounded-xl border border-brand-300 bg-brand-50 px-3 text-brand-800">
                  Set exam, subject and topic
                </button>
              )}
            </div>

            {/* Page navigator */}
            <div className="flex items-center space-x-2">
              <select
                aria-label="Questions per page"
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="p-1 rounded-lg border border-slate-200 bg-white"
              >
                {[20, 50, 100].map((n) => (
                  <option key={n} value={n}>{n} per page</option>
                ))}
              </select>
              <span>Page {currentPage} of {totalPages}</span>
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage(currentPage - 1)}
                  className="p-1 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage(currentPage + 1)}
                  className="p-1 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* 5. Questions List */}
          {loadingQuestions ? (
            <div className="text-center py-16 text-slate-400 text-xs">
              Loading questions...
            </div>
          ) : listError ? (
            <div role="alert" className="text-center py-16 text-rose-700 text-xs font-semibold">
              {listError}{' '}
              <button type="button" onClick={reloadQuestions} className="underline">Try again</button>
            </div>
          ) : questions.length > 0 ? (
            <div className="space-y-4">
              {questions.map((q, idx) => {
                const isSelected = selectedQuestionIds.has(q.id);
                const globalIdx = (currentPage - 1) * pageSize + idx + 1;

                return (
                  <div
                    key={q.id}
                    className={`p-5 sm:p-6 rounded-2xl border transition-all space-y-4 shadow-sm ${
                      isSelected
                        ? 'bg-brand-50/40 border-brand-300'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {/* Header Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectQuestion(q.id)}
                          className="rounded text-brand-600 mr-1"
                        />

                        {q.admin_code && (
                          <span className="font-mono font-black text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md text-[11px] shrink-0">
                            {q.admin_code}
                          </span>
                        )}

                        {(() => {
                          const hasQTextHi = Boolean(q.question_text_hi?.trim());
                          const hasExplHi = Boolean(q.explanation_hi?.trim());
                          const opts = q.options || [];
                          const hasOpts = opts.length > 0;
                          const allOptsHi = hasOpts && opts.every((opt: any) => Boolean(opt.option_text_hi?.trim()));
                          const someOptsHi = opts.some((opt: any) => Boolean(opt.option_text_hi?.trim()));

                          if (hasQTextHi && allOptsHi && hasExplHi) {
                            return (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold border bg-emerald-50 text-emerald-700 border-emerald-200 shrink-0" title="Question text, all options, and explanation are translated">
                                Fully Bilingual
                              </span>
                            );
                          }
                          if (hasQTextHi || hasExplHi || someOptsHi) {
                            return (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold border bg-amber-50 text-amber-700 border-amber-200 shrink-0" title="Translation incomplete: some options, question text, or explanation missing">
                                Partial Translation
                              </span>
                            );
                          }
                          return (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-medium border bg-slate-50 text-slate-500 border-slate-200 shrink-0">
                              EN Only
                            </span>
                          );
                        })()}

                        {q.section ? (
                          <>
                            <span className="font-extrabold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-md">
                              #{globalIdx} {q.section.stage ? `${q.section.stage.name} • ${q.section.name}` : q.section.name}
                            </span>
                            {q.exam_topic && (
                              <span className="font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                                {q.exam_topic.name}
                              </span>
                            )}
                          </>
                        ) : (
                          <>
                            <span className="font-extrabold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-md">
                              #{globalIdx} {q.subject?.name || 'General'}
                            </span>
                            {q.topic && (
                              <span className="font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                                {q.topic.name}
                              </span>
                            )}
                            {(!q.exam_id || !q.section_id || !q.exam_topic_id) && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold border bg-amber-100 text-amber-900 border-amber-300">
                                No topic
                              </span>
                            )}
                          </>
                        )}

                        <span className="text-slate-400">•</span>
                        <span className="font-bold text-slate-700">
                          {q.exam?.name || 'Exam'} {q.year ? `(${q.year})` : ''} {q.shift ? `• ${q.shift}` : ''}
                        </span>

                        <span className="text-slate-400">•</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          q.difficulty === 'easy' ? 'bg-emerald-50 text-emerald-700' :
                          q.difficulty === 'hard' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          {q.difficulty || 'no difficulty'}
                        </span>
                        {q.status && q.status !== 'published' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-amber-100 text-amber-900">
                            {q.status.replace('_', ' ')}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center space-x-1.5">
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-extrabold text-[11px]">
                          Answer: Option {q.correct_option}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingQuestion(q);
                            setIsEditorOpen(true);
                          }}
                          className="p-2 text-slate-600 hover:text-brand-600 hover:bg-brand-50 rounded-xl transition-colors"
                          title="Edit Question"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(q.id)}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                          title="Delete Question"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Question Statement */}
                    <div className="space-y-2">
                      <div className="text-sm font-semibold text-slate-900 leading-relaxed">
                        <MathRenderer content={q.question_text} />
                      </div>
                      {q.question_text_hi && (
                        <div className="p-2.5 rounded-xl bg-teal-50/60 border border-teal-100 text-xs font-medium text-teal-950">
                          <span className="font-black text-teal-700 text-[10px] uppercase block mb-0.5">हिंदी अनुवाद:</span>
                          <MathRenderer content={q.question_text_hi} />
                        </div>
                      )}
                    </div>

                    {/* Question Image */}
                    {q.question_image && (
                      <div className="max-w-md rounded-xl overflow-hidden border border-slate-200">
                        <img src={q.question_image} alt="Question diagram" className="w-full max-h-56 object-contain bg-slate-50" />
                      </div>
                    )}

                    {/* Options */}
                    {q.options && q.options.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                        {q.options.map((opt) => {
                          const isCorrect = opt.option_key === q.correct_option;
                          return (
                            <div
                              key={opt.option_key}
                              className={`p-3 rounded-xl border flex items-start space-x-2.5 transition-all ${
                                isCorrect
                                    ? 'bg-emerald-50/70 border-emerald-300 font-bold text-emerald-950'
                                    : 'bg-slate-50/70 border-slate-200 text-slate-700'
                              }`}
                            >
                              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 ${
                                isCorrect ? 'bg-emerald-600 text-white font-extrabold' : 'bg-slate-200 text-slate-600 font-bold'
                              }`}>
                                {opt.option_key}
                              </span>
                              <div className="flex-1 space-y-1">
                                <div><MathRenderer content={opt.option_text} /></div>
                                {opt.option_text_hi && (
                                  <div className="text-[11px] text-teal-800 font-normal pt-0.5 border-t border-slate-100">
                                    <MathRenderer content={opt.option_text_hi} />
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Solution */}
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700 space-y-2">
                      <div className="font-extrabold text-slate-900 flex items-center space-x-1">
                        <Sparkles className="w-3.5 h-3.5 text-brand-600" />
                        <span>Step-by-Step Solution:</span>
                      </div>
                      <MathRenderer content={q.explanation || 'No solution yet.'} />
                      {q.explanation_hi && (
                        <div className="pt-2 border-t border-slate-200">
                          <span className="font-black text-teal-700 text-[10px] uppercase block mb-0.5">हिंदी हल:</span>
                          <MathRenderer content={q.explanation_hi} />
                        </div>
                      )}
                    </div>

                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-16 bg-slate-50 rounded-2xl text-xs text-slate-400 space-y-2">
              <FileQuestion className="w-8 h-8 mx-auto text-slate-300" />
              <p>No questions here. Change the filters or the search.</p>
            </div>
          )}

          {/* Sticky Bulk Toolbar */}
          <BulkActionToolbar
            selectedCount={selectedQuestionIds.size}
            onClearSelection={() => setSelectedQuestionIds(new Set())}
            onAddToPracticeSet={() => setIsBulkAddToSetModalOpen(true)}
            onAddToMockTest={() => setIsBulkAddToTestModalOpen(true)}
            onBulkEditMetadata={() => setIsBulkEditMetadataModalOpen(true)}
            onBulkDelete={handleExecuteBulkDelete}
            onExportSelected={handleExportSelected}
          />
        </div>
      </div>

      {/* --- BULK ADD TO PRACTICE SET MODAL --- */}
      {isBulkAddToSetModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-black text-slate-900 border-b pb-3 flex items-center space-x-2">
              <FolderPlus className="w-5 h-5 text-brand-600" />
              <span>Add {selectedQuestionIds.size} Questions to Practice Set</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Select Practice Set:</label>
                <select
                  value={targetSetIdForBulk}
                  onChange={(e) => setTargetSetIdForBulk(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                >
                  {practiceSets.map((s) => (
                    <option key={s.id} value={s.id}>{s.title}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t">
              <button
                type="button"
                onClick={() => setIsBulkAddToSetModalOpen(false)}
                className="px-4 py-2 font-bold text-slate-600 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteBulkAddToSet}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs"
              >
                Add Questions
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- BULK ADD TO MOCK TEST MODAL --- */}
      {isBulkAddToTestModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-black text-slate-900 border-b pb-3 flex items-center space-x-2">
              <Clock className="w-5 h-5 text-amber-600" />
              <span>Add {selectedQuestionIds.size} Questions to Mock Test</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Select Mock Examination:</label>
                <select
                  value={targetTestIdForBulk}
                  onChange={(e) => setTargetTestIdForBulk(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                >
                  {mockTests.map((t) => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Section Name:</label>
                <input
                  type="text"
                  value={targetSectionForBulk}
                  onChange={(e) => setTargetSectionForBulk(e.target.value)}
                  placeholder="e.g. General Awareness"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t">
              <button
                type="button"
                onClick={() => setIsBulkAddToTestModalOpen(false)}
                className="px-4 py-2 font-bold text-slate-600 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteBulkAddToTest}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs"
              >
                Attach Questions
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- BULK EDIT METADATA MODAL --- */}
      {isBulkEditMetadataModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 text-xs">
            <h3 className="text-base font-black text-slate-900 border-b pb-3">
              Bulk Edit Difficulty ({selectedQuestionIds.size} Selected)
            </h3>
            <p className="text-slate-500">Update difficulty level across all chosen questions.</p>

            <div className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Assign Difficulty</label>
                <select
                  value={bulkEditDifficulty}
                  onChange={(e) => setBulkEditDifficulty(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                >
                  <option value="">— Leave Unchanged —</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t">
              <button
                type="button"
                onClick={() => setIsBulkEditMetadataModalOpen(false)}
                className="px-4 py-2 font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteBulkEditMetadata}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold"
              >
                Update Metadata
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- BULK ASSIGN TAXONOMY MODAL --- */}
      {isBulkAssignTaxonomyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-4 text-xs">
            <h3 className="text-base font-black text-slate-900 border-b pb-3 flex items-center space-x-2">
              <FolderPlus className="w-5 h-5 text-brand-600" />
              <span>Set exam, subject and topic ({selectedQuestionIds.size} questions)</span>
            </h3>
            <div className="space-y-3">
              {/* Exam */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">Target Exam *</label>
                <select
                  value={assignExamId}
                  onChange={(e) => {
                    const newExamId = e.target.value;
                    setAssignExamId(newExamId);
                    setAssignSectionId('');
                    setAssignTopicId('');
                    if (newExamId) {
                      getExamSections(newExamId).then((secs) => {
                        setAssignSectionsList(secs);
                      });
                    }
                  }}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                >
                  <option value="">Choose an exam</option>
                  {exams.map((e) => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </div>

              {/* Subject / Section */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">Subject / Section *</label>
                <select
                  value={assignSectionId}
                  onChange={(e) => {
                    const newSecId = e.target.value;
                    setAssignSectionId(newSecId);
                    setAssignTopicId('');
                    if (newSecId) {
                      getExamTopics(newSecId).then(setAssignTopicsList);
                    }
                  }}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                >
                  <option value="">Choose a subject</option>
                  {assignSectionsList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.stage ? `${s.stage.name} • ${s.name}` : s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Topic */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">Topic (Optional)</label>
                <select
                  value={assignTopicId}
                  onChange={(e) => setAssignTopicId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                >
                  <option value="">No topic</option>
                  {assignTopicsList.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t">
              <button
                type="button"
                onClick={() => setIsBulkAssignTaxonomyModalOpen(false)}
                className="px-4 py-2 font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteBulkAssignTaxonomy}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- QUESTION EDITOR MODAL --- */}
      {isEditorOpen && (
        <QuestionEditor
          isOpen={isEditorOpen}
          onClose={() => {
            setIsEditorOpen(false);
            setEditingQuestion(null);
          }}
          question={editingQuestion}
          onSave={handleSaveQuestion}
          subjects={subjects}
          topics={topics}
          exams={exams}
          contextExam={activeExam || undefined}
          contextSection={activeSection || undefined}
          contextTopic={activeTopic || undefined}
        />
      )}

      {isSuperAdmin && (
        <p className="border-t border-slate-200 pt-6 text-right">
          <button type="button" onClick={() => setIsClearBankModalOpen(true)} className="min-h-11 rounded-xl px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50">
            Delete the whole question bank...
          </button>
        </p>
      )}

      {/* --- CLEAR QUESTION BANK MODAL --- */}
      <ClearQuestionBankModal
        isOpen={isClearBankModalOpen}
        onClose={() => setIsClearBankModalOpen(false)}
        currentQuestionCount={countQuery ? undefined : counts?.all}
        onSuccess={() => {
          showNotification('Question bank cleared successfully!');
          reloadQuestions();
        }}
      />

      {/* --- PUBLISHED CONTAINER DEPENDENCY WARNING MODAL --- */}
      {dependencyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-6 my-8 animate-in fade-in zoom-in-95">

            <div className="flex items-start space-x-3.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-black text-slate-900 tracking-tight">
                  Published Container Dependency Detected
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  <span className="font-bold text-amber-700">{dependencyData.length}</span> question(s) are actively referenced by published mock tests, practice sets, or PYQ papers.
                </p>
              </div>
            </div>

            {/* Dependency list */}
            <div className="max-h-60 overflow-y-auto space-y-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200">
              {dependencyData.map((d) => (
                <div key={d.questionId} className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                    <span className="font-mono text-blue-700">{d.adminCode || d.questionId.slice(0, 8)}</span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-black">
                      Active In Live Containers
                    </span>
                  </div>

                  <div className="space-y-1 text-[11px] text-slate-600">
                    {d.publishedMockTests.length > 0 && (
                      <div className="flex items-center space-x-1">
                        <span className="font-bold text-purple-700">Mock Tests:</span>
                        <span className="truncate">{d.publishedMockTests.map((m) => m.title).join(', ')}</span>
                      </div>
                    )}
                    {d.publishedPracticeSets.length > 0 && (
                      <div className="flex items-center space-x-1">
                        <span className="font-bold text-indigo-700">Practice Sets:</span>
                        <span className="truncate">{d.publishedPracticeSets.map((p) => p.title).join(', ')}</span>
                      </div>
                    )}
                    {d.publishedPyqPaper && (
                      <div className="flex items-center space-x-1">
                        <span className="font-bold text-amber-700">PYQ Paper:</span>
                        <span className="truncate">{d.publishedPyqPaper.title}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Archiving canonical questions immediately withdraws them across all student assessments. How would you like to proceed?
            </p>

            {/* Action Choices */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={isActionProcessing}
                onClick={handleRemoveFromContainersOnly}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs shadow-xs transition-all flex items-center justify-between"
              >
                <span>Option A: Remove from Containers Only (Keep in Bank)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                disabled={isActionProcessing}
                onClick={handleArchiveAcrossAllContainers}
                className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/20 transition-all flex items-center justify-between"
              >
                <span>Option B: Archive Canonical Question Everywhere</span>
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setDependencyModalOpen(false);
                  setDependencyTargetIds([]);
                  setDependencyData([]);
                }}
                className="w-full py-2 text-center text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                Cancel Action
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
