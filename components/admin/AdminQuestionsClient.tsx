'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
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
  Eye,
  Filter,
  Check,
  ChevronLeft,
  ChevronRight,
  FolderPlus,
  Clock
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { Question, Subject, Topic, Exam, PracticeSet, MockTest } from '@/lib/types';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { BulkActionToolbar } from '@/components/admin/BulkActionToolbar';
import { QuestionEditor } from '@/components/admin/QuestionEditor';
import { UniversalQuestionImporter } from '@/components/admin/UniversalQuestionImporter';
import { downloadTemplateFile } from '@/lib/utils/bulkImporter';

export default function AdminQuestionsClient() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [practiceSets, setPracticeSets] = useState<{ id: string; title: string }[]>([]);
  const [mockTests, setMockTests] = useState<MockTest[]>([]);
  const [loading, setLoading] = useState(true);

  // Notifications
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSubject, setFilterSubject] = useState('all');
  const [filterTopic, setFilterTopic] = useState('all');
  const [filterExam, setFilterExam] = useState('all');
  const [filterDifficulty, setFilterDifficulty] = useState('all');
  const [filterPyq, setFilterPyq] = useState<'all' | 'pyq' | 'practice'>('all');
  const [filterClassification, setFilterClassification] = useState<'all' | 'classified' | 'unclassified'>('all');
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

  // Bulk Modal Form States
  const [targetSetIdForBulk, setTargetSetIdForBulk] = useState('');
  const [targetTestIdForBulk, setTargetTestIdForBulk] = useState('');
  const [targetSectionForBulk, setTargetSectionForBulk] = useState('General Section');
  const [bulkEditSubjectId, setBulkEditSubjectId] = useState('');
  const [bulkEditTopicId, setBulkEditTopicId] = useState('');
  const [bulkEditExamId, setBulkEditExamId] = useState('');
  const [bulkEditDifficulty, setBulkEditDifficulty] = useState('');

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
      const [qRes, sRes, tRes, eRes, pRes, mRes] = await Promise.all([
        supabase
          .from('questions')
          .select('*, options:question_options(*), exam:exams(*), section:exam_sections(*, stage:exam_stages(*)), exam_topic:exam_topics(*), subject:subjects(*), topic:topics(*)')
          .order('created_at', { ascending: false }),
        supabase.from('subjects').select('*').order('name', { ascending: true }),
        supabase.from('topics').select('*').order('name', { ascending: true }),
        supabase.from('exams').select('*').order('name', { ascending: true }),
        supabase.from('practice_sets').select('id, title').order('title', { ascending: true }),
        supabase.from('mock_tests').select('id, title, sections_config').order('title', { ascending: true }),
      ]);

      if (qRes.data) setQuestions(qRes.data);
      if (sRes.data) setSubjects(sRes.data);
      if (tRes.data) setTopics(tRes.data);
      if (eRes.data) setExams(eRes.data);
      if (pRes.data) {
        setPracticeSets(pRes.data);
        if (pRes.data.length > 0) setTargetSetIdForBulk(pRes.data[0].id);
      }
      if (mRes.data) {
        setMockTests(mRes.data as any);
        if (mRes.data.length > 0) setTargetTestIdForBulk(mRes.data[0].id);
      }
    } catch (err: any) {
      console.error(err);
      showNotification(err.message || 'Failed to load questions', true);
    } finally {
      setLoading(false);
    }
  };

  // Save / Update Single Question via QuestionEditor
  const handleSaveQuestion = async (payload: any, options: { option_key: string; option_text: string }[]) => {
    try {
      let qId = editingQuestion?.id;

      if (editingQuestion) {
        const { error: qErr } = await supabase.from('questions').update(payload).eq('id', editingQuestion.id);
        if (qErr) throw qErr;

        await supabase.from('question_options').delete().eq('question_id', editingQuestion.id);
      } else {
        const { data: newQ, error: qErr } = await supabase.from('questions').insert(payload).select().single();
        if (qErr) throw qErr;
        qId = newQ.id;
      }

      if (qId && options.length > 0) {
        const opts = options.map((o) => ({
          question_id: qId,
          option_key: o.option_key,
          option_text: o.option_text,
        }));
        const { error: optErr } = await supabase.from('question_options').insert(opts);
        if (optErr) throw optErr;
      }

      showNotification(editingQuestion ? 'Question updated successfully!' : 'Question added to bank!');
      await loadAllData();
    } catch (err: any) {
      console.error('Error in handleSaveQuestion:', err);
      showNotification(err.message || 'Failed to save question', true);
      throw err;
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (!confirm('Are you sure you want to delete this question?')) return;
    try {
      const { error } = await supabase.from('questions').delete().eq('id', id);
      if (error) throw error;
      showNotification('Question deleted.');
      setQuestions((prev) => prev.filter((q) => q.id !== id));
      setSelectedQuestionIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete question', true);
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

  // Filtered Questions
  const filteredQuestions = questions.filter((q) => {
    const matchSubject = filterSubject === 'all' || q.subject_id === filterSubject;
    const matchTopic = filterTopic === 'all' || q.topic_id === filterTopic;
    const matchExam = filterExam === 'all' || q.exam_id === filterExam;
    const matchDiff = filterDifficulty === 'all' || q.difficulty === filterDifficulty;
    const matchPyq = filterPyq === 'all' || (filterPyq === 'pyq' ? q.is_pyq : !q.is_pyq);
    const isClassified = !!(q.exam_id && q.section_id && q.exam_topic_id);
    const matchClass = filterClassification === 'all' || 
      (filterClassification === 'classified' ? isClassified : !isClassified);
    const matchSearch = searchQuery === '' || 
      q.question_text?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.explanation?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchSubject && matchTopic && matchExam && matchDiff && matchPyq && matchClass && matchSearch;
  });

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

      await supabase.from('mock_test_questions').upsert(linkages);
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
      if (bulkEditSubjectId) updates.subject_id = bulkEditSubjectId;
      if (bulkEditTopicId) updates.topic_id = bulkEditTopicId;
      if (bulkEditExamId) updates.exam_id = bulkEditExamId;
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
      loadAllData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to update metadata', true);
    }
  };

  const handleExecuteBulkDelete = async () => {
    const count = selectedQuestionIds.size;
    if (!confirm(`Are you sure you want to permanently delete ${count} questions and their options?`)) return;
    try {
      const ids = Array.from(selectedQuestionIds);
      const { error } = await supabase.from('questions').delete().in('id', ids);
      if (error) throw error;

      showNotification(`Permanently deleted ${count} questions.`);
      setQuestions((prev) => prev.filter((q) => !selectedQuestionIds.has(q.id)));
      setSelectedQuestionIds(new Set());
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete questions', true);
    }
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
      const header = ['question_id', 'exam', 'subject', 'topic', 'question', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_option', 'solution', 'difficulty', 'year', 'shift'];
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
          escape(q.subject?.name || ''),
          escape(q.topic?.name || ''),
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

  return (
    <div className="space-y-6 pb-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Question Bank Manager</h1>
          <p className="text-xs text-slate-500">
            Create, edit, organize questions with KaTeX math rendering, diagram attachments, and bulk multi-select operations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsImporterOpen(true)}
            className="px-4 py-2.5 rounded-xl border border-brand-200 bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Bulk Import CSV / JSON</span>
          </button>
          
          <button
            type="button"
            onClick={() => {
              setEditingQuestion(null);
              setIsEditorOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add Question</span>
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

      {/* Filter Bar */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-2.5">
          
          {/* Search Box */}
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search question statement, formulas, or solution..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium"
            />
          </div>

          {/* Subject Filter */}
          <div>
            <select
              value={filterSubject}
              onChange={(e) => {
                setFilterSubject(e.target.value);
                setFilterTopic('all');
                setCurrentPage(1);
              }}
              className="w-full p-2 rounded-xl border border-slate-200 bg-white font-semibold"
            >
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          {/* Exam Filter */}
          <div>
            <select
              value={filterExam}
              onChange={(e) => {
                setFilterExam(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full p-2 rounded-xl border border-slate-200 bg-white font-semibold"
            >
              <option value="all">All Exams</option>
              {exams.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </div>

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
              <option value="all">All Levels</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          {/* PYQ Filter */}
          <div>
            <select
              value={filterPyq}
              onChange={(e) => {
                setFilterPyq(e.target.value as any);
                setCurrentPage(1);
              }}
              className="w-full p-2 rounded-xl border border-slate-200 bg-white font-semibold"
            >
              <option value="all">All Types</option>
              <option value="pyq">PYQs Only</option>
              <option value="practice">Practice Only</option>
            </select>
          </div>

          {/* Classification Status Filter */}
          <div>
            <select
              value={filterClassification}
              onChange={(e) => {
                setFilterClassification(e.target.value as any);
                setCurrentPage(1);
              }}
              className="w-full p-2 rounded-xl border border-slate-200 bg-white font-semibold"
            >
              <option value="all">All Classification</option>
              <option value="classified">Classified Only</option>
              <option value="unclassified">⚠️ Unclassified Backlog</option>
            </select>
          </div>

        </div>
      </div>

      {/* Select All & Pagination Ribbon */}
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

      {/* Questions List */}
      {loading ? (
        <div className="text-center py-16 text-slate-400 text-xs">Loading question bank...</div>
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
                        <span className="text-slate-400">•</span>
                        <span className="font-bold text-slate-700">
                          {q.exam?.name || 'Exam'} {q.year ? `(${q.year})` : ''} {q.shift ? `• ${q.shift}` : ''}
                        </span>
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
                        <span className="text-slate-400">•</span>
                        <span className="font-bold text-slate-700">
                          {q.exam?.name || 'Exam'} {q.year ? `(${q.year})` : ''} {q.shift ? `• ${q.shift}` : ''}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                          !q.exam_id || !q.section_id || !q.exam_topic_id
                            ? 'bg-amber-100 text-amber-900 border-amber-300'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {!q.exam_id || !q.section_id || !q.exam_topic_id ? '⚠️ Unclassified' : 'Legacy'}
                        </span>
                      </>
                    )}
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
                <div className="text-sm font-semibold text-slate-900 leading-relaxed">
                  <MathRenderer content={q.question_text} />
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
                          <div className="flex-1">
                            <MathRenderer content={opt.option_text} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Solution */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700 space-y-1">
                  <div className="font-extrabold text-slate-900 flex items-center space-x-1">
                    <Sparkles className="w-3.5 h-3.5 text-brand-600" />
                    <span>Step-by-Step Solution:</span>
                  </div>
                  <MathRenderer content={q.explanation || 'Solution provided.'} />
                </div>

              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 bg-slate-50 rounded-2xl text-xs text-slate-400 space-y-2">
          <FileQuestion className="w-8 h-8 mx-auto text-slate-300" />
          <p>No questions matched your filter criteria.</p>
        </div>
      )}

      {/* --- STICKY BULK ACTION TOOLBAR --- */}
      <BulkActionToolbar
        selectedCount={selectedQuestionIds.size}
        onClearSelection={() => setSelectedQuestionIds(new Set())}
        onAddToPracticeSet={() => setIsBulkAddToSetModalOpen(true)}
        onAddToMockTest={() => setIsBulkAddToTestModalOpen(true)}
        onBulkEditMetadata={() => setIsBulkEditMetadataModalOpen(true)}
        onBulkDelete={handleExecuteBulkDelete}
        onExportSelected={handleExportSelected}
      />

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
              Bulk Edit Metadata ({selectedQuestionIds.size} Selected)
            </h3>
            <p className="text-slate-500">Only selected fields will be updated across all chosen questions.</p>

            <div className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Assign Subject</label>
                <select
                  value={bulkEditSubjectId}
                  onChange={(e) => setBulkEditSubjectId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                >
                  <option value="">— Leave Unchanged —</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Assign Target Exam</label>
                <select
                  value={bulkEditExamId}
                  onChange={(e) => setBulkEditExamId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                >
                  <option value="">— Leave Unchanged —</option>
                  {exams.map((e) => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </div>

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
          defaultSubjectId={filterSubject !== 'all' ? filterSubject : undefined}
          defaultTopicId={filterTopic !== 'all' ? filterTopic : undefined}
          defaultExamId={filterExam !== 'all' ? filterExam : undefined}
        />
      )}

      {/* --- UNIVERSAL BULK IMPORTER WIZARD --- */}
      {isImporterOpen && (
        <UniversalQuestionImporter
          isOpen={isImporterOpen}
          onClose={() => setIsImporterOpen(false)}
          onSuccess={() => {
            showNotification('Questions imported successfully!');
            loadAllData();
          }}
          subjects={subjects}
          topics={topics}
          exams={exams}
          defaultTarget="bank"
          defaultExamId={filterExam !== 'all' ? filterExam : undefined}
          defaultSubjectId={filterSubject !== 'all' ? filterSubject : undefined}
        />
      )}

    </div>
  );
}
