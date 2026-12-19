'use client';

import React from 'react';
import { PyqDocumentHeader } from './PyqDocumentHeader';
import { PyqQuestionCard } from './PyqQuestionCard';
import { PyqDocumentFooter } from './PyqDocumentFooter';
import { ExtractedQuestionData } from '@/lib/pyq/types';

interface PyqPrintLayoutProps {
  examName: string;
  year: number;
  tier?: string;
  date?: string;
  shift?: string;
  questions: ExtractedQuestionData[];
  language?: 'en' | 'hi';
}

export const PyqPrintLayout: React.FC<PyqPrintLayoutProps> = ({
  examName,
  year,
  tier = 'Tier 1',
  date,
  shift = 'Shift 1',
  questions,
  language = 'en',
}) => {
  return (
    <div className="pyq-print-wrapper bg-white text-slate-900 font-sans">
      
      {/* Global CSS for Print Execution */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 15mm 12mm 15mm 12mm;
          }

          body {
            background: #ffffff !important;
            color: #0f172a !important;
            font-size: 11pt !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          /* Hide UI Chrome */
          header.sticky,
          footer.main-footer,
          .no-print,
          nav,
          button {
            display: none !important;
          }

          /* Ensure Question Cards never break awkwardly across pages */
          .break-inside-avoid {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          /* Selection & Copying enabled */
          * {
            user-select: text !important;
            -webkit-user-select: text !important;
          }
        }
      `}</style>

      {/* Document Header */}
      <PyqDocumentHeader
        examName={examName}
        year={year}
        tier={tier}
        date={date}
        shift={shift}
        totalQuestions={questions.length}
        totalMarks={questions.length * 2}
        durationMinutes={60}
      />

      {/* Questions Container */}
      <main className="space-y-4">
        {questions.map((q, idx) => (
          <PyqQuestionCard
            key={q.question_number || idx + 1}
            questionNumber={q.question_number || idx + 1}
            questionText={q.question_text}
            questionTextHi={q.question_text_hi}
            questionImage={q.question_image}
            options={q.options}
            optionsHi={q.options_hi}
            optionImages={q.option_images}
            correctOption={q.correct_option}
            explanation={q.explanation}
            explanationHi={q.explanation_hi}
            explanationImage={q.explanation_image || q.explanation_image_path}
            subject={q.subject}
            topic={q.topic}
            difficulty={q.difficulty}
            showSolutionDefault={true}
            language={language}
          />
        ))}
      </main>

      {/* Document Footer */}
      <PyqDocumentFooter
        examName={examName}
        year={year}
        tier={tier}
        shift={shift}
      />

    </div>
  );
};
