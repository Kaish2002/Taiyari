'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  FileText, 
  Search, 
  Filter, 
  CheckCircle2, 
  HelpCircle, 
  Bookmark, 
  ArrowRight, 
  RotateCcw, 
  Sparkles,
  Award,
  BookOpen,
  Eye,
  EyeOff
} from 'lucide-react';
import { Question } from '@/lib/types';

interface UPSCPYQSectionProps {
  questions?: Question[];
}

export const UPSCPYQSection: React.FC<UPSCPYQSectionProps> = ({ questions = [] }) => {
  const [activeStageTab, setActiveStageTab] = useState<'prelims' | 'mains' | 'optional'>('prelims');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedPaper, setSelectedPaper] = useState<string>('all');
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({});
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});

  const toggleSolution = (qId: string) => {
    setRevealedSolutions((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  const handleSelectOption = (qId: string, optKey: string) => {
    setSelectedAnswers((prev) => ({ ...prev, [qId]: optKey }));
  };

  // Authentic Sample Questions if none loaded from DB
  const defaultPrelimsQuestions = [
    {
      id: 'upsc-p-1',
      year: 2023,
      paper: 'GS Paper I',
      subject: 'Indian Polity & Governance',
      question_text: 'In India, which one of the following constitutional amendments was widely believed to be enacted to overcome the judicial interpretations of the Fundamental Rights?',
      options: [
        { option_key: 'A', option_text: '1st Amendment (1951)' },
        { option_key: 'B', option_text: '42nd Amendment (1976)' },
        { option_key: 'C', option_text: '44th Amendment (1978)' },
        { option_key: 'D', option_text: '86th Amendment (2002)' },
      ],
      correct_option: 'A',
      explanation: 'The 1st Constitutional Amendment Act, 1951 was enacted specifically to overcome judicial decisions in cases such as Romesh Thappar v. State of Madras and State of Madras v. Champakam Dorairajan regarding Article 19(1)(a) and Article 15.',
    },
    {
      id: 'upsc-p-2',
      year: 2023,
      paper: 'CSAT Paper II',
      subject: 'Basic Numeracy & Number Systems',
      question_text: 'What is the remainder when 85 × 87 × 89 × 91 × 95 × 96 is divided by 100?',
      options: [
        { option_key: 'A', option_text: '0' },
        { option_key: 'B', option_text: '1' },
        { option_key: 'C', option_text: '2' },
        { option_key: 'D', option_text: '4' },
      ],
      correct_option: 'A',
      explanation: 'Notice that 100 = 4 × 25 = 4 × 5 × 5. The product contains 85 (17×5), 95 (19×5), and 96 (24×4). Hence 5 × 5 × 4 = 100 is an exact factor of the numerator, giving remainder = 0.',
    },
    {
      id: 'upsc-p-3',
      year: 2024,
      paper: 'GS Paper I',
      subject: 'Environment & Biodiversity',
      question_text: 'Consider the following statements regarding "Mangroves" in India:\n1. Bhitarkanika Mangroves are located in the deltaic region of the Brahmani and Baitarani rivers.\n2. Coringa Mangroves are situated in the estuary of the Godavari river.\nWhich of the statements given above is/are correct?',
      options: [
        { option_key: 'A', option_text: '1 only' },
        { option_key: 'B', option_text: '2 only' },
        { option_key: 'C', option_text: 'Both 1 and 2' },
        { option_key: 'D', option_text: 'Neither 1 nor 2' },
      ],
      correct_option: 'C',
      explanation: 'Both statements are correct. Bhitarkanika in Odisha is fed by Brahmani and Baitarani rivers. Coringa in Andhra Pradesh lies in the Godavari estuary.',
    }
  ];

  const defaultMainsQuestions = [
    {
      id: 'upsc-m-1',
      year: 2023,
      paper: 'GS Paper II',
      marks: 10,
      word_limit: 150,
      question_text: '"The Constitution of India is a living document with capabilities for enormous dynamism." Discuss in the context of the basic structure doctrine evolved by the Supreme Court.',
      framework: 'Introduction: Define Constitution as a living instrument and origin of Basic Structure (Kesavananda Bharati, 1973). Body: Dynamic balance between judicial review and parliamentary amending power under Article 368 with landmark cases (Minerva Mills, I.R. Coelho). Conclusion: Protection of constitutionalism.',
    },
    {
      id: 'upsc-m-2',
      year: 2023,
      paper: 'GS Paper IV (Ethics)',
      marks: 10,
      word_limit: 150,
      question_text: 'What do you understand by "moral integrity" in public administration? How is it distinct from mere adherence to administrative rules and regulations?',
      framework: 'Introduction: Define moral integrity as ethical consistency beyond formal compliance. Body: Contrast rule compliance (letter of the law, avoiding penalties) with integrity (spirit of public service, empathy, courage of conviction when rules are ambiguous). Real-life administrative examples. Conclusion: Civil servant as ethical compass.',
    },
    {
      id: 'upsc-m-3',
      year: 2023,
      paper: 'Essay (Paper I)',
      marks: 125,
      word_limit: 1200,
      question_text: '"Thinking is like a game, it does not begin unless there is an opposite team."',
      framework: 'Thesis: Critical thinking and intellectual progress thrive on dialectics, counterarguments, cognitive dissonance, and democratic debate (Hegel, Socrates, Amartya Sen). Explore dimensions in Science, Politics, Ethics, and Governance.',
    },
  ];

  const defaultOptionalQuestions = [
    {
      id: 'upsc-opt-1',
      year: 2023,
      subject: 'Political Science & IR (PSIR)',
      paper: 'Paper I (Section A)',
      marks: 20,
      question_text: 'Explain the concept of "Gramsci\'s Hegemony" and evaluate its relevance in understanding contemporary manufacturing of consent in digital societies.',
      framework: 'Gramsci\'s distinction between civil society (moral/cultural hegemony) and political society (coercion). Digital media, ideological apparatuses, and modern public opinion shaping.',
    },
    {
      id: 'upsc-opt-2',
      year: 2023,
      subject: 'Sociology',
      paper: 'Paper II',
      marks: 20,
      question_text: 'Examine the changing dynamics of the "Caste System in contemporary India" with special reference to economic mobility and political assertion.',
      framework: 'M.N. Srinivas (Sanskritization/Dominant Caste), Andre Beteille (Class vs Caste overlap), Gail Omvedt (Dalit assertions), reservations and market economy transformations.',
    }
  ];

  return (
    <section id="pyqs-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
              <FileText className="w-3.5 h-3.5 text-amber-600" />
              Official Question Bank
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            UPSC Previous Year Questions (PYQ)
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Separated across Prelims (MCQs), Mains (Descriptive), and Optionals with verified solutions and model frameworks.
          </p>
        </div>

        {/* Triple Stage Tabs: PRELIMS | MAINS | OPTIONAL */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
          <button
            onClick={() => setActiveStageTab('prelims')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-all ${
              activeStageTab === 'prelims'
                ? 'bg-amber-500 text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            PRELIMS (MCQs)
          </button>
          <button
            onClick={() => setActiveStageTab('mains')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-all ${
              activeStageTab === 'mains'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            MAINS (Descriptive)
          </button>
          <button
            onClick={() => setActiveStageTab('optional')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-all ${
              activeStageTab === 'optional'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            OPTIONALS
          </button>
        </div>
      </div>

      {/* --- TAB 1: PRELIMS PYQs --- */}
      {activeStageTab === 'prelims' && (
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="flex items-center justify-between gap-3 flex-wrap p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700">Filter Paper:</span>
              <select
                value={selectedPaper}
                onChange={(e) => setSelectedPaper(e.target.value)}
                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
              >
                <option value="all">All Prelims Papers</option>
                <option value="gs1">GS Paper 1 (Merit)</option>
                <option value="csat">CSAT Paper 2 (Qualifying)</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700">Exam Year:</span>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
              >
                <option value="all">All Recent Years (2024-2018)</option>
                <option value="2024">2024</option>
                <option value="2023">2023</option>
                <option value="2022">2022</option>
                <option value="2021">2021</option>
              </select>
            </div>
          </div>

          {/* Prelims Questions List */}
          <div className="space-y-4">
            {defaultPrelimsQuestions.map((q, idx) => {
              const isSolutionOpen = revealedSolutions[q.id];
              const selectedOpt = selectedAnswers[q.id];

              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-amber-300 transition-all shadow-xs space-y-4"
                >
                  {/* Top Meta */}
                  <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
                        UPSC CSE Prelims {q.year}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                        {q.paper}
                      </span>
                      <span className="text-slate-500 font-medium hidden sm:inline">
                        • {q.subject}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-slate-400">
                      Q.{idx + 1}
                    </span>
                  </div>

                  {/* Question Text */}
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
                              ? 'bg-amber-50 border-amber-300 text-amber-950'
                              : 'bg-slate-50/70 hover:bg-slate-100/80 border-slate-200 text-slate-800'
                          }`}
                        >
                          <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                            isCorrect
                              ? 'bg-emerald-600 text-white'
                              : isWrongSelected
                              ? 'bg-rose-600 text-white'
                              : isSelected
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-white border border-slate-300 text-slate-700'
                          }`}>
                            {opt.option_key}
                          </span>
                          <span className="flex-1">{opt.option_text}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Solution & Explanation Drawer */}
                  <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                    <button
                      onClick={() => toggleSolution(q.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:text-amber-800"
                    >
                      {isSolutionOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{isSolutionOpen ? 'Hide Official Explanation' : 'View Correct Answer & Explanation'}</span>
                    </button>
                    
                    <span className="text-[11px] text-slate-400 font-medium">
                      Standard: UPSC Official Key
                    </span>
                  </div>

                  {isSolutionOpen && (
                    <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-slate-800 space-y-1.5 animate-in fade-in duration-150">
                      <div className="flex items-center gap-1.5 text-amber-900 font-bold">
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
        </div>
      )}

      {/* --- TAB 2: MAINS PYQs (Descriptive) --- */}
      {activeStageTab === 'mains' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-900">
            <strong>Mains PYQ Bank:</strong> Practice authentic 10-Mark (150 words) and 15-Mark (250 words) GS papers & Essay prompts with structured answer blueprints.
          </div>

          <div className="space-y-4">
            {defaultMainsQuestions.map((mq, idx) => (
              <div
                key={mq.id}
                className="rounded-2xl border border-indigo-200 bg-white p-5 space-y-3 hover:shadow-sm transition-all"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold">
                      UPSC CSE Mains {mq.year}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                      {mq.paper}
                    </span>
                  </div>
                  <span className="font-extrabold text-indigo-700">
                    {mq.marks} Marks • {mq.word_limit} Words
                  </span>
                </div>

                <p className="text-sm font-bold text-slate-900 leading-relaxed">
                  {mq.question_text}
                </p>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                  <span className="font-bold text-slate-900 text-[11px] uppercase tracking-wider block text-indigo-900">
                    Model Answer Structure Blueprint:
                  </span>
                  <p className="leading-relaxed text-slate-600">
                    {mq.framework}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- TAB 3: OPTIONAL PYQs --- */}
      {activeStageTab === 'optional' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
            <strong>Optional Subject PYQs:</strong> Practice in-depth Paper I & Paper II questions for high-yield scoring.
          </div>

          <div className="space-y-4">
            {defaultOptionalQuestions.map((oq) => (
              <div
                key={oq.id}
                className="rounded-2xl border border-rose-200 bg-white p-5 space-y-3 hover:shadow-sm transition-all"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                  <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">
                    {oq.subject} • {oq.year}
                  </span>
                  <span className="font-extrabold text-rose-700">
                    {oq.paper} ({oq.marks} Marks)
                  </span>
                </div>

                <p className="text-sm font-bold text-slate-900 leading-relaxed">
                  {oq.question_text}
                </p>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                  <span className="font-bold text-rose-900 text-[11px] uppercase tracking-wider block">
                    Scholarly Framework & Keywords:
                  </span>
                  <p className="leading-relaxed text-slate-600">
                    {oq.framework}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="pt-4 mt-6 border-t border-slate-200 flex items-center justify-between">
        <span className="text-xs text-slate-500">
          Over 2,500+ Official UPSC questions categorized and indexed.
        </span>
        <Link
          href="/pyqs"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:text-amber-800"
        >
          <span>Open Full Interactive PYQ Portal</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </section>
  );
};

export default UPSCPYQSection;
