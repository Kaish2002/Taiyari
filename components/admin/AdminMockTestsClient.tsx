'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { 
  Clock, 
  Plus, 
  Trash2, 
  Edit3, 
  Copy, 
  CheckCircle2, 
  X, 
  Layers, 
  Award, 
  ShieldCheck,
  Eye,
  AlertCircle,
  Sparkles,
  Search,
  Check,
  ChevronDown,
  ChevronUp,
  FileQuestion,
  Upload,
  Download,
  Zap,
  RotateCcw,
  MoveUp,
  MoveDown,
  CheckSquare
} from 'lucide-react';
import { attachAnswers } from '@/lib/admin/browserColumns';
import { supabase } from '@/lib/supabase/client';
import { publishDraftQuestions } from '@/lib/questions/questionContainers';
import { MockTest, Exam, Question, Subject, Topic, MockTestQuestion, ExamSection } from '@/lib/types';
import { getExamSections } from '@/lib/taxonomy';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { UniversalQuestionImporter } from '@/components/admin/UniversalQuestionImporter';
import { SectionBulkQuestionUploader } from '@/components/admin/SectionBulkQuestionUploader';
import { QuestionSelector } from '@/components/admin/QuestionSelector';
import { downloadTemplateFile } from '@/lib/utils/bulkImporter';
import { formatDate } from '@/lib/utils/formatters';
import { launchedExamsOnly } from '@/lib/exams/launchedExams';

interface SectionFormConfig {
  name: string;
  marks: number;
  questions_count: number;
  section_id?: string;
  subject_id?: string;
  topic_id?: string;
}

interface SelectedQuestionEntry {
  question_id: string;
  section_name: string;
  question_order: number;
  marks: number;
  negative_marks: number;
  question?: Question;
}

