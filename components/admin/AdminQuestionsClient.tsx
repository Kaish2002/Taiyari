'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { 
  FileQuestion, 
  Plus, 
  Search, 
  Trash2, 
  Edit3, 
  CheckCircle2, 
  Sparkles, 
  X,
  Layers, 
  HelpCircle,
  Zap, 
  Upload, 
  Download, 
  FileSpreadsheet, 
  AlertCircle,
  AlertTriangle,
  Eye, 
  Filter, 
  Check, 
  ChevronLeft, 
  ChevronRight, 
  FolderPlus, 
  Clock,
  RotateCcw,
  ArrowRight,
  BookOpen,
  GraduationCap
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { Question, Subject, Topic, Exam, ExamSection, ExamTopic, PracticeSet, MockTest } from '@/lib/types';
import { getExamSections, getExamTopics, getQuestionBankStats, QuestionBankStats } from '@/lib/taxonomy';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { BulkActionToolbar } from '@/components/admin/BulkActionToolbar';
import { QuestionEditor } from '@/components/admin/QuestionEditor';
import { UniversalQuestionImporter } from '@/components/admin/UniversalQuestionImporter';
import { ClearQuestionBankModal } from '@/components/admin/ClearQuestionBankModal';
import { TaxonomyStepSelector } from '@/components/admin/taxonomy/TaxonomyStepSelector';
import { TaxonomyBreadcrumbs } from '@/components/admin/taxonomy/TaxonomyBreadcrumbs';
import { TaxonomyContextHeader } from '@/components/admin/taxonomy/TaxonomyContextHeader';
import { 
  saveLastUsedTaxonomyContext, 
  getLastUsedTaxonomyContext, 
  clearLastUsedTaxonomyContext 
} from '@/components/admin/taxonomy/TaxonomyContextTypes';
import { launchedExamsOnly } from '@/lib/exams/launchedExams';

