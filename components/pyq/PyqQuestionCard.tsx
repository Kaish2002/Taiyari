'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, HelpCircle, ChevronDown, ChevronUp, Sparkles, Tag } from 'lucide-react';
import { MathRenderer } from '@/components/ui/MathRenderer';

export interface PyqQuestionCardProps {
  questionNumber: number;
  questionText: string;
  questionTextHi?: string | null;
  questionImage?: string | null;
  options: Record<string, string>; // { A: "...", B: "...", C: "...", D: "..." }
  optionsHi?: Record<string, string> | null;
  optionImages?: Record<string, string | null> | null;
  correctOption: 'A' | 'B' | 'C' | 'D' | 'E' | '';
  explanation: string;
  explanationHi?: string | null;
  explanationImage?: string | null;
  subject?: string;
  topic?: string;
  difficulty?: 'easy' | 'medium' | 'hard' | null;
  showSolutionDefault?: boolean;
  language?: 'en' | 'hi';
}

export const PyqQuestionCard: React.FC<PyqQuestionCardProps> = ({
  questionNumber,
  questionText,
  questionTextHi,
  questionImage,
  options,
  optionsHi,
  optionImages,
  correctOption,
  explanation,
  explanationHi,
  explanationImage,
  subject,
  topic,
  difficulty = 'medium',
  showSolutionDefault = true,
  language = 'en',
}) => {
  const [showSolution, setShowSolution] = useState(showSolutionDefault);
  // The button above the paper shows or hides all solutions; each can still be opened by itself
  useEffect(() => setShowSolution(showSolutionDefault), [showSolutionDefault]);
  const [selectedUserOption, setSelectedUserOption] = useState<string | null>(null);

  const isHindi = language === 'hi';
  const displayQuestionText = isHindi && questionTextHi?.trim() ? questionTextHi : questionText;
  const isFallback = isHindi && (!questionTextHi || !questionTextHi.trim());
  const displayExplanation = isHindi && explanationHi?.trim() ? explanationHi : explanation;

  const optionKeys = Object.keys(options).sort();

  const difficultyColors = {
    easy: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    medium: 'bg-amber-50 text-amber-700 border-amber-200',
    hard: 'bg-rose-50 text-rose-700 border-rose-200',
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 mb-6 shadow-xs hover:shadow-md transition-all print:shadow-none print:border-slate-300 print:mb-4 print:p-4 break-inside-avoid page-break-inside-avoid">
      
      {/* 1. Header Row: Q-Number, Topic Tag, Difficulty */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 mb-4 print:pb-2 print:mb-3">
        <div className="flex items-center space-x-2.5">
          <span className="min-w-8 h-8 px-1.5 rounded-xl bg-brand-600 text-white font-black text-sm flex items-center justify-center shadow-sm shrink-0 print:min-w-6 print:h-6 print:text-xs">
            Q{questionNumber}
          </span>
          {subject && (
            <span className="text-xs font-extrabold text-slate-700 uppercase tracking-wider print:text-[10px]">
              {subject}
            </span>
          )}
          {topic && (
            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold print:text-[9px]">
              <Tag className="w-3 h-3 text-slate-400 print:hidden" />
              <span>{topic}</span>
            </span>
          )}
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          {difficulty && (
            <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold border uppercase tracking-wider ${difficultyColors[difficulty]}`}>
              {difficulty}
            </span>
          )}
        </div>
      </div>

      {/* Hindi Fallback Notice */}
      {isFallback && (
        <div className="mb-3 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl print:hidden">
          ℹ️ इस प्रश्न का हिंदी अनुवाद उपलब्ध नहीं है (अंग्रेजी में प्रदर्शित)।
        </div>
      )}

      {/* 2. Question Text Body */}
      <div className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed mb-5 print:text-sm print:mb-3 space-y-3">
        <MathRenderer content={displayQuestionText} />
        {questionImage && (
          <img
            src={questionImage}
            alt={`Question ${questionNumber} diagram`}
            className="max-h-72 rounded-xl border border-slate-200 bg-slate-50 p-1.5 object-contain"
          />
        )}
      </div>

      {/* 3. Options Grid (A, B, C, D) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5 print:grid-cols-2 print:gap-2 print:mb-3">
        {optionKeys.map((key) => {
          const optText = isHindi && optionsHi && optionsHi[key]?.trim() ? optionsHi[key] : options[key];
          const optImg = optionImages?.[key] || null;
          const isCorrect = key === correctOption;
          const isUserSelected = key === selectedUserOption;

          let optionStyle = 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-800';
          if (showSolution && isCorrect) {
            optionStyle = 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold shadow-xs';
          } else if (isUserSelected) {
            optionStyle = isCorrect
              ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold'
              : 'bg-rose-50 border-rose-400 text-rose-950 font-bold';
          }

          return (
            <div
              key={key}
              onClick={() => setSelectedUserOption(key)}
              className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex items-start space-x-3 print:p-2 print:text-xs print:cursor-default ${optionStyle}`}
            >
              <span className={`w-6 h-6 rounded-lg font-black text-xs flex items-center justify-center shrink-0 mt-0.5 ${
                showSolution && isCorrect
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white border border-slate-300 text-slate-700'
              }`}>
                {key}
              </span>
              <div className="text-sm font-semibold leading-snug text-slate-900 print:text-xs space-y-2">
                <MathRenderer content={optText} />
                {optImg && (
                  <img
                    src={optImg}
                    alt={`Option ${key} diagram`}
                    className="max-h-32 rounded-lg border border-slate-200 bg-white p-1 object-contain"
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 4. Solution & Detailed Explanation Callout */}
      <div className="border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => setShowSolution(!showSolution)}
          className="text-xs font-extrabold text-brand-600 hover:text-brand-700 flex items-center space-x-1.5 print:hidden"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{showSolution ? 'Hide Verified Solution' : 'View Detailed Explanation'}</span>
          {showSolution ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {showSolution && (
          <div className="mt-3 p-4 rounded-xl bg-slate-50 border border-slate-200/90 space-y-2.5 print:mt-2 print:p-3 print:bg-slate-50/70">
            <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-xs font-black text-slate-900 uppercase tracking-wider print:text-[10px]">
                  Correct Answer: <span className="text-emerald-700 text-sm print:text-xs">{correctOption ? `Option (${correctOption})` : 'Not available'}</span>
                </span>
              </div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Taiyari Verified
              </span>
            </div>

            <div className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium print:text-xs">
              {(displayExplanation?.trim() || explanationImage) && <div className="font-bold text-slate-900 text-xs mb-1 uppercase tracking-wider">
                {isHindi ? 'विस्तृत चरणबद्ध हल:' : 'Detailed Step-by-Step Solution:'}
              </div>}
              <MathRenderer content={displayExplanation} />
              {explanationImage && (
                <img
                  src={explanationImage}
                  alt={`Question ${questionNumber} explanation diagram`}
                  className="max-h-64 rounded-lg border border-slate-200 bg-white p-1 mt-2 object-contain"
                />
              )}
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