export default function AdminMockTestsClient() {
  const searchParams = useSearchParams();
  const examParam = searchParams.get('examId') || searchParams.get('exam') || '';
  const createParam = searchParams.get('create') || searchParams.get('new') || '';

  const [mockTests, setMockTests] = useState<MockTest[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [attemptsCount, setAttemptsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Notifications
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Filter & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [filterExam, setFilterExam] = useState(examParam || 'all');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  // Test Modal
  const [isTestModalOpen, setIsTestModalOpen] = useState(createParam === 'true');
  const [editingTest, setEditingTest] = useState<MockTest | null>(null);

  // Universal Importer Modal (Upload Complete Mock Test)
  const [isImporterOpen, setIsImporterOpen] = useState(false);
  const [importerTargetTest, setImporterTargetTest] = useState<MockTest | null>(null);

  // Section Bulk Upload Modal
  const [isSectionBulkUploadOpen, setIsSectionBulkUploadOpen] = useState(false);
  const [targetSectionForBulkUpload, setTargetSectionForBulkUpload] = useState<string>('General Section');

  // Question Picker Modal (QuestionSelector)
  const [isPickerModalOpen, setIsPickerModalOpen] = useState(false);
  const [targetSectionForPicker, setTargetSectionForPicker] = useState<string>('General Section');

  // Section Question Selection for Bulk Removal inside modal
  const [selectedSectionQuestionIds, setSelectedSectionQuestionIds] = useState<Set<string>>(new Set());

  // Form State (Exam-first)
  const [formTitle, setFormTitle] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formExamId, setFormExamId] = useState(examParam || '');
  const [formDescription, setFormDescription] = useState('');
  const [formDuration, setFormDuration] = useState(60);
  const [formTotalMarks, setFormTotalMarks] = useState(200);
  const [formPositiveMarks, setFormPositiveMarks] = useState(2.0);
  const [formNegativeMarks, setFormNegativeMarks] = useState(0.5);
  const [formTestType, setFormTestType] = useState<'full_length' | 'sectional' | 'chapter' | 'topic' | 'pyq'>('full_length');
  const [formDifficulty, setFormDifficulty] = useState<'easy' | 'moderate' | 'hard'>('moderate');
  const [formStatus, setFormStatus] = useState<'draft' | 'published'>('published');
  const [formInstructions, setFormInstructions] = useState(
    '1. Each correct answer carries +2.0 marks.\n2. Negative marking of -0.50 marks applies for each wrong response.\n3. Timer will automatically submit test when time expires.\n4. You can navigate between sections freely.'
  );

  // Dynamic Sections & Questions Allocation
  const [sectionsList, setSectionsList] = useState<SectionFormConfig[]>([]);

  const [selectedEntries, setSelectedEntries] = useState<SelectedQuestionEntry[]>([]);
  const [activeSectionTab, setActiveSectionTab] = useState<string>('');
  const [availableExamSections, setAvailableExamSections] = useState<ExamSection[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadAllData();
  }, []);

  useEffect(() => {
    if (formExamId) {
      getExamSections(formExamId).then((secs) => {
        setAvailableExamSections(secs);
      });
    } else {
      setAvailableExamSections([]);
    }
  }, [formExamId]);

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
      const [tRes, eRes, qRes, sRes, topRes, attRes] = await Promise.all([
        supabase
          .from('mock_tests')
          .select('*, exam:exams(*), test_questions:mock_test_questions(*, question:questions(id, question_text, question_text_hi, marks, negative_marks, difficulty, question_type))')
          .order('created_at', { ascending: false }),
        supabase.from('exams').select('*').order('name', { ascending: true }),
        supabase
          .from('questions')
          .select('id, question_text, question_text_hi, difficulty, marks, negative_marks, question_type, section_id, exam_topic_id, subject_id, topic_id, exam_id, is_pyq, origin_type, status, year, section:exam_sections(id, name), exam_topic:exam_topics(id, name), subject:subjects(*), topic:topics(*)')
          .neq('status', 'archived')
          .order('created_at', { ascending: false }),
        supabase.from('subjects').select('*').order('name', { ascending: true }),
        supabase.from('topics').select('*').order('name', { ascending: true }),
        supabase.from('test_attempts').select('id', { count: 'exact' }),
      ]);

      await attachAnswers([...(tRes.data || []).flatMap((t: any) => (t.test_questions || []).map((l: any) => l.question)), ...((qRes.data as any[]) || [])]);

      if (tRes.data) setMockTests(tRes.data);
      if (eRes.data) {
        setExams(launchedExamsOnly(eRes.data));
        if (!formExamId && eRes.data.length > 0) setFormExamId(eRes.data[0].id);
      }
      if (qRes.data) setAllQuestions(qRes.data as unknown as Question[]);
      if (sRes.data) setSubjects(sRes.data);
      if (topRes.data) setTopics(topRes.data);
      if (attRes.count !== null) setAttemptsCount(attRes.count || 0);
    } catch (err: any) {
      console.error(err);
      showNotification(err.message || 'Failed to load mock tests', true);
    } finally {
      setLoading(false);
    }
  };

  // Open Create/Edit Mock Test Modal
  const openMockTestModal = (test?: MockTest) => {
    setSelectedSectionQuestionIds(new Set());
    if (test) {
      setEditingTest(test);
      setFormTitle(test.title);
      setFormSlug(test.slug);
      setFormExamId(test.exam_id);
      setFormDescription(test.description || '');
      setFormDuration(test.duration_minutes || 60);
      setFormTotalMarks(test.total_marks || 200);
      setFormPositiveMarks(test.default_positive_marks || 2.0);
      setFormNegativeMarks(test.default_negative_marks || 0.5);
      setFormTestType((test.test_type as any) || 'full_length');
      setFormDifficulty(test.difficulty || 'moderate');
      setFormStatus(test.status === 'published' ? 'published' : 'draft');
      setFormInstructions(test.instructions || '');

      if (test.sections_config && Array.isArray(test.sections_config) && test.sections_config.length > 0) {
        setSectionsList(test.sections_config.map((s) => ({
          name: s.name,
          marks: s.marks || 50,
          questions_count: s.questions_count || 25,
          subject_id: s.subject_id,
          topic_id: s.topic_id,
        })));
        setActiveSectionTab(test.sections_config[0].name);
      } else {
        setSectionsList([{ name: 'General Section', marks: test.total_marks, questions_count: 25 }]);
        setActiveSectionTab('General Section');
      }

      if (test.test_questions && test.test_questions.length > 0) {
        const mappedEntries: SelectedQuestionEntry[] = test.test_questions.map((tq) => ({
          question_id: tq.question_id,
          section_name: tq.section_name,
          question_order: tq.question_order,
          marks: tq.marks || test.default_positive_marks || 2.0,
          negative_marks: tq.negative_marks || test.default_negative_marks || 0.5,
          question: tq.question || allQuestions.find((q) => q.id === tq.question_id),
        }));
        setSelectedEntries(mappedEntries);
      } else {
        setSelectedEntries([]);
      }
    } else {
      setEditingTest(null);
      setFormTitle('');
      setFormSlug('');
      setFormExamId(exams[0]?.id || '');
      setFormDescription('');
      setFormDuration(60);
      setFormTotalMarks(200);
      setFormPositiveMarks(2.0);
      setFormNegativeMarks(0.5);
      setFormTestType('full_length');
      setFormDifficulty('moderate');
      setFormStatus('published');
      setFormInstructions(
        '1. Each correct answer carries +2.0 marks.\n2. Negative marking of -0.50 marks applies for each wrong response.\n3. Timer will automatically submit test when time expires.\n4. You can navigate between sections freely.'
      );
      setSectionsList([]);
      setActiveSectionTab('');
      setSelectedEntries([]);
    }
    setIsTestModalOpen(true);
  };

  // Section Management
  const handleAddSection = () => {
    const newSectionName = `Section ${sectionsList.length + 1}`;
    setSectionsList((prev) => [...prev, { name: newSectionName, marks: 50, questions_count: 25 }]);
    setActiveSectionTab(newSectionName);
  };

  const handleRemoveSection = (sectionName: string) => {
    if (sectionsList.length <= 1) {
      showNotification('A mock test must have at least one section.', true);
      return;
    }
    setSectionsList((prev) => prev.filter((s) => s.name !== sectionName));
    setSelectedEntries((prev) => prev.filter((e) => e.section_name !== sectionName));
    if (activeSectionTab === sectionName) {
      const remaining = sectionsList.filter((s) => s.name !== sectionName);
      if (remaining.length > 0) setActiveSectionTab(remaining[0].name);
    }
  };

  const handleUpdateSectionName = (oldName: string, newName: string) => {
    if (!newName.trim()) return;
    setSectionsList((prev) => prev.map((s) => (s.name === oldName ? { ...s, name: newName } : s)));
    setSelectedEntries((prev) => prev.map((e) => (e.section_name === oldName ? { ...e, section_name: newName } : e)));
    if (activeSectionTab === oldName) setActiveSectionTab(newName);
  };

  // Smart Section Auto Selection
  const handleSmartAutoSelectForSection = (sectionName: string, count: number) => {
    const currentSectionQuestions = selectedEntries.filter((e) => e.section_name === sectionName);
    const existingIds = new Set(selectedEntries.map((e) => e.question_id));
    
    // Find unassigned matching questions from bank scoped strictly to exam and section first
    const currentSectionConfig = sectionsList.find((s) => s.name === sectionName);
    const strictAvailable = allQuestions.filter((q) => {
      if (existingIds.has(q.id)) return false;
      if (formExamId && q.exam_id && q.exam_id !== formExamId) return false;
      if (currentSectionConfig?.section_id && q.section_id !== currentSectionConfig.section_id) return false;
      if (currentSectionConfig?.subject_id && q.subject_id !== currentSectionConfig.subject_id) return false;
      return true;
    });
    const fallbackAvailable = strictAvailable.length > 0
      ? strictAvailable
      : allQuestions.filter((q) => {
          if (existingIds.has(q.id)) return false;
          if (formExamId && q.exam_id !== formExamId) return false;
          return true;
        });

    const countNeeded = Math.max(1, count - currentSectionQuestions.length);
    const shuffled = [...fallbackAvailable].sort(() => 0.5 - Math.random());
    const chosen = shuffled.slice(0, countNeeded);

    if (chosen.length === 0) {
      showNotification('No additional unallocated questions available in bank.', true);
      return;
    }

    const newEntries: SelectedQuestionEntry[] = chosen.map((q, idx) => ({
      question_id: q.id,
      section_name: sectionName,
      question_order: currentSectionQuestions.length + idx + 1,
      marks: formPositiveMarks,
      negative_marks: formNegativeMarks,
      question: q,
    }));

    setSelectedEntries((prev) => [...prev, ...newEntries]);
    showNotification(`Auto-selected ${chosen.length} questions for "${sectionName}"!`);
  };

  // Handle Section Bulk Upload Result (from SectionBulkQuestionUploader)
  const handleSectionBulkUploadComplete = (importedQuestions: Question[], sectionName: string) => {
    // 1. Add any newly created questions to global bank state
    setAllQuestions((prev) => {
      const existingMap = new Map(prev.map((q) => [q.id, q]));
      importedQuestions.forEach((q) => existingMap.set(q.id, q));
      return Array.from(existingMap.values());
    });

    // 2. Append new questions to selectedEntries for this section
    setSelectedEntries((prev) => {
      const currentSectionQuestions = prev.filter((e) => e.section_name === sectionName);
      // A question can appear only once in a test, whatever its section
      const existingQIds = new Set(prev.map((e) => e.question_id));
      
      const newEntries: SelectedQuestionEntry[] = [];
      importedQuestions.forEach((q) => {
        if (!existingQIds.has(q.id)) {
          newEntries.push({
            question_id: q.id,
            section_name: sectionName,
            question_order: currentSectionQuestions.length + newEntries.length + 1,
            marks: q.marks || formPositiveMarks,
            negative_marks: q.negative_marks || formNegativeMarks,
            question: q,
          });
        }
      });

      return [...prev, ...newEntries];
    });

    // 3. Notification
    showNotification(`${importedQuestions.length} questions imported successfully into ${sectionName}.`);
    setIsSectionBulkUploadOpen(false);
  };

  // Toggle Single Question for Section
  const toggleQuestionForSection = (question: Question, sectionName: string) => {
    const existingIndex = selectedEntries.findIndex(
      (e) => e.question_id === question.id && e.section_name === sectionName
    );

    if (existingIndex >= 0) {
      setSelectedEntries((prev) => prev.filter((_, idx) => idx !== existingIndex));
    } else {
      const sectionQuestions = selectedEntries.filter((e) => e.section_name === sectionName);
      const newEntry: SelectedQuestionEntry = {
        question_id: question.id,
        section_name: sectionName,
        question_order: sectionQuestions.length + 1,
        marks: formPositiveMarks,
        negative_marks: formNegativeMarks,
        question,
      };
      setSelectedEntries((prev) => [...prev, newEntry]);
    }
  };

  const handleRemoveQuestionFromSection = (questionId: string, sectionName: string) => {
    setSelectedEntries((prev) =>
      prev
        .filter((e) => !(e.question_id === questionId && e.section_name === sectionName))
        .map((e, idx) => (e.section_name === sectionName ? { ...e, question_order: idx + 1 } : e))
    );
  };

  // Bulk Selection inside Section
  const handleToggleSelectSectionQuestion = (qId: string) => {
    setSelectedSectionQuestionIds((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      return next;
    });
  };

  const handleSelectAllSectionQuestions = (sectionName: string, select: boolean) => {
    if (select) {
      const ids = selectedEntries.filter((e) => e.section_name === sectionName).map((e) => e.question_id);
      setSelectedSectionQuestionIds(new Set(ids));
    } else {
      setSelectedSectionQuestionIds(new Set());
    }
  };

  const handleBulkRemoveFromSection = (sectionName: string) => {
    if (selectedSectionQuestionIds.size === 0) return;
    const count = selectedSectionQuestionIds.size;
    setSelectedEntries((prev) =>
      prev
        .filter((e) => !(e.section_name === sectionName && selectedSectionQuestionIds.has(e.question_id)))
        .map((e, idx) => (e.section_name === sectionName ? { ...e, question_order: idx + 1 } : e))
    );
    setSelectedSectionQuestionIds(new Set());
    showNotification(`Removed ${count} question(s) from "${sectionName}".`);
  };

  // Reorder question within section
  const handleReorderSectionQuestion = (sectionName: string, index: number, direction: 'up' | 'down') => {
    const sectionEntries = selectedEntries.filter((e) => e.section_name === sectionName);
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= sectionEntries.length) return;

    const temp = sectionEntries[index];
    sectionEntries[index] = sectionEntries[targetIdx];
    sectionEntries[targetIdx] = temp;

    const updatedSectionEntries = sectionEntries.map((item, idx) => ({
      ...item,
      question_order: idx + 1,
    }));

    setSelectedEntries((prev) => {
      const otherEntries = prev.filter((e) => e.section_name !== sectionName);
      return [...otherEntries, ...updatedSectionEntries];
    });
  };

  // Save Mock Test
  const handleSaveMockTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const slug = formSlug || `${formTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Date.now()}`;
      
      const payload = {
        exam_id: formExamId || null,
        title: formTitle,
        slug,
        description: formDescription,
        duration_minutes: Number(formDuration),
        total_marks: Number(formTotalMarks),
        default_positive_marks: Number(formPositiveMarks),
        default_negative_marks: Number(formNegativeMarks),
        test_type: formTestType,
        difficulty: formDifficulty,
        status: formStatus,
        instructions: formInstructions,
        sections_config: sectionsList,
        updated_at: new Date().toISOString(),
      };

      let testId = editingTest?.id;

      if (editingTest) {
        const { error: tErr } = await supabase.from('mock_tests').update(payload).eq('id', editingTest.id);
        if (tErr) throw tErr;

        await supabase.from('mock_test_questions').delete().eq('test_id', editingTest.id);
      } else {
        const { data: newTest, error: tErr } = await supabase.from('mock_tests').insert(payload).select().single();
        if (tErr) throw tErr;
        testId = newTest.id;
      }

      if (testId && selectedEntries.length > 0) {
        const linkages = selectedEntries.map((entry, idx) => ({
          test_id: testId,
          question_id: entry.question_id,
          section_name: entry.section_name,
          question_order: idx + 1,
          marks: entry.marks ?? formPositiveMarks,
          negative_marks: entry.negative_marks ?? formNegativeMarks,
        }));

        const { error: linkErr } = await supabase.from('mock_test_questions').insert(linkages);
        if (linkErr) throw linkErr;
      }

      if (testId && formStatus === 'published') await publishDraftQuestions(supabase, 'mock_test', testId);

      showNotification(editingTest ? 'Mock test updated successfully!' : 'New mock examination created!');
      setIsTestModalOpen(false);
      loadAllData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to save mock test', true);
    } finally {
      setSaving(false);
    }
  };

  // Duplicate Mock Test Series
  const handleDuplicateMockTest = async (test: MockTest) => {
    try {
      const newTitle = `${test.title} (Copy)`;
      const newSlug = `${test.slug}-copy-${Date.now()}`;

      const { data: newTest, error: tErr } = await supabase
        .from('mock_tests')
        .insert({
          exam_id: test.exam_id,
          title: newTitle,
          slug: newSlug,
          description: test.description,
          duration_minutes: test.duration_minutes,
          total_marks: test.total_marks,
          default_positive_marks: test.default_positive_marks,
          default_negative_marks: test.default_negative_marks,
          test_type: test.test_type,
          difficulty: test.difficulty,
          status: 'draft',
          instructions: test.instructions,
          sections_config: test.sections_config,
        })
        .select()
        .single();

      if (tErr) throw tErr;

      if (test.test_questions && test.test_questions.length > 0 && newTest) {
        const linkages = test.test_questions.map((tq) => ({
          test_id: newTest.id,
          question_id: tq.question_id,
          section_name: tq.section_name,
          question_order: tq.question_order,
          marks: tq.marks,
          negative_marks: tq.negative_marks,
        }));
        const { error: dupErr } = await supabase.from('mock_test_questions').insert(linkages);
        if (dupErr) throw dupErr;
      }

      showNotification(`Duplicated as "${newTitle}"!`);
      loadAllData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to duplicate test', true);
    }
  };

  // Toggle Publish
  const handleTogglePublish = async (test: MockTest) => {
    const newStatus = test.status === 'published' ? 'draft' : 'published';
    try {
      const { error } = await supabase.from('mock_tests').update({ status: newStatus }).eq('id', test.id);
      if (error) throw error;
      const live = newStatus === 'published' ? await publishDraftQuestions(supabase, 'mock_test', test.id) : 0;
      showNotification(`Mock test marked as ${newStatus.toUpperCase()}${live ? `, with ${live} draft questions published` : ''}`);
      setMockTests((prev) => prev.map((t) => (t.id === test.id ? { ...t, status: newStatus } : t)));
    } catch (err: any) {
      showNotification(err.message || 'Failed to update test status', true);
    }
  };

  // Delete Mock Test
  const handleDeleteMockTest = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to permanently delete mock test "${title}"?`)) return;
    try {
      const { error } = await supabase.from('mock_tests').delete().eq('id', id);
      if (error) throw error;
      showNotification(`Mock test "${title}" deleted.`);
      setMockTests((prev) => prev.filter((t) => t.id !== id));
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete mock test', true);
    }
  };

  // Filtered mock tests
  const filteredMockTests = mockTests.filter((test) => {
    const matchExam = filterExam === 'all' || test.exam_id === filterExam;
    const matchType = filterType === 'all' || test.test_type === filterType;
    const matchStatus = filterStatus === 'all' || test.status === filterStatus;
    const matchQuery = searchQuery === '' || 
      test.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      test.exam?.name?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchExam && matchType && matchStatus && matchQuery;
  });

  // Active section questions inside modal
  const activeSectionQuestions = selectedEntries.filter((e) => e.section_name === activeSectionTab);

  // Top stats
  const totalMockTestsCount = mockTests.length;
  const publishedMockTestsCount = mockTests.filter((t) => t.status === 'published').length;
  const draftMockTestsCount = mockTests.filter((t) => t.status === 'draft').length;
  const totalMockQuestionsCount = mockTests.reduce((acc, t) => acc + ((t as any).test_questions?.length || 0), 0);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Mock Test Manager</h1>
          <p className="text-xs text-slate-500">
            Design full-length examinations, configure multi-section rules, auto-select questions, and upload complete mock tests from spreadsheets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => downloadTemplateFile('mock_csv')}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Download Mock CSV</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setImporterTargetTest(null);
              setIsImporterOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl border border-brand-200 bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Complete Mock Test</span>
          </button>

          <button
            type="button"
            onClick={() => openMockTestModal()}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-md shadow-amber-500/20 flex items-center space-x-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>+ Create Mock Test</span>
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

      {/* Top KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 shadow-sm space-y-1">
          <div className="text-[10px] font-extrabold uppercase text-slate-400">Total Mock Tests</div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900">{totalMockTestsCount}</div>
          <span className="text-[11px] text-slate-500 font-semibold">Test series configured</span>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-[10px] font-extrabold uppercase">Published</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-800">{publishedMockTestsCount}</div>
          <span className="text-[11px] text-emerald-700 font-semibold">Active for attempts</span>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/70 border border-amber-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-amber-700">
            <span className="text-[10px] font-extrabold uppercase">Drafts</span>
            <Clock className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-amber-800">{draftMockTestsCount}</div>
          <span className="text-[11px] text-amber-700 font-semibold">Under configuration</span>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-brand-50/70 border border-brand-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-brand-700">
            <span className="text-[10px] font-extrabold uppercase">Total Questions</span>
            <Layers className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-brand-800">{totalMockQuestionsCount}</div>
          <span className="text-[11px] text-brand-700 font-semibold">Assigned in mock tests</span>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-indigo-50/70 border border-indigo-200 shadow-sm space-y-1 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-indigo-700">
            <span className="text-[10px] font-extrabold uppercase">Total Attempts</span>
            <Zap className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-indigo-900">{attemptsCount}</div>
          <span className="text-[11px] text-indigo-700 font-semibold">Student submissions</span>
        </div>
      </div>

      {/* Filter Ribbon */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search mock tests by name or exam..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white font-medium"
            />
          </div>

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

          <div>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-200 bg-white font-semibold"
            >
              <option value="all">All Test Types</option>
              <option value="full_length">Full Length Mock</option>
              <option value="sectional">Sectional Drill</option>
              <option value="chapter">Chapter Test</option>
              <option value="topic">Topic Test</option>
              <option value="pyq">PYQ Mock</option>
            </select>
          </div>

        </div>
      </div>

      {/* Mock Tests List */}
      {loading ? (
        <div className="text-center py-16 text-slate-400 text-xs">Loading mock tests...</div>
      ) : filteredMockTests.length > 0 ? (
        <div className="space-y-4">
          {filteredMockTests.map((test) => {
            const questionCount = (test as any).test_questions?.length || 0;
            const sectionsCount = test.sections_config?.length || 1;

            return (
              <div
                key={test.id}
                className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-all space-y-3 shadow-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  
                  {/* Left test info */}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-extrabold uppercase text-amber-900 bg-amber-50 px-2.5 py-0.5 rounded-md">
                        {test.test_type.replace('_', ' ')}
                      </span>
                      <span className="text-slate-400">•</span>
                      <span className="font-bold text-slate-700">{test.exam?.name || 'General Exam'}</span>
                      <span className="text-slate-400">•</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        test.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {test.status}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900">{test.title}</h3>
                    {test.description && (
                      <p className="text-xs text-slate-500 line-clamp-2">{test.description}</p>
                    )}

                    {/* Metrics row */}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 pt-1">
                      <span className="flex items-center space-x-1 font-semibold">
                        <Clock className="w-3.5 h-3.5 text-amber-500" />
                        <span>{test.duration_minutes} Mins</span>
                      </span>
                      <span>•</span>
                      <span className="font-semibold">{test.total_marks} Marks</span>
                      <span>•</span>
                      <span className="font-semibold text-emerald-600">+{test.default_positive_marks} / -{test.default_negative_marks} Neg</span>
                      <span>•</span>
                      <span className="font-bold text-brand-600">{questionCount} Questions</span>
                      <span>•</span>
                      <span className="text-slate-500">{sectionsCount} Section{sectionsCount > 1 ? 's' : ''}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-1.5 shrink-0">
                    
                    {/* Direct Upload Questions */}
                    <button
                      type="button"
                      onClick={() => {
                        setImporterTargetTest(test);
                        setIsImporterOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-xl border border-brand-200 bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold text-xs flex items-center space-x-1 transition-colors"
                      title="Upload Questions to Mock Test"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Qs</span>
                    </button>

                    {/* Duplicate */}
                    <button
                      type="button"
                      onClick={() => handleDuplicateMockTest(test)}
                      className="p-2 text-slate-600 hover:text-brand-600 bg-slate-100 hover:bg-brand-50 rounded-xl transition-colors"
                      title="Duplicate Mock Test Series"
                    >
                      <Copy className="w-4 h-4" />
                    </button>

                    {/* Live Student Preview */}
                    <Link
                      href={`/mock-tests/${test.id}`}
                      target="_blank"
                      className="p-2 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                      title="Preview Live Test Interface"
                    >
                      <Eye className="w-4 h-4" />
                    </Link>

                    {/* Edit Test Details & Allocations */}
                    <button
                      type="button"
                      onClick={() => openMockTestModal(test)}
                      className="p-2 text-slate-600 hover:text-brand-600 bg-slate-100 hover:bg-brand-50 rounded-xl transition-colors"
                      title="Edit Test & Questions Allocation"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    {/* Publish Toggle */}
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(test)}
                      className={`px-3 py-1.5 rounded-xl font-bold text-xs border transition-all ${
                        test.status === 'published'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {test.status === 'published' ? 'Published' : 'Draft'}
                    </button>

                    {/* Delete */}
                    <button
                      type="button"
                      onClick={() => handleDeleteMockTest(test.id, test.title)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                      title="Delete Mock Test"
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
          <Clock className="w-8 h-8 mx-auto text-slate-300" />
          <p>No mock tests found matching your criteria.</p>
        </div>
      )}

      {/* --- CREATE / EDIT MOCK TEST MODAL (EXAM-FIRST) --- */}
      {isTestModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-4xl w-full shadow-2xl space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  {editingTest ? 'Edit Mock Test Series' : 'Exam-First Mock Test Builder'}
                </h3>
                <p className="text-xs text-slate-500">
                  Configure sections, question counts, auto-selection, and marking schemes.
                </p>
              </div>
              <button onClick={() => setIsTestModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSaveMockTest} className="space-y-4 text-xs">
              
              {/* Test Title */}
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Mock Test Title *</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. SSC Tier 1 All India Live Mock #01"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-900 text-xs"
                />
              </div>

              {/* Target Exam & Test Type */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Target Exam *</label>
                  <select
                    value={formExamId}
                    onChange={(e) => setFormExamId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-xs"
                  >
                    {exams.map((e) => (
                      <option key={e.id} value={e.id}>{e.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Test Type</label>
                  <select
                    value={formTestType}
                    onChange={(e) => setFormTestType(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-xs"
                  >
                    <option value="full_length">Full Length Mock</option>
                    <option value="sectional">Sectional Drill</option>
                    <option value="chapter">Chapter Test</option>
                    <option value="topic">Topic Test</option>
                    <option value="pyq">Official PYQ Mock</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Difficulty</label>
                  <select
                    value={formDifficulty}
                    onChange={(e) => setFormDifficulty(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-xs"
                  >
                    <option value="easy">Easy</option>
                    <option value="moderate">Moderate</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              {/* Duration & Marking */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Duration (Mins)</label>
                  <input
                    type="number"
                    required
                    value={formDuration}
                    onChange={(e) => setFormDuration(parseInt(e.target.value, 10) || 60)}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Total Marks</label>
                  <input
                    type="number"
                    required
                    value={formTotalMarks}
                    onChange={(e) => setFormTotalMarks(parseFloat(e.target.value) || 200)}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Correct (+)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={formPositiveMarks}
                    onChange={(e) => setFormPositiveMarks(parseFloat(e.target.value) || 2.0)}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-emerald-700 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Negative (-)</label>
                  <input
                    type="number"
                    step="0.25"
                    value={formNegativeMarks}
                    onChange={(e) => setFormNegativeMarks(parseFloat(e.target.value) || 0.5)}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-rose-700 text-xs"
                  />
                </div>
              </div>

              {/* --- SMART QUESTION ALLOCATION PER SECTION --- */}
              <div className="space-y-3 pt-3 border-t">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="block font-extrabold text-slate-900 uppercase">
                      Test Sections & Smart Question Allocation
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Total Allocated: <strong>{selectedEntries.length} questions</strong> across {sectionsList.length} section{sectionsList.length > 1 ? 's' : ''}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddSection}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center space-x-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Section</span>
                  </button>
                </div>

                {/* Section Tabs */}
                {sectionsList.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1.5 rounded-2xl">
                    {sectionsList.map((sec) => {
                      const secCount = selectedEntries.filter((e) => e.section_name === sec.name).length;
                      const isActive = activeSectionTab === sec.name;
                      return (
                        <button
                          type="button"
                          key={sec.name}
                          onClick={() => {
                            setActiveSectionTab(sec.name);
                            setSelectedSectionQuestionIds(new Set());
                          }}
                          className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all flex items-center space-x-1.5 ${
                            isActive
                              ? 'bg-white shadow-sm text-slate-900'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <span>{sec.name}</span>
                          <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                            isActive ? 'bg-amber-100 text-amber-900' : 'bg-slate-200 text-slate-600'
                          }`}>
                            {secCount} / {sec.questions_count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-8 rounded-2xl bg-slate-50 border border-dashed border-slate-300 flex flex-col items-center justify-center text-center space-y-3">
                    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
                      <Layers className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-700 text-sm">No sections configured yet</p>
                      <p className="text-xs text-slate-500 max-w-sm mt-1">
                        Add sections to structure your mock test. Each section can map to a specific subject.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddSection}
                      className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs flex items-center space-x-1.5 transition-all shadow-sm shadow-brand-500/20"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Section</span>
                    </button>
                  </div>
                )}

                {/* Active Section Question Box */}
                {activeSectionTab && (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      
                      {/* Section Name, Subject Mapper & Context */}
                      <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <div>
                            <label className="text-[10px] font-extrabold text-slate-500 uppercase block mb-0.5">Section Name:</label>
                            <input
                              type="text"
                              value={activeSectionTab}
                              onChange={(e) => handleUpdateSectionName(activeSectionTab, e.target.value)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-xs"
                            />
                          </div>

                          {availableExamSections.length > 0 && (
                            <div>
                              <label className="text-[10px] font-extrabold text-slate-500 uppercase block mb-0.5">Subject for Section:</label>
                              <select
                                value={sectionsList.find((s) => s.name === activeSectionTab)?.section_id || ''}
                                onChange={(e) => {
                                  const newSecId = e.target.value;
                                  const selectedSubj = availableExamSections.find(sec => sec.id === newSecId);
                                  
                                  setSectionsList((prev) =>
                                    prev.map((s) =>
                                      s.name === activeSectionTab
                                        ? { ...s, section_id: newSecId || undefined }
                                        : s
                                    )
                                  );
                                  
                                  if (selectedSubj) {
                                    let finalName = selectedSubj.name;
                                    let counter = 1;
                                    while (sectionsList.some(s => s.name === finalName && s.name !== activeSectionTab)) {
                                      counter++;
                                      finalName = `${selectedSubj.name} (${counter})`;
                                    }
                                    handleUpdateSectionName(activeSectionTab, finalName);
                                  }
                                }}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-xs"
                              >
                                <option value="">— Link to Exam Subject —</option>
                                {availableExamSections.map((sec) => (
                                  <option key={sec.id} value={sec.id}>
                                    {sec.stage ? `${sec.stage.name} • ${sec.name}` : sec.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => handleRemoveSection(activeSectionTab)}
                            className="text-rose-600 hover:text-rose-800 text-[11px] font-bold self-end mb-1.5"
                          >
                            Remove Section
                          </button>
                        </div>

                        {/* Active Context Badge */}
                        {(() => {
                          const activeExamObj = exams.find(e => e.id === formExamId);
                          const activeSubjObj = availableExamSections.find(s => s.id === sectionsList.find(sl => sl.name === activeSectionTab)?.section_id);
                          if (!activeExamObj) return null;
                          return (
                            <div className="flex items-center space-x-1.5 text-[10px] font-bold text-slate-500 bg-slate-200/50 px-2.5 py-1 rounded-md w-max border border-slate-200">
                              <Layers className="w-3 h-3 text-brand-600" />
                              <span>Context:</span>
                              <span className="text-slate-800">{activeExamObj.name}</span>
                              {activeSubjObj && (
                                <>
                                  <span className="text-slate-400">→</span>
                                  <span className="text-slate-800">{activeSubjObj.name}</span>
                                </>
                              )}
                            </div>
                          );
                        })()}
                      </div>

                      {/* Action Buttons: Bulk Upload, Auto Select, Manual Pick */}
                      <div className="flex flex-wrap items-center gap-2">
                        
                        {/* + Bulk Upload Questions Button */}
                        <button
                          type="button"
                          onClick={() => {
                            setTargetSectionForBulkUpload(activeSectionTab);
                            setIsSectionBulkUploadOpen(true);
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all"
                          title="Upload Excel / CSV or Paste Questions into this section"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>+ Bulk Upload Questions</span>
                        </button>

                        {/* Auto Select Button */}
                        <button
                          type="button"
                          onClick={() => {
                            const sec = sectionsList.find((s) => s.name === activeSectionTab);
                            handleSmartAutoSelectForSection(activeSectionTab, sec?.questions_count || 25);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs flex items-center space-x-1 shadow-sm transition-all"
                        >
                          <Zap className="w-3.5 h-3.5 text-slate-950" />
                          <span>Auto Select</span>
                        </button>

                        {/* Pick from Bank */}
                        <button
                          type="button"
                          onClick={() => {
                            setTargetSectionForPicker(activeSectionTab);
                            setIsPickerModalOpen(true);
                          }}
                          className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center space-x-1 shadow-sm transition-all"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Pick from Bank</span>
                        </button>
                      </div>
                    </div>

                    {/* Bulk Remove / Manage Questions Toolbar for Section */}
                    {activeSectionQuestions.length > 0 && (
                      <div className="flex items-center justify-between text-xs bg-white p-2.5 rounded-xl border border-slate-200">
                        <label className="flex items-center space-x-2 font-bold text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={activeSectionQuestions.length > 0 && selectedSectionQuestionIds.size === activeSectionQuestions.length}
                            onChange={(e) => handleSelectAllSectionQuestions(activeSectionTab, e.target.checked)}
                            className="rounded text-brand-600"
                          />
                          <span>Select All in Section ({activeSectionQuestions.length})</span>
                        </label>

                        {selectedSectionQuestionIds.size > 0 && (
                          <button
                            type="button"
                            onClick={() => handleBulkRemoveFromSection(activeSectionTab)}
                            className="px-3 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold text-xs flex items-center space-x-1 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove Selected from Section ({selectedSectionQuestionIds.size})</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Section Questions List */}
                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                      {activeSectionQuestions.length > 0 ? (
                        activeSectionQuestions.map((entry, idx) => {
                          const isSelected = selectedSectionQuestionIds.has(entry.question_id);
                          return (
                            <div
                              key={entry.question_id}
                              className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs transition-all ${
                                isSelected ? 'bg-brand-50/50 border-brand-300' : 'bg-white border-slate-200'
                              }`}
                            >
                              <div className="flex items-center space-x-2.5 flex-1 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => handleToggleSelectSectionQuestion(entry.question_id)}
                                  className="rounded text-brand-600"
                                />
                                <span className="font-mono font-bold text-slate-400 text-[10px]">#{idx + 1}</span>
                                <p className="text-xs text-slate-800 truncate font-medium flex-1">
                                  {entry.question?.question_text || 'Question statement'}
                                </p>
                              </div>

                              <div className="flex items-center space-x-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleReorderSectionQuestion(activeSectionTab, idx, 'up')}
                                  className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded"
                                  title="Move Up"
                                >
                                  <MoveUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === activeSectionQuestions.length - 1}
                                  onClick={() => handleReorderSectionQuestion(activeSectionTab, idx, 'down')}
                                  className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded"
                                  title="Move Down"
                                >
                                  <MoveDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveQuestionFromSection(entry.question_id, activeSectionTab)}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded"
                                  title="Remove from Section"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="text-center py-8 text-slate-400 text-xs space-y-1 bg-white rounded-xl border border-dashed border-slate-200">
                          <p className="font-semibold text-slate-600">No questions in &quot;{activeSectionTab}&quot; yet.</p>
                          <p className="text-[11px] text-slate-400">
                            Click <strong>+ Bulk Upload Questions</strong> above to import an Excel sheet or paste questions directly.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Exam overview and guidelines..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>

              {/* Status */}
              <div className="flex items-center space-x-3 pt-2">
                <label className="font-bold text-slate-700">Publication Status:</label>
                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="mock_status"
                      checked={formStatus === 'published'}
                      onChange={() => setFormStatus('published')}
                      className="text-amber-500"
                    />
                    <span className="font-semibold text-slate-800">Published (Visible to Students)</span>
                  </label>
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="mock_status"
                      checked={formStatus === 'draft'}
                      onChange={() => setFormStatus('draft')}
                      className="text-amber-500"
                    />
                    <span className="font-semibold text-slate-800">Draft</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setIsTestModalOpen(false)}
                  className="px-4 py-2 text-slate-600 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black shadow-md shadow-amber-500/20"
                >
                  {saving ? 'Saving...' : 'Save & Publish Test'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* --- SECTION BULK QUESTION UPLOADER MODAL --- */}
      {isSectionBulkUploadOpen && (
        <SectionBulkQuestionUploader
          isOpen={isSectionBulkUploadOpen}
          onClose={() => setIsSectionBulkUploadOpen(false)}
          sectionName={targetSectionForBulkUpload}
          mockTestId={editingTest?.id}
          examId={formExamId || undefined}
          defaultSectionId={sectionsList.find((s) => s.name === targetSectionForBulkUpload)?.section_id}
          defaultSubjectId={sectionsList.find((s) => s.name === targetSectionForBulkUpload)?.subject_id}
          defaultMarks={formPositiveMarks}
          defaultNegativeMarks={formNegativeMarks}
          subjects={subjects}
          topics={topics}
          exams={exams}
          onImportComplete={handleSectionBulkUploadComplete}
        />
      )}

      {/* --- QUESTION PICKER MODAL --- */}
      {isPickerModalOpen && (
        <QuestionSelector
          isOpen={isPickerModalOpen}
          onClose={() => setIsPickerModalOpen(false)}
          allQuestions={allQuestions}
          selectedQuestionIds={selectedEntries.map((e) => e.question_id)}
          onToggleQuestion={(q) => toggleQuestionForSection(q, targetSectionForPicker)}
          onBulkAddQuestions={(qs) => {
            qs.forEach((q) => toggleQuestionForSection(q, targetSectionForPicker));
          }}
          subjects={subjects}
          topics={topics}
          exams={exams}
          defaultExamId={formExamId || undefined}
          defaultSectionId={sectionsList.find((s) => s.name === targetSectionForPicker)?.section_id}
          defaultSubjectId={sectionsList.find((s) => s.name === targetSectionForPicker)?.subject_id}
          title={`Pick Questions for "${targetSectionForPicker}"`}
          targetCount={sectionsList.find((s) => s.name === targetSectionForPicker)?.questions_count}
        />
      )}

      {/* --- UNIVERSAL BULK IMPORTER (UPLOAD COMPLETE MOCK TEST) --- */}
      {isImporterOpen && (
        <UniversalQuestionImporter
          isOpen={isImporterOpen}
          onClose={() => {
            setIsImporterOpen(false);
            setImporterTargetTest(null);
          }}
          onSuccess={() => {
            showNotification('Mock test created and questions uploaded successfully!');
            loadAllData();
          }}
          subjects={subjects}
          topics={topics}
          exams={exams}
          defaultTarget="mock_test"
          targetMockTestId={importerTargetTest?.id}
          targetMockTestTitle={importerTargetTest?.title}
          defaultExamId={importerTargetTest?.exam_id || formExamId || undefined}
        />
      )}

    </div>
  );
}
