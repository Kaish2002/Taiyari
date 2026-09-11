'use client';

import React from 'react';
import { 
  Plus, 
  Upload, 
  FolderPlus, 
  Clock, 
  RotateCcw, 
  Layers, 
  BookOpen, 
  GraduationCap 
} from 'lucide-react';
import { Exam, ExamSection, ExamTopic } from '@/lib/types';

interface TaxonomyContextHeaderProps {
  exam: Exam;
  section: ExamSection;
  topic?: ExamTopic | null;
  questionCount?: number;
  onAddQuestion?: () => void;
  onBulkImport?: () => void;
  onCreatePracticeSet?: () => void;
  onAddToMockTest?: () => void;
  onChangeContext?: () => void;
  className?: string;
}

export const TaxonomyContextHeader: React.FC<TaxonomyContextHeaderProps> = ({
  exam,
  section,
  topic,
  questionCount,
  onAddQuestion,
  onBulkImport,
  onCreatePracticeSet,
  onAddToMockTest,
  onChangeContext,
  className = '',
}) => {
  return (
    <div className={`bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-4 ${className}`}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Context Information */}
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center flex-wrap gap-2 text-xs font-bold text-slate-500">
            <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800">
              <GraduationCap className="w-3.5 h-3.5 text-brand-600 mr-1" />
              <span>{exam.name}</span>
            </span>

            <span className="text-slate-300">/</span>

            <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-brand-50 text-brand-800 border border-brand-200">
              <BookOpen className="w-3.5 h-3.5 text-brand-600 mr-1" />
              <span>{section.name}</span>
            </span>

            {topic ? (
              <>
                <span className="text-slate-300">/</span>
                <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 font-extrabold">
                  <Layers className="w-3.5 h-3.5 text-indigo-600 mr-1" />
                  <span>{topic.name}</span>
                </span>
              </>
            ) : (
              <>
                <span className="text-slate-300">/</span>
                <span className="text-[11px] text-slate-400 font-semibold italic">
                  All Topics in Subject
                </span>
              </>
            )}

            {onChangeContext && (
              <button
                type="button"
                onClick={onChangeContext}
                className="ml-1 inline-flex items-center space-x-1 text-[11px] text-slate-500 hover:text-brand-700 font-extrabold underline underline-offset-2"
              >
                <span>Change</span>
              </button>
            )}
          </div>

          <div className="flex items-baseline space-x-3">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {topic ? topic.name : section.name}
            </h1>
            {questionCount !== undefined && (
              <span className="px-3 py-1 rounded-full text-xs font-black bg-slate-100 text-slate-700 border border-slate-200">
                {questionCount} {questionCount === 1 ? 'Question' : 'Questions'}
              </span>
            )}
          </div>
        </div>

        {/* Contextual Quick Actions */}
        <div className="flex items-center flex-wrap gap-2 text-xs font-bold shrink-0">
          {onAddQuestion && (
            <button
              type="button"
              onClick={onAddQuestion}
              className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold shadow-md shadow-brand-500/20 flex items-center space-x-1.5 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add Question</span>
            </button>
          )}

          {onBulkImport && (
            <button
              type="button"
              onClick={onBulkImport}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold shadow-sm flex items-center space-x-1.5 transition-all"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Questions</span>
            </button>
          )}

          {onCreatePracticeSet && (
            <button
              type="button"
              onClick={onCreatePracticeSet}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold flex items-center space-x-1.5 transition-all"
            >
              <FolderPlus className="w-4 h-4 text-emerald-600" />
              <span>Create Practice Set</span>
            </button>
          )}

          {onAddToMockTest && (
            <button
              type="button"
              onClick={onAddToMockTest}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold flex items-center space-x-1.5 transition-all"
            >
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Add to Mock Test</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