export default function AdminQuestionsClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // URL Query Parameters
  const examParam = searchParams.get('exam') || searchParams.get('examId') || '';
  const subjectParam = searchParams.get('subject') || searchParams.get('section') || '';
  const topicParam = searchParams.get('topic') || '';
  const modeParam = searchParams.get('mode') || ''; // 'unclassified' | ''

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

  // Question Bank Stats
  const [bankStats, setBankStats] = useState<QuestionBankStats | null>(null);

  useEffect(() => {
    async function loadStats() {
      try {
        const stats = await getQuestionBankStats(activeExam?.id);
        setBankStats(stats);
      } catch (err) {
        console.error('Failed to load bank stats:', err);
      }
    }
    loadStats();
  }, [activeExam?.id]);

  // Scoped Questions Data
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [unclassifiedCount, setUnclassifiedCount] = useState<number>(0);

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
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDifficulty, setFilterDifficulty] = useState('all');
  const [filterPyq, setFilterPyq] = useState<'all' | 'pyq' | 'practice'>('all');
  const [filterOrigin, setFilterOrigin] = useState<string>('all');
  const [filterSectionId, setFilterSectionId] = useState<string>('all');
  const [availableSections, setAvailableSections] = useState<ExamSection[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;

  // Multi-Selection State
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<Set<string>>(new Set());

  // Modals
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [isImporterOpen, setIsImporterOpen] = useState(false);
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
        const [eRes, sRes, tRes, pRes, mRes, unclassRes] = await Promise.all([
          supabase.from('exams').select('*').order('name', { ascending: true }),
          supabase.from('subjects').select('*').order('name', { ascending: true }),
          supabase.from('topics').select('*').order('name', { ascending: true }),
          supabase.from('practice_sets').select('id, title').order('title', { ascending: true }),
          supabase.from('mock_tests').select('id, title, sections_config').order('title', { ascending: true }),
          supabase
            .from('questions')
            .select('id', { count: 'exact', head: true })
            .or('exam_id.is.null,section_id.is.null,exam_topic_id.is.null'),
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
        if (unclassRes.count !== null) {
          setUnclassifiedCount(unclassRes.count);
        }
      } catch (err: any) {
        console.error('Failed to load catalogs:', err);
      }
    };

    loadCatalogs();
  }, []);

  // 2. Resolve Active Context from URL params or load questions
  useEffect(() => {
    let isCancelled = false;

    const resolveContext = async () => {
      if (modeParam === 'unclassified') {
        setActiveExam(null);
        setActiveSection(null);
        setActiveTopic(null);
        setContextLoading(false);
        loadQuestionsForTaxonomy(null, null, null, true);
        return;
      }

      const targetExamParam = examParam || (exams.length > 0 ? exams[0].id : null);
      if (!targetExamParam) {
        // No exam in URL and no exams loaded
        setActiveExam(null);
        setActiveSection(null);
        setActiveTopic(null);
        setQuestions([]);
        setContextLoading(false);
        return;
      }

      setContextLoading(true);
      try {
        // Find exam by ID or slug/name
        let foundExam = exams.find(
          (e) => e.id === targetExamParam || e.slug === targetExamParam || e.name.toLowerCase() === targetExamParam.toLowerCase()
        );

        if (!foundExam && exams.length > 0) {
          // Fallback fetch if not yet in state
          const { data } = await supabase
            .from('exams')
            .select('*')
            .or(`id.eq.${targetExamParam},slug.eq.${targetExamParam}`)
            .maybeSingle();
          foundExam = data || null;
        }

        if (!foundExam) {
          if (!isCancelled) {
            setActiveExam(null);
            setContextLoading(false);
          }
          return;
        }

        // Fetch sections for this exam
        const loadedSections = await getExamSections(foundExam.id);
        let foundSection: ExamSection | null = null;
        if (subjectParam && subjectParam !== 'all') {
          foundSection = loadedSections.find(
            (s) => s.id === subjectParam || s.name.toLowerCase() === subjectParam.toLowerCase()
          ) || null;
        }

        // Fetch topics for this section
        let foundTopic: ExamTopic | null = null;
        if (foundSection && topicParam && topicParam !== 'all') {
          const loadedTopics = await getExamTopics(foundSection.id);
          foundTopic = loadedTopics.find(
            (t) => t.id === topicParam || t.name.toLowerCase() === topicParam.toLowerCase()
          ) || null;
        }

        if (!isCancelled) {
          setActiveExam(foundExam);
          setAvailableSections(loadedSections);
          setActiveSection(foundSection);
          setActiveTopic(foundTopic);
          setContextLoading(false);

          // Save to local storage for quick resume
          if (foundSection) {
            saveLastUsedTaxonomyContext({
              examId: foundExam.id,
              examName: foundExam.name,
              sectionId: foundSection.id,
              sectionName: foundSection.name,
              topicId: foundTopic?.id || null,
              topicName: foundTopic?.name || null,
            });
          }

          // Fetch scoped questions for this exam
          loadQuestionsForTaxonomy(foundExam, foundSection, foundTopic, false);
        }
      } catch (err) {
        console.error('Error resolving context:', err);
        if (!isCancelled) setContextLoading(false);
      }
    };

    if (exams.length > 0 || examParam) {
      resolveContext();
    }

    return () => {
      isCancelled = true;
    };
  }, [examParam, subjectParam, topicParam, modeParam, exams]);

  // 3. Scoped Database Query
  const loadQuestionsForTaxonomy = async (
    targetExam: Exam | null,
    targetSection: ExamSection | null,
    targetTopic: ExamTopic | null,
    isUnclassifiedMode = false
  ) => {
    setLoadingQuestions(true);
    setSelectedQuestionIds(new Set());
    setCurrentPage(1);

    try {
      const params = new URLSearchParams();
      if (isUnclassifiedMode) {
        params.set('unclassified', 'true');
      } else if (targetExam) {
        params.set('examId', targetExam.id);
        if (targetSection) {
          params.set('sectionId', targetSection.id);
        }
        if (targetTopic) {
          params.set('topicId', targetTopic.id);
        }
      } else {
        setQuestions([]);
        setLoadingQuestions(false);
        return;
      }

      const res = await fetch(`/api/admin/questions?${params.toString()}`);
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to query questions');
      }
      const { questions: data } = await res.json();
      setQuestions(data || []);
    } catch (err: any) {
      console.error('Failed to load questions:', err);
      showNotification(err.message || 'Failed to query questions', true);
    } finally {
      setLoadingQuestions(false);
    }
  };

  // URL updating helper
  const navigateToTaxonomy = (examId?: string, sectionId?: string, topicId?: string | null, mode?: string) => {
    if (mode === 'unclassified') {
      router.push('/admin/questions?mode=unclassified');
      return;
    }
    if (!examId || !sectionId) {
      router.push('/admin/questions');
      return;
    }
    const topicQuery = topicId ? `&topic=${encodeURIComponent(topicId)}` : '';
    router.push(`/admin/questions?exam=${encodeURIComponent(examId)}&subject=${encodeURIComponent(sectionId)}${topicQuery}`);
  };

  // Handle selection from TaxonomyStepSelector
  const handleTaxonomySelect = (selection: {
    exam: Exam;
    section: ExamSection;
    topic: ExamTopic | null;
  }) => {
    navigateToTaxonomy(selection.exam.id, selection.section.id, selection.topic?.id || null);
  };

  // Reset breadcrumbs
  const handleResetToAll = () => {
    navigateToTaxonomy();
  };

  const handleResetSubject = () => {
    if (activeExam) {
      // Clear section/topic, stay on exam selection
      router.push(`/admin/questions`);
    }
  };

  const handleResetTopic = () => {
    if (activeExam && activeSection) {
      navigateToTaxonomy(activeExam.id, activeSection.id, null);
    }
  };

  // Save / Update Single Question via QuestionEditor
  const handleSaveQuestion = async (
    payload: any,
    options: { option_key: string; option_text: string; option_text_hi?: string | null }[]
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
        }));
        const { error: optErr } = await supabase.from('question_options').insert(opts);
        if (optErr) throw optErr;
      }

      showNotification(editingQuestion ? 'Question updated successfully!' : 'Question added to bank!');
      setIsEditorOpen(false);
      setEditingQuestion(null);
      
      // Reload current scoped questions
      loadQuestionsForTaxonomy(activeExam, activeSection, activeTopic, modeParam === 'unclassified');
    } catch (err: any) {
      console.error('Error in handleSaveQuestion:', err);
      showNotification(err.message || 'Failed to save question', true);
      throw err;
    }
  };

  const executeArchiveQuestions = async (ids: string[]) => {
    const { error } = await supabase
      .from('questions')
      .update({ status: 'archived', updated_at: new Date().toISOString() })
      .in('id', ids);
    if (error) throw error;

    showNotification(`Archived ${ids.length} question(s). Historical student attempts preserved.`);
    setQuestions((prev) => prev.filter((q) => !ids.includes(q.id)));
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
            const q = questions.find((item) => item.id === id);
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

  // Contextual Filtered Questions
  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const matchDiff = filterDifficulty === 'all' || q.difficulty === filterDifficulty;
      const matchPyq = filterPyq === 'all' || (filterPyq === 'pyq' ? q.is_pyq : !q.is_pyq);
      const matchOrigin = filterOrigin === 'all' || (q.origin_type || 'manual') === filterOrigin;
      const matchSection = filterSectionId === 'all' || q.section_id === filterSectionId;
      const matchSearch =
        searchQuery === '' ||
        q.admin_code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.question_text?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.question_text_hi?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.explanation?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.explanation_hi?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchDiff && matchPyq && matchOrigin && matchSection && matchSearch;
    });
  }, [questions, filterDifficulty, filterPyq, filterOrigin, filterSectionId, searchQuery]);

  const totalPages = Math.ceil(filteredQuestions.length / pageSize) || 1;
  const paginatedQuestions = filteredQuestions.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const toggleSelectAllFiltered = (select: boolean) => {
    if (select) {
      const allIds = new Set(filteredQuestions.map((q) => q.id));
      setSelectedQuestionIds(allIds);
    } else {
      setSelectedQuestionIds(new Set());
    }
  };

  // Bulk Operations
  const handleExecuteBulkAddToSet = async () => {
    if (!targetSetIdForBulk || selectedQuestionIds.size === 0) return;
    try {
      const selectedList = Array.from(selectedQuestionIds);
      const linkages = selectedList.map((qId, idx) => ({
        practice_set_id: targetSetIdForBulk,
        question_id: qId,
        question_order: idx + 1,
        marks: 2.0,
        negative_marks: 0.5,
      }));

      await supabase.from('practice_set_questions').upsert(linkages);
      showNotification(`Added ${selectedList.length} questions to practice set!`);
      setIsBulkAddToSetModalOpen(false);
      setSelectedQuestionIds(new Set());
    } catch (err: any) {
      showNotification(err.message || 'Failed to add questions to practice set', true);
    }
  };

  const handleExecuteBulkAddToTest = async () => {
    if (!targetTestIdForBulk || selectedQuestionIds.size === 0) return;
    try {
      const selectedList = Array.from(selectedQuestionIds);
      const linkages = selectedList.map((qId, idx) => ({
        test_id: targetTestIdForBulk,
        question_id: qId,
        section_name: targetSectionForBulk || 'General Section',
        question_order: idx + 1,
        marks: 2.0,
        negative_marks: 0.5,
      }));

      const { error: bulkErr } = await supabase.from('mock_test_questions').upsert(linkages);
      if (bulkErr) throw bulkErr;
      showNotification(`Added ${selectedList.length} questions to mock test!`);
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

      const { error } = await supabase.from('questions').update(updates).in('id', ids);
      if (error) throw error;

      showNotification(`Updated metadata for ${ids.length} questions!`);
      setIsBulkEditMetadataModalOpen(false);
      setSelectedQuestionIds(new Set());
      loadQuestionsForTaxonomy(activeExam, activeSection, activeTopic, modeParam === 'unclassified');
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
    setAssignExamId(exams[0]?.id || '');
    if (exams[0]) {
      getExamSections(exams[0].id).then((secs) => {
        setAssignSectionsList(secs);
        if (secs.length > 0) {
          setAssignSectionId(secs[0].id);
          getExamTopics(secs[0].id).then(setAssignTopicsList);
        }
      });
    }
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

      const { error } = await supabase.from('questions').update(updates).in('id', ids);
      if (error) throw error;

      showNotification(`Successfully assigned ${ids.length} questions to selected taxonomy!`);
      setIsBulkAssignTaxonomyModalOpen(false);
      setSelectedQuestionIds(new Set());
      
      // Refresh unclassified list and count
      const { count } = await supabase
        .from('questions')
        .select('id', { count: 'exact', head: true })
        .or('exam_id.is.null,section_id.is.null,exam_topic_id.is.null');
      setUnclassifiedCount(count || 0);
      loadQuestionsForTaxonomy(null, null, null, true);
    } catch (err: any) {
      showNotification(err.message || 'Failed to bulk assign taxonomy', true);
    }
  };

  const handleExecuteBulkDelete = async () => {
    const ids = Array.from(selectedQuestionIds);
    await initiateDeleteQuestions(ids);
  };

  const handleExportSelected = (type: 'csv' | 'json') => {
    const targetQs = questions.filter((q) => selectedQuestionIds.has(q.id));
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
          q.difficulty,
          q.year || 2024,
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

  const isContextActive = !!activeExam;
  const isUnclassified = modeParam === 'unclassified';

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

      {/* --- SCENARIO A: NO CONTEXT SELECTED & NOT IN UNCLASSIFIED MODE --- */}
      {!isContextActive && !isUnclassified && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">Question Bank Manager</h1>
              <p className="text-xs text-slate-500">
                Select an examination and subject to view, edit, and organize questions in your curriculum hierarchy.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/admin/questions/import"
                className="px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Questions</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setEditingQuestion(null);
                  setIsEditorOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center space-x-1.5 shadow-xs transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Question</span>
              </button>
              <button
                type="button"
                onClick={() => navigateToTaxonomy(undefined, undefined, undefined, 'unclassified')}
                className="px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-xs flex items-center space-x-1.5 transition-all"
              >
                <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                <span>Unclassified Backlog ({unclassifiedCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setIsClearBankModalOpen(true)}
                className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs flex items-center space-x-1.5 transition-all shadow-2xs"
                title="Clear all question content across all exams"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                <span>Clear Bank</span>
              </button>
            </div>
          </div>

          {/* Question Bank Diagnostic Metrics Bar (Overview) */}
          {bankStats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total Pool</p>
                <p className="text-xl font-black text-slate-900 mt-0.5">{bankStats.totalQuestions}</p>
                <p className="text-[10px] text-slate-500 font-medium">Canonical questions</p>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-emerald-100 bg-emerald-50/20 shadow-xs">
                <p className="text-[10px] font-black uppercase tracking-wider text-emerald-600">Published</p>
                <p className="text-xl font-black text-emerald-700 mt-0.5">{bankStats.publishedQuestions}</p>
                <p className="text-[10px] text-emerald-600/80 font-medium">Active for tests</p>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-brand-100 bg-brand-50/20 shadow-xs">
                <p className="text-[10px] font-black uppercase tracking-wider text-brand-600">Practice Ready</p>
                <p className="text-xl font-black text-brand-700 mt-0.5">{bankStats.practiceEligible}</p>
                <p className="text-[10px] text-brand-600/80 font-medium">Student discoverable</p>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-blue-100 bg-blue-50/20 shadow-xs">
                <p className="text-[10px] font-black uppercase tracking-wider text-blue-600">PYQ Sourced</p>
                <p className="text-xl font-black text-blue-700 mt-0.5">{bankStats.pyqQuestions}</p>
                <p className="text-[10px] text-blue-600/80 font-medium">From past papers</p>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-amber-100 bg-amber-50/20 shadow-xs">
                <p className="text-[10px] font-black uppercase tracking-wider text-amber-600">With Images</p>
                <p className="text-xl font-black text-amber-700 mt-0.5">{bankStats.questionsWithImages}</p>
                <p className="text-[10px] text-amber-600/80 font-medium">Diagrams / figures</p>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Drafts</p>
                <p className="text-xl font-black text-slate-600 mt-0.5">{bankStats.draftQuestions}</p>
                <p className="text-[10px] text-slate-400 font-medium">Unpublished</p>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Needs Review</p>
                <p className="text-xl font-black text-slate-600 mt-0.5">{bankStats.needsReview}</p>
                <p className="text-[10px] text-slate-400 font-medium">Flagged items</p>
              </div>
            </div>
          )}

          {/* Hierarchical Step Selector */}
          <TaxonomyStepSelector
            exams={exams}
            onSelect={handleTaxonomySelect}
            title="Choose Examination & Subject to Browse"
            subtitle="All questions, practice sets, and mock tests follow this hierarchy."
            allowAllTopics={true}
          />
        </div>
      )}

      {/* --- SCENARIO B: UNCLASSIFIED QUESTIONS BACKLOG --- */}
      {isUnclassified && (
        <div className="space-y-5">
          {/* Breadcrumb / Return */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handleResetToAll}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back to Taxonomy Browser</span>
            </button>

            {selectedQuestionIds.size > 0 && (
              <button
                type="button"
                onClick={handleOpenBulkAssignModal}
                className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs flex items-center space-x-1.5 shadow-md shadow-brand-500/20"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Assign {selectedQuestionIds.size} Selected to Taxonomy</span>
              </button>
            )}
          </div>

          {/* Unclassified Banner */}
          <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1">
            <div className="flex items-center space-x-2 font-black text-base">
              <AlertCircle className="w-5 h-5 text-amber-600" />
              <span>Unclassified Questions Backlog</span>
            </div>
            <p className="text-xs text-amber-800">
              These questions are missing an Exam, Subject/Section, or Topic assignment. Select questions below and click <strong>&quot;Assign Selected to Taxonomy&quot;</strong> to classify them into the structured curriculum.
            </p>
          </div>
        </div>
      )}

      {/* --- SCENARIO C: ACTIVE CONTEXT SELECTED (OR UNCLASSIFIED LIST) --- */}
      {(isContextActive || isUnclassified) && (
        <div className="space-y-5">
          
          {/* 1. Context Breadcrumbs (only when active subject context) */}
          {isContextActive && activeExam && activeSection && (
            <>
              <TaxonomyBreadcrumbs
                rootLabel="Question Bank"
                examName={activeExam.name}
                subjectName={activeSection.name}
                topicName={activeTopic?.name || null}
                onResetExam={handleResetToAll}
                onResetSubject={handleResetSubject}
                onResetTopic={handleResetTopic}
              />

              {/* 2. Taxonomy Context Header */}
              <TaxonomyContextHeader
                exam={activeExam}
                section={activeSection}
                topic={activeTopic}
                questionCount={filteredQuestions.length}
                onAddQuestion={() => {
                  setEditingQuestion(null);
                  setIsEditorOpen(true);
                }}
                onBulkImport={() => setIsImporterOpen(true)}
                onCreatePracticeSet={() => {
                  router.push(`/admin/practice-sets?exam=${activeExam.id}&subject=${activeSection.id}&topic=${activeTopic?.id || ''}`);
                }}
                onAddToMockTest={() => {
                  if (selectedQuestionIds.size > 0) {
                    setIsBulkAddToTestModalOpen(true);
                  } else {
                    router.push(`/admin/mock-tests?exam=${activeExam.id}`);
                  }
                }}
                onChangeContext={handleResetToAll}
              />
            </>
          )}

          {/* 1b. Exam-Level Header (When browsing all canonical questions for exam without subject drilldown) */}
          {isContextActive && activeExam && !activeSection && (
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase bg-brand-50 text-brand-700 border border-brand-200">
                      {activeExam.name}
                    </span>
                    <span className="text-xs font-bold text-slate-400">Canonical Question Bank</span>
                  </div>
                  <h2 className="text-xl font-black text-slate-900 mt-1">
                    All Master Questions ({filteredQuestions.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Master question repository for {activeExam.name}. Contains all canonical questions across PYQs, mocks, practice sets, and manual uploads.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsImporterOpen(true)}
                    className="px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Questions</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingQuestion(null);
                      setIsEditorOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center space-x-1.5 shadow-xs transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Question</span>
                  </button>
                  <Link
                    href={`/admin/content/exams?exam=${activeExam.id}`}
                    className="px-3 py-2 rounded-xl border border-brand-200 bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold text-xs flex items-center space-x-1 transition-all"
                  >
                    <span>Back to Hub</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleResetToAll}
                    className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold text-xs flex items-center space-x-1 transition-all"
                  >
                    <span>Change Exam</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Question Bank Diagnostic Metrics Bar (Active Exam / Scope) */}
          {bankStats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total Pool</p>
                <p className="text-lg font-black text-slate-900 mt-0.5">{bankStats.totalQuestions}</p>
                <p className="text-[10px] text-slate-500 font-medium truncate">{activeExam?.name ? activeExam.name : 'All exams'}</p>
              </div>

              <div className="bg-white p-3 rounded-2xl border border-emerald-100 bg-emerald-50/20 shadow-xs">
                <p className="text-[10px] font-black uppercase tracking-wider text-emerald-600">Published</p>
                <p className="text-lg font-black text-emerald-700 mt-0.5">{bankStats.publishedQuestions}</p>
                <p className="text-[10px] text-emerald-600/80 font-medium">Active for tests</p>
              </div>

              <div className="bg-white p-3 rounded-2xl border border-brand-100 bg-brand-50/20 shadow-xs">
                <p className="text-[10px] font-black uppercase tracking-wider text-brand-600">Practice Ready</p>
                <p className="text-lg font-black text-brand-700 mt-0.5">{bankStats.practiceEligible}</p>
                <p className="text-[10px] text-brand-600/80 font-medium">Student discoverable</p>
              </div>

              <div className="bg-white p-3 rounded-2xl border border-blue-100 bg-blue-50/20 shadow-xs">
                <p className="text-[10px] font-black uppercase tracking-wider text-blue-600">PYQ Sourced</p>
                <p className="text-lg font-black text-blue-700 mt-0.5">{bankStats.pyqQuestions}</p>
                <p className="text-[10px] text-blue-600/80 font-medium">From past papers</p>
              </div>

              <div className="bg-white p-3 rounded-2xl border border-amber-100 bg-amber-50/20 shadow-xs">
                <p className="text-[10px] font-black uppercase tracking-wider text-amber-600">With Images</p>
                <p className="text-lg font-black text-amber-700 mt-0.5">{bankStats.questionsWithImages}</p>
                <p className="text-[10px] text-amber-600/80 font-medium">Diagrams / figures</p>
              </div>

              <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Drafts</p>
                <p className="text-lg font-black text-slate-600 mt-0.5">{bankStats.draftQuestions}</p>
                <p className="text-[10px] text-slate-400 font-medium">Unpublished</p>
              </div>

              <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Needs Review</p>
                <p className="text-lg font-black text-slate-600 mt-0.5">{bankStats.needsReview}</p>
                <p className="text-[10px] text-slate-400 font-medium">Flagged items</p>
              </div>
            </div>
          )}

          {/* 3. Clean Contextual Filter Bar */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5">
              
              {/* Search Box */}
              <div className="md:col-span-2 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search statement, formulas, A-code..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium"
                />
              </div>

              {/* Subject / Section Filter */}
              {availableSections.length > 0 && (
                <div>
                  <select
                    value={filterSectionId}
                    onChange={(e) => {
                      setFilterSectionId(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    <option value="all">All Sections ({availableSections.length})</option>
                    {availableSections.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Difficulty Filter */}
              <div>
                <select
                  value={filterDifficulty}
                  onChange={(e) => {
                    setFilterDifficulty(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full p-2 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  <option value="all">All Difficulties</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>

              {/* Origin / Type Filter */}
              <div>
                <select
                  value={filterOrigin}
                  onChange={(e) => {
                    setFilterOrigin(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full p-2 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  <option value="all">All Origins</option>
                  <option value="manual">Manual Upload</option>
                  <option value="mock_test">Mock Test</option>
                  <option value="practice_set">Practice Set</option>
                  <option value="pyq">PYQ Paper</option>
                </select>
              </div>

            </div>
          </div>

          {/* 4. Select All & Pagination Ribbon */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-bold text-slate-500 px-1">
            <div className="flex items-center space-x-3">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filteredQuestions.length > 0 && selectedQuestionIds.size === filteredQuestions.length}
                  onChange={(e) => toggleSelectAllFiltered(e.target.checked)}
                  className="rounded text-brand-600"
                />
                <span>Select All Filtered ({filteredQuestions.length})</span>
              </label>

              {selectedQuestionIds.size > 0 && (
                <span className="text-brand-600 font-extrabold bg-brand-50 px-2 py-0.5 rounded-full">
                  {selectedQuestionIds.size} Selected
                </span>
              )}
            </div>

            {/* Page navigator */}
            <div className="flex items-center space-x-2">
              <span>Page {currentPage} of {totalPages}</span>
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-1 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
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
              Loading questions for current context...
            </div>
          ) : paginatedQuestions.length > 0 ? (
            <div className="space-y-4">
              {paginatedQuestions.map((q, idx) => {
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
                                ⚠️ Unclassified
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
                          {q.difficulty}
                        </span>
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
                      <MathRenderer content={q.explanation || 'Solution provided.'} />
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
              <p>No questions found matching your filter criteria in this context.</p>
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
      )}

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

      {/* --- BULK ASSIGN TAXONOMY MODAL (FOR UNCLASSIFIED BACKLOG) --- */}
      {isBulkAssignTaxonomyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-4 text-xs">
            <h3 className="text-base font-black text-slate-900 border-b pb-3 flex items-center space-x-2">
              <FolderPlus className="w-5 h-5 text-brand-600" />
              <span>Assign Taxonomy ({selectedQuestionIds.size} Questions)</span>
            </h3>
            <p className="text-slate-500">
              Select the destination Exam, Subject, and Topic to organize the chosen unclassified questions.
            </p>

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
                        if (secs.length > 0) {
                          setAssignSectionId(secs[0].id);
                          getExamTopics(secs[0].id).then(setAssignTopicsList);
                        }
                      });
                    }
                  }}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                >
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
                  <option value="">— Assign to Entire Subject / Section —</option>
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
                Assign Taxonomy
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

      {/* --- UNIVERSAL BULK IMPORTER WIZARD --- */}
      {isImporterOpen && (
        <UniversalQuestionImporter
          isOpen={isImporterOpen}
          onClose={() => setIsImporterOpen(false)}
          onSuccess={() => {
            showNotification('Questions imported successfully!');
            loadQuestionsForTaxonomy(activeExam, activeSection, activeTopic, modeParam === 'unclassified');
            getQuestionBankStats(activeExam?.id).then(setBankStats).catch(() => {});
          }}
          subjects={subjects}
          topics={topics}
          exams={exams}
          defaultTarget="bank"
          contextExam={activeExam || undefined}
          contextSection={activeSection || undefined}
          contextTopic={activeTopic || undefined}
        />
      )}

      {/* --- CLEAR QUESTION BANK MODAL --- */}
      <ClearQuestionBankModal
        isOpen={isClearBankModalOpen}
        onClose={() => setIsClearBankModalOpen(false)}
        currentQuestionCount={bankStats?.totalQuestions}
        onSuccess={() => {
          showNotification('Question bank cleared successfully!');
          loadQuestionsForTaxonomy(activeExam, activeSection, activeTopic, modeParam === 'unclassified');
          getQuestionBankStats(activeExam?.id).then(setBankStats).catch(() => {});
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
