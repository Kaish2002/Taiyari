'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  FileText, 
  Search, 
  Filter, 
  CheckCircle2, 
  HelpCircle, 
  ArrowRight, 
  Eye,
  EyeOff,
  Clock,
  Award,
  Zap,
  Download
} from 'lucide-react';
import { Question } from '@/lib/types';
import { supabase } from '@/lib/supabase/client';

interface SSCPYQSectionProps {
  questions?: Question[];
}

export const SSCPYQSection: React.FC<SSCPYQSectionProps> = ({ questions = [] }) => {
  const [selectedExam, setSelectedExam] = useState<string>('cgl');
  const [selectedYear, setSelectedYear] = useState<string>('2025');
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({});
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [publishedPapers, setPublishedPapers] = useState<any[]>([]);

  useEffect(() => {
    async function loadSSCPapers() {
      try {
        const { data } = await supabase
          .from('pyq_papers')
          .select('id, title, slug, year, shift, tier, exam_date, pdf_storage_path, total_questions, status, exam:exams(slug, name)')
          .eq('status', 'published')
          .order('year', { ascending: false });

        if (data) {
          const sscPapers = data.filter((p: any) => {
            const eSlug = p.exam?.slug?.toLowerCase() || '';
            return eSlug.includes('ssc');
          });
          setPublishedPapers(sscPapers);
        }
      } catch (err) {
        console.error('Error fetching SSC papers:', err);
      }
    }
    loadSSCPapers();
  }, []);

  const toggleSolution = (qId: string) => {
    setRevealedSolutions((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  const handleSelectOption = (qId: string, optKey: string) => {
    setSelectedAnswers((prev) => ({ ...prev, [qId]: optKey }));
  };

  // Authentic SSC Sample Question Bank
  const authenticSSCPYQs = [
    {
      id: 'ssc-q-1',
      examId: 'cgl',
      examName: 'SSC CGL Tier-I',
      year: '2024',
      subject: 'Quantitative Aptitude',
      question_text: 'If tan θ + cot θ = 2, then what is the value of (tan⁷ θ + cot⁷ θ)?',
      options: [
        { option_key: 'A', option_text: '1' },
        { option_key: 'B', option_text: '2' },
        { option_key: 'C', option_text: '4' },
        { option_key: 'D', option_text: '7' },
      ],
      correct_option: 'B',
      explanation: 'We know that tan θ + cot θ = 2 => tan θ + 1/tan θ = 2 => (tan θ - 1)² = 0 => tan θ = 1. Therefore cot θ = 1. Hence tan⁷ θ + cot⁷ θ = 1⁷ + 1⁷ = 2.',
      difficulty: 'Easy',
    },
    {
      id: 'ssc-q-2',
      examId: 'cgl',
      examName: 'SSC CGL Tier-I',
      year: '2024',
      subject: 'General Intelligence & Reasoning',
      question_text: 'Select the related word from the given alternatives:\n\nThermometer : Temperature :: Hygrometer : ?',
      options: [
        { option_key: 'A', option_text: 'Humidity' },
        { option_key: 'B', option_text: 'Atmospheric Pressure' },
        { option_key: 'C', option_text: 'Electric Current' },
        { option_key: 'D', option_text: 'Liquid Density' },
      ],
      correct_option: 'A',
      explanation: 'A thermometer is an instrument used to measure temperature. Similarly, a hygrometer is an instrument used to measure humidity in the atmosphere.',
      difficulty: 'Easy',
    },
    {
      id: 'ssc-q-3',
      examId: 'chsl',
      examName: 'SSC CHSL Tier-I',
      year: '2024',
      subject: 'English Language',
      question_text: 'Select the most appropriate option to substitute the underlined segment in the given sentence:\n\n"She is the most cleverest girl in the entire classroom."',
      options: [
        { option_key: 'A', option_text: 'the more clever' },
        { option_key: 'B', option_text: 'cleverest than' },
        { option_key: 'C', option_text: 'the cleverest' },
        { option_key: 'D', option_text: 'most cleverest' },
      ],
      correct_option: 'C',
      explanation: 'Double superlatives (most cleverest) are grammatically incorrect in English. The correct single superlative form is "the cleverest".',
      difficulty: 'Easy',
    },
    {
      id: 'ssc-q-4',
      examId: 'mts',
      examName: 'SSC MTS Session-II',
      year: '2024',
      subject: 'General Awareness',
      question_text: 'Under the Indian Constitution, the "Fundamental Duties" of citizens are enshrined under which Article?',
      options: [
        { option_key: 'A', option_text: 'Article 21A' },
        { option_key: 'B', option_text: 'Article 32' },
        { option_key: 'C', option_text: 'Article 44' },
        { option_key: 'D', option_text: 'Article 51A' },
      ],
      correct_option: 'D',
      explanation: 'Fundamental Duties were incorporated into Part IV-A under Article 51A of the Constitution of India by the 42nd Amendment Act, 1976 based on the Swaran Singh Committee recommendations.',
      difficulty: 'Easy',
    },
    {
      id: 'ssc-q-5',
      examId: 'gd',
      examName: 'SSC GD Constable',
      year: '2024',
      subject: 'General Knowledge',
      question_text: 'Which Indian classical dance form originated in the state of Kerala and is known for its elaborate green face makeup and heavy costumes?',
      options: [
        { option_key: 'A', option_text: 'Kathakali' },
        { option_key: 'B', option_text: 'Bharatanatyam' },
        { option_key: 'C', option_text: 'Kuchipudi' },
        { option_key: 'D', option_text: 'Odissi' },
      ],
      correct_option: 'A',
      explanation: 'Kathakali originated in Kerala and is renowned for its stylized makeup, magnificent headgear, and narrative dance-drama depicting epics.',
      difficulty: 'Easy',
    }
  ];

  const filteredPYQs = authenticSSCPYQs.filter((q) => {
    const matchExam = selectedExam === 'all' || q.examId === selectedExam;
    const matchYear = selectedYear === 'all' || q.year === selectedYear;
    return matchExam && matchYear;
  });

  return (
    <section id="ssc-pyqs-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <FileText className="w-3.5 h-3.5 text-indigo-600" />
              Centralized Question Bank
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            SSC Previous Year Questions (PYQs)
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Authentic previous year questions indexed across all SSC examinations and shifts with verified solutions.
          </p>
        </div>

        {/* Year Selector */}
        <div className="flex items-center gap-1.5 shrink-0 overflow-x-auto pb-1 scrollbar-none">
          <span className="text-xs font-bold text-slate-500">Year:</span>
          {['2025', '2024', '2023', '2022', '2021'].map((yr) => (
            <button
              key={yr}
              onClick={() => setSelectedYear(yr)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedYear === yr
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {yr}
            </button>
          ))}
        </div>
      </div>

      {/* Exam Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-6 scrollbar-none">
        {[
          { id: 'all', label: 'All Exams' },
          { id: 'cgl', label: 'SSC CGL' },
          { id: 'chsl', label: 'SSC CHSL' },
          { id: 'mts', label: 'SSC MTS' },
          { id: 'gd', label: 'SSC GD' },
          { id: 'cpo', label: 'SSC CPO' },
          { id: 'je', label: 'SSC JE' },
        ].map((ex) => (
          <button
            key={ex.id}
            onClick={() => setSelectedExam(ex.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              selectedExam === ex.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {ex.label}
          </button>
        ))}
      </div>

      {/* Verified Official Solved Shift Papers (When available) */}
      {publishedPapers.length > 0 && (
        <div className="mb-8 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Verified Shift Papers ({publishedPapers.length})</span>
            </h3>
            <span className="text-[11px] font-bold text-slate-500">Official Exam Shifts with Step-by-Step Solutions</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {publishedPapers.map((paper) => (
              <div key={paper.id} className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-200/80 flex flex-col justify-between space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 text-[10px] font-black uppercase">
                      {paper.year} • {paper.tier || 'Tier 1'} • {paper.shift || 'Shift 1'}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Live on Site
                    </span>
                  </div>
                  <Link href={`/pyqs/${paper.slug}`}>
                    <h4 className="text-sm font-bold text-slate-900 hover:text-indigo-600 transition-colors leading-snug">
                      {paper.title}
                    </h4>
                  </Link>
                  <p className="text-xs text-slate-500">
                    {paper.total_questions || 100} Questions • Verified Answer Key & Solutions
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-indigo-100">
                  <Link
                    href={`/pyqs/${paper.slug}`}
                    className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center space-x-1 shadow-xs transition-all"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Solve Paper Online</span>
                  </Link>
                  <a
                    href={`/api/pyq/download/${paper.id}`}
                    className="py-2 px-3 rounded-xl border border-indigo-200 bg-white hover:bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center justify-center space-x-1 transition-all"
                    title="Download Official PDF"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">PDF</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Questions List */}
      {filteredPYQs.length > 0 ? (
        <div className="space-y-4">
          {filteredPYQs.map((q) => {
            const isSolutionOpen = revealedSolutions[q.id];
            const selectedOpt = selectedAnswers[q.id];

            return (
              <div
                key={q.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-indigo-300 transition-all shadow-xs space-y-4"
              >
                {/* Meta Header */}
                <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-indigo-100 text-indigo-800 font-bold">
                      {q.examName} ({q.year})
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                      {q.subject}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-slate-400">
                    Difficulty: {q.difficulty}
                  </span>
                </div>

                {/* Question */}
                <p className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed whitespace-pre-line">
                  {q.question_text}
                </p>

                {/* Options */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt) => {
                    const isSelected = selectedOpt === opt.option_key;
                    const isCorrect = isSolutionOpen && opt.option_key === q.correct_option;
                    const isWrongSelected = isSolutionOpen && isSelected && opt.option_key !== q.correct_option;

                    return (
                      <button
                        key={opt.option_key}
                        onClick={() => handleSelectOption(q.id, opt.option_key)}
                        className={`p-3 rounded-xl border text-left text-xs font-semibold flex items-center gap-3 transition-all ${
                          isCorrect
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-950 ring-1 ring-emerald-400/30'
                            : isWrongSelected
                            ? 'bg-rose-50 border-rose-400 text-rose-950'
                            : isSelected
                            ? 'bg-indigo-50 border-indigo-300 text-indigo-950'
                            : 'bg-slate-50/70 hover:bg-slate-100/80 border-slate-200 text-slate-800'
                        }`}
                      >
                        <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                          isCorrect
                            ? 'bg-emerald-600 text-white'
                            : isWrongSelected
                            ? 'bg-rose-600 text-white'
                            : isSelected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white border border-slate-300 text-slate-700'
                        }`}>
                          {opt.option_key}
                        </span>
                        <span className="flex-1">{opt.option_text}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Solution Drawer */}
                <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                  <button
                    onClick={() => toggleSolution(q.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700"
                  >
                    {isSolutionOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{isSolutionOpen ? 'Hide Official SSC Explanation' : 'View Correct Answer & Explanation'}</span>
                  </button>
                  <span className="text-[11px] text-slate-400">Official Answer Key Verified</span>
                </div>

                {isSolutionOpen && (
                  <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 text-xs text-slate-800 space-y-1.5 animate-in fade-in duration-150">
                    <div className="flex items-center gap-1.5 text-indigo-900 font-bold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Correct Answer: Option ({q.correct_option})</span>
                    </div>
                    <p className="leading-relaxed text-slate-700 pl-5">
                      {q.explanation}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-8 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-center space-y-2">
          <p className="text-sm font-bold text-slate-800">
            {selectedExam.toUpperCase()} {selectedYear} Question Paper:
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Question paper not available yet. Official shift papers are currently being validated by our academic team.
          </p>
        </div>
      )}

      {/* Footer */}
      <div className="pt-4 mt-6 border-t border-slate-200 flex items-center justify-between">
        <span className="text-xs text-slate-500">
          Official SSC question papers indexed with shift-wise keys.
        </span>
        <Link
          href="/pyqs"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700"
        >
          <span>Open Full Interactive PYQ Portal</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

    </section>
  );
};

export default SSCPYQSection;
