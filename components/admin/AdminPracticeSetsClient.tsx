'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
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
  ArrowLeft,
  Filter, 
  Check, 
  ChevronDown, 
  ChevronUp, 
  RefreshCw, 
  MoveUp, 
  MoveDown,
  BookOpen,
  GraduationCap,
  Shuffle
} from 'lucide-react';
import { attachAnswers } from '@/lib/admin/browserColumns';
import { supabase } from '@/lib/supabase/client';
import { publishDraftQuestions } from '@/lib/questions/questionContainers';
import { PracticeSet, Exam, Subject, Topic, Question, PracticeSetQuestion, ExamSection, ExamTopic } from '@/lib/types';
import { getExamSections, getExamTopics, getExamTopicChildren, getTaxonomyLineage } from '@/lib/taxonomy';
import { formatDate } from '@/lib/utils/formatters';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { UniversalQuestionImporter } from '@/components/admin/UniversalQuestionImporter';
import { QuestionSelector } from '@/components/admin/QuestionSelector';
import { launchedExamsOnly } from '@/lib/exams/launchedExams';

export default function AdminPracticeSetsClient() {
  const searchParams = useSearchParams();
  const urlExamParam = searchParams.get('exam') || searchParams.get('examId') || '';
  const createParam = searchParams.get('create') || searchParams.get('new') || '';
  const urlSubjectParam = searchParams.get('subject') || searchParams.get('section') || '';
  const urlTopicParam = searchParams.get('topic') || '';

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
  const [filterExam, setFilterExam] = useState(urlExamParam || 'all');
  const [filterSubject, setFilterSubject] = useState('all');
  const [filterDifficulty, setFilterDifficulty] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(createParam === 'true');
  const [createStep, setCreateStep] = useState<1 | 2 | 3 | 4>(1);
  const [isImporterOpen, setIsImporterOpen] = useState(false);
  const [importerTargetSet, setImporterTargetSet] = useState<PracticeSet | null>(null);
  const [importerInitialTitle, setImporterInitialTitle] = useState('');
  const [isQuestionManagerOpen, setIsQuestionManagerOpen] = useState(false);
  const [managingSet, setManagingSet] = useState<PracticeSet | null>(null);
  const [isQuestionPickerOpen, setIsQuestionPickerOpen] = useState(false);

  // 4-Step Creation / Edit Form State
  const [editingSet, setEditingSet] = useState<PracticeSet | null>(null);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [selectedSection, setSelectedSection] = useState<ExamSection | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<ExamTopic | null>(null);

  // Available sections & topics for wizard steps
  const [stepSections, setStepSections] = useState<ExamSection[]>([]);
  const [stepTopics, setStepTopics] = useState<ExamTopic[]>([]);
  const [loadingStepSections, setLoadingStepSections] = useState(false);
  const [loadingStepTopics, setLoadingStepTopics] = useState(false);

  // Step 4 Details
  const [formTitle, setFormTitle] = useState('');
  const [formSetNumber, setFormSetNumber] = useState(1);
  const [formQuestionsCount, setFormQuestionsCount] = useState(10);
  const [formDuration, setFormDuration] = useState(15);
  const [formMarksPerQ, setFormMarksPerQ] = useState(2.0);
  const [formNegMarks, setFormNegMarks] = useState(0.5);
  const [formDifficulty, setFormDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [formDescription, setFormDescription] = useState('');
  const [formStatus, setFormStatus] = useState<'draft' | 'published'>('published');
  const [saving, setSaving] = useState(false);

  // Quick auto-fill random questions state
  const [isAutoFilling, setIsAutoFilling] = useState(false);

  const showNotification = (msg: string, isError = false) => {
    if (isError) {
      setActionError(msg);
      setTimeout(() => setActionError(null), 5000);
    } else {
      setActionSuccess(msg);
      setTimeout(() => setActionSuccess(null), 4000);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Check URL params on initial load or change to trigger Create with Context
  useEffect(() => {
    if (urlExamParam && exams.length > 0) {
      const matchExam = exams.find((e) => e.id === urlExamParam || e.slug === urlExamParam);
      if (matchExam) {
        setSelectedExam(matchExam);
        getExamSections(matchExam.id).then((secs) => {
          setStepSections(secs);
          if (urlSubjectParam) {
            const matchSec = secs.find((s) => s.id === urlSubjectParam);
            if (matchSec) {
              setSelectedSection(matchSec);
              getExamTopics(matchSec.id).then((tops) => {
                setStepTopics(tops);
                if (urlTopicParam) {
                  const matchTop = tops.find((t) => t.id === urlTopicParam);
                  setSelectedTopic(matchTop || null);
                }
                setFormStatus('published');
                setCreateStep(4);
                // Pre-generate title
                const numStr = String(formSetNumber).padStart(2, '0');
                const topicName = tops.find((t) => t.id === urlTopicParam)?.name;
                setFormTitle(
                  topicName
                    ? `${matchExam.name} • ${matchSec.name} • ${topicName} Practice Set #${numStr}`
                    : `${matchExam.name} • ${matchSec.name} Practice Set #${numStr}`
                );
                setIsCreateModalOpen(true);
              });
            }
          }
        });
      }
    }
  }, [urlExamParam, urlSubjectParam, urlTopicParam, exams]);

  const loadAllData = async () => {
    try {
      const [setsRes, eRes, sRes, tRes, qRes] = await Promise.all([
        supabase
          .from('practice_sets')
          .select(
            '*, exam:exams(*), section:exam_sections(*, stage:exam_stages(*)), exam_topic:exam_topics(*), subject:subjects(*), topic:topics(*), practice_set_questions(*, question:questions(id, question_text, question_text_hi, difficulty, marks, negative_marks))'
          )
          .order('created_at', { ascending: false }),
        supabase.from('exams').select('*').order('name', { ascending: true }),
        supabase.from('subjects').select('*').order('name', { ascending: true }),
        supabase.from('topics').select('*').order('name', { ascending: true }),
        supabase
          .from('questions')
          .select('id, question_text, question_text_hi, difficulty, marks, negative_marks, is_pyq, origin_type, status, exam_id, section_id, exam_topic_id, subject_id, topic_id, section:exam_sections(id, name), exam_topic:exam_topics(id, name), subject:subjects(*), topic:topics(*), exam:exams(*)')
          .neq('status', 'archived')
          .order('created_at', { ascending: false }),
      ]);

      await attachAnswers([...(setsRes.data || []).flatMap((s: any) => (s.practice_set_questions || []).map((l: any) => l.question)), ...((qRes.data as any[]) || [])]);

      if (setsRes.data) setPracticeSets(setsRes.data);
      if (eRes.data) setExams(launchedExamsOnly(eRes.data));
      if (sRes.data) setSubjects(sRes.data);
      if (tRes.data) setTopics(tRes.data);
      if (qRes.data) setAllQuestions(qRes.data as unknown as Question[]);
    } catch (err: any) {
      console.error(err);
      showNotification(err.message || 'Failed to load practice sets', true);
    } finally {
      setLoading(false);
    }
  };

  // Open Create Wizard
  const handleOpenCreateWizard = () => {
    setEditingSet(null);
    setSelectedExam(exams[0] || null);
    setSelectedSection(null);
    setSelectedTopic(null);
    setCreateStep(1);

    if (exams[0]) {
      setLoadingStepSections(true);
      getExamSections(exams[0].id).then((secs) => {
        setStepSections(secs);
        setLoadingStepSections(false);
      });
    }

    setFormTitle('');
    setFormSetNumber(1);
    setFormQuestionsCount(10);
    setFormDuration(15);
    setFormMarksPerQ(2.0);
    setFormNegMarks(0.5);
    setFormDifficulty('medium');
    setFormDescription('');
    setFormStatus('published');
    setIsCreateModalOpen(true);
  };

  // Open Edit Modal (Goes straight to Step 4)
  const handleOpenEditModal = async (set: PracticeSet) => {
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

    // Set entities
    const currentExam = exams.find((e) => e.id === set.exam_id) || null;
    setSelectedExam(currentExam);

    if (set.section_id) {
      const { data: sec } = await supabase.from('exam_sections').select('*').eq('id', set.section_id).maybeSingle();
      setSelectedSection(sec || null);
    } else {
      setSelectedSection(null);
    }

    if (set.exam_topic_id) {
      const { data: top } = await supabase.from('exam_topics').select('*').eq('id', set.exam_topic_id).maybeSingle();
      setSelectedTopic(top || null);
    } else {
      setSelectedTopic(null);
    }

    setCreateStep(4);
    setIsCreateModalOpen(true);
  };

  // Select Exam in Wizard
  const handleSelectWizardExam = async (exam: Exam) => {
    setSelectedExam(exam);
    setSelectedSection(null);
    setSelectedTopic(null);
    setLoadingStepSections(true);
    const secs = await getExamSections(exam.id);
    setStepSections(secs);
    setLoadingStepSections(false);
    setCreateStep(2);
  };

  // Select Section in Wizard
  const handleSelectWizardSection = async (section: ExamSection) => {
    setSelectedSection(section);
    setSelectedTopic(null);
    setLoadingStepTopics(true);
    const tops = await getExamTopics(section.id);
    setStepTopics(tops);
    setLoadingStepTopics(false);

    if (tops.length === 0) {
      // Skip topic step if subject has no topics
      generateSuggestedTitle(selectedExam, section, null, formSetNumber);
      setCreateStep(4);
    } else {
      setCreateStep(3);
    }
  };

  // Select Topic in Wizard
  const handleSelectWizardTopic = (topic: ExamTopic | null) => {
    setSelectedTopic(topic);
    generateSuggestedTitle(selectedExam, selectedSection, topic, formSetNumber);
    setCreateStep(4);
  };

  // Auto-suggest Title generator
  const generateSuggestedTitle = (
    exam: Exam | null,
    section: ExamSection | null,
    topic: ExamTopic | null,
    setNum: number
  ) => {
    const numStr = String(setNum).padStart(2, '0');
    const examName = exam?.name || 'Practice';
    const sectionName = section?.name || 'Subject';
    const title = topic
      ? `${examName} • ${sectionName} • ${topic.name} Set #${numStr}`
      : `${examName} • ${sectionName} Set #${numStr}`;
    setFormTitle(title);
  };

  // Save Practice Set
  const handleSavePracticeSet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      showNotification('Please enter a practice set title.', true);
      return;
    }

    setSaving(true);
    try {
      const slug =
        formTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now();

      // Dual-write legacy subject_id and topic_id if matching names exist
      const legacySubject = subjects.find(
        (s) => selectedSection && s.name.toLowerCase() === selectedSection.name.toLowerCase()
      );
      const legacyTopic = topics.find(
        (t) => selectedTopic && t.name.toLowerCase() === selectedTopic.name.toLowerCase()
      );

      const payload: any = {
        title: formTitle,
        slug: editingSet ? editingSet.slug : slug,
        exam_id: selectedExam?.id || null,
        section_id: selectedSection?.id || null,
        exam_topic_id: selectedTopic?.id || null,
        subject_id: legacySubject ? legacySubject.id : null,
        topic_id: legacyTopic ? legacyTopic.id : null,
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
        if (formStatus === 'published') await publishDraftQuestions(supabase, 'practice_set', editingSet.id);
        showNotification('Practice set updated successfully!');
      } else {
        const { data: newSet, error } = await supabase
          .from('practice_sets')
          .insert(payload)
          .select('*, exam:exams(*), section:exam_sections(*, stage:exam_stages(*)), exam_topic:exam_topics(*), practice_set_questions(*, question:questions(id, question_text, question_text_hi, difficulty, marks, negative_marks))')
          .single();
        if (error) throw error;
        showNotification('Practice set created successfully! Now manage questions.');
        // Directly open question manager for this new set
        setManagingSet({ ...newSet, practice_set_questions: newSet.practice_set_questions || [] });
        setIsQuestionManagerOpen(true);
      }

      setIsCreateModalOpen(false);
      loadAllData();
    } catch (err: any) {
      console.error(err);
      showNotification(err.message || 'Failed to save practice set', true);
    } finally {
      setSaving(false);
    }
  };

  // Duplicate Practice Set
  const handleDuplicatePracticeSet = async (set: PracticeSet) => {
    try {
      const nextNum = (set.set_number || 1) + 1;
      const numStr = String(nextNum).padStart(2, '0');
      let newTitle = set.title;

      if (/#\d+/.test(newTitle)) {
        newTitle = newTitle.replace(/#\d+/, `#${numStr}`);
      } else {
        newTitle = `${newTitle} (Set #${numStr})`;
      }

      const slug =
        newTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now();

      const { data: newSet, error } = await supabase
        .from('practice_sets')
        .insert({
          title: newTitle,
          slug,
          exam_id: set.exam_id,
          section_id: set.section_id,
          exam_topic_id: set.exam_topic_id,
          subject_id: set.subject_id,
          topic_id: set.topic_id,
          difficulty: set.difficulty,
          set_number: nextNum,
          total_questions: set.total_questions,
          duration_minutes: set.duration_minutes,
          marks_per_question: set.marks_per_question,
          negative_marks: set.negative_marks,
          total_marks: set.total_marks,
          description: set.description,
          status: 'draft',
        })
        .select()
        .single();

      if (error) throw error;

      showNotification(`Duplicated as "${newTitle}"! Add questions now.`);
      loadAllData();

      // Open manage questions for the duplicated set
      setManagingSet(newSet);
      setIsQuestionManagerOpen(true);
    } catch (err: any) {
      showNotification(err.message || 'Failed to duplicate practice set', true);
    }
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
    const newStatus: PracticeSet['status'] = set.status === 'published' ? 'draft' : 'published';

    if (newStatus === 'published' && questionCount < set.total_questions) {
      if (!confirm(`This practice set only has ${questionCount}/${set.total_questions} questions. Publish anyway?`)) {
        return;
      }
    }

    try {
      const updates: { status: PracticeSet['status']; published_at?: string | null; updated_at: string } = {
        status: newStatus,
        updated_at: new Date().toISOString(),
        published_at: newStatus === 'published' ? new Date().toISOString() : null,
      };
      const { error } = await supabase.from('practice_sets').update(updates).eq('id', set.id);
      if (error) throw error;
      const live = newStatus === 'published' ? await publishDraftQuestions(supabase, 'practice_set', set.id) : 0;
      showNotification(`Set marked as ${newStatus.toUpperCase()}${live ? `, with ${live} draft questions published` : ''}`);
      setPracticeSets((prev) => prev.map((s) => (s.id === set.id ? { ...s, ...updates } : s)));
      if (managingSet?.id === set.id) {
        setManagingSet({ ...managingSet, ...updates });
      }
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

        const { data, error } = await supabase
          .from('practice_set_questions')
          .insert(linkages)
          .select('*, question:questions(id, question_text, question_text_hi, difficulty, marks, negative_marks)');
        if (error) throw error;
        await attachAnswers((data || []).map((l: any) => l.question));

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

  // Auto-fill Remaining with Random Questions from this context
  const handleAutoFillRemaining = async () => {
    if (!managingSet) return;
    const target = managingSet.total_questions || 10;
    const currentCount = managingSet.practice_set_questions?.length || 0;
    const needed = target - currentCount;

    if (needed <= 0) {
      showNotification('Practice set is already full!');
      return;
    }

    setIsAutoFilling(true);
    try {
      const existingIds = new Set((managingSet.practice_set_questions || []).map((q) => q.question_id));
      const baseFields =
        'id, question_text, question_text_hi, difficulty, marks, negative_marks, exam_id, section_id, exam_topic_id, subject_id, topic_id';

      // Tier 1: Exact taxonomy scope (including child subtopics if exam_topic_id is a parent topic)
      let topicFilterIds: string[] = [];
      if (managingSet.exam_topic_id) {
        const childSubtopics = await getExamTopicChildren(managingSet.exam_topic_id);
        topicFilterIds = [managingSet.exam_topic_id, ...childSubtopics.map((s) => s.id)];
      }

      let strictQuery = supabase
        .from('questions')
        .select(baseFields)
        .neq('status', 'archived')
        .limit(300);

      if (managingSet.exam_id) strictQuery = strictQuery.eq('exam_id', managingSet.exam_id);
      if (managingSet.section_id) {
        strictQuery = strictQuery.eq('section_id', managingSet.section_id);
      } else if (managingSet.subject_id) {
        strictQuery = strictQuery.eq('subject_id', managingSet.subject_id);
      }
      if (topicFilterIds.length > 0) {
        strictQuery = strictQuery.in('exam_topic_id', topicFilterIds);
      } else if (managingSet.topic_id) {
        strictQuery = strictQuery.eq('topic_id', managingSet.topic_id);
      }

      const { data: strictCandidates, error: strictErr } = await strictQuery;
      if (strictErr) throw strictErr;

      let pool = (strictCandidates || []).filter((q) => !existingIds.has(q.id));
      let fallbackSourceLabel = '';

      // Tier 2: If topic-scoped has < needed, broaden to entire Section within same Exam
      if (pool.length < needed && managingSet.exam_id && managingSet.section_id && topicFilterIds.length > 0) {
        const { data: secCandidates } = await supabase
          .from('questions')
          .select(baseFields)
          .neq('status', 'archived')
          .eq('exam_id', managingSet.exam_id)
          .eq('section_id', managingSet.section_id)
          .limit(300);
        const strictSet = new Set(pool.map((q) => q.id));
        const extraSec = (secCandidates || []).filter((q) => !existingIds.has(q.id) && !strictSet.has(q.id));
        if (extraSec.length > 0) {
          pool = [...pool, ...extraSec];
          fallbackSourceLabel = ' (including broader Section bank)';
        }
      }

      // Tier 3: If section still has 0 or < needed (e.g. uncategorized bank imports), fall back to Exam bank
      if (pool.length === 0 && managingSet.exam_id) {
        const { data: examCandidates } = await supabase
          .from('questions')
          .select(baseFields)
          .neq('status', 'archived')
          .eq('exam_id', managingSet.exam_id)
          .limit(300);
        pool = (examCandidates || []).filter((q) => !existingIds.has(q.id));
        if (pool.length > 0) {
          fallbackSourceLabel = ' (sourced from full Exam Question Bank)';
        }
      }

      if (pool.length === 0) {
        showNotification('No unassigned questions found in this Exam Question Bank.', true);
        return;
      }

      // Shuffle candidates
      const shuffled = [...pool].sort(() => 0.5 - Math.random());
      const selectedToFill = shuffled.slice(0, needed);

      const startOrder = currentCount + 1;
      const linkages = selectedToFill.map((q, idx) => ({
        practice_set_id: managingSet.id,
        question_id: q.id,
        question_order: startOrder + idx,
        marks: managingSet.marks_per_question || 2.0,
        negative_marks: managingSet.negative_marks || 0.5,
      }));

      const { data: inserted, error: insErr } = await supabase
        .from('practice_set_questions')
        .insert(linkages)
        .select('*, question:questions(id, question_text, question_text_hi, difficulty, marks, negative_marks)');

      if (insErr) throw insErr;
      await attachAnswers((inserted || []).map((l: any) => l.question));

      const merged = [...(managingSet.practice_set_questions || []), ...(inserted || [])];
      const updatedSet = { ...managingSet, practice_set_questions: merged };
      setManagingSet(updatedSet);
      setPracticeSets((prev) => prev.map((s) => (s.id === managingSet.id ? updatedSet : s)));
      showNotification(`Auto-filled ${selectedToFill.length} questions into practice set${fallbackSourceLabel}!`);
    } catch (err: any) {
      showNotification(err.message || 'Failed to auto-fill questions', true);
    } finally {
      setIsAutoFilling(false);
    }
  };

  // Filtered Practice Sets List
  const filteredSets = useMemo(() => {
    return practiceSets.filter((s) => {
      const matchSearch =
        searchQuery === '' ||
        s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.description?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchExam = filterExam === 'all' || s.exam_id === filterExam;
      const matchSubject =
        filterSubject === 'all' || s.section_id === filterSubject || s.subject_id === filterSubject;
      const matchDiff = filterDifficulty === 'all' || s.difficulty === filterDifficulty;
      const matchStatus = filterStatus === 'all' || s.status === filterStatus;
      return matchSearch && matchExam && matchSubject && matchDiff && matchStatus;
    });
  }, [practiceSets, searchQuery, filterExam, filterSubject, filterDifficulty, filterStatus]);

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Practice Sets Manager</h1>
          <p className="text-xs text-slate-500">
            Create topic-wise practice sets, configure question limits, and auto-fill questions from the Question Bank.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreateWizard}
          className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-1.5 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>+ Create Practice Set</span>
        </button>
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

      {/* Filters */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search practice sets by name..."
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
              value={filterDifficulty}
              onChange={(e) => setFilterDifficulty(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-200 bg-white font-semibold"
            >
              <option value="all">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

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
        </div>
      </div>

      {/* Practice Sets List */}
      {loading ? (
        <div className="text-center py-16 text-slate-400 text-xs">Loading practice sets...</div>
      ) : filteredSets.length > 0 ? (
        <div className="space-y-3.5">
          {filteredSets.map((set) => {
            const qCount = set.practice_set_questions?.length || 0;
            const isComplete = qCount >= set.total_questions;
            const needed = Math.max(0, set.total_questions - qCount);

            return (
              <div
                key={set.id}
                className="p-5 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-all shadow-sm space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  {/* Left Info */}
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
                        {isComplete ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                        ) : (
                          <span className="font-normal text-[10px] text-amber-700">(Needs {needed} more)</span>
                        )}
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
                    <button
                      type="button"
                      onClick={() => openManageQuestionsModal(set)}
                      className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs flex items-center space-x-1 shadow-sm transition-all"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Manage Qs ({qCount})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDuplicatePracticeSet(set)}
                      className="p-2 text-slate-600 hover:text-brand-600 bg-slate-100 hover:bg-brand-50 rounded-xl transition-colors"
                      title="Duplicate Set (Creates Set #02, #03...)"
                    >
                      <Copy className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(set)}
                      className="p-2 text-slate-600 hover:text-brand-600 bg-slate-100 hover:bg-brand-50 rounded-xl transition-colors"
                      title="Edit Settings"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTogglePublish(set)}
                      className={`px-3 py-1.5 rounded-xl font-bold text-xs border transition-all ${
                        set.status === 'published'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                      }`}
                      title={set.status === 'published' ? 'Published on Web (Click to move to Draft)' : 'Draft — Hidden from public web (Click to Publish)'}
                    >
                      {set.status === 'published' ? 'Published' : 'Draft (Hidden)'}
                    </button>

                    {set.status === 'published' && (
                      <Link
                        href={`/practice-sets/${set.slug || set.id}`}
                        target="_blank"
                        className="p-2 text-brand-600 hover:bg-brand-50 rounded-xl transition-colors"
                        title="Open Live Practice Set on Web"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                    )}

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

      {/* --- 4-STEP CREATE / EDIT PRACTICE SET WIZARD MODAL --- */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            
            {/* Modal Header & Stepper */}
            <div className="space-y-3 border-b pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    {editingSet ? 'Edit Practice Set' : 'Create Practice Set Wizard'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Step {createStep} of 4: {
                      createStep === 1 ? 'Select Target Examination' :
                      createStep === 2 ? 'Select Subject / Section' :
                      createStep === 3 ? 'Select Topic' : 'Practice Set Configuration'
                    }
                  </p>
                </div>
                <button onClick={() => setIsCreateModalOpen(false)}>
                  <X className="w-5 h-5 text-slate-400 hover:text-slate-700" />
                </button>
              </div>

              {/* Step indicator bar */}
              {!editingSet && (
                <div className="grid grid-cols-4 gap-2 pt-1 text-[11px] font-bold">
                  {[
                    { num: 1, label: 'Exam' },
                    { num: 2, label: 'Subject' },
                    { num: 3, label: 'Topic' },
                    { num: 4, label: 'Details' },
                  ].map((s) => (
                    <button
                      type="button"
                      key={s.num}
                      disabled={s.num > createStep || (!!urlExamParam && s.num < 4)}
                      onClick={() => setCreateStep(s.num as any)}
                      className={`py-1.5 px-2 rounded-xl text-center border transition-all ${
                        createStep === s.num
                          ? 'bg-brand-50 border-brand-300 text-brand-700'
                          : createStep > s.num && !(!!urlExamParam && s.num < 4)
                          ? 'bg-slate-50 border-slate-200 text-slate-700 cursor-pointer'
                          : 'opacity-40 border-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {s.num}. {s.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* STEP 1: Select Exam */}
            {createStep === 1 && (
              <div className="space-y-4">
                <p className="text-xs text-slate-600 font-semibold">
                  Select the target examination for this practice set:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
                  {exams.map((exam) => {
                    const isSelected = selectedExam?.id === exam.id;
                    return (
                      <button
                        type="button"
                        key={exam.id}
                        onClick={() => handleSelectWizardExam(exam)}
                        className={`p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all ${
                          isSelected
                            ? 'bg-brand-50 border-brand-400 shadow-sm'
                            : 'bg-slate-50/70 border-slate-200 hover:border-brand-200 hover:bg-white'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="font-extrabold text-slate-900 text-xs">{exam.name}</div>
                          <div className="text-[10px] text-slate-500 uppercase font-bold">{exam.category || (exam as any).code || 'Exam'}</div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-brand-600 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 2: Select Subject / Section */}
            {createStep === 2 && selectedExam && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-600 font-semibold">
                    Select Subject for <strong>{selectedExam.name}</strong>:
                  </p>
                  <button
                    type="button"
                    onClick={() => setCreateStep(1)}
                    className="text-xs text-brand-600 font-bold flex items-center space-x-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Change Exam</span>
                  </button>
                </div>

                {loadingStepSections ? (
                  <div className="py-12 text-center text-xs text-slate-400">Loading subjects...</div>
                ) : stepSections.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
                    {stepSections.map((sec) => (
                      <button
                        type="button"
                        key={sec.id}
                        onClick={() => handleSelectWizardSection(sec)}
                        className="p-3.5 rounded-2xl border bg-slate-50/70 border-slate-200 hover:border-brand-300 hover:bg-white text-left flex items-center justify-between transition-all"
                      >
                        <div>
                          <div className="font-bold text-slate-900 text-xs">{sec.name}</div>
                          {sec.stage && (
                            <span className="text-[10px] text-slate-500 font-semibold">{sec.stage.name}</span>
                          )}
                        </div>
                        <ArrowRight className="w-4 h-4 text-brand-600 shrink-0" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 bg-slate-50 rounded-2xl text-center text-xs text-slate-500 space-y-2">
                    <p>No subjects found under this examination.</p>
                    <button
                      type="button"
                      onClick={() => setCreateStep(1)}
                      className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold"
                    >
                      Back to Exam List
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* STEP 3: Select Topic */}
            {createStep === 3 && selectedSection && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-600 font-semibold">
                    Select Topic for <strong>{selectedSection.name}</strong>:
                  </p>
                  <button
                    type="button"
                    onClick={() => setCreateStep(2)}
                    className="text-xs text-brand-600 font-bold flex items-center space-x-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Change Subject</span>
                  </button>
                </div>

                {/* Option to create for entire subject without subtopic */}
                <button
                  type="button"
                  onClick={() => handleSelectWizardTopic(null)}
                  className="w-full p-3.5 rounded-2xl border border-brand-200 bg-brand-50/50 hover:bg-brand-50 text-left flex items-center justify-between text-xs font-bold text-brand-900"
                >
                  <div className="flex items-center space-x-2">
                    <BookOpen className="w-4 h-4 text-brand-600" />
                    <span>Entire Subject (All Topics)</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-brand-600" />
                </button>

                {loadingStepTopics ? (
                  <div className="py-8 text-center text-xs text-slate-400">Loading topics...</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
                    {stepTopics.map((top) => (
                      <button
                        type="button"
                        key={top.id}
                        onClick={() => handleSelectWizardTopic(top)}
                        className="p-3 rounded-xl border bg-slate-50 border-slate-200 hover:border-brand-300 hover:bg-white text-left flex items-center justify-between text-xs font-semibold text-slate-800"
                      >
                        <span>{top.name}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* STEP 4: Practice Set Configuration & Details */}
            {createStep === 4 && (
              <form onSubmit={handleSavePracticeSet} className="space-y-4 text-xs">
                {/* Active Context Banner */}
                <div className="p-3 rounded-2xl bg-slate-100/80 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-2 font-bold text-slate-700 text-xs">
                    <span className="bg-white px-2 py-0.5 rounded-md shadow-xs">{selectedExam?.name || 'Exam'}</span>
                    <span>/</span>
                    <span className="bg-brand-50 text-brand-800 px-2 py-0.5 rounded-md border border-brand-200">
                      {selectedSection?.name || 'Subject'}
                    </span>
                    <span>/</span>
                    <span className="bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded-md border border-indigo-200">
                      {selectedTopic?.name || 'All Topics'}
                    </span>
                  </div>

                  {!editingSet && (
                    <button
                      type="button"
                      onClick={() => setCreateStep(1)}
                      className="text-[11px] font-extrabold text-brand-600 hover:underline"
                    >
                      Change
                    </button>
                  )}
                </div>

                {/* Title & Auto-suggest */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-slate-700 uppercase">Practice Set Title *</label>
                    <button
                      type="button"
                      onClick={() => generateSuggestedTitle(selectedExam, selectedSection, selectedTopic, formSetNumber)}
                      className="text-[11px] text-brand-600 hover:text-brand-800 font-extrabold flex items-center space-x-1"
                    >
                      <Sparkles className="w-3 h-3 text-brand-500" />
                      <span>Auto-suggest Title</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="e.g. SSC • Quantitative Aptitude • Algebra Set #01"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-900"
                  />
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 uppercase mb-1">Set Number</label>
                    <input
                      type="number"
                      min={1}
                      value={formSetNumber}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10) || 1;
                        setFormSetNumber(val);
                      }}
                      className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 uppercase mb-1">Total Questions</label>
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

                {/* Total Marks Banner */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center font-bold text-xs">
                  <span>Calculated Total Marks:</span>
                  <span className="text-brand-600 font-black text-sm">
                    {formQuestionsCount * formMarksPerQ} Marks
                  </span>
                </div>

                {/* Difficulty & Status */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 uppercase mb-1">Difficulty Level</label>
                    <select
                      value={formDifficulty}
                      onChange={(e) => setFormDifficulty(e.target.value as any)}
                      className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 uppercase mb-1">Status</label>
                    <select
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value as any)}
                      className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                    </select>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Description (Optional)</label>
                  <textarea
                    rows={2}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Focus areas, tips, or topics covered..."
                    className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50 font-medium"
                  />
                </div>

                {/* Form Action Buttons */}
                <div className="flex items-center justify-between pt-3 border-t">
                  {!editingSet ? (
                    <button
                      type="button"
                      onClick={() => setCreateStep(3)}
                      className="px-4 py-2 font-bold text-slate-600 flex items-center space-x-1"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>
                  ) : (
                    <div />
                  )}

                  <div className="flex items-center space-x-2">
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
                      {saving ? 'Saving...' : editingSet ? 'Update Practice Set' : 'Create & Proceed'}
                    </button>
                  </div>
                </div>
              </form>
            )}

          </div>
        </div>
      )}

      {/* --- MANAGE PRACTICE SET QUESTIONS MODAL --- */}
      {isQuestionManagerOpen && managingSet && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-4xl w-full shadow-2xl space-y-5 my-8 max-h-[90vh] flex flex-col">
            
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4 shrink-0">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-500">
                  <span>{managingSet.exam?.name || 'Exam'}</span>
                  <span>/</span>
                  <span className="text-brand-700">{managingSet.section?.name || managingSet.subject?.name || 'Subject'}</span>
                  {(managingSet.exam_topic?.name || managingSet.topic?.name) && (
                    <>
                      <span>/</span>
                      <span className="text-slate-900">{managingSet.exam_topic?.name || managingSet.topic?.name}</span>
                    </>
                  )}
                </div>
                <h3 className="text-lg font-black text-slate-900">
                  <span className="text-brand-600 mr-2">Step 5: Questions</span>
                  <span className="text-slate-400 font-normal">|</span>
                  <span className="ml-2">{managingSet.title}</span>
                </h3>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handleAutoFillRemaining}
                  disabled={isAutoFilling || (managingSet.practice_set_questions?.length || 0) >= managingSet.total_questions}
                  className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-slate-950 font-black text-xs shadow-sm flex items-center space-x-1.5 transition-all"
                  title="Auto-fill remaining spots with random questions from this topic"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>{isAutoFilling ? 'Filling...' : 'Auto-fill Remaining'}</span>
                </button>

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

            {/* Questions Progress Pill Banner */}
            {(() => {
              const qCount = managingSet.practice_set_questions?.length || 0;
              const isComplete = qCount >= managingSet.total_questions;
              const needed = Math.max(0, managingSet.total_questions - qCount);

              return (
                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs shrink-0">
                  <div className="flex items-center space-x-2">
                    <span className={`px-2.5 py-0.5 rounded-full font-black text-xs ${
                      isComplete ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
                    }`}>
                      {qCount} / {managingSet.total_questions} Questions
                    </span>
                    {!isComplete && (
                      <span className="text-slate-500 font-semibold">
                        (Needs <strong>{needed}</strong> more to complete set)
                      </span>
                    )}
                  </div>

                  <span className="text-slate-400 font-medium text-[11px]">
                    Drag or use up/down arrows to adjust presentation order
                  </span>
                </div>
              );
            })()}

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
                <div className="text-center py-16 bg-slate-50 rounded-2xl text-slate-400 text-xs space-y-3">
                  <Layers className="w-8 h-8 mx-auto text-slate-300" />
                  <p>No questions attached to this practice set yet.</p>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={handleAutoFillRemaining}
                      className="px-4 py-2 bg-amber-500 text-slate-950 rounded-xl font-black text-xs shadow-sm flex items-center space-x-1.5"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      <span>Auto-fill 10 Questions</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsQuestionPickerOpen(true)}
                      className="px-4 py-2 bg-brand-600 text-white rounded-xl font-bold text-xs"
                    >
                      Pick from Bank
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t shrink-0">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold text-slate-500">
                  {managingSet.practice_set_questions?.length || 0} questions assigned
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    managingSet.status === 'published'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  {managingSet.status === 'published' ? 'Live on Web' : 'Draft (Hidden)'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {managingSet.status !== 'published' ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await handleTogglePublish(managingSet);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm"
                  >
                    Publish Live to Web
                  </button>
                ) : (
                  <Link
                    href={`/practice-sets/${managingSet.slug || managingSet.id}`}
                    target="_blank"
                    className="px-4 py-2.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 font-bold text-xs flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Live</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setIsQuestionManagerOpen(false)}
                  className="px-6 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs"
                >
                  Done
                </button>
              </div>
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
          defaultExamId={managingSet.exam_id || undefined}
          defaultSectionId={managingSet.section_id || undefined}
          defaultExamTopicId={managingSet.exam_topic_id || undefined}
          defaultSubjectId={managingSet.subject_id || undefined}
          defaultTopicId={managingSet.topic_id || undefined}
          title={`Add Questions to "${managingSet.title}"`}
          targetCount={managingSet.total_questions}
        />
      )}

    </div>
  );
}
