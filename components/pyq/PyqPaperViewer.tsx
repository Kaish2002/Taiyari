'use client';

import React, { useState } from 'react';
import { Printer, Download, Eye, EyeOff, Layers, Filter, CheckCircle2, FileText, Share2, Sparkles } from 'lucide-react';
import { PyqPrintLayout } from './PyqPrintLayout';
import { ExtractedQuestionData } from '@/lib/pyq/types';

interface PyqPaperViewerProps {
  examName: string;
  year: number;
  tier?: string;
  date?: string;
  shift?: string;
  questions: ExtractedQuestionData[];
  paperId?: string;
  hasPdf?: boolean;
  downloadCount?: number;
}

export const PyqPaperViewer: React.FC<PyqPaperViewerProps> = ({
  examName,
  year,
  tier = 'Tier 1',
  date,
  shift = 'Shift 1',
  questions,
  paperId,
  hasPdf = false,
  downloadCount = 0,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [showAllSolutions, setShowAllSolutions] = useState<boolean>(true);
  const [paperLanguage, setPaperLanguage] = useState<'en' | 'hi'>('en');

  // Extract unique subjects
  const subjects = Array.from(new Set(questions.map((q) => q.subject || 'General Knowledge').filter(Boolean)));

  const filteredQuestions = questions.filter((q) => {
    if (selectedSubject !== 'all' && (q.subject || 'General Knowledge') !== selectedSubject) {
      return false;
    }
    return true;
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-100/80 py-8 px-4 sm:px-6 lg:px-8 text-slate-900">
      
      {/* 1. Control Toolbar (Floating Top Navigation) */}
      <div className="max-w-[210mm] mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-4 mb-6 sticky top-20 z-30 flex flex-wrap items-center justify-between gap-4 no-print">
        
        {/* Subject Filter Tabs */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 sm:pb-0 text-xs font-bold">
          <button
            type="button"
            onClick={() => setSelectedSubject('all')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              selectedSubject === 'all'
                ? 'bg-brand-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Sections ({questions.length})
          </button>
          {subjects.map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSelectedSubject(sub)}
              className={`px-3.5 py-2 rounded-xl whitespace-nowrap transition-all ${
                selectedSubject === sub
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>

        {/* Display, Language & Print Actions */}
        <div className="flex items-center space-x-2 shrink-0 text-xs font-bold">
          {/* CBT Language Switcher */}
          <div className="bg-slate-100 p-1 rounded-xl flex items-center border border-slate-200">
            <button
              type="button"
              onClick={() => setPaperLanguage('en')}
              className={`px-2.5 py-1.5 rounded-lg transition-all ${
                paperLanguage === 'en'
                  ? 'bg-white shadow-xs text-slate-900 font-extrabold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setPaperLanguage('hi')}
              className={`px-2.5 py-1.5 rounded-lg transition-all ${
                paperLanguage === 'hi'
                  ? 'bg-white shadow-xs text-teal-700 font-extrabold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              HI (हिंदी)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAllSolutions(!showAllSolutions)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 flex items-center space-x-1.5 transition-all"
          >
            {showAllSolutions ? <EyeOff className="w-4 h-4 text-amber-600" /> : <Eye className="w-4 h-4 text-brand-600" />}
            <span className="hidden sm:inline">{showAllSolutions ? 'Hide Solutions' : 'Show Solutions'}</span>
          </button>

          {hasPdf && paperId && (
            <a
              href={`/api/pyq/download/${paperId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white flex items-center space-x-2 shadow-md shadow-brand-500/20 transition-all font-bold text-xs"
            >
              <Download className="w-4 h-4" />
              <span>Download PDF</span>
            </a>
          )}

          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white flex items-center space-x-2 shadow-md shadow-slate-900/10 transition-all"
          >
            <Printer className="w-4 h-4 text-brand-400" />
            <span>Print</span>
          </button>
        </div>

      </div>

      {/* 2. Paper Document View (Desktop A4 appearance + Mobile layout) */}
      <div className="max-w-[210mm] mx-auto bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-12 shadow-xl print:shadow-none print:p-0 print:border-none print:max-w-none">
        <PyqPrintLayout
          examName={examName}
          year={year}
          tier={tier}
          date={date}
          shift={shift}
          questions={filteredQuestions}
          language={paperLanguage}
        />
      </div>

    </div>
  );
};
