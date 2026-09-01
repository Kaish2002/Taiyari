'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  FolderPlus, 
  Plus, 
  Search, 
  Trash2, 
  Edit3, 
  Copy, 
  CheckCircle2, 
  X, 
  Layers, 
  Upload, 
  Download, 
  Sparkles, 
  Zap, 
  Clock, 
  Award, 
  Eye, 
  AlertCircle,
  FileSpreadsheet,
  ArrowRight,
  Filter,
  Check,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  MoveUp,
  MoveDown
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { PracticeSet, Exam, Subject, Topic, Question, PracticeSetQuestion } from '@/lib/types';
import { formatDate } from '@/lib/utils/formatters';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { downloadTemplateFile } from '@/lib/utils/bulkImporter';
import { UniversalQuestionImporter } from '@/components/admin/UniversalQuestionImporter';
import { QuestionSelector } from '@/components/admin/QuestionSelector';
import { ExamTaxonomySelector } from '@/components/admin/ExamTaxonomySelector';
import { getTaxonomyLineage } from '@/lib/taxonomy';

export default function AdminPracticeSetsClient() {
  const [practiceSets, setPracticeSets] = useState<PracticeSet[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  // Notifications
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [filterExam, setFilterExam] = useState('all');
  const [filterSubject, setFilterSubject] = useState('all');
  const [filterTopic, setFilterTopic] = useState('all');
  const [filterDifficulty, setFilterDifficulty] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterClassification, setFilterClassification] = useState<'all' | 'classified' | 'unclassified'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'name' | 'questions'>('recent');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isQuickUploadModalOpen, setIsQuickUploadModalOpen] = useState(false);
  const [isImporterOpen, setIsImporterOpen] = useState(false);
  const [importerTargetSet, setImporterTargetSet] = useState<PracticeSet | null>(null);
  const [importerInitialTitle, setImporterInitialTitle] = useState('');
  const [isQuestionManagerOpen, setIsQuestionManagerOpen] = useState(false);
  const [managingSet, setManagingSet] = useState<PracticeSet | null>(null);
  const [isQuestionPickerOpen, setIsQuestionPickerOpen] = useState(false);

  // Form State (Standard Creation)
  const [editingSet, setEditingSet] = useState<PracticeSet | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formExamId, setFormExamId] = useState('');
  const [formStageId, setFormStageId] = useState<string | null>(null);
  const [formSectionId, setFormSectionId] = useState<string | null>(null);
  const [formExamTopicId, setFormExamTopicId] = useState<string | null>(null);
  const [formSubtopicId, setFormSubtopicId] = useState<string | null>(null);
  const [formSubjectId, setFormSubjectId] = useState('');
  const [formTopicId, setFormTopicId] = useState('');
  const [formDifficulty, setFormDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [formQuestionsCount, setFormQuestionsCount] = useState(10);
  const [formDuration, setFormDuration] = useState(15);
  const [formMarksPerQ, setFormMarksPerQ] = useState(2.0);
  const [formNegMarks, setFormNegMarks] = useState(0.5);
  const [formDescription, setFormDescription] = useState('');
  const [formStatus, setFormStatus] = useState<'draft' | 'published'>('published');
  const [formSetNumber, setFormSetNumber] = useState(1);
  const [saving, setSaving] = useState(false);

  // Quick 10-Question Flow State (Workflow A & B)
  const [quickExamId, setQuickExamId] = useState('');
  const [quickStageId, setQuickStageId] = useState<string | null>(null);
  const [quickSectionId, setQuickSectionId] = useState<string | null>(null);
  const [quickExamTopicId, setQuickExamTopicId] = useState<string | null>(null);
  const [quickSubtopicId, setQuickSubtopicId] = useState<string | null>(null);
  const [quickSubjectId, setQuickSubjectId] = useState('');
  const [quickTopicId, setQuickTopicId] = useState('');
  const [quickDifficulty, setQuickDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [quickSetNumber, setQuickSetNumber] = useState(1);
  const [quickLastCreatedSet, setQuickLastCreatedSet] = useState<PracticeSet | null>(null);

  useEffect(() => {
    loadAllData();
  }, []);

  const showNotification = (msg: string, isError = false) => {
    if (isError) {
      setActionError(msg);
      setTimeout(() => setActionError(null), 5000);
    } else {
      setActionSuccess(msg);
      setTimeout(() => setActionSuccess(null), 4000);
    }
  };

  const loadAllData = async () => {
    try {
      const [setsRes, eRes, sRes, tRes, qRes] = await Promise.all([
        supabase
          .from('practice_sets')
          .select('*, exam:exams(*), section:exam_sections(*, stage:exam_stages(*)), exam_topic:exam_topics(*), subject:subjects(*), topic:topics(*), practice_set_questions(*, question:questions(*))')
          .order('created_at', { ascending: false }),
        supabase.from('exams').select('*').order('name', { ascending: true }),
        supabase.from('subjects').select('*').order('name', { ascending: true }),
        supabase.from('topics').select('*').order('name', { ascending: true }),
        supabase.from('questions').select('*, subject:subjects(*), topic:topics(*), exam:exams(*)').order('created_at', { ascending: false }),
      ]);

      if (setsRes.data) setPracticeSets(setsRes.data);
      if (eRes.data) {
        setExams(eRes.data);
        if (!formExamId && eRes.data.length > 0) setFormExamId(eRes.data[0].id);
        if (!quickExamId && eRes.data.length > 0) setQuickExamId(eRes.data[0].id);
      }
      if (sRes.data) {
        setSubjects(sRes.data);
        if (!formSubjectId && sRes.data.length > 0) setFormSubjectId(sRes.data[0].id);
        if (!quickSubjectId && sRes.data.length > 0) setQuickSubjectId(sRes.data[0].id);
      }
      if (tRes.data) setTopics(tRes.data);
      if (qRes.data) setAllQuestions(qRes.data);
    } catch (err: any) {
      console.error(err);
      showNotification(err.message || 'Failed to load practice sets', true);
    } finally {
      setLoading(false);
    }
  };

  // Open Standard Create / Edit Modal
  const openCreateModal = async (set?: PracticeSet) => {
    if (set) {
      setEditingSet(set);
      setFormTitle(set.title);
      setFormDifficulty((set.difficulty === 'moderate' ? 'medium' : set.difficulty) || 'medium');
      setFormQuestionsCount(set.total_questions || 10);
      setFormDuration(set.duration_minutes || 15);
      setFormMarksPerQ(set.marks_per_question || 2.0);
      setFormNegMarks(set.negative_marks || 0.5);
      setFormDescription(set.description || '');
      setFormStatus(set.status === 'published' ? 'published' : 'draft');
      setFormSetNumber(set.set_number || 1);
      setFormSubjectId(set.subject_id || '');
      setFormTopicId(set.topic_id || '');

      // Load new taxonomy lineage
      if (set.section_id || set.exam_topic_id) {
        const lineage = await getTaxonomyLineage(set.section_id, set.exam_topic_id);
        if (lineage) {
          setFormExamId(lineage.examId);
          setFormStageId(lineage.stageId);
          setFormSectionId(lineage.sectionId);
          setFormExamTopicId(lineage.topicId);
          setFormSubtopicId(lineage.subtopicId);
        } else {
          setFormExamId(set.exam_id || '');
          setFormStageId(null);
          setFormSectionId(set.section_id || null);
          setFormExamTopicId(set.exam_topic_id || null);
          setFormSubtopicId(null);
        }
      } else {
        setFormExamId(set.exam_id || exams[0]?.id || '');
        setFormStageId(null);
        setFormSectionId(null);
        setFormExamTopicId(null);
        setFormSubtopicId(null);
      }
    } else {
      setEditingSet(null);
      setFormTitle('');
      setFormExamId(filterExam !== 'all' ? filterExam : exams[0]?.id || '');
      setFormStageId(null);
      setFormSectionId(null);
      setFormExamTopicId(null);
      setFormSubtopicId(null);
      setFormSubjectId(filterSubject !== 'all' ? filterSubject : subjects[0]?.id || '');
      setFormTopicId(filterTopic !== 'all' ? filterTopic : '');
      setFormDifficulty('medium');
      setFormQuestionsCount(10);
      setFormDuration(15);
      setFormMarksPerQ(2.0);
      setFormNegMarks(0.5);
      setFormDescription('');
      setFormStatus('published');
      setFormSetNumber(1);
    }
    setIsCreateModalOpen(true);
  };

  // Save Standard Form
  const handleSavePracticeSet = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const slug = formTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now();
      const payload: any = {
        title: formTitle,
        slug: editingSet ? editingSet.slug : slug,
        exam_id: formExamId || null,
        section_id: formSectionId || null,
        exam_topic_id: formSubtopicId || formExamTopicId || null,
        subject_id: formSubjectId || null,
        topic_id: formTopicId || null,
        difficulty: formDifficulty,
        set_number: formSetNumber,
        total_questions: formQuestionsCount,
        duration_minutes: formDuration,
        marks_per_question: formMarksPerQ,
        negative_marks: formNegMarks,
        total_marks: formQuestionsCount * formMarksPerQ,
        description: formDescription || null,
        status: formStatus,
        updated_at: new Date().toISOString(),
      };

      if (editingSet) {
        const { error } = await supabase.from('practice_sets').update(payload).eq('id', editingSet.id);
        if (error) throw error;
        showNotification('Practice Set updated successfully!');
      } else {
        const { error } = await supabase.from('practice_sets').insert(payload);
        if (error) throw error;
        showNotification('Practice Set created successfully!');
      }

      setIsCreateModalOpen(false);
      loadAllData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to save practice set', true);
    } finally {
      setSaving(false);
    }
  };

  // 1-Click Duplicate Practice Set (Workflow B)
  const handleDuplicatePracticeSet = async (set: PracticeSet) => {
    try {
      const nextSetNumber = (set.set_number || 1) + 1;
      const formattedNum = String(nextSetNumber).padStart(2, '0');
      
      // Auto-increment title if it ends in #XX or add #XX
      let newTitle = set.title;
      if (/#\d+/.test(newTitle)) {
        newTitle = newTitle.replace(/#\d+/, `#${formattedNum}`);
      } else {
        newTitle = `${newTitle} #${formattedNum}`;
      }

      const newSlug = newTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now();

      const { data: newSet, error } = await supabase
        .from('practice_sets')
        .insert({
          title: newTitle,
          slug: newSlug,
          exam_id: set.exam_id || null,
          section_id: set.section_id || null,
          exam_topic_id: set.exam_topic_id || null,
          subject_id: set.subject_id || null,
          topic_id: set.topic_id || null,
          set_number: nextSetNumber,
          difficulty: set.difficulty || 'medium',
          total_questions: set.total_questions || 10,
          duration_minutes: set.duration_minutes || 15,
          marks_per_question: set.marks_per_question || 2.0,
          negative_marks: set.negative_marks || 0.5,
          total_marks: set.total_marks || 20.0,
          description: set.description || null,
          status: 'draft',
        })
        .select('*, exam:exams(*), section:exam_sections(*), exam_topic:exam_topics(*), subject:subjects(*), topic:topics(*)')
        .single();

      if (error) throw error;

      showNotification(`Duplicated as "${newTitle}"! Upload questions now.`);
      loadAllData();

      // Immediately offer to upload questions to this new set
      setImporterTargetSet(newSet);
      setImporterInitialTitle(newTitle);
      setIsImporterOpen(true);
    } catch (err: any) {
      showNotification(err.message || 'Failed to duplicate practice set', true);
    }
  };

  // Launch Quick 10-Question Wizard (Workflow A & B)
  const handleStartQuickUpload = async () => {
    let sectionName = 'Section';
    if (quickSectionId) {
      const { data: sec } = await supabase.from('exam_sections').select('name').eq('id', quickSectionId).maybeSingle();
      if (sec) sectionName = sec.name;
    } else {
      sectionName = subjects.find((s) => s.id === quickSubjectId)?.name || 'Subject';
    }

    let topicName: string | undefined;
    if (quickSubtopicId || quickExamTopicId) {
      const { data: top } = await supabase.from('exam_topics').select('name').eq('id', quickSubtopicId || quickExamTopicId).maybeSingle();
      if (top) topicName = top.name;
    }

    const formattedNum = String(quickSetNumber).padStart(2, '0');
    const autoTitle = topicName
      ? `${sectionName} — ${topicName} Practice Set #${formattedNum}`
      : `${sectionName} Practice Set #${formattedNum}`;

    setImporterTargetSet(null);
    setImporterInitialTitle(autoTitle);
    setIsQuickUploadModalOpen(false);
    setIsImporterOpen(true);
  };

  // Delete Practice Set
  const handleDeletePracticeSet = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to permanently delete "${title}"?`)) return;
    try {
      const { error } = await supabase.from('practice_sets').delete().eq('id', id);
      if (error) throw error;
      showNotification(`Practice set "${title}" deleted.`);
      setPracticeSets((prev) => prev.filter((s) => s.id !== id));
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete practice set', true);
    }
  };

  // Toggle Publish / Unpublish
  const handleTogglePublish = async (set: PracticeSet) => {
    const questionCount = set.practice_set_questions?.length || 0;
    const newStatus = set.status === 'published' ? 'draft' : 'published';

    if (newStatus === 'published' && questionCount < set.total_questions) {
      if (!confirm(`This practice set only has ${questionCount}/${set.total_questions} questions. Publish anyway?`)) {
        return;
      }
    }

    try {
      const { error } = await supabase.from('practice_sets').update({ status: newStatus }).eq('id', set.id);
      if (error) throw error;
      showNotification(`Set marked as ${newStatus.toUpperCase()}`);
      setPracticeSets((prev) => prev.map((s) => (s.id === set.id ? { ...s, status: newStatus } : s)));
    } catch (err: any) {
      showNotification(err.message || 'Failed to update status', true);
    }
  };

  // Manage Questions Modal Handlers
  const openManageQuestionsModal = (set: PracticeSet) => {
    setManagingSet(set);
    setIsQuestionManagerOpen(true);
  };

  const handleRemoveQuestionFromSet = async (questionId: string) => {
    if (!managingSet) return;
    try {
      await supabase
        .from('practice_set_questions')
        .delete()
        .eq('practice_set_id', managingSet.id)
        .eq('question_id', questionId);

      const updatedQuestions = (managingSet.practice_set_questions || []).filter((q) => q.question_id !== questionId);
      const updatedSet = { ...managingSet, practice_set_questions: updatedQuestions };
      setManagingSet(updatedSet);
      setPracticeSets((prev) => prev.map((s) => (s.id === managingSet.id ? updatedSet : s)));
      showNotification('Question removed from set.');
    } catch (err: any) {
      showNotification(err.message || 'Failed to remove question', true);
    }
  };

  const handleReorderQuestion = async (index: number, direction: 'up' | 'down') => {
    if (!managingSet || !managingSet.practice_set_questions) return;
    const items = [...managingSet.practice_set_questions];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= items.length) return;

    // Swap
    const temp = items[index];
    items[index] = items[targetIdx];
    items[targetIdx] = temp;

    // Update order numbers
    const updated = items.map((item, idx) => ({
      ...item,
      question_order: idx + 1,
    }));

    setManagingSet({ ...managingSet, practice_set_questions: updated });

    // Update DB
    for (const item of updated) {
      if (item.id) {
        await supabase.from('practice_set_questions').update({ question_order: item.question_order }).eq('id', item.id);
      }
    }
  };

  const handleAttachQuestionsFromPicker = async (pickedQuestions: Question[]) => {
    if (!managingSet) return;
    try {
      const existingIds = new Set((managingSet.practice_set_questions || []).map((q) => q.question_id));
      const newQuestions = pickedQuestions.filter((q) => !existingIds.has(q.id));

      if (newQuestions.length > 0) {
        const startOrder = (managingSet.practice_set_questions || []).length + 1;
        const linkages = newQuestions.map((q, idx) => ({
          practice_set_id: managingSet.id,
          question_id: q.id,
          question_order: startOrder + idx,
          marks: managingSet.marks_per_question || 2.0,
          negative_marks: managingSet.negative_marks || 0.5,
        }));

        const { data, error } = await supabase.from('practice_set_questions').insert(linkages).select('*, question:questions(*)');
        if (error) throw error;

        const merged = [...(managingSet.practice_set_questions || []), ...(data || [])];
        const updatedSet = { ...managingSet, practice_set_questions: merged };
        setManagingSet(updatedSet);
        setPracticeSets((prev) => prev.map((s) => (s.id === managingSet.id ? updatedSet : s)));
        showNotification(`Added ${newQuestions.length} questions to practice set!`);
      }
    } catch (err: any) {
      showNotification(err.message || 'Failed to attach questions', true);
    }
  };

  // Filtered & Sorted Practice Sets
  const filteredSets = practiceSets.filter((s) => {
    const matchExam = filterExam === 'all' || s.exam_id === filterExam;
    const matchSubject = filterSubject === 'all' || s.subject_id === filterSubject;
    const matchTopic = filterTopic === 'all' || s.topic_id === filterTopic;
    const matchDiff = filterDifficulty === 'all' || s.difficulty === filterDifficulty;
    const matchStatus = filterStatus === 'all' || s.status === filterStatus;
    const isClassified = !!(s.exam_id && s.section_id && s.exam_topic_id);
    const matchClass = filterClassification === 'all' || 
      (filterClassification === 'classified' ? isClassified : !isClassified);
    const matchQuery = searchQuery === '' || 
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.subject?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.topic?.name?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchExam && matchSubject && matchTopic && matchDiff && matchStatus && matchClass && matchQuery;
  }).sort((a, b) => {
    if (sortBy === 'name') return a.title.localeCompare(b.title);
    if (sortBy === 'questions') return (b.practice_set_questions?.length || 0) - (a.practice_set_questions?.length || 0);
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  // KPI Statistics
  const totalSetsCount = practiceSets.length;
  const publishedSetsCount = practiceSets.filter((s) => s.status === 'published').length;
  const draftSetsCount = practiceSets.filter((s) => s.status === 'draft').length;
  const totalQuestionsLinked = practiceSets.reduce((acc, s) => acc + (s.practice_set_questions?.length || 0), 0);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Practice Sets Manager</h1>
          <p className="text-xs text-slate-500">
            Create and publish subject-wise practice sets quickly using bulk question upload.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => downloadTemplateFile('csv')}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Download Template</span>
          </button>

          <button
            type="button"
            onClick={() => setIsQuickUploadModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-md shadow-amber-500/20 flex items-center space-x-1.5 transition-all"
          >
            <Zap className="w-4 h-4 text-slate-950" />
            <span>Quick Practice Set (10-Q)</span>
          </button>

          <button
            type="button"
            onClick={() => openCreateModal()}
            className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>+ Create Practice Set</span>
          </button>
        </div>
      </div>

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

      {/* Dashboard KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 shadow-sm space-y-1">
          <div className="text-[10px] font-extrabold uppercase text-slate-400">Total Practice Sets</div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900">{totalSetsCount}</div>
          <span className="text-[11px] text-slate-500 font-semibold">Subject drills created</span>
        </div>

        <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-[10px] font-extrabold uppercase">Published Sets</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-800">{publishedSetsCount}</div>
          <span className="text-[11px] text-emerald-700 font-semibold">Live for students</span>
        </div>

        <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-amber-700">
            <span className="text-[10px] font-extrabold uppercase">Draft Sets</span>
            <Clock className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-amber-800">{draftSetsCount}</div>
          <span className="text-[11px] text-amber-700 font-semibold">Awaiting questions</span>
        </div>

        <div className="p-5 rounded-2xl bg-brand-50/70 border border-brand-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-brand-700">
            <span className="text-[10px] font-extrabold uppercase">Total Questions</span>
            <Layers className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-brand-800">{totalQuestionsLinked}</div>
          <span className="text-[11px] text-brand-700 font-semibold">Linked across all sets</span>
        </div>
      </div>

      {/* Filter & Search Ribbon */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-2.5">
          
          {/* Search */}
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by practice set title, subject, topic..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-brand-500 font-medium"
            />
          </div>

          {/* Exam Filter */}
          <div>
            <select
              value={filterExam}
              onChange={(e) => setFilterExam(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-200 bg-white font-semibold"
            >
              <option value="all">All Exams</option>
              {exams.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </div>

          {/* Subject Filter */}
          <div>
            <select
              value={filterSubject}
              onChange={(e) => {
                setFilterSubject(e.target.value);
                setFilterTopic('all');
              }}
              className="w-full p-2 rounded-xl border border-slate-200 bg-white font-semibold"
            >
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          {/* Difficulty */}
          <div>
            <select
              value={filterDifficulty}
              onChange={(e) => setFilterDifficulty(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-200 bg-white font-semibold"
            >
              <option value="all">All Levels</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          {/* Status */}
          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-200 bg-white font-semibold"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          {/* Classification Status */}
          <div>
            <select
              value={filterClassification}
              onChange={(e) => setFilterClassification(e.target.value as any)}
              className="w-full p-2 rounded-xl border border-slate-200 bg-white font-semibold"
            >
              <option value="all">All Classification</option>
              <option value="classified">Classified Only</option>
              <option value="unclassified">⚠️ Unclassified Backlog</option>
            </select>
          </div>

        </div>
      </div>

      {/* Practice Sets List / Table */}
      {loading ? (
        <div className="text-center py-16 text-slate-400 text-xs">Loading practice sets...</div>
      ) : filteredSets.length > 0 ? (
        <div className="space-y-3.5">
          {filteredSets.map((set) => {
            const qCount = set.practice_set_questions?.length || 0;
            const isComplete = qCount >= set.total_questions;

            return (
              <div
                key={set.id}
                className="p-5 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-all shadow-sm space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  
                  {/* Left info */}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {set.section ? (
                        <>
                          <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                            {set.exam?.name || 'Exam'}
                          </span>
                          <span className="font-extrabold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-md">
                            {set.section.stage ? `${set.section.stage.name} • ${set.section.name}` : set.section.name}
                          </span>
                          {set.exam_topic && (
                            <span className="font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                              {set.exam_topic.name}
                            </span>
                          )}
                        </>
                      ) : (
                        <>
                          <span className="font-extrabold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-md">
                            {set.subject?.name || 'General Subject'}
                          </span>
                          {set.topic && (
                            <span className="font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                              {set.topic.name}
                            </span>
                          )}
                          <span className="text-slate-400">•</span>
                          <span className="font-bold text-slate-700">{set.exam?.name || 'All Exams'}</span>
                        </>
                      )}
                      <span className="text-slate-400">•</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        set.difficulty === 'easy' ? 'bg-emerald-50 text-emerald-700' :
                        set.difficulty === 'hard' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {set.difficulty}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                      <span>{set.title}</span>
                      {set.set_number && (
                        <span className="text-xs font-mono font-bold text-slate-400">
                          (Set #{String(set.set_number).padStart(2, '0')})
                        </span>
                      )}
                    </h3>

                    {/* Question Count & Completion Pill */}
                    <div className="flex flex-wrap items-center gap-3 text-xs pt-0.5">
                      <div className={`px-2.5 py-0.5 rounded-full font-black text-[11px] flex items-center space-x-1 ${
                        isComplete
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}>
                        <span>{qCount} / {set.total_questions} Questions</span>
                        {isComplete && <Check className="w-3.5 h-3.5" />}
                      </div>

                      <span className="text-slate-500 font-semibold">
                        {set.duration_minutes} Mins • {set.total_marks} Marks (+{set.marks_per_question} / -{set.negative_marks})
                      </span>

                      <span className="text-slate-400 text-[11px]">
                        Updated {formatDate(set.updated_at || set.created_at)}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    
                    {/* Direct Upload Questions Button */}
                    <button
                      type="button"
                      onClick={() => {
                        setImporterTargetSet(set);
                        setImporterInitialTitle(set.title);
                        setIsImporterOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-xl border border-brand-200 bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold text-xs flex items-center space-x-1 transition-colors"
                      title="Upload Questions"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Qs</span>
                    </button>

                    {/* Manage Questions */}
                    <button
                      type="button"
                      onClick={() => openManageQuestionsModal(set)}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center space-x-1 transition-colors"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Manage Qs ({qCount})</span>
                    </button>

                    {/* Duplicate Set (Workflow B) */}
                    <button
                      type="button"
                      onClick={() => handleDuplicatePracticeSet(set)}
                      className="p-2 text-slate-600 hover:text-brand-600 bg-slate-100 hover:bg-brand-50 rounded-xl transition-colors"
                      title="Duplicate Set (Creates Set #02, #03...)"
                    >
                      <Copy className="w-4 h-4" />
                    </button>

                    {/* Edit Details */}
                    <button
                      type="button"
                      onClick={() => openCreateModal(set)}
                      className="p-2 text-slate-600 hover:text-brand-600 bg-slate-100 hover:bg-brand-50 rounded-xl transition-colors"
                      title="Edit Settings"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    {/* Publish Toggle */}
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(set)}
                      className={`px-3 py-1.5 rounded-xl font-bold text-xs border transition-all ${
                        set.status === 'published'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {set.status === 'published' ? 'Published' : 'Draft'}
                    </button>

                    {/* Delete */}
                    <button
                      type="button"
                      onClick={() => handleDeletePracticeSet(set.id, set.title)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                      title="Delete Practice Set"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                  </div>

                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 bg-slate-50 rounded-2xl text-xs text-slate-400 space-y-2">
          <FolderPlus className="w-8 h-8 mx-auto text-slate-300" />
          <p>No practice sets found matching your filters.</p>
        </div>
      )}

      {/* --- QUICK PRACTICE SET MODAL (WORKFLOW A & B LOOP) --- */}
      {isQuickUploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5">
            
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center space-x-2 text-slate-900">
                <Zap className="w-5 h-5 text-amber-500" />
                <h3 className="text-lg font-black">Quick Practice Set (10-Questions Flow)</h3>
              </div>
              <button onClick={() => setIsQuickUploadModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Select taxonomy and set number. The wizard will instantly open the bulk upload engine and package the 10 questions into your set.
            </p>

            <div className="space-y-3.5">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <ExamTaxonomySelector
                  exams={exams}
                  selectedExamId={quickExamId}
                  selectedStageId={quickStageId}
                  selectedSectionId={quickSectionId}
                  selectedTopicId={quickExamTopicId}
                  selectedSubtopicId={quickSubtopicId}
                  allowEntireSection={true}
                  layout="stacked"
                  onChange={(vals) => {
                    setQuickExamId(vals.examId);
                    setQuickStageId(vals.stageId);
                    setQuickSectionId(vals.sectionId);
                    setQuickExamTopicId(vals.topicId);
                    setQuickSubtopicId(vals.subtopicId);
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Set Number</label>
                  <input
                    type="number"
                    min={1}
                    value={quickSetNumber}
                    onChange={(e) => setQuickSetNumber(parseInt(e.target.value, 10) || 1)}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Difficulty</label>
                  <select
                    value={quickDifficulty}
                    onChange={(e) => setQuickDifficulty(e.target.value as any)}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                  >
                    <option value="easy">Easy (Foundational)</option>
                    <option value="medium">Medium (Standard)</option>
                    <option value="hard">Hard (Advanced)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t">
              <button
                type="button"
                onClick={() => setIsQuickUploadModalOpen(false)}
                className="px-4 py-2 text-slate-600 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStartQuickUpload}
                className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-md shadow-amber-500/20 flex items-center space-x-1.5"
              >
                <span>Proceed to Upload 10 Questions</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>
      )}

      {/* --- STANDARD CREATE / EDIT MODAL --- */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between border-b pb-4">
              <h3 className="text-lg font-black text-slate-900">
                {editingSet ? 'Edit Practice Set Details' : 'Create Subject-Wise Practice Set'}
              </h3>
              <button onClick={() => setIsCreateModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSavePracticeSet} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">
                  Practice Set Title *
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. NEET Biology Genetics Practice Set #01"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-900"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <ExamTaxonomySelector
                  exams={exams}
                  selectedExamId={formExamId}
                  selectedStageId={formStageId}
                  selectedSectionId={formSectionId}
                  selectedTopicId={formExamTopicId}
                  selectedSubtopicId={formSubtopicId}
                  allowEntireSection={true}
                  onChange={(vals) => {
                    setFormExamId(vals.examId);
                    setFormStageId(vals.stageId);
                    setFormSectionId(vals.sectionId);
                    setFormExamTopicId(vals.topicId);
                    setFormSubtopicId(vals.subtopicId);
                  }}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Set Number</label>
                  <input
                    type="number"
                    min={1}
                    value={formSetNumber}
                    onChange={(e) => setFormSetNumber(parseInt(e.target.value, 10) || 1)}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Questions Count</label>
                  <input
                    type="number"
                    min={1}
                    value={formQuestionsCount}
                    onChange={(e) => setFormQuestionsCount(parseInt(e.target.value, 10) || 10)}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Duration (Mins)</label>
                  <input
                    type="number"
                    min={1}
                    value={formDuration}
                    onChange={(e) => setFormDuration(parseInt(e.target.value, 10) || 15)}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Marks per Q</label>
                  <input
                    type="number"
                    step="0.5"
                    value={formMarksPerQ}
                    onChange={(e) => setFormMarksPerQ(parseFloat(e.target.value) || 2.0)}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-emerald-700"
                  />
                </div>
              </div>

              {/* Calculated Total Marks Banner */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center font-bold text-xs">
                <span>Calculated Total Marks:</span>
                <span className="text-brand-600 font-black text-sm">
                  {formQuestionsCount * formMarksPerQ} Marks
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Description (Optional)</label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Set focus and topics covered..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>

              <div className="flex items-center space-x-3 pt-2">
                <label className="font-bold text-slate-700">Status:</label>
                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="set_status"
                      checked={formStatus === 'published'}
                      onChange={() => setFormStatus('published')}
                      className="text-brand-600"
                    />
                    <span className="font-semibold text-slate-800">Published</span>
                  </label>
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="set_status"
                      checked={formStatus === 'draft'}
                      onChange={() => setFormStatus('draft')}
                      className="text-brand-600"
                    />
                    <span className="font-semibold text-slate-800">Draft</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold shadow-md shadow-brand-500/20"
                >
                  {saving ? 'Saving...' : editingSet ? 'Update Practice Set' : 'Create Practice Set'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* --- PRACTICE SET QUESTION MANAGER MODAL --- */}
      {isQuestionManagerOpen && managingSet && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-4xl w-full shadow-2xl space-y-5 my-8 max-h-[90vh] flex flex-col">
            
            {/* Header */}
            <div className="flex items-center justify-between border-b pb-4 shrink-0">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center space-x-2">
                  <span>Questions in "{managingSet.title}"</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-black ${
                    (managingSet.practice_set_questions?.length || 0) >= managingSet.total_questions
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {managingSet.practice_set_questions?.length || 0} / {managingSet.total_questions} Questions
                  </span>
                </h3>
                <p className="text-xs text-slate-500">
                  Reorder, add from bank, or upload additional questions into this practice set.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setIsQuestionPickerOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm flex items-center space-x-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Pick from Bank</span>
                </button>
                <button onClick={() => setIsQuestionManagerOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Questions List */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[350px]">
              {managingSet.practice_set_questions && managingSet.practice_set_questions.length > 0 ? (
                managingSet.practice_set_questions.map((item, idx) => (
                  <div
                    key={item.question_id}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="flex items-start space-x-3 flex-1 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-brand-100 text-brand-800 font-mono font-black flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                        #{idx + 1}
                      </span>
                      <div className="space-y-1 flex-1">
                        <div className="font-semibold text-slate-900">
                          <MathRenderer content={item.question?.question_text || 'Question statement'} />
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Answer: <strong className="text-emerald-700">Option {item.question?.correct_option || 'A'}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1 shrink-0 pt-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleReorderQuestion(idx, 'up')}
                        className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-30"
                        title="Move Up"
                      >
                        <MoveUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === (managingSet.practice_set_questions?.length || 0) - 1}
                        onClick={() => handleReorderQuestion(idx, 'down')}
                        className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-30"
                        title="Move Down"
                      >
                        <MoveDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveQuestionFromSet(item.question_id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded"
                        title="Remove Question"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-16 bg-slate-50 rounded-2xl text-slate-400 text-xs space-y-2">
                  <p>No questions attached to this practice set yet.</p>
                  <button
                    type="button"
                    onClick={() => setIsQuestionPickerOpen(true)}
                    className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold text-xs"
                  >
                    Add Questions from Bank
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t shrink-0">
              <span className="text-xs font-bold text-slate-500">
                {managingSet.practice_set_questions?.length || 0} questions assigned
              </span>
              <button
                type="button"
                onClick={() => setIsQuestionManagerOpen(false)}
                className="px-6 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* --- QUESTION PICKER MODAL (QuestionSelector) --- */}
      {isQuestionPickerOpen && managingSet && (
        <QuestionSelector
          isOpen={isQuestionPickerOpen}
          onClose={() => setIsQuestionPickerOpen(false)}
          allQuestions={allQuestions}
          selectedQuestionIds={(managingSet.practice_set_questions || []).map((q) => q.question_id)}
          onToggleQuestion={(q) => handleAttachQuestionsFromPicker([q])}
          onBulkAddQuestions={(qs) => handleAttachQuestionsFromPicker(qs)}
          subjects={subjects}
          topics={topics}
          exams={exams}
          defaultSubjectId={managingSet.subject_id || undefined}
          defaultTopicId={managingSet.topic_id || undefined}
          defaultExamId={managingSet.exam_id || undefined}
          title={`Add Questions to "${managingSet.title}"`}
          targetCount={managingSet.total_questions}
        />
      )}

      {/* --- UNIVERSAL BULK IMPORTER WIZARD --- */}
      {isImporterOpen && (
        <UniversalQuestionImporter
          isOpen={isImporterOpen}
          onClose={() => {
            setIsImporterOpen(false);
            setImporterTargetSet(null);
          }}
          onSuccess={() => {
            showNotification('Questions imported and linked to Practice Set successfully!');
            loadAllData();
          }}
          subjects={subjects}
          topics={topics}
          exams={exams}
          defaultTarget="practice_set"
          targetPracticeSetId={importerTargetSet?.id}
          targetPracticeSetTitle={importerInitialTitle}
          defaultExamId={importerTargetSet?.exam_id || undefined}
          defaultSubjectId={importerTargetSet?.subject_id || undefined}
          defaultTopicId={importerTargetSet?.topic_id || undefined}
        />
      )}

    </div>
  );
}
