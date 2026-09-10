'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { 
  FileText, 
  Search, 
  ArrowRight, 
  Download, 
  Eye, 
  ChevronRight, 
  RotateCcw, 
  HelpCircle, 
  X, 
  Stethoscope, 
  Landmark, 
  Building2, 
  GraduationCap, 
  CheckCircle2, 
  Zap 
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { Exam, Subject, Question, PYQPaper } from '@/lib/types';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { PDFViewerModal } from '@/components/ui/PDFViewerModal';

const PAGE_SIZE = 12;

type ActiveTab = 'pdf' | 'interactive';
type ExamFamily = 'all' | 'neet' | 'upsc' | 'ssc' | 'cuet';

function PYQCatalogContent() {
  const searchParams = useSearchParams();
  const examParam = (searchParams.get('exam') as ExamFamily) || 'all';

  const [activeTab, setActiveTab] = useState<ActiveTab>('pdf');
  const [selectedFamily, setSelectedFamily] = useState<ExamFamily>(
    ['neet', 'upsc', 'ssc', 'cuet'].includes(examParam) ? examParam : 'all'
  );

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
  const [interactiveSubject, setInteractiveSubject] = useState<string>('all');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({});

  const [pyqPapers, setPyqPapers] = useState<PYQPaper[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const loadCatalogData = async () => {
      setLoading(true);
      try {
        const [eRes, sRes, pRes] = await Promise.all([
          supabase.from('exams').select('*').eq('active', true),
          supabase.from('subjects').select('*').order('name', { ascending: true }),
          supabase
            .from('pyq_papers')
            .select(`
              id,
              exam_id,
              sub_exam,
              title,
              slug,
              year,
              shift,
              tier,
              paper_type,
              subject,
              language,
              pdf_storage_path,
              pdf_url,
              answer_key_url,
              storage_bucket,
              file_size_bytes,
              has_answer_key,
              is_verified,
              question_count,
              total_questions,
              duration_minutes,
              exam_date,
              download_count,
              source,
              created_at,
              exam:exams(*)
            `)
            .order('year', { ascending: false })
            .order('download_count', { ascending: false }),
        ]);

        if (eRes.data) setExams(eRes.data);
        if (sRes.data) setSubjects(sRes.data);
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
    if (examParam && ['neet', 'upsc', 'ssc', 'cuet'].includes(examParam)) {
      setSelectedFamily(examParam);
    }
  }, [examParam]);

  const handleFamilyChange = (family: ExamFamily) => {
    setSelectedFamily(family);
    setSelectedYear('all');
    setSelectedPaperType('all');
    setSelectedSubject('all');
    setSelectedShift('all');
    setSelectedSSCSubExam('all');
    setSelectedUPSCStage('all');
  };

  const filteredPapers = useMemo(() => {
    return pyqPapers.filter((paper) => {
      const examSlug = paper.exam?.slug?.toLowerCase() || '';
      const subExam = paper.sub_exam?.toLowerCase() || '';

      const isNEET = examSlug.includes('neet') || subExam.includes('neet');
      const isUPSC = examSlug.includes('upsc') || subExam.includes('prelims') || subExam.includes('mains');
      const isSSC = examSlug.includes('ssc') || ['cgl', 'chsl', 'mts', 'je'].includes(subExam);
      const isCUET = examSlug.includes('cuet') || subExam.includes('cuet');

      if (!isNEET && !isUPSC && !isSSC && !isCUET) return false;

      if (selectedFamily === 'neet' && !isNEET) return false;
      if (selectedFamily === 'upsc' && !isUPSC) return false;
      if (selectedFamily === 'ssc' && !isSSC) return false;
      if (selectedFamily === 'cuet' && !isCUET) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = paper.title.toLowerCase().includes(q);
        const matchSubject = paper.subject?.toLowerCase().includes(q);
        const matchYear = paper.year.toString().includes(q);
        const matchExam = paper.exam?.name?.toLowerCase().includes(q);
        if (!matchTitle && !matchSubject && !matchYear && !matchExam) return false;
      }

      if (selectedYear !== 'all' && paper.year.toString() !== selectedYear) {
        return false;
      }

      if (selectedFamily === 'neet') {
        if (selectedPaperType !== 'all' && paper.paper_type !== selectedPaperType) return false;
        if (selectedSubject !== 'all' && paper.subject !== selectedSubject) return false;
      }

      if (selectedFamily === 'upsc') {
        if (selectedUPSCStage === 'prelims' && paper.sub_exam !== 'prelims') return false;
        if (selectedUPSCStage === 'mains' && paper.sub_exam !== 'mains') return false;
        if (selectedSubject !== 'all' && paper.subject !== selectedSubject) return false;
      }

      if (selectedFamily === 'ssc') {
        if (selectedSSCSubExam !== 'all' && paper.sub_exam !== selectedSSCSubExam) return false;
        if (selectedShift !== 'all' && paper.shift !== selectedShift) return false;
      }

      if (selectedFamily === 'cuet') {
        if (selectedPaperType !== 'all' && paper.paper_type !== selectedPaperType) return false;
        if (selectedSubject !== 'all' && paper.subject !== selectedSubject) return false;
        if (selectedShift !== 'all' && paper.shift !== selectedShift) return false;
      }

      return true;
    });
  }, [
    pyqPapers, 
    selectedFamily, 
    searchQuery, 
    selectedYear, 
    selectedPaperType, 
    selectedSubject, 
    selectedShift, 
    selectedSSCSubExam, 
    selectedUPSCStage
  ]);

  const recentlyAddedPapers = useMemo(() => {
    return [...pyqPapers]
      .filter((p) => {
        const slug = p.exam?.slug?.toLowerCase() || '';
        const sub = p.sub_exam?.toLowerCase() || '';
        return slug.includes('neet') || slug.includes('upsc') || slug.includes('ssc') || slug.includes('cuet') || ['cgl', 'chsl', 'mts', 'je', 'prelims', 'mains', 'cuet_ug'].includes(sub);
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 4);
  }, [pyqPapers]);

  const mostPracticedPapers = useMemo(() => {
    return [...pyqPapers]
      .filter((p) => {
        const slug = p.exam?.slug?.toLowerCase() || '';
        const sub = p.sub_exam?.toLowerCase() || '';
        return slug.includes('neet') || slug.includes('upsc') || slug.includes('ssc') || slug.includes('cuet') || ['cgl', 'chsl', 'mts', 'je', 'prelims', 'mains', 'cuet_ug'].includes(sub);
      })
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
            options:question_options(id, option_key, option_text, option_text_hi, option_image)
          `, { count: 'exact' })
          .eq('is_pyq', true);

        if (selectedFamily !== 'all') {
          const matchedExam = exams.find((e) => e.slug.includes(selectedFamily));
          if (matchedExam) query = query.eq('exam_id', matchedExam.id);
        }

        if (interactiveSubject !== 'all') {
          const matchedSub = subjects.find((s) => s.slug === interactiveSubject);
          if (matchedSub) query = query.eq('subject_id', matchedSub.id);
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
  }, [activeTab, selectedFamily, interactiveSubject, interactiveDifficulty, currentQuestionPage, exams, subjects]);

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
                Access year-wise, subject-wise and paper-wise PYQs for NEET, UPSC, SSC and CUET.
              </p>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="flex items-center p-1 rounded-2xl bg-slate-100 border border-slate-200/80 shrink-0">
              <button
                onClick={() => setActiveTab('pdf')}
                className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center space-x-2 transition-all ${
                  activeTab === 'pdf'
                    ? 'bg-white text-brand-700 shadow-sm ring-1 ring-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>PDF Library</span>
                <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-brand-50 text-brand-600 font-extrabold border border-brand-200/60">
                  {pyqPapers.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('interactive')}
                className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center space-x-2 transition-all ${
                  activeTab === 'interactive'
                    ? 'bg-white text-brand-700 shadow-sm ring-1 ring-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
                <span>Interactive PYQ Practice</span>
              </button>
            </div>
          </div>

          {/* 2. FOUR LARGE EXAM CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            
            {/* NEET UG */}
            <button
              onClick={() => handleFamilyChange(selectedFamily === 'neet' ? 'all' : 'neet')}
              className={`p-5 rounded-2xl border text-left transition-all group flex flex-col justify-between ${
                selectedFamily === 'neet'
                  ? 'bg-emerald-50/70 border-emerald-300 ring-2 ring-emerald-500/20 shadow-md'
                  : 'bg-white border-slate-200/90 hover:border-emerald-200 hover:shadow-md'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20 group-hover:scale-105 transition-transform">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-100/80 text-emerald-800 border border-emerald-200">
                    Medical
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 group-hover:text-emerald-700 transition-colors">
                    NEET UG
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Complete papers & Physics, Chem, Biology subject-wise PDFs
                  </p>
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-700">
                <span>{pyqPapers.filter(p => p.exam?.slug?.includes('neet') || p.sub_exam?.includes('neet')).length} Official Papers</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>

            {/* UPSC CSE */}
            <button
              onClick={() => handleFamilyChange(selectedFamily === 'upsc' ? 'all' : 'upsc')}
              className={`p-5 rounded-2xl border text-left transition-all group flex flex-col justify-between ${
                selectedFamily === 'upsc'
                  ? 'bg-amber-50/70 border-amber-300 ring-2 ring-amber-500/20 shadow-md'
                  : 'bg-white border-slate-200/90 hover:border-amber-200 hover:shadow-md'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-md shadow-amber-600/20 group-hover:scale-105 transition-transform">
                    <Landmark className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-100/80 text-amber-800 border border-amber-200">
                    Civil Services
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 group-hover:text-amber-700 transition-colors">
                    UPSC CSE
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Prelims GS 1, CSAT & Mains GS 1–4, Essay descriptive papers
                  </p>
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-amber-700">
                <span>{pyqPapers.filter(p => p.exam?.slug?.includes('upsc') || p.sub_exam?.includes('prelims') || p.sub_exam?.includes('mains')).length} Official Papers</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>

            {/* SSC Exams */}
            <button
              onClick={() => handleFamilyChange(selectedFamily === 'ssc' ? 'all' : 'ssc')}
              className={`p-5 rounded-2xl border text-left transition-all group flex flex-col justify-between ${
                selectedFamily === 'ssc'
                  ? 'bg-indigo-50/70 border-indigo-300 ring-2 ring-indigo-500/20 shadow-md'
                  : 'bg-white border-slate-200/90 hover:border-indigo-200 hover:shadow-md'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20 group-hover:scale-105 transition-transform">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-indigo-100/80 text-indigo-800 border border-indigo-200">
                    Staff Selection
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 group-hover:text-indigo-700 transition-colors">
                    SSC Exams
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    SSC CGL, CHSL, MTS, JE official shifts & answer keys
                  </p>
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-indigo-700">
                <span>{pyqPapers.filter(p => p.exam?.slug?.includes('ssc') || ['cgl', 'chsl', 'mts', 'je'].includes(p.sub_exam || '')).length} Official Papers</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>

            {/* CUET UG */}
            <button
              onClick={() => handleFamilyChange(selectedFamily === 'cuet' ? 'all' : 'cuet')}
              className={`p-5 rounded-2xl border text-left transition-all group flex flex-col justify-between ${
                selectedFamily === 'cuet'
                  ? 'bg-sky-50/70 border-sky-300 ring-2 ring-sky-500/20 shadow-md'
                  : 'bg-white border-slate-200/90 hover:border-sky-200 hover:shadow-md'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-md shadow-sky-600/20 group-hover:scale-105 transition-transform">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-sky-100/80 text-sky-800 border border-sky-200">
                    Universities
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 group-hover:text-sky-700 transition-colors">
                    CUET UG
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Maths, Domain Subjects, Languages & General Test PDFs
                  </p>
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-sky-700">
                <span>{pyqPapers.filter(p => p.exam?.slug?.includes('cuet') || p.sub_exam?.includes('cuet')).length} Official Papers</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>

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
                    <option value="all">All 4 Target Exams</option>
                    <option value="neet">NEET UG</option>
                    <option value="upsc">UPSC CSE</option>
                    <option value="ssc">SSC Exams</option>
                    <option value="cuet">CUET UG</option>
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
                    <option value="2025">2025</option>
                    <option value="2024">2024</option>
                    <option value="2023">2023</option>
                    <option value="2022">2022</option>
                  </select>
                </div>

                {selectedFamily === 'upsc' && (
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

                {selectedFamily === 'ssc' && (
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

                {selectedFamily === 'neet' && (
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

                {(selectedFamily === 'ssc' || selectedFamily === 'cuet') && (
                  <div className="flex items-center space-x-1.5">
                    <span className="text-xs font-bold text-slate-600">Shift:</span>
                    <select
                      value={selectedShift}
                      onChange={(e) => setSelectedShift(e.target.value)}
                      className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-brand-500"
                    >
                      <option value="all">All Shifts</option>
                      <option value="Shift 1">Shift 1</option>
                      <option value="Shift 2">Shift 2</option>
                      <option value="Shift 3">Shift 3</option>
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
                  const subExam = paper.sub_exam?.toLowerCase() || '';
                  
                  let badgeTheme = 'bg-slate-100 text-slate-700 border-slate-200';
                  let familyLabel = 'Official PYQ';
                  if (examSlug.includes('neet') || subExam.includes('neet')) {
                    badgeTheme = 'bg-emerald-50 text-emerald-800 border-emerald-200';
                    familyLabel = 'NEET UG';
                  } else if (examSlug.includes('upsc') || subExam.includes('prelims') || subExam.includes('mains')) {
                    badgeTheme = 'bg-amber-50 text-amber-800 border-amber-200';
                    familyLabel = paper.sub_exam === 'mains' ? 'UPSC Mains' : 'UPSC Prelims';
                  } else if (examSlug.includes('ssc') || ['cgl', 'chsl', 'mts', 'je'].includes(subExam)) {
                    badgeTheme = 'bg-indigo-50 text-indigo-800 border-indigo-200';
                    familyLabel = `SSC ${subExam.toUpperCase()}`;
                  } else if (examSlug.includes('cuet') || subExam.includes('cuet')) {
                    badgeTheme = 'bg-sky-50 text-sky-800 border-sky-200';
                    familyLabel = 'CUET UG';
                  }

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
                            {paper.subject || 'All Subjects'} • {paper.shift || 'Official Shift'}
                          </p>
                        </div>

                        <div className="space-y-1.5 pt-1 text-xs">
                          {paper.is_verified && (
                            <div className="flex items-center space-x-1.5 text-emerald-700 font-semibold text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span>Verified Official Paper</span>
                            </div>
                          )}
                          {paper.has_answer_key && (
                            <div className="flex items-center space-x-1.5 text-indigo-700 font-semibold text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              <span>Official Answer Key Available</span>
                            </div>
                          )}
                          <div className="text-[11px] text-slate-400">
                            {paper.question_count || paper.total_questions ? `${paper.question_count || paper.total_questions} Questions` : 'Official Length'} • {paper.file_size_bytes ? `${(paper.file_size_bytes / (1024 * 1024)).toFixed(1)} MB` : 'PDF Attached'}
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
                {recentlyAddedPapers.map((paper) => (
                  <div key={`recent-${paper.id}`} className="p-4 rounded-xl bg-white border border-slate-200 space-y-3 flex flex-col justify-between">
                    <div className="space-y-2">
                      <span className="text-[10px] font-bold uppercase text-brand-600 bg-brand-50 px-2 py-0.5 rounded">
                        {paper.year} • {paper.sub_exam?.toUpperCase() || 'OFFICIAL'}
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
                      <button
                        onClick={() => handleOpenPreview(paper)}
                        className="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold"
                        title="Preview PDF"
                      >
                        <Eye className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Most Practiced Papers */}
            <div className="pt-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black text-slate-900">Most Practiced Papers</h3>
                  <p className="text-xs text-slate-500">Popular papers with verified answer keys most downloaded by aspirants.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {mostPracticedPapers.map((paper) => (
                  <div key={`popular-${paper.id}`} className="p-4 rounded-xl bg-white border border-slate-200 space-y-3 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                          {paper.download_count?.toLocaleString()} Downloads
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
                      <button
                        onClick={() => handleOpenPreview(paper)}
                        className="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold"
                        title="Preview PDF"
                      >
                        <Eye className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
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
                    <option value="all">All 4 Target Exams</option>
                    <option value="neet">NEET UG</option>
                    <option value="upsc">UPSC CSE</option>
                    <option value="ssc">SSC Exams</option>
                    <option value="cuet">CUET UG</option>
                  </select>
                </div>

                <div className="flex items-center space-x-1.5">
                  <span className="font-bold text-slate-600">Difficulty:</span>
                  <select
                    value={interactiveDifficulty}
                    onChange={(e) => setInteractiveDifficulty(e.target.value)}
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
                <p className="text-xs text-slate-500">Try switching your exam or difficulty filter.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {questions.map((q, idx) => {
                  const qNum = (currentQuestionPage - 1) * PAGE_SIZE + idx + 1;
                  const isSolutionRevealed = !!revealedSolutions[q.id];

                  return (
                    <div key={q.id} className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <span className="w-7 h-7 rounded-lg bg-brand-50 text-brand-700 text-xs font-black flex items-center justify-center">
                            Q{qNum}
                          </span>
                          <span className="text-xs font-bold text-slate-600">
                            {q.exam?.name || 'Target Exam'} • {(q as any).section?.name || q.subject?.name ? `${(q as any).section?.name || q.subject?.name} • ` : ''}{q.year || '2024'} {q.shift ? `(${q.shift})` : ''}
                          </span>
                        </div>
                        <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                          q.difficulty === 'easy' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          q.difficulty === 'hard' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                          'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}>
                          {q.difficulty || 'Medium'}
                        </span>
                      </div>

                      <div className="text-sm text-slate-900 font-medium leading-relaxed">
                        <MathRenderer text={q.question_text} />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                        {q.options?.map((opt) => {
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
                              className={`p-3 rounded-xl border text-left text-xs flex items-center space-x-2 transition-all ${btnStyle}`}
                            >
                              <span className="w-5 h-5 rounded-md bg-white/80 border border-slate-200 flex items-center justify-center font-bold text-[10px] shrink-0">
                                {opt.option_key}
                              </span>
                              <span className="flex-1"><MathRenderer text={opt.option_text} /></span>
                            </button>
                          );
                        })}
                      </div>

                      {isSolutionRevealed && q.explanation && (
                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5 animate-in fade-in duration-150">
                          <span className="font-extrabold text-brand-700 uppercase tracking-wider block">
                            Explanation & Concept Breakdown:
                          </span>
                          <div className="text-slate-700 leading-relaxed">
                            <MathRenderer text={q.explanation} />
                          </div>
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
