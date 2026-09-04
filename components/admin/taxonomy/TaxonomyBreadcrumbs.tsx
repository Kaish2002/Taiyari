'use client';

import React from 'react';
import { ChevronRight, RotateCcw, Home, Sparkles } from 'lucide-react';

interface TaxonomyBreadcrumbsProps {
  rootLabel?: string;
  examName?: string;
  subjectName?: string;
  topicName?: string | null;
  onResetExam?: () => void;
  onResetSubject?: () => void;
  onResetTopic?: () => void;
  className?: string;
}

export const TaxonomyBreadcrumbs: React.FC<TaxonomyBreadcrumbsProps> = ({
  rootLabel = 'Question Bank',
  examName,
  subjectName,
  topicName,
  onResetExam,
  onResetSubject,
  onResetTopic,
  className = '',
}) => {
  return (
    <nav aria-label="Taxonomy Breadcrumbs" className={`flex items-center justify-between flex-wrap gap-2 text-xs ${className}`}>
      <div className="flex items-center flex-wrap gap-1.5 font-medium text-slate-500">
        {/* Root */}
        <button
          type="button"
          onClick={onResetExam}
          className={`flex items-center space-x-1 px-2.5 py-1 rounded-lg transition-colors ${
            !examName
              ? 'bg-brand-50 text-brand-700 font-bold border border-brand-200'
              : 'hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Home className="w-3.5 h-3.5 mr-1 text-slate-400" />
          <span>{rootLabel}</span>
        </button>

        {/* Exam */}
        {examName && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            <button
              type="button"
              onClick={onResetSubject}
              className={`px-2.5 py-1 rounded-lg transition-colors font-bold ${
                !subjectName
                  ? 'bg-brand-50 text-brand-700 border border-brand-200'
                  : 'text-slate-800 hover:text-brand-600 hover:bg-slate-100'
              }`}
            >
              {examName}
            </button>
          </>
        )}

        {/* Subject */}
        {subjectName && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            <button
              type="button"
              onClick={onResetTopic}
              className={`px-2.5 py-1 rounded-lg transition-colors font-bold ${
                !topicName
                  ? 'bg-brand-50 text-brand-700 border border-brand-200'
                  : 'text-slate-800 hover:text-brand-600 hover:bg-slate-100'
              }`}
            >
              {subjectName}
            </button>
          </>
        )}

        {/* Topic */}
        {topicName && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold shadow-sm">
              {topicName}
            </span>
          </>
        )}
      </div>

      {/* Change Exam Action */}
      {examName && onResetExam && (
        <button
          type="button"
          onClick={onResetExam}
          className="inline-flex items-center space-x-1 text-slate-500 hover:text-slate-800 px-2 py-1 rounded-md text-[11px] font-bold transition-colors bg-slate-50 hover:bg-slate-100 border border-slate-200"
        >
          <RotateCcw className="w-3 h-3 text-slate-400" />
          <span>Change Exam</span>
        </button>
      )}
    </nav>
  );
};
