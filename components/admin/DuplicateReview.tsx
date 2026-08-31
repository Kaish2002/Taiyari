'use client';

import React from 'react';
import { 
  AlertTriangle, 
  CheckCircle2, 
  RotateCcw, 
  Copy, 
  ArrowRight,
  Sparkles,
  Info,
  X
} from 'lucide-react';
import { ImportQuestionRow, DuplicateStrategy } from '@/lib/utils/bulkImporter';
import { MathRenderer } from '@/components/ui/MathRenderer';

interface DuplicateReviewProps {
  duplicateRows: ImportQuestionRow[];
  strategy: DuplicateStrategy;
  onChangeStrategy: (strategy: DuplicateStrategy) => void;
  onClose?: () => void;
}

export const DuplicateReview: React.FC<DuplicateReviewProps> = ({
  duplicateRows,
  strategy,
  onChangeStrategy,
  onClose,
}) => {
  return (
    <div className="bg-white rounded-3xl border border-amber-200 shadow-sm p-6 space-y-5">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-100 pb-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
              <span>Duplicate Detection & Resolution</span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold">
                {duplicateRows.length} Duplicates Found
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              Normalized question hash matched against existing Question Bank and intra-upload rows.
            </p>
          </div>
        </div>

        {/* Global Strategy Selector */}
        <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-2xl text-xs font-bold shrink-0">
          <button
            type="button"
            onClick={() => onChangeStrategy('skip')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              strategy === 'skip'
                ? 'bg-amber-500 text-slate-950 shadow-sm font-black'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Skip (Recommended)
          </button>
          <button
            type="button"
            onClick={() => onChangeStrategy('replace')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              strategy === 'replace'
                ? 'bg-brand-600 text-white shadow-sm font-black'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Replace Existing
          </button>
          <button
            type="button"
            onClick={() => onChangeStrategy('import_anyway')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              strategy === 'import_anyway'
                ? 'bg-slate-900 text-white shadow-sm font-black'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Import Anyway
          </button>
        </div>
      </div>

      {/* Info explanation banner */}
      <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 flex items-start space-x-2.5">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <span className="font-bold">Current Action: </span>
          {strategy === 'skip' && (
            <span>
              Duplicate questions will be safely bypassed from creating new records in the database. If importing a Practice Set or Mock Test, existing question records will be linked automatically.
            </span>
          )}
          {strategy === 'replace' && (
            <span>
              Existing database questions with matching statements will have their options, solution, and difficulty updated in-place.
            </span>
          )}
          {strategy === 'import_anyway' && (
            <span>
              Brand new question records will be created even if identical statements already exist in the Question Bank.
            </span>
          )}
        </div>
      </div>

      {/* Duplicate Rows Preview List */}
      <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
        {duplicateRows.map((row) => (
          <div
            key={row.row_number}
            className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-slate-700">
                Row #{row.row_number} {row.subject_slug ? `• ${row.subject_slug}` : ''}
              </span>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                {row.warnings.find((w) => w.includes('Duplicate')) || 'Duplicate Matched'}
              </span>
            </div>

            <div className="font-medium text-slate-900">
              <MathRenderer content={row.question_text} />
            </div>

            <div className="text-[11px] text-slate-500 flex items-center space-x-2">
              <span>Answer: <strong>Option {row.correct_option}</strong></span>
              <span>•</span>
              <span className="truncate max-w-md">Solution: {row.explanation}</span>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
};

export default DuplicateReview;
