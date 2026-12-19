'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { 
  FileText, 
  Search, 
  Download, 
  Eye, 
  ChevronRight, 
  RotateCcw, 
  HelpCircle, 
  X, 
  CheckCircle2, 
  Zap,
  Layers
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { Exam, Question, PYQPaper } from '@/lib/types';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { PDFViewerModal } from '@/components/ui/PDFViewerModal';

interface ExamSectionOption {
  id: string;
  exam_id: string;
  name: string;
  slug: string;
}

const PAGE_SIZE = 12;

type ActiveTab = 'pdf' | 'interactive';
type ExamFamily = string;

function matchesExamFilter(
  examFilter: string,
  examId?: string | null,
  examSlug?: string | null,
  subExam?: string | null
): boolean {
  if (!examFilter || examFilter === 'all') return true;
  const target = examFilter.toLowerCase();
  return (
    (examId || '').toLowerCase() === target ||
    (examSlug || '').toLowerCase() === target ||
    (examSlug || '').toLowerCase().includes(target) ||
    (subExam || '').toLowerCase().includes(target)
  );
}

function PYQCatalogContent() {
  const searchParams = useSearchParams();
  const examParam = searchParams.get('exam') || 'all';
  const tabParam = searchParams.get('tab');

  const [activeTab, setActiveTab] = useState<ActiveTab>(
    tabParam === 'questions' || tabParam === 'interactive' ? 'interactive' : 'pdf'
  );
  const [selectedFamily, setSelectedFamily] = useState<ExamFamily>(examParam);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedPaperType, setSelectedPaperType] = useState<string>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedShift, setSelectedShift] = useState<string>('all');
  const [selectedSSCSubExam, setSelectedSSCSubExam] = useState<string>('all');
  const [selectedUPSCStage, setSelectedUPSCStage] = useState<'all' | 'prelims' | 'mains'>('all');

  const [previewPaper, setPreviewPaper] = useState<PYQPaper | null>(null);
  const [isViewerOpen, setIsViewerOpen] = useState<boolean>(false);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [totalQuestionCount, setTotalQuestionCount] = useState<number>(0);
  const [currentQuestionPage, setCurrentQuestionPage] = useState<number>(1);
  const [interactiveDifficulty, setInteractiveDifficulty] = useState<string>('all');
  const [interactiveSection, setInteractiveSection] = useState<string>('all');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({});

  const [pyqPapers, setPyqPapers] = useState<PYQPaper[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [examSections, setExamSections] = useState<ExamSectionOption[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const loadCatalogData = async () => {
      setLoading(true);
      try {
        const [eRes, secRes, pRes] = await Promise.all([
          supabase.from('exams').select('*').eq('active', true).order('name', { ascending: true }),
          supabase
            .from('exam_sections')
            .select('id, exam_id, name, slug')
            .eq('is_active', true)
            .order('display_order', { ascending: true })
            .order('name', { ascending: true }),
          supabase
            .from('pyq_papers')
            .select(`
              id,
              exam_id,
              title,
              slug,
              year,
              shift,
              tier,
              language,
              pdf_storage_path,
              storage_bucket,
              file_size_bytes,
              has_answer_key,
              total_questions,
              duration_minutes,
              exam_date,
              download_count,
              created_at,
              exam:exams(*)
            `)
            .eq('status', 'published')
            .eq('is_archived', false)
            .order('year', { ascending: false })
            .order('download_count', { ascending: false }),
        ]);

        if (eRes.data) setExams(eRes.data);
        if (secRes.data) setExamSections(secRes.data as ExamSectionOption[]);
        if (pRes.data) setPyqPapers(pRes.data as unknown as PYQPaper[]);
      } catch (err) {
        console.error('Error fetching PYQ catalog:', err);
      } finally {
        setLoading(false);
      }
    };

    loadCatalogData();
  }, []);

  useEffect(() => {
    if (examParam) {
      setSelectedFamily(examParam);
    }
  }, [examParam]);

  useEffect(() => {
    if (tabParam === 'questions' || tabParam === 'interactive') {
      setActiveTab('interactive');
    } else if (tabParam === 'pdf' || tabParam === 'papers') {
      setActiveTab('pdf');
    }
  }, [tabParam]);

  const handleFamilyChange = (family: ExamFamily) => {
    setSelectedFamily(family);
    setSelectedYear('all');
    setSelectedPaperType('all');
    setSelectedSubject('all');
    setSelectedShift('all');
    setSelectedSSCSubExam('all');
    setSelectedUPSCStage('all');
    setInteractiveSection('all');
    setCurrentQuestionPage(1);
  };

  const availableYears = useMemo(() => {
    const years = Array.from(new Set(pyqPapers.map((p) => p.year).filter(Boolean)));
    return years.sort((a, b) => b - a);
  }, [pyqPapers]);

  const availableShifts = useMemo(() => {
    const shifts = Array.from(
      new Set(
        pyqPapers
          .filter((p) => matchesExamFilter(selectedFamily, p.exam_id, p.exam?.slug, p.tier))
          .map((p) => p.shift)
          .filter((s): s is string => Boolean(s && s.trim()))
      )
    );
    return shifts.sort();
  }, [pyqPapers, selectedFamily]);

  const availableInteractiveSections = useMemo(() => {
    if (selectedFamily === 'all') return examSections;
    const matchedExam = exams.find((e) => matchesExamFilter(selectedFamily, e.id, e.slug));
    if (!matchedExam) return examSections;
    return examSections.filter((sec) => sec.exam_id === matchedExam.id);
  }, [examSections, exams, selectedFamily]);

  const filteredPapers = useMemo(() => {
    return pyqPapers.filter((paper) => {
      if (!matchesExamFilter(selectedFamily, paper.exam_id, paper.exam?.slug, paper.tier)) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = paper.title.toLowerCase().includes(q);
        const matchYear = paper.year.toString().includes(q);
        const matchExam = paper.exam?.name?.toLowerCase().includes(q);
        const matchShift = paper.shift?.toLowerCase().includes(q);
        const matchTier = paper.tier?.toLowerCase().includes(q);
        if (!matchTitle && !matchYear && !matchExam && !matchShift && !matchTier) {
          return false;
        }
      }

      if (selectedYear !== 'all' && paper.year.toString() !== selectedYear) {
        return false;
      }

      if (selectedShift !== 'all' && paper.shift !== selectedShift) return false;

      if (selectedUPSCStage !== 'all') {
        const tierLower = `${paper.tier || ''} ${paper.title}`.toLowerCase();
        if (!tierLower.includes(selectedUPSCStage)) return false;
      }

      if (selectedSSCSubExam !== 'all') {
        const sscText = `${paper.tier || ''} ${paper.title}`.toLowerCase();
        if (!sscText.includes(selectedSSCSubExam.toLowerCase())) return false;
      }

      return true;
    });
  }, [
    pyqPapers,
    selectedFamily,
    searchQuery,
    selectedYear,
    selectedSubject,
    selectedShift,
    selectedUPSCStage,
    selectedSSCSubExam,
    selectedPaperType,
  ]);

  const recentlyAddedPapers = useMemo(() => {
    return [...pyqPapers]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 4);
  }, [pyqPapers]);

  const mostPracticedPapers = useMemo(() => {
    return [...pyqPapers]
      .sort((a, b) => (b.download_count || 0) - (a.download_count || 0))
      .slice(0, 4);
  }, [pyqPapers]);

  useEffect(() => {
    if (activeTab !== 'interactive') return;

    const fetchQuestions = async () => {
      setLoading(true);
      try {
        let query = supabase
          .from('questions')
          .select(`
            id,
            question_number,
            question_text,
            question_text_hi,
            question_image,
            explanation,
            explanation_hi,
            explanation_image_path,
            correct_option,
            difficulty,
            year,
            shift,
            marks,
            negative_marks,
            is_pyq,
            created_at,
            section:exam_sections(id, name, slug, stage:exam_stages(id, name)),
            exam_topic:exam_topics(id, name, slug),
            subject:subjects(id, name, slug),
            topic:topics(id, name, slug),
            exam:exams(id, name, slug),
            pyq_paper:pyq_papers(slug, title),
            options:question_options(id, option_key, option_text, option_text_hi, option_image)
          `, { count: 'exact' })
          .eq('is_pyq', true)
          .eq('status', 'published');

        if (selectedFamily !== 'all') {
          const matchedExam = exams.find((e) => matchesExamFilter(selectedFamily, e.id, e.slug));
          if (matchedExam) query = query.eq('exam_id', matchedExam.id);
        }

        if (interactiveSection !== 'all') {
          query = query.eq('section_id', interactiveSection);
        }

        if (interactiveDifficulty !== 'all') {
          query = query.eq('difficulty', interactiveDifficulty);
        }

        const from = (currentQuestionPage - 1) * PAGE_SIZE;
        const to = from + PAGE_SIZE - 1;
        query = query.order('created_at', { ascending: false }).range(from, to);

        const { data, count, error } = await query;
        if (error) throw error;

        setQuestions(data || []);
        setTotalQuestionCount(count || 0);
      } catch (err) {
        console.error('Error fetching interactive questions:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchQuestions();
  }, [activeTab, selectedFamily, interactiveSection, interactiveDifficulty, currentQuestionPage, exams]);

  const handleOpenPreview = (paper: PYQPaper) => {
    setPreviewPaper(paper);
    setIsViewerOpen(true);
  };

  const handleOptionSelect = (qId: string, optId: string) => {
    setSelectedAnswers((prev) => ({ ...prev, [qId]: optId }));
    setRevealedSolutions((prev) => ({ ...prev, [qId]: true }));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      
      {/* 1. HEADER HERO SECTION */}
      <section className="bg-white border-b border-slate-200/90 pt-8 pb-10 sm:pt-12 sm:pb-12 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex items-center space-x-2 text-xs text-slate-500">
            <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-500">Practice</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-brand-600 font-semibold">Previous Year Question Papers</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand-50 border border-brand-200/80 text-brand-700 text-xs font-bold uppercase tracking-wider">
                <FileText className="w-3.5 h-3.5 text-brand-600" />
                <span>Verified Official Repository</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
                Previous Year Question Papers
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Access year-wise, shift-wise and topic-tagged previous year questions for UPSC, SSC and NEET.
              </p>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-slate-100 border border-slate-200/80 shrink-0">
              <button
                onClick={() => setActiveTab('pdf')}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center space-x-2 transition-all ${
                  activeTab === 'pdf'
                    ? 'bg-white text-brand-700 shadow-sm ring-1 ring-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>Solved Papers</span>
                <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-brand-50 text-brand-600 font-extrabold border border-brand-200/60">
                  {pyqPapers.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('interactive')}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center space-x-2 transition-all ${
                  activeTab === 'interactive'
                    ? 'bg-white text-brand-700 shadow-sm ring-1 ring-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Question Bank</span>
                {totalQuestionCount > 0 && (
                  <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-50 text-emerald-700 font-extrabold border border-emerald-200/60">
                    {totalQuestionCount}
                  </span>
                )}
              </button>

              <Link
                href="/pyqs/practice"
                className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center space-x-2 text-slate-700 hover:text-brand-600 hover:bg-white/80 transition-all"
              >
                <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
                <span>Topic Drills &rarr;</span>
              </Link>
            </div>
          </div>

          {/* 2. DYNAMIC EXAM SELECTOR BAR */}
          <div className="space-y-3 pt-2">
            <div className="text-xs font-black uppercase tracking-wider text-slate-500">
              Select Examination
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handleFamilyChange('all')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  selectedFamily === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                All Exams ({pyqPapers.length})
              </button>
              {exams.map((exam) => {
                const isSelected = matchesExamFilter(selectedFamily, exam.id, exam.slug);
                const examCount = pyqPapers.filter((p) => p.exam_id === exam.id || p.exam?.slug === exam.slug).length;
                return (
                  <button
                    key={exam.id}
                    onClick={() => handleFamilyChange(exam.slug)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-brand-600 text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {exam.name} {examCount > 0 ? `(${examCount})` : ''}
                  </button>
                );
              })}
            </div>
          </div>

        </div>
      </section>

      {/* 3. MAIN SECTION BODY */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-10">
        
        {activeTab === 'pdf' && (
          <div className="space-y-8">
            
            {/* Search Box & Cascading Filter Bar */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs space-y-4">
              
              <div className="flex flex-col sm:flex-row items-center gap-3 justify-between">
                <div className="relative w-full sm:max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search papers by exam, year, subject or title..."
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto text-xs text-slate-500">
                  <span>Showing <strong className="text-slate-900">{filteredPapers.length}</strong> official papers</span>
                  {(selectedFamily !== 'all' || selectedYear !== 'all' || selectedPaperType !== 'all' || selectedSubject !== 'all' || selectedShift !== 'all' || searchQuery) && (
                    <button
                      onClick={() => {
                        setSelectedFamily('all');
                        setSelectedYear('all');
                        setSelectedPaperType('all');
                        setSelectedSubject('all');
                        setSelectedShift('all');
                        setSelectedSSCSubExam('all');
                        setSelectedUPSCStage('all');
                        setSearchQuery('');
                      }}
                      className="px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-lg transition-colors flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Cascading Filters */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-3">
                
                <div className="flex items-center space-x-1.5">
                  <span className="text-xs font-bold text-slate-600">Exam:</span>
                  <select
                    value={selectedFamily}
                    onChange={(e) => handleFamilyChange(e.target.value as ExamFamily)}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  >
                    <option value="all">All Target Exams</option>
                    {exams.map((exam) => (
                      <option key={exam.id} value={exam.slug}>
                        {exam.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center space-x-1.5">
                  <span className="text-xs font-bold text-slate-600">Year:</span>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  >
                    <option value="all">All Years</option>
                    {availableYears.map((yr) => (
                      <option key={yr} value={yr.toString()}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedFamily.toLowerCase().includes('upsc') && (
                  <div className="flex items-center space-x-1.5">
                    <span className="text-xs font-bold text-slate-600">Stage:</span>
                    <select
                      value={selectedUPSCStage}
                      onChange={(e) => setSelectedUPSCStage(e.target.value as 'all' | 'prelims' | 'mains')}
                      className="px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-xl text-xs font-bold text-amber-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    >
                      <option value="all">Prelims & Mains</option>
                      <option value="prelims">Prelims Only (GS 1 & CSAT)</option>
                      <option value="mains">Mains Only (Essay, GS 1-4)</option>
                    </select>
                  </div>
                )}

                {selectedFamily.toLowerCase().includes('ssc') && (
                  <div className="flex items-center space-x-1.5">
                    <span className="text-xs font-bold text-slate-600">SSC Exam:</span>
                    <select
                      value={selectedSSCSubExam}
                      onChange={(e) => setSelectedSSCSubExam(e.target.value)}
                      className="px-3 py-1.5 bg-indigo-50 border border-indigo-200 rounded-xl text-xs font-bold text-indigo-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="all">All SSC Exams</option>
                      <option value="cgl">SSC CGL</option>
                      <option value="chsl">SSC CHSL</option>
                      <option value="mts">SSC MTS</option>
                      <option value="je">SSC JE</option>
                    </select>
                  </div>
                )}

                {selectedFamily.toLowerCase().includes('neet') && (
                  <div className="flex items-center space-x-1.5">
                    <span className="text-xs font-bold text-slate-600">Paper Type:</span>
                    <select
                      value={selectedPaperType}
                      onChange={(e) => setSelectedPaperType(e.target.value)}
                      className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    >
                      <option value="all">Complete & Subject-wise</option>
                      <option value="Complete Paper">Complete Full Paper</option>
                      <option value="Subject-wise">Subject-wise Papers</option>
                    </select>
                  </div>
                )}

                {availableShifts.length > 0 && (
                  <div className="flex items-center space-x-1.5">
                    <span className="text-xs font-bold text-slate-600">Shift:</span>
                    <select
                      value={selectedShift}
                      onChange={(e) => setSelectedShift(e.target.value)}
                      className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-brand-500"
                    >
                      <option value="all">All Shifts</option>
                      {availableShifts.map((shiftName) => (
                        <option key={shiftName} value={shiftName}>
                          {shiftName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

              </div>

            </div>

            {/* Document Cards Grid */}
            {loading ? (
              <div className="py-20 text-center text-slate-400 space-y-3">
                <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-bold">Loading official question paper library...</p>
              </div>
            ) : filteredPapers.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-4">
                <FileText className="w-12 h-12 text-slate-300 mx-auto" />
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-900">No Question Papers Found</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    No official PDF matches your selected filters. Please adjust your filters or search keywords.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSelectedFamily('all');
                    setSelectedYear('all');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-bold"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredPapers.map((paper) => {
                  const examSlug = paper.exam?.slug?.toLowerCase() || '';
                  const tierLower = paper.tier?.toLowerCase() || '';

                  let badgeTheme = 'bg-slate-100 text-slate-700 border-slate-200';
                  let familyLabel = paper.exam?.name || 'Official PYQ';
                  if (examSlug.includes('neet')) {
                    badgeTheme = 'bg-emerald-50 text-emerald-800 border-emerald-200';
                    familyLabel = 'NEET UG';
                  } else if (examSlug.includes('upsc')) {
                    badgeTheme = 'bg-amber-50 text-amber-800 border-amber-200';
                    familyLabel = tierLower.includes('mains') ? 'UPSC Mains' : 'UPSC Prelims';
                  } else if (examSlug.includes('ssc')) {
                    badgeTheme = 'bg-indigo-50 text-indigo-800 border-indigo-200';
                    familyLabel = paper.tier ? `SSC ${paper.tier}` : 'SSC';
                  }

                  const hasPdf = Boolean(paper.pdf_storage_path);

                  return (
                    <div
                      key={paper.id}
                      className="bg-white rounded-2xl p-5 border border-slate-200/90 hover:border-brand-300 hover:shadow-lg transition-all flex flex-col justify-between space-y-4 group"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border ${badgeTheme}`}>
                            {familyLabel}
                          </span>
                          <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                            {paper.year}
                          </span>
                        </div>

                        <div>
                          <Link href={`/pyqs/${paper.slug}`}>
                            <h4 className="text-sm font-bold text-slate-900 group-hover:text-brand-600 transition-colors line-clamp-2 leading-snug">
                              {paper.title}
                            </h4>
                          </Link>
                          <p className="text-xs text-slate-500 mt-1">
                            {paper.tier || 'Full Paper'} • {paper.shift || 'Official Shift'}
                          </p>
                        </div>

                        <div className="space-y-1.5 pt-1 text-xs">
                          {paper.has_answer_key && (
                            <div className="flex items-center space-x-1.5 text-indigo-700 font-semibold text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              <span>Official Answer Key Available</span>
                            </div>
                          )}
                          <div className="text-[11px] text-slate-400">
                            {paper.total_questions ? `${paper.total_questions} Questions` : 'Official Length'} • {paper.file_size_bytes ? `${(paper.file_size_bytes / (1024 * 1024)).toFixed(1)} MB` : (hasPdf ? 'PDF Attached' : 'Online Solved Paper')}
                          </div>
                        </div>

                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center space-x-2">
                        <Link
                          href={`/pyqs/${paper.slug}`}
                          className="flex-1 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-xs transition-all"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>Solve Online</span>
                        </Link>

                        {hasPdf && (
                          <>
                            <button
                              onClick={() => handleOpenPreview(paper)}
                              className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center space-x-1 transition-colors"
                              title="Preview PDF"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            <a
                              href={`/api/pyq/download/${paper.id}`}
                              className="py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center space-x-1 transition-colors"
                              title="Download Official PDF"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>
                          </>
                        )}
                      </div>

                    </div>
                  );
                })}
              </div>
            )}

            {/* Recently Added Papers */}
            <div className="pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black text-slate-900">Recently Added Papers</h3>
                  <p className="text-xs text-slate-500">Latest official question papers released by NTA, UPSC and SSC.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {recentlyAddedPapers.map((paper) => {
                  const hasPdf = Boolean(paper.pdf_storage_path);
                  return (
                    <div key={`recent-${paper.id}`} className="p-4 rounded-xl bg-white border border-slate-200 space-y-3 flex flex-col justify-between">
                      <div className="space-y-2">
                        <span className="text-[10px] font-bold uppercase text-brand-600 bg-brand-50 px-2 py-0.5 rounded">
                          {paper.year} • {paper.exam?.name || paper.tier || 'OFFICIAL'}
                        </span>
                        <Link href={`/pyqs/${paper.slug}`}>
                          <h5 className="text-xs font-bold text-slate-900 hover:text-brand-600 transition-colors line-clamp-2">{paper.title}</h5>
                        </Link>
                      </div>
                      <div className="flex items-center gap-1.5 pt-1">
                        <Link
                          href={`/pyqs/${paper.slug}`}
                          className="flex-1 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center justify-center gap-1 shadow-2xs"
                        >
                          <Zap className="w-3 h-3" />
                          <span>Solve</span>
                        </Link>
                        {hasPdf && (
                          <button
                            onClick={() => handleOpenPreview(paper)}
                            className="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold"
                            title="Preview PDF"
                          >
                            <Eye className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Most Practiced Papers */}
            <div className="pt-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black text-slate-900">Most Practiced Papers</h3>
                  <p className="text-xs text-slate-500">Popular papers with verified answer keys practiced by aspirants.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {mostPracticedPapers.map((paper) => {
                  const hasPdf = Boolean(paper.pdf_storage_path);
                  return (
                    <div key={`popular-${paper.id}`} className="p-4 rounded-xl bg-white border border-slate-200 space-y-3 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                            {(paper.download_count || 0) > 0
                              ? `${paper.download_count?.toLocaleString()} Downloads`
                              : `${paper.total_questions || 0} Questions`}
                          </span>
                          <span className="text-xs text-slate-400">{paper.year}</span>
                        </div>
                        <Link href={`/pyqs/${paper.slug}`}>
                          <h5 className="text-xs font-bold text-slate-900 hover:text-brand-600 transition-colors line-clamp-2">{paper.title}</h5>
                        </Link>
                      </div>
                      <div className="flex items-center gap-1.5 pt-1">
                        <Link
                          href={`/pyqs/${paper.slug}`}
                          className="flex-1 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center justify-center gap-1 shadow-2xs"
                        >
                          <Zap className="w-3 h-3" />
                          <span>Solve</span>
                        </Link>
                        {hasPdf && (
                          <button
                            onClick={() => handleOpenPreview(paper)}
                            className="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold"
                            title="Preview PDF"
                          >
                            <Eye className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}

        {activeTab === 'interactive' && (
          <div className="space-y-6">
            
            <div className="p-4 bg-white rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center space-x-1.5">
                  <span className="font-bold text-slate-600">Exam:</span>
                  <select
                    value={selectedFamily}
                    onChange={(e) => handleFamilyChange(e.target.value as ExamFamily)}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800"
                  >
                    <option value="all">All Target Exams</option>
                    {exams.map((exam) => (
                      <option key={exam.id} value={exam.slug}>
                        {exam.name}
                      </option>
                    ))}
                  </select>
                </div>

                {availableInteractiveSections.length > 0 && (
                  <div className="flex items-center space-x-1.5">
                    <span className="font-bold text-slate-600">Section:</span>
                    <select
                      value={interactiveSection}
                      onChange={(e) => {
                        setInteractiveSection(e.target.value);
                        setCurrentQuestionPage(1);
                      }}
                      className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 max-w-52"
                    >
                      <option value="all">All Sections</option>
                      {availableInteractiveSections.map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          {sec.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex items-center space-x-1.5">
                  <span className="font-bold text-slate-600">Difficulty:</span>
                  <select
                    value={interactiveDifficulty}
                    onChange={(e) => {
                      setInteractiveDifficulty(e.target.value);
                      setCurrentQuestionPage(1);
                    }}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800"
                  >
                    <option value="all">All Difficulties</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="text-slate-500 font-medium">
                Showing <strong>{questions.length}</strong> of <strong>{totalQuestionCount}</strong> authentic questions
              </div>
            </div>

            {loading ? (
              <div className="py-20 text-center text-slate-400 space-y-3">
                <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-bold">Loading interactive questions...</p>
              </div>
            ) : questions.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
                <HelpCircle className="w-12 h-12 text-slate-300 mx-auto" />
                <h4 className="text-sm font-bold text-slate-800">No questions found matching criteria</h4>
                <p className="text-xs text-slate-500">Try switching your exam, section, or difficulty filter.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {questions.map((q, idx) => {
                  const qNum = (currentQuestionPage - 1) * PAGE_SIZE + idx + 1;
                  const isSolutionRevealed = !!revealedSolutions[q.id];
                  const sectionName = (q as { section?: { name?: string } }).section?.name || q.subject?.name;
                  const topicName = (q as { exam_topic?: { name?: string } }).exam_topic?.name || q.topic?.name;
                  const paperMeta = (q as { pyq_paper?: { slug?: string; title?: string } }).pyq_paper;
                  const sortedOptions = [...(q.options || [])].sort((a, b) =>
                    (a.option_key || '').localeCompare(b.option_key || '')
                  );

                  return (
                    <div key={q.id} className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
                      
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="w-7 h-7 rounded-lg bg-brand-50 text-brand-700 text-xs font-black flex items-center justify-center">
                            Q{qNum}
                          </span>
                          <span className="text-xs font-bold text-slate-700">
                            {q.exam?.name || 'Target Exam'} {q.year ? `• ${q.year}` : ''} {q.shift ? `(${q.shift})` : ''}
                          </span>
                          {sectionName && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                              {sectionName}
                            </span>
                          )}
                          {topicName && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                              {topicName}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {paperMeta?.slug && (
                            <Link
                              href={`/pyqs/${paperMeta.slug}`}
                              className="text-[11px] font-bold text-brand-600 hover:underline"
                            >
                              View Full Paper →
                            </Link>
                          )}
                          <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                            q.difficulty === 'easy' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                            q.difficulty === 'hard' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                            'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}>
                            {q.difficulty || 'Medium'}
                          </span>
                        </div>
                      </div>

                      <div className="text-sm text-slate-900 font-medium leading-relaxed space-y-3">
                        <MathRenderer text={q.question_text} />
                        {q.question_image && (
                          <img
                            src={q.question_image}
                            alt={`Question ${qNum} diagram`}
                            className="max-h-64 w-auto rounded-xl border border-slate-200 object-contain bg-white"
                          />
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                        {sortedOptions.map((opt) => {
                          const isSelected = selectedAnswers[q.id] === (opt.id || opt.option_key);
                          const isCorrect = opt.option_key === q.correct_option;
                          const showCorrect = isSolutionRevealed && isCorrect;
                          const showIncorrect = isSolutionRevealed && isSelected && !isCorrect;

                          let btnStyle = 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800';
                          if (showCorrect) {
                            btnStyle = 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold';
                          } else if (showIncorrect) {
                            btnStyle = 'bg-rose-50 border-rose-300 text-rose-900 line-through';
                          }

                          return (
                            <button
                              key={opt.id || opt.option_key}
                              onClick={() => handleOptionSelect(q.id, opt.id || opt.option_key)}
                              className={`p-3 rounded-xl border text-left text-xs flex items-start space-x-2 transition-all ${btnStyle}`}
                            >
                              <span className="w-5 h-5 rounded-md bg-white/80 border border-slate-200 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                                {opt.option_key}
                              </span>
                              <span className="flex-1 space-y-1.5">
                                <MathRenderer text={opt.option_text} />
                                {opt.option_image && (
                                  <img
                                    src={opt.option_image}
                                    alt={`Option ${opt.option_key}`}
                                    className="max-h-24 w-auto rounded-lg border border-slate-200 object-contain bg-white"
                                  />
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {isSolutionRevealed && (q.explanation || q.explanation_image_path) && (
                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2 animate-in fade-in duration-150">
                          <span className="font-extrabold text-brand-700 uppercase tracking-wider block">
                            Explanation & Concept Breakdown:
                          </span>
                          {q.explanation && (
                            <div className="text-slate-700 leading-relaxed">
                              <MathRenderer text={q.explanation} />
                            </div>
                          )}
                          {q.explanation_image_path && (
                            <img
                              src={q.explanation_image_path}
                              alt={`Question ${qNum} explanation`}
                              className="max-h-56 w-auto rounded-xl border border-slate-200 object-contain bg-white"
                            />
                          )}
                        </div>
                      )}

                    </div>
                  );
                })}

                {totalQuestionCount > PAGE_SIZE && (
                  <div className="flex items-center justify-between pt-4">
                    <button
                      onClick={() => setCurrentQuestionPage(p => Math.max(p - 1, 1))}
                      disabled={currentQuestionPage <= 1}
                      className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 disabled:opacity-40"
                    >
                      ← Previous
                    </button>
                    <span className="text-xs text-slate-500">
                      Page {currentQuestionPage} of {Math.ceil(totalQuestionCount / PAGE_SIZE)}
                    </span>
                    <button
                      onClick={() => setCurrentQuestionPage(p => p + 1)}
                      disabled={currentQuestionPage * PAGE_SIZE >= totalQuestionCount}
                      className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 disabled:opacity-40"
                    >
                      Next →
                    </button>
                  </div>
                )}

              </div>
            )}

          </div>
        )}

      </main>

      <PDFViewerModal
        paper={previewPaper}
        isOpen={isViewerOpen}
        onClose={() => setIsViewerOpen(false)}
      />

    </div>
  );
}

export function PYQCatalogClient() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-20 text-center text-slate-400 text-sm">Loading Previous Year Papers Repository...</div>}>
      <PYQCatalogContent />
    </Suspense>
  );
}

export default PYQCatalogClient;
