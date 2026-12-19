'use client';

import React, { useState, useEffect, useTransition, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Layers,
  FileQuestion,
  Clock,
  FolderPlus,
  FileText,
  UploadCloud,
  Plus,
  ChevronDown,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Database,
  ExternalLink,
  BookOpen,
  Filter,
  BarChart3,
  Calendar,
  Zap,
  Info,
  X,
  Search,
  Trash2,
  Edit3,
  Eye,
  Copy,
  RefreshCw,
  Check,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { Exam, ExamSection, ExamTopic, Question, MockTest, PracticeSet, PYQPaper, Subject, Topic } from '@/lib/types';
import { getExamSections, getExamTopics, getPracticeEligibleCount } from '@/lib/taxonomy';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { QuestionEditor } from '@/components/admin/QuestionEditor';
import { PDFViewerModal } from '@/components/ui/PDFViewerModal';
import { ClearQuestionBankModal } from '@/components/admin/ClearQuestionBankModal';
import { PYQ_PAPER_BROWSER_COLUMNS, attachAdminCodes } from '@/lib/admin/browserColumns';
import { launchedExamsOnly } from '@/lib/exams/launchedExams';

type HubTab = 'questions' | 'mocks' | 'practice' | 'pyqs';

interface ExamStats {
  totalQuestions: number;
  publishedQuestions: number;
  draftQuestions: number;
  practiceEligible: number;
  questionsByDifficulty: { easy: number; medium: number; hard: number };
  questionsByOrigin: { pyq: number; mock: number; practice_set: number; manual: number; imported: number };
  totalMockTests: number;
  publishedMockTests: number;
  draftMockTests: number;
  mockQuestionsAssigned: number;
  totalPracticeSets: number;
  publishedPracticeSets: number;
  draftPracticeSets: number;
  practiceQuestionsAssigned: number;
  totalPyqPapers: number;
  publishedPyqPapers: number;
  papersWithPdf: number;
  pyqQuestionsCount: number;
}

/** "AFCAT (Air Force Common Admission Test)" + code "AFCAT" -> no duplicated "(AFCAT)". */
function examOptionLabel(exam: { name: string; short_code?: string | null }): string {
  const code = exam.short_code?.trim();
  if (!code) return exam.name;
  return exam.name.toLowerCase().includes(code.toLowerCase()) ? exam.name : `${exam.name} (${code})`;
}

/** Badge text for the exam avatar: a short code, never a clipped full name. */
function examBadgeText(exam: { name?: string; short_code?: string | null; short_name?: string | null } | undefined): string {
  const pick = [exam?.short_code, exam?.short_name].map((v) => v?.trim()).find((v) => v && v.length <= 8);
  if (pick) return pick.toUpperCase();
  const initials = (exam?.name || '')
    .replace(/\([^)]*\)/g, ' ')
    .split(/\s+/)
    .filter((w) => /^[A-Za-z0-9]/.test(w))
    .map((w) => w[0])
    .join('')
    .slice(0, 4)
    .toUpperCase();
  return initials || 'EXM';
}

const initialStats: ExamStats = {
  totalQuestions: 0,
  publishedQuestions: 0,
  draftQuestions: 0,
  practiceEligible: 0,
  questionsByDifficulty: { easy: 0, medium: 0, hard: 0 },
  questionsByOrigin: { pyq: 0, mock: 0, practice_set: 0, manual: 0, imported: 0 },
  totalMockTests: 0,
  publishedMockTests: 0,
  draftMockTests: 0,
  mockQuestionsAssigned: 0,
  totalPracticeSets: 0,
  publishedPracticeSets: 0,
  draftPracticeSets: 0,
  practiceQuestionsAssigned: 0,
  totalPyqPapers: 0,
  publishedPyqPapers: 0,
  papersWithPdf: 0,
  pyqQuestionsCount: 0,
};

