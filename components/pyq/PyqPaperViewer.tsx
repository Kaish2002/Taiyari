'use client';

import React, { useState } from 'react';
import { Printer, Download, Eye, EyeOff } from 'lucide-react';
import { PyqPrintLayout } from './PyqPrintLayout';
import { ExtractedQuestionData } from '@/lib/pyq/types';
import { PAPER_PDFS, matchingPdf, type PaperPdfKind } from '@/lib/pyq/paperPdfs';

interface PyqPaperViewerProps {
  examName: string;
  year: number;
  tier?: string;
  date?: string;
  shift?: string;
  questions: ExtractedQuestionData[];
  /** Of the whole paper. Null when they are not known. */
  totalMarks: number | null;
  durationMinutes: number | null;
  paperId: string;
  /** The PDFs a student may download. */
  pdfs: PaperPdfKind[];
}

export const PyqPaperViewer: React.FC<PyqPaperViewerProps> = ({
  examName,
  year,
  tier,
  date,
  shift,
  questions,
  totalMarks,
  durationMinutes,
  paperId,
  pdfs,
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

  const isWholePaper = filteredQuestions.length === questions.length;
  const pdf = matchingPdf(pdfs, showAllSolutions);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-100/80 py-8 px-4 sm:px-6 lg:px-8 text-slate-900">
      
      {/* 1. Control Toolbar (Floating Top Navigation) */}
      <div className="max-w-[210mm] mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-3 sm:p-4 mb-6 sticky top-20 z-30 flex flex-wrap items-center justify-between gap-2 sm:gap-3 no-print">
        
        {/* Subject Filter Tabs */}
        <div className="flex max-w-full items-center space-x-2 overflow-x-auto text-xs font-bold">
          <button
            type="button"
            onClick={() => setSelectedSubject('all')}
            className={`px-3.5 py-2 rounded-xl whitespace-nowrap transition-all ${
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
            aria-label={showAllSolutions ? 'Hide solutions' : 'Show solutions'}
            className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 flex items-center space-x-1.5 transition-all"
          >
            {showAllSolutions ? <EyeOff className="w-4 h-4 text-amber-600" /> : <Eye className="w-4 h-4 text-brand-600" />}
            <span className="hidden sm:inline">{showAllSolutions ? 'Hide Solutions' : 'Show Solutions'}</span>
          </button>

          {pdf && (
            <a
              href={`/api/pyq/download/${paperId}?type=${pdf}`}
              aria-label={`Download PDF: ${PAPER_PDFS[pdf].label}`}
              title={`Download PDF: ${PAPER_PDFS[pdf].label}`}
              className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center transition-all"
            >
              <Download className="w-4 h-4 text-brand-600" aria-hidden="true" />
            </a>
          )}

          <button
            type="button"
            onClick={handlePrint}
            aria-label="Print"
            title="Print"
            className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white flex items-center shadow-md shadow-slate-900/10 transition-all"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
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
          totalMarks={isWholePaper ? totalMarks : null}
          durationMinutes={isWholePaper ? durationMinutes : null}
          showSolutions={showAllSolutions}
          language={paperLanguage}
        />
      </div>

    </div>
  );
};