export function ExamContentHubClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialExamParam = searchParams.get('examId') || searchParams.get('exam') || '';
  const initialTabParam = (searchParams.get('tab') as HubTab) || 'questions';

  const [exams, setExams] = useState<Exam[]>([]);
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(initialExamParam);
  const [selectedExamId, setSelectedExamId] = useState<string>(isUuid ? initialExamParam : '');
  const [activeTab, setActiveTab] = useState<HubTab>(
    ['questions', 'mocks', 'practice', 'pyqs'].includes(initialTabParam) ? initialTabParam : 'questions'
  );
  const [loadingExams, setLoadingExams] = useState(true);
  const [loadingStats, setLoadingStats] = useState(false);
  const [stats, setStats] = useState<ExamStats>(initialStats);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Tab Data States
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [mockTests, setMockTests] = useState<(MockTest & { question_count?: number })[]>([]);
  const [loadingMocks, setLoadingMocks] = useState(false);
  const [practiceSets, setPracticeSets] = useState<(PracticeSet & { question_count?: number; section_name?: string })[]>([]);
  const [loadingPractice, setLoadingPractice] = useState(false);
  const [pyqPapers, setPyqPapers] = useState<PYQPaper[]>([]);
  const [loadingPyqs, setLoadingPyqs] = useState(false);

  // Filters for Questions tab
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDifficulty, setFilterDifficulty] = useState('all');
  const [filterOrigin, setFilterOrigin] = useState('all');
  const [filterSectionId, setFilterSectionId] = useState('all');
  const [sections, setSections] = useState<ExamSection[]>([]);
  const [questionsPage, setQuestionsPage] = useState(1);
  const pageSize = 15;

  // Unified Upload Modal
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadTargetExamId, setUploadTargetExamId] = useState<string>('');

  // Question Editor Modal
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);

  // Clear Question Bank Modal
  const [isClearBankModalOpen, setIsClearBankModalOpen] = useState(false);

  // PDF Viewer Modal
  const [previewPaper, setPreviewPaper] = useState<PYQPaper | null>(null);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);

  // Dependency Warning Modal for Question Deletion
  const [dependencyModalOpen, setDependencyModalOpen] = useState(false);
  const [dependencyData, setDependencyData] = useState<any[]>([]);
  const [dependencyTargetIds, setDependencyTargetIds] = useState<string[]>([]);
  const [notification, setNotification] = useState<{ text: string; isError?: boolean } | null>(null);

  const showNotification = (text: string, isError = false) => {
    setNotification({ text, isError });
    setTimeout(() => setNotification(null), 4000);
  };

  // 1. Fetch Exams on mount
  useEffect(() => {
    async function fetchExams() {
      setLoadingExams(true);
      try {
        const { data, error } = await supabase
          .from('exams')
          .select('*')
          .order('name', { ascending: true });

        if (!error && data) {
          const visible = launchedExamsOnly(data);
          setExams(visible);
          if (visible.length > 0) {
            const found = visible.find((e) => e.id === initialExamParam || e.slug === initialExamParam);
            const defaultId = found ? found.id : visible[0].id;
            setSelectedExamId(defaultId);
            setUploadTargetExamId(defaultId);
          }
        }
      } catch (e) {
        console.error('Failed to load exams:', e);
      } finally {
        setLoadingExams(false);
      }
    }
    fetchExams();
  }, []);

  // Sidebar links (Question Bank, Mock Tests, ...) only change ?tab= on this page, so
  // the component is not remounted: follow the URL instead of reading it once.
  const tabParam = searchParams.get('tab');
  useEffect(() => {
    if (tabParam && ['questions', 'mocks', 'practice', 'pyqs'].includes(tabParam)) {
      setActiveTab(tabParam as HubTab);
    }
  }, [tabParam]);

  // Update URL and state on Exam change
  const handleSelectExam = (examId: string) => {
    setSelectedExamId(examId);
    setUploadTargetExamId(examId);
    setQuestionsPage(1);
    startTransition(() => {
      router.replace(`/admin/content/exams?examId=${examId}&tab=${activeTab}`);
    });
  };

  // Switch Tab
  const handleSwitchTab = (tab: HubTab) => {
    setActiveTab(tab);
    startTransition(() => {
      router.replace(`/admin/content/exams?examId=${selectedExamId}&tab=${tab}`);
    });
  };

  // 2. Fetch Stats & Sections whenever selectedExamId changes
  useEffect(() => {
    if (!selectedExamId) return;

    let isMounted = true;
    setLoadingStats(true);

    async function fetchStatsAndSections(examId: string) {
      if (isMounted) setStatsError(null);
      try {
        // Sections
        getExamSections(examId).then((secs) => {
          if (isMounted) setSections(secs);
        });

        // 1. Question Bank Stats
        const [
          allQuestionsRes,
          publishedQuestionsRes,
          draftQuestionsRes,
          easyQRes,
          medQRes,
          hardQRes,
          pyqOriginQRes,
          manualOriginQRes,
          importedOriginQRes,
          practiceEligibleCount,
        ] = await Promise.all([
          supabase.from('questions').select('id', { count: 'exact', head: true }).eq('exam_id', examId),
          supabase.from('questions').select('id', { count: 'exact', head: true }).eq('exam_id', examId).eq('status', 'published'),
          supabase.from('questions').select('id', { count: 'exact', head: true }).eq('exam_id', examId).neq('status', 'published'),
          supabase.from('questions').select('id', { count: 'exact', head: true }).eq('exam_id', examId).eq('difficulty', 'easy'),
          supabase.from('questions').select('id', { count: 'exact', head: true }).eq('exam_id', examId).in('difficulty', ['medium', 'moderate']),
          supabase.from('questions').select('id', { count: 'exact', head: true }).eq('exam_id', examId).eq('difficulty', 'hard'),
          supabase.from('questions').select('id', { count: 'exact', head: true }).eq('exam_id', examId).or('origin_type.eq.pyq,is_pyq.eq.true'),
          supabase.from('questions').select('id', { count: 'exact', head: true }).eq('exam_id', examId).eq('origin_type', 'manual'),
          supabase.from('questions').select('id', { count: 'exact', head: true }).eq('exam_id', examId).eq('origin_type', 'imported'),
          getPracticeEligibleCount({ examId }),
        ]);

        // 2. Mock Tests Stats
        const { data: mockTestsData, count: totalMockCount } = await supabase
          .from('mock_tests')
          .select('id, status', { count: 'exact' })
          .eq('exam_id', examId);

        const mockIds = (mockTestsData || []).map((m) => m.id);
        const publishedMocks = (mockTestsData || []).filter((m) => m.status === 'published').length;
        const draftMocks = (mockTestsData || []).filter((m) => m.status !== 'published').length;

        let mockQuestionsCount = 0;
        if (mockIds.length > 0) {
          const { count } = await supabase
            .from('mock_test_questions')
            .select('id', { count: 'exact', head: true })
            .in('test_id', mockIds);
          mockQuestionsCount = count || 0;
        }

        // 3. Practice Sets Stats
        const { data: practiceSetsData, count: totalPracticeCount } = await supabase
          .from('practice_sets')
          .select('id, status', { count: 'exact' })
          .eq('exam_id', examId);

        const practiceIds = (practiceSetsData || []).map((p) => p.id);
        const publishedPractice = (practiceSetsData || []).filter((p) => p.status === 'published').length;
        const draftPractice = (practiceSetsData || []).filter((p) => p.status !== 'published').length;

        let practiceQuestionsCount = 0;
        if (practiceIds.length > 0) {
          const { count } = await supabase
            .from('practice_set_questions')
            .select('id', { count: 'exact', head: true })
            .in('practice_set_id', practiceIds);
          practiceQuestionsCount = count || 0;
        }

        // 4. PYQ Papers Stats
        const { data: pyqPapersData, count: totalPyqCount } = await supabase
          .from('pyq_papers')
          .select('id, status, pdf_storage_path, is_archived', { count: 'exact' })
          .eq('exam_id', examId);

        const activePyqPapers = (pyqPapersData || []).filter((p) => !p.is_archived);
        const publishedPyq = activePyqPapers.filter((p) => p.status === 'published').length;
        const pdfAttachedPyq = activePyqPapers.filter((p) => Boolean(p.pdf_storage_path && p.pdf_storage_path.trim() !== '')).length;

        const { count: pyqQuestionsCount } = await supabase
          .from('questions')
          .select('id', { count: 'exact', head: true })
          .eq('exam_id', examId)
          .not('pyq_paper_id', 'is', null);

        // Supabase returns { count: null, error } on failure (e.g. RLS denial
        // or an expired 2FA session); surface it instead of silently showing 0.
        const failed = [
          allQuestionsRes, publishedQuestionsRes, draftQuestionsRes, easyQRes, medQRes, hardQRes,
          pyqOriginQRes, manualOriginQRes, importedOriginQRes,
        ].find((r: any) => r?.error);
        if (failed && isMounted) {
          const e: any = (failed as any).error;
          console.error('Exam stats query failed:', e);
          setStatsError(e?.message || 'Some statistics could not be loaded.');
        }

        if (isMounted) {
          setStats({
            totalQuestions: allQuestionsRes.count || 0,
            publishedQuestions: publishedQuestionsRes.count || 0,
            draftQuestions: draftQuestionsRes.count || 0,
            practiceEligible: practiceEligibleCount || 0,
            questionsByDifficulty: {
              easy: easyQRes.count || 0,
              medium: medQRes.count || 0,
              hard: hardQRes.count || 0,
            },
            questionsByOrigin: {
              pyq: pyqOriginQRes.count || 0,
              manual: manualOriginQRes.count || 0,
              mock: 0,
              practice_set: 0,
              imported: importedOriginQRes.count || 0,
            },
            totalMockTests: totalMockCount || 0,
            publishedMockTests: publishedMocks,
            draftMockTests: draftMocks,
            mockQuestionsAssigned: mockQuestionsCount,
            totalPracticeSets: totalPracticeCount || 0,
            publishedPracticeSets: publishedPractice,
            draftPracticeSets: draftPractice,
            practiceQuestionsAssigned: practiceQuestionsCount,
            totalPyqPapers: totalPyqCount || 0,
            publishedPyqPapers: publishedPyq,
            papersWithPdf: pdfAttachedPyq,
            pyqQuestionsCount: pyqQuestionsCount || 0,
          });
        }
      } catch (err: any) {
        console.error('Error fetching exam stats:', err);
        if (isMounted) setStatsError(err?.message || 'Statistics could not be loaded.');
      } finally {
        if (isMounted) setLoadingStats(false);
      }
    }

    fetchStatsAndSections(selectedExamId);

    return () => {
      isMounted = false;
    };
  }, [selectedExamId]);

  // 3. Tab-specific Data Loaders
  useEffect(() => {
    if (!selectedExamId) return;

    if (activeTab === 'questions') {
      loadQuestionsTab();
    } else if (activeTab === 'mocks') {
      loadMocksTab();
    } else if (activeTab === 'practice') {
      loadPracticeTab();
    } else if (activeTab === 'pyqs') {
      loadPyqsTab();
    }
  }, [selectedExamId, activeTab]);

  const loadQuestionsTab = async () => {
    setLoadingQuestions(true);
    try {
      const res = await fetch(`/api/admin/questions?examId=${selectedExamId}&pageSize=100`);
      if (res.ok) {
        const json = await res.json();
        setQuestions(json.questions || []);
      }
    } catch (e) {
      console.error('Error loading questions:', e);
    } finally {
      setLoadingQuestions(false);
    }
  };

  const loadMocksTab = async () => {
    setLoadingMocks(true);
    try {
      const { data, error } = await supabase
        .from('mock_tests')
        .select(`
          *,
          mock_test_questions(count)
        `)
        .eq('exam_id', selectedExamId)
        .order('created_at', { ascending: false });

      if (!error && data) {
        const formatted = data.map((m: any) => ({
          ...m,
          question_count: m.mock_test_questions?.[0]?.count || 0,
        }));
        setMockTests(formatted);
      }
    } catch (e) {
      console.error('Error loading mock tests:', e);
    } finally {
      setLoadingMocks(false);
    }
  };

  const loadPracticeTab = async () => {
    setLoadingPractice(true);
    try {
      const { data, error } = await supabase
        .from('practice_sets')
        .select(`
          *,
          practice_set_questions(count),
          section:exam_sections(name)
        `)
        .eq('exam_id', selectedExamId)
        .order('created_at', { ascending: false });

      if (!error && data) {
        const formatted = data.map((p: any) => ({
          ...p,
          question_count: p.practice_set_questions?.[0]?.count || 0,
          section_name: p.section?.name || 'General Section',
        }));
        setPracticeSets(formatted);
      }
    } catch (e) {
      console.error('Error loading practice sets:', e);
    } finally {
      setLoadingPractice(false);
    }
  };

  const loadPyqsTab = async () => {
    setLoadingPyqs(true);
    try {
      const { data, error } = await supabase
        .from('pyq_papers')
        .select(PYQ_PAPER_BROWSER_COLUMNS)
        .eq('exam_id', selectedExamId)
        .order('year', { ascending: false });

      if (error) console.error('Error loading pyq papers:', error);
      if (!error && data) {
        setPyqPapers(await attachAdminCodes('pyq_papers', data as unknown as PYQPaper[]));
      }
    } catch (e) {
      console.error('Error loading pyq papers:', e);
    } finally {
      setLoadingPyqs(false);
    }
  };

  // Filtered Questions
  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const matchDiff = filterDifficulty === 'all' || q.difficulty === filterDifficulty;
      const matchOrigin = filterOrigin === 'all' || (q.origin_type || 'manual') === filterOrigin;
      const matchSection = filterSectionId === 'all' || q.section_id === filterSectionId;
      const matchSearch =
        searchQuery === '' ||
        q.admin_code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.question_text?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.explanation?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchDiff && matchOrigin && matchSection && matchSearch;
    });
  }, [questions, filterDifficulty, filterOrigin, filterSectionId, searchQuery]);

  const paginatedQuestions = filteredQuestions.slice((questionsPage - 1) * pageSize, questionsPage * pageSize);
  const totalQuestionPages = Math.ceil(filteredQuestions.length / pageSize) || 1;

  // Question Save
  const handleSaveQuestion = async (
    payload: any,
    options: { option_key: string; option_text: string; option_text_hi?: string | null }[]
  ) => {
    try {
      let qId = editingQuestion?.id;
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
        await supabase.from('question_options').insert(opts);
      }

      showNotification(editingQuestion ? 'Question updated successfully!' : 'Question added to canonical bank!');
      setIsEditorOpen(false);
      setEditingQuestion(null);
      loadQuestionsTab();
    } catch (err: any) {
      showNotification(err.message || 'Failed to save question', true);
      throw err;
    }
  };

  // Question Delete (with dependency check)
  const handleDeleteQuestion = async (qId: string) => {
    try {
      const res = await fetch('/api/admin/questions/dependencies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId: qId }),
      });
      const data = await res.json();

      if (data.success && data.hasPublishedDependencies) {
        const dep = data.dependencies[qId];
        const targetQ = questions.find((item) => item.id === qId);
        setDependencyData([
          {
            questionId: qId,
            adminCode: targetQ?.admin_code,
            publishedMockTests: dep?.publishedMockTests || [],
            publishedPracticeSets: dep?.publishedPracticeSets || [],
            publishedPyqPaper: dep?.publishedPyqPaper || null,
          },
        ]);
        setDependencyTargetIds([qId]);
        setDependencyModalOpen(true);
        return;
      }

      if (!confirm('Are you sure you want to delete this question? It will be archived and removed from active drills.')) return;
      const { error } = await supabase.from('questions').update({ status: 'archived', updated_at: new Date().toISOString() }).eq('id', qId);
      if (error) throw error;
      showNotification('Question archived successfully.');
      loadQuestionsTab();
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete question', true);
    }
  };

  // Unlink question from containers only
  const handleRemoveFromContainersOnly = async () => {
    try {
      const ids = dependencyTargetIds;
      await supabase.from('mock_test_questions').delete().in('question_id', ids);
      await supabase.from('practice_set_questions').delete().in('question_id', ids);
      await supabase.from('questions').update({ pyq_paper_id: null, updated_at: new Date().toISOString() }).in('id', ids);

      showNotification(`Unlinked question(s) from containers. Canonical questions remain preserved in Question Bank.`);
      setDependencyModalOpen(false);
      setDependencyTargetIds([]);
      setDependencyData([]);
      loadQuestionsTab();
    } catch (err: any) {
      showNotification(err.message || 'Failed to unlink question', true);
    }
  };

  // Mock Test Operations
  const handleToggleMockPublish = async (mock: MockTest) => {
    const nextStatus = mock.status === 'published' ? 'draft' : 'published';
    const { error } = await supabase.from('mock_tests').update({ status: nextStatus }).eq('id', mock.id);
    if (error) {
      showNotification(error.message, true);
    } else {
      showNotification(`Mock Test is now ${nextStatus}`);
      loadMocksTab();
    }
  };

  const handleDuplicateMock = async (mock: MockTest) => {
    try {
      const copyTitle = `${mock.title} (Copy)`;
      const copySlug = `${mock.slug}-copy-${Date.now().toString().slice(-4)}`;

      const { data: newMock, error: createErr } = await supabase
        .from('mock_tests')
        .insert({
          exam_id: mock.exam_id,
          title: copyTitle,
          slug: copySlug,
          duration_minutes: mock.duration_minutes,
          total_marks: mock.total_marks,
          status: 'draft',
          instructions: mock.instructions,
        })
        .select()
        .single();

      if (createErr) throw createErr;

      const { data: existingLinks } = await supabase
        .from('mock_test_questions')
        .select('*')
        .eq('test_id', mock.id);

      if (existingLinks && existingLinks.length > 0) {
        const newLinks = existingLinks.map((link) => ({
          test_id: newMock.id,
          question_id: link.question_id,
          section_id: link.section_id,
          question_order: link.question_order,
          marks: link.marks,
          negative_marks: link.negative_marks,
        }));
        await supabase.from('mock_test_questions').insert(newLinks);
      }

      showNotification('Mock Test duplicated successfully! Questions remain canonical in the Question Bank.');
      loadMocksTab();
    } catch (e: any) {
      showNotification(e.message || 'Failed to duplicate mock test', true);
    }
  };

  const handleDeleteMock = async (mockId: string) => {
    if (!confirm('Are you sure you want to delete this Mock Test? Canonical questions in the Question Bank will NOT be deleted.')) return;
    const { error } = await supabase.from('mock_tests').delete().eq('id', mockId);
    if (error) {
      showNotification(error.message, true);
    } else {
      showNotification('Mock Test deleted. Canonical questions preserved in Question Bank.');
      loadMocksTab();
    }
  };

  // Practice Set Operations
  const handleTogglePracticePublish = async (set: PracticeSet) => {
    const nextStatus = set.status === 'published' ? 'draft' : 'published';
    const { error } = await supabase.from('practice_sets').update({ status: nextStatus }).eq('id', set.id);
    if (error) {
      showNotification(error.message, true);
    } else {
      showNotification(`Practice Set is now ${nextStatus}`);
      loadPracticeTab();
    }
  };

  const handleDuplicatePracticeSet = async (set: PracticeSet) => {
    try {
      const copyTitle = `${set.title} (Copy)`;
      const copySlug = `${set.slug}-copy-${Date.now().toString().slice(-4)}`;

      const { data: newSet, error: createErr } = await supabase
        .from('practice_sets')
        .insert({
          exam_id: set.exam_id,
          section_id: set.section_id,
          topic_id: set.topic_id,
          title: copyTitle,
          slug: copySlug,
          total_questions: set.total_questions,
          status: 'draft',
        })
        .select()
        .single();

      if (createErr) throw createErr;

      const { data: existingLinks } = await supabase
        .from('practice_set_questions')
        .select('*')
        .eq('practice_set_id', set.id);

      if (existingLinks && existingLinks.length > 0) {
        const newLinks = existingLinks.map((link) => ({
          practice_set_id: newSet.id,
          question_id: link.question_id,
          question_order: link.question_order,
          marks: link.marks,
          negative_marks: link.negative_marks,
        }));
        await supabase.from('practice_set_questions').insert(newLinks);
      }

      showNotification('Practice Set duplicated successfully! Questions remain canonical in the Question Bank.');
      loadPracticeTab();
    } catch (e: any) {
      showNotification(e.message || 'Failed to duplicate practice set', true);
    }
  };

  const handleDeletePracticeSet = async (setId: string) => {
    if (!confirm('Are you sure you want to delete this Practice Set? Canonical questions in the Question Bank will NOT be deleted.')) return;
    const { error } = await supabase.from('practice_sets').delete().eq('id', setId);
    if (error) {
      showNotification(error.message, true);
    } else {
      showNotification('Practice Set deleted. Canonical questions preserved in Question Bank.');
      loadPracticeTab();
    }
  };

  // PYQ Operations
  const handleRemovePyqSource = async (paperId: string) => {
    if (!confirm('Are you sure you want to remove the source PDF? The published paper record and canonical questions in the Question Bank will be safely preserved.')) return;
    try {
      const res = await fetch('/api/admin/pyq/remove-source', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paperId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to remove source PDF');
      showNotification('Source PDF removed. Paper record and canonical questions remain intact.');
      loadPyqsTab();
    } catch (err: any) {
      showNotification(err.message || 'Failed to remove source PDF', true);
    }
  };

  const handleDeletePyqPaper = async (paperId: string) => {
    if (!confirm('Are you sure you want to delete this PYQ paper? Canonical questions linked to this paper will remain in the master Question Bank.')) return;
    try {
      const { error } = await supabase.from('pyq_papers').delete().eq('id', paperId);
      if (error) throw error;
      showNotification('PYQ paper deleted. Canonical questions preserved in Question Bank.');
      loadPyqsTab();
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete paper', true);
    }
  };

  const selectedExam = exams.find((e) => e.id === selectedExamId);
  const examBadge = examBadgeText(selectedExam);

  return (
    <div className="space-y-8 pb-20">

      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-5 right-5 z-50 p-4 rounded-2xl border text-xs font-bold flex items-center space-x-2 shadow-xl animate-in fade-in slide-in-from-top-2 ${
            notification.isError
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {notification.isError ? (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span>{notification.text}</span>
        </div>
      )}

      {/* Top Banner & Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-black uppercase tracking-wider mb-2">
            <Layers className="w-3.5 h-3.5 text-brand-600" />
            <span>Unified Exam Architecture</span>
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Exam Content Hub
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Single control plane for exam content. Every exam organizes canonical questions inside the master repository, while Mock Tests, Practice Sets, and PYQ Papers act as dedicated containers.
          </p>
        </div>

        <div className="flex items-center space-x-3 shrink-0">
          <button
            type="button"
            onClick={() => setIsClearBankModalOpen(true)}
            className="px-4 py-2.5 rounded-2xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs flex items-center space-x-2 transition-all hover:scale-[1.02] shadow-2xs"
            title="Clear all questions across all exams"
          >
            <Trash2 className="w-4 h-4 text-rose-600" />
            <span>Clear Bank</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setUploadTargetExamId(selectedExamId || (exams[0]?.id ?? ''));
              setIsUploadModalOpen(true);
            }}
            className="px-5 py-2.5 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/25 flex items-center space-x-2 transition-all hover:scale-[1.02]"
          >
            <Plus className="w-4 h-4" />
            <span>Add / Upload Content</span>
          </button>
        </div>
      </div>

      {/* Prominent Exam Dropdown Selector */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center space-x-4">
          <div
            className={`w-14 h-14 rounded-2xl bg-brand-600 text-white flex items-center justify-center font-black shadow-md shadow-brand-600/20 shrink-0 overflow-hidden px-1 text-center leading-none ${
              examBadge.length <= 3 ? 'text-xl' : examBadge.length <= 5 ? 'text-sm' : 'text-[10px]'
            }`}
            title={selectedExam?.name}
          >
            {examBadge}
          </div>
          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Active Exam Workspace
            </div>
            <div className="relative inline-block mt-1">
              <select
                value={selectedExamId}
                onChange={(e) => handleSelectExam(e.target.value)}
                disabled={loadingExams}
                className="appearance-none max-w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-900 text-base sm:text-lg font-black rounded-2xl py-2 pl-4 pr-10 focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer transition-all"
              >
                {exams.map((exam) => (
                  <option key={exam.id} value={exam.id}>
                    {examOptionLabel(exam)}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {statsError && (
          <div role="alert" className="w-full rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
            Counts below may be incomplete — the database refused a statistics query ({statsError}). Try refreshing; if it persists, sign out and verify 2FA again.
          </div>
        )}

        {selectedExam && (
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100 md:justify-end md:shrink-0">
            <div className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700">
              Category: <span className="font-bold text-slate-900 capitalize">
                {typeof selectedExam.category === 'object' ? selectedExam.category?.name : (selectedExam.category || 'General')}
              </span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700">
              Status:{' '}
              {selectedExam.active === false ? (
                <span className="font-bold text-slate-500">Inactive</span>
              ) : (
                <span className="font-bold text-emerald-700">Active</span>
              )}
            </div>
            <Link
              href={`/admin/exams`}
              className="text-brand-600 hover:text-brand-700 font-bold flex items-center space-x-1 whitespace-nowrap"
            >
              <span>Edit Taxonomy</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        )}
      </div>

      {/* 4 Core Content Area Panels / Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

        {/* CARD 1: GENERAL QUESTION BANK */}
        <div
          onClick={() => handleSwitchTab('questions')}
          className={`cursor-pointer rounded-3xl p-5 border transition-all flex flex-col justify-between space-y-4 ${
            activeTab === 'questions'
              ? 'bg-blue-50/50 border-blue-400 ring-2 ring-blue-500/20 shadow-md'
              : 'bg-white border-slate-200 hover:border-blue-300 hover:shadow-sm'
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-black">
                <Database className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                Master Bank
              </span>
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                1. General Question Bank
              </h3>
              <p className="text-xs text-slate-500">
                Master repository of all canonical questions.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col items-start gap-1.5 text-xs font-bold text-blue-700">
            <span>{loadingStats ? '...' : stats.totalQuestions} questions · {loadingStats ? '...' : stats.practiceEligible} practice-ready</span>
            <div className="flex items-center space-x-1">
              <span>Manage Questions</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* CARD 2: MOCK TESTS */}
        <div
          onClick={() => handleSwitchTab('mocks')}
          className={`cursor-pointer rounded-3xl p-5 border transition-all flex flex-col justify-between space-y-4 ${
            activeTab === 'mocks'
              ? 'bg-purple-50/50 border-purple-400 ring-2 ring-purple-500/20 shadow-md'
              : 'bg-white border-slate-200 hover:border-purple-300 hover:shadow-sm'
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center font-black">
                <Clock className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                Containers
              </span>
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                2. Mock Tests
              </h3>
              <p className="text-xs text-slate-500">
                Timed test simulations referencing bank questions.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col items-start gap-1.5 text-xs font-bold text-purple-700">
            <span>{loadingStats ? '...' : stats.totalMockTests} Mock Tests</span>
            <div className="flex items-center space-x-1">
              <span>Manage Mock Tests</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* CARD 3: PRACTICE SETS */}
        <div
          onClick={() => handleSwitchTab('practice')}
          className={`cursor-pointer rounded-3xl p-5 border transition-all flex flex-col justify-between space-y-4 ${
            activeTab === 'practice'
              ? 'bg-indigo-50/50 border-indigo-400 ring-2 ring-indigo-500/20 shadow-md'
              : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-sm'
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-black">
                <FolderPlus className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                Containers
              </span>
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                3. Practice Sets
              </h3>
              <p className="text-xs text-slate-500">
                Topic & section drills referencing bank questions.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col items-start gap-1.5 text-xs font-bold text-indigo-700">
            <span>{loadingStats ? '...' : stats.totalPracticeSets} Practice Sets</span>
            <div className="flex items-center space-x-1">
              <span>Manage Practice Sets</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* CARD 4: PYQ PAPERS & PDFS */}
        <div
          onClick={() => handleSwitchTab('pyqs')}
          className={`cursor-pointer rounded-3xl p-5 border transition-all flex flex-col justify-between space-y-4 ${
            activeTab === 'pyqs'
              ? 'bg-amber-50/50 border-amber-400 ring-2 ring-amber-500/20 shadow-md'
              : 'bg-white border-slate-200 hover:border-amber-300 hover:shadow-sm'
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center font-black">
                <FileText className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                Official
              </span>
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                4. PYQ Papers & PDFs
              </h3>
              <p className="text-xs text-slate-500">
                Official papers and attached solved PDFs.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col items-start gap-1.5 text-xs font-bold text-amber-800">
            <span>{loadingStats ? '...' : stats.totalPyqPapers} Official Papers</span>
            <div className="flex items-center space-x-1">
              <span>Manage PYQs</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* ACTIVE SECTION INTERACTIVE WORKSPACE */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">

        {/* Navigation Tabs Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => handleSwitchTab('questions')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'questions'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Question Bank ({stats.totalQuestions})
            </button>
            <button
              onClick={() => handleSwitchTab('mocks')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'mocks'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Mock Tests ({stats.totalMockTests})
            </button>
            <button
              onClick={() => handleSwitchTab('practice')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'practice'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Practice Sets ({stats.totalPracticeSets})
            </button>
            <button
              onClick={() => handleSwitchTab('pyqs')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'pyqs'
                  ? 'bg-amber-700 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              PYQ Papers ({stats.totalPyqPapers})
            </button>
          </div>

          <div className="flex items-center space-x-2">
            {activeTab === 'questions' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setEditingQuestion(null);
                    setIsEditorOpen(true);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center space-x-1.5 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Question</span>
                </button>
                <Link
                  href={`/admin/questions/import?examId=${selectedExamId}`}
                  className="px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Upload Questions</span>
                </Link>
              </>
            )}

            {activeTab === 'mocks' && (
              <Link
                href={`/admin/mock-tests?examId=${selectedExamId}&create=true`}
                className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center space-x-1.5 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Mock Test</span>
              </Link>
            )}

            {activeTab === 'practice' && (
              <Link
                href={`/admin/practice-sets?examId=${selectedExamId}&create=true`}
                className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center space-x-1.5 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Practice Set</span>
              </Link>
            )}

            {activeTab === 'pyqs' && (
              <Link
                href={`/admin/pyqs?examId=${selectedExamId}`}
                className="px-3.5 py-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs flex items-center space-x-1.5 shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ingest PYQ PDF</span>
              </Link>
            )}
          </div>
        </div>

        {/* ----------------------------------------------------------------- */}
        {/* TAB 1: GENERAL QUESTION BANK                                       */}
        {/* ----------------------------------------------------------------- */}
        {activeTab === 'questions' && (
          <div className="space-y-4">

            {/* Filter Bar */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search question statement, A-code..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setQuestionsPage(1);
                  }}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white font-medium"
                />
              </div>

              {sections.length > 0 && (
                <div>
                  <select
                    value={filterSectionId}
                    onChange={(e) => {
                      setFilterSectionId(e.target.value);
                      setQuestionsPage(1);
                    }}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    <option value="all">All Sections ({sections.length})</option>
                    {sections.map((sec) => (
                      <option key={sec.id} value={sec.id}>{sec.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <select
                  value={filterDifficulty}
                  onChange={(e) => {
                    setFilterDifficulty(e.target.value);
                    setQuestionsPage(1);
                  }}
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
                  value={filterOrigin}
                  onChange={(e) => {
                    setFilterOrigin(e.target.value);
                    setQuestionsPage(1);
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

            {/* Questions Table / List */}
            {loadingQuestions ? (
              <div className="py-12 text-center text-xs text-slate-500 font-semibold">
                Loading canonical question bank...
              </div>
            ) : filteredQuestions.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500 font-semibold">
                No canonical questions found matching your filter criteria.
              </div>
            ) : (
              <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
                {paginatedQuestions.map((q) => (
                  <div key={q.id} className="p-4 hover:bg-slate-50/60 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                        <span className="font-mono px-2 py-0.5 rounded-md bg-slate-900 text-white">
                          {q.admin_code || 'A-???'}
                        </span>
                        {q.section?.name && (
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                            {q.section.name}
                          </span>
                        )}
                        <span className={`px-2 py-0.5 rounded-md capitalize ${
                          q.difficulty === 'easy' ? 'bg-emerald-100 text-emerald-800' :
                          q.difficulty === 'hard' ? 'bg-rose-100 text-rose-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {q.difficulty || 'medium'}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 uppercase text-[10px]">
                          {q.origin_type || (q.is_pyq ? 'pyq' : 'manual')}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] ${
                          q.status === 'published' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}>
                          {q.status || 'draft'}
                        </span>
                      </div>

                      <div className="text-xs font-semibold text-slate-900 line-clamp-2">
                        <MathRenderer text={q.question_text || ''} />
                      </div>
                      {q.question_image && (
                        <div className="mt-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={q.question_image}
                            alt="Question Diagram"
                            className="max-h-24 rounded-lg border border-slate-200 object-contain bg-white p-1"
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingQuestion(q);
                          setIsEditorOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center space-x-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="px-3 py-1.5 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-bold flex items-center space-x-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalQuestionPages > 1 && (
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 pt-2">
                <span>Showing page {questionsPage} of {totalQuestionPages} ({filteredQuestions.length} total)</span>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setQuestionsPage((p) => Math.max(1, p - 1))}
                    disabled={questionsPage === 1}
                    className="p-1.5 rounded-xl border border-slate-200 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setQuestionsPage((p) => Math.min(totalQuestionPages, p + 1))}
                    disabled={questionsPage === totalQuestionPages}
                    className="p-1.5 rounded-xl border border-slate-200 disabled:opacity-40"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

          </div>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* TAB 2: MOCK TESTS                                                 */}
        {/* ----------------------------------------------------------------- */}
        {activeTab === 'mocks' && (
          <div className="space-y-4">
            {loadingMocks ? (
              <div className="py-12 text-center text-xs text-slate-500 font-semibold">
                Loading mock tests...
              </div>
            ) : mockTests.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500 font-semibold space-y-3">
                <p>No mock test containers configured for this exam yet.</p>
                <Link
                  href={`/admin/mock-tests?examId=${selectedExamId}&create=true`}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-purple-600 text-white font-bold text-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create First Mock Test</span>
                </Link>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
                {mockTests.map((mock) => (
                  <div key={mock.id} className="p-4 hover:bg-slate-50/60 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          mock.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {mock.status}
                        </span>
                        <span className="text-xs font-bold text-slate-400">
                          {mock.duration_minutes || 60} mins • {mock.total_marks || 200} marks
                        </span>
                      </div>
                      <h4 className="text-sm font-black text-slate-900">{mock.title}</h4>
                      <p className="text-xs text-slate-500">
                        {mock.question_count || 0} questions assigned from canonical bank
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Link
                        href={`/admin/mock-tests/${mock.id}`}
                        className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center space-x-1 shadow-xs"
                      >
                        <span>Manage Questions</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleToggleMockPublish(mock)}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold"
                      >
                        {mock.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDuplicateMock(mock)}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center space-x-1"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Duplicate</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteMock(mock.id)}
                        className="px-3 py-1.5 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-bold flex items-center space-x-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* TAB 3: PRACTICE SETS                                              */}
        {/* ----------------------------------------------------------------- */}
        {activeTab === 'practice' && (
          <div className="space-y-4">
            {loadingPractice ? (
              <div className="py-12 text-center text-xs text-slate-500 font-semibold">
                Loading practice sets...
              </div>
            ) : practiceSets.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500 font-semibold space-y-3">
                <p>No practice set containers configured for this exam yet.</p>
                <Link
                  href={`/admin/practice-sets?examId=${selectedExamId}&create=true`}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold text-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create First Practice Set</span>
                </Link>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
                {practiceSets.map((set) => (
                  <div key={set.id} className="p-4 hover:bg-slate-50/60 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          set.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {set.status}
                        </span>
                        {set.section_name && (
                          <span className="text-xs font-bold text-slate-400">
                            {set.section_name}
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-black text-slate-900">{set.title}</h4>
                      <p className="text-xs text-slate-500">
                        {set.question_count || 0} questions assigned from canonical bank
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Link
                        href={`/admin/practice-sets/${set.id}`}
                        className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center space-x-1 shadow-xs"
                      >
                        <span>Manage Questions</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleTogglePracticePublish(set)}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold"
                      >
                        {set.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDuplicatePracticeSet(set)}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center space-x-1"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Duplicate</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeletePracticeSet(set.id)}
                        className="px-3 py-1.5 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-bold flex items-center space-x-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* TAB 4: PYQ PAPERS & SOLVED PDFS                                   */}
        {/* ----------------------------------------------------------------- */}
        {activeTab === 'pyqs' && (
          <div className="space-y-4">
            {loadingPyqs ? (
              <div className="py-12 text-center text-xs text-slate-500 font-semibold">
                Loading official PYQ papers...
              </div>
            ) : pyqPapers.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500 font-semibold space-y-3">
                <p>No previous year question papers ingested for this exam yet.</p>
                <Link
                  href={`/admin/pyqs?examId=${selectedExamId}`}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-amber-700 text-white font-bold text-xs"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Ingest First PYQ Paper</span>
                </Link>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
                {pyqPapers.map((paper) => (
                  <div key={paper.id} className="p-4 hover:bg-slate-50/60 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          paper.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {paper.status}
                        </span>
                        <span className="text-xs font-bold text-slate-400">
                          {paper.year} {paper.shift ? `• Shift ${paper.shift}` : ''}
                        </span>
                        {paper.pdf_storage_path && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            PDF Attached
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-black text-slate-900">{paper.title}</h4>
                      <p className="text-xs text-slate-500">
                        {paper.question_count || 0} questions extracted &bull; {paper.download_count || 0} downloads
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Link
                        href={`/admin/pyqs/manage?examId=${selectedExamId}&paperId=${paper.id}`}
                        className="px-3 py-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold flex items-center space-x-1 shadow-xs"
                      >
                        <span>Review Questions</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>

                      {paper.pdf_storage_path && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewPaper(paper);
                              setIsPdfModalOpen(true);
                            }}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center space-x-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemovePyqSource(paper.id)}
                            className="px-3 py-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold"
                          >
                            Remove Source PDF
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDeletePyqPaper(paper.id)}
                        className="px-3 py-1.5 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-bold flex items-center space-x-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>

      {/* ========================================================================= */}
      {/* UNIFIED UPLOAD MODAL                                                      */}
      {/* ========================================================================= */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl space-y-6 my-8 animate-in fade-in zoom-in-95">

            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h3 className="text-xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
                  <UploadCloud className="w-5 h-5 text-brand-600" />
                  <span>Upload & Content Ingestion Hub</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Step 1: Confirm Target Exam &rarr; Step 2: Choose Content Destination
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Step 1: Target Exam Dropdown */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="text-xs font-bold text-slate-700 block">
                Target Exam:
              </label>
              <select
                value={uploadTargetExamId}
                onChange={(e) => setUploadTargetExamId(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-bold text-sm text-slate-900"
              >
                {exams.map((exam) => (
                  <option key={exam.id} value={exam.id}>
                    {examOptionLabel(exam)}
                  </option>
                ))}
              </select>
            </div>

            {/* Step 2: Destination Cards */}
            <div className="space-y-3">
              <div className="text-xs font-black uppercase tracking-wider text-slate-400">
                Select Content Type
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                {/* Option A: Question Bank */}
                <Link
                  href={`/admin/questions/import?examId=${uploadTargetExamId}`}
                  onClick={() => setIsUploadModalOpen(false)}
                  className="p-4 rounded-2xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/20 transition-all text-left space-y-2 group"
                >
                  <div className="flex items-center space-x-2 text-blue-700 font-bold text-sm">
                    <Database className="w-4 h-4" />
                    <span>General Question Bank</span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Bulk import questions via Excel/CSV into the canonical question repository.
                  </p>
                  <div className="text-[11px] font-bold text-blue-600 flex items-center space-x-1 group-hover:translate-x-1 transition-transform">
                    <span>Import Questions</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </Link>

                {/* Option B: Mock Test */}
                <Link
                  href={`/admin/mock-tests?examId=${uploadTargetExamId}&create=true`}
                  onClick={() => setIsUploadModalOpen(false)}
                  className="p-4 rounded-2xl border border-slate-200 hover:border-purple-500 hover:bg-purple-50/20 transition-all text-left space-y-2 group"
                >
                  <div className="flex items-center space-x-2 text-purple-700 font-bold text-sm">
                    <Clock className="w-4 h-4" />
                    <span>Mock Test Simulation</span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Create a timed mock test container with sections, timing, and negative marks.
                  </p>
                  <div className="text-[11px] font-bold text-purple-600 flex items-center space-x-1 group-hover:translate-x-1 transition-transform">
                    <span>Create Mock Test</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </Link>

                {/* Option C: Practice Set */}
                <Link
                  href={`/admin/practice-sets?examId=${uploadTargetExamId}&create=true`}
                  onClick={() => setIsUploadModalOpen(false)}
                  className="p-4 rounded-2xl border border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/20 transition-all text-left space-y-2 group"
                >
                  <div className="flex items-center space-x-2 text-indigo-700 font-bold text-sm">
                    <FolderPlus className="w-4 h-4" />
                    <span>Practice Set Container</span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Create a subject or topic practice set referencing canonical questions.
                  </p>
                  <div className="text-[11px] font-bold text-indigo-600 flex items-center space-x-1 group-hover:translate-x-1 transition-transform">
                    <span>Create Practice Set</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </Link>

                {/* Option D: PYQ Paper & PDF */}
                <Link
                  href={`/admin/pyqs?examId=${uploadTargetExamId}`}
                  onClick={() => setIsUploadModalOpen(false)}
                  className="p-4 rounded-2xl border border-slate-200 hover:border-amber-600 hover:bg-amber-50/20 transition-all text-left space-y-2 group"
                >
                  <div className="flex items-center space-x-2 text-amber-800 font-bold text-sm">
                    <FileText className="w-4 h-4" />
                    <span>PYQ Paper & Solved PDF</span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Ingest an official exam paper PDF with AI extraction & attached solved PDF.
                  </p>
                  <div className="text-[11px] font-bold text-amber-700 flex items-center space-x-1 group-hover:translate-x-1 transition-transform">
                    <span>Ingest PYQ PDF</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </Link>

              </div>
            </div>

            <div className="flex justify-end pt-3 border-t">
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* QUESTION EDITOR MODAL                                                     */}
      {/* ========================================================================= */}
      {isEditorOpen && (
        <QuestionEditor
          isOpen={isEditorOpen}
          onClose={() => {
            setIsEditorOpen(false);
            setEditingQuestion(null);
          }}
          question={editingQuestion}
          onSave={handleSaveQuestion}
          subjects={[]}
          topics={[]}
          exams={exams}
          contextExam={selectedExam || undefined}
        />
      )}

      {/* ========================================================================= */}
      {/* PDF VIEWER MODAL                                                          */}
      {/* ========================================================================= */}
      {isPdfModalOpen && previewPaper && (
        <PDFViewerModal
          paper={previewPaper}
          isOpen={isPdfModalOpen}
          onClose={() => {
            setIsPdfModalOpen(false);
            setPreviewPaper(null);
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* CLEAR QUESTION BANK MODAL                                                 */}
      {/* ========================================================================= */}
      <ClearQuestionBankModal
        isOpen={isClearBankModalOpen}
        onClose={() => setIsClearBankModalOpen(false)}
        currentQuestionCount={stats.totalQuestions}
        onSuccess={() => {
          showNotification('Question bank cleared successfully!');
          setStats(initialStats);
          loadQuestionsTab();
          loadMocksTab();
          loadPracticeTab();
          loadPyqsTab();
        }}
      />

      {/* ========================================================================= */}
      {/* DEPENDENCY WARNING MODAL                                                  */}
      {/* ========================================================================= */}
      {dependencyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center space-x-3 text-amber-600">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  Published Container Dependency
                </h3>
                <p className="text-xs text-slate-500">
                  This canonical question is actively referenced by published tests.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
              <p className="font-bold">
                Active references:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                {dependencyData.map((d, i) => (
                  <li key={i}>
                    {d.adminCode && <span className="font-mono font-bold">[{d.adminCode}] </span>}
                    {d.publishedMockTests?.map((m: any) => `Mock: ${m.title}`).join(', ')}
                    {d.publishedPracticeSets?.map((p: any) => `Practice: ${p.title}`).join(', ')}
                    {d.publishedPyqPaper && `PYQ: ${d.publishedPyqPaper.title}`}
                  </li>
                ))}
              </ul>
              <p className="text-[11px] text-amber-800 pt-1">
                Direct deletion is blocked to prevent broken live student tests. You can safely unlink it from these containers while keeping the question in the Master Bank.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDependencyModalOpen(false)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRemoveFromContainersOnly}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs"
              >
                Unlink From Containers Only
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default ExamContentHubClient;
