'use client';

import React from 'react';
import { 
  CheckCircle2, 
  AlertCircle, 
  AlertTriangle, 
  Download, 
  Layers, 
  FileSpreadsheet,
  Check,
  Filter
} from 'lucide-react';
import { BulkValidationResult, downloadErrorReportCsv } from '@/lib/utils/bulkImporter';

export type FilterTab = 'all' | 'valid' | 'errors' | 'topics' | 'duplicates';

interface ImportValidationPanelProps {
  summary: BulkValidationResult;
  activeFilterTab: FilterTab;
  onChangeFilterTab: (tab: FilterTab) => void;
  /** Questions that still need a topic. */
  topicMissingCount?: number;
  selectedCount: number;
  onSelectAllValid: () => void;
  onDeselectAll: () => void;
  onProceedImport: () => void;
  isImporting?: boolean;
}

export const ImportValidationPanel: React.FC<ImportValidationPanelProps> = ({
  summary,
  activeFilterTab,
  onChangeFilterTab,
  topicMissingCount = 0,
  selectedCount,
  onSelectAllValid,
  onDeselectAll,
  onProceedImport,
  isImporting = false,
}) => {
  const hasErrors = summary.error_count > 0;
  const hasDuplicates = summary.duplicate_count > 0;

  return (
    <div className="space-y-4">
      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        
        {/* Total Detected */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
          <div className="text-[10px] font-extrabold uppercase text-slate-400">Total Rows Detected</div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900">{summary.total_count}</div>
          <span className="text-[11px] text-slate-500 font-semibold">Parsed from input</span>
        </div>

        {/* Valid & Ready */}
        <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-[10px] font-extrabold uppercase">Valid & Ready</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-800">{summary.valid_count}</div>
          <span className="text-[11px] text-emerald-700 font-semibold">Passed schema validation</span>
        </div>

        {/* Errors Flagged */}
        <div className={`p-4 sm:p-5 rounded-2xl border shadow-sm space-y-1 ${
          hasErrors ? 'bg-rose-50/70 border-rose-200' : 'bg-slate-50 border-slate-200'
        }`}>
          <div className="flex items-center justify-between text-rose-700">
            <span className="text-[10px] font-extrabold uppercase">Missing / Errors</span>
            <AlertCircle className="w-4 h-4" />
          </div>
          <div className={`text-2xl sm:text-3xl font-black ${hasErrors ? 'text-rose-800' : 'text-slate-400'}`}>
            {summary.error_count}
          </div>
          <span className={`text-[11px] font-semibold ${hasErrors ? 'text-rose-700' : 'text-slate-400'}`}>
            {hasErrors ? 'Requires inline correction' : 'Zero blocking errors'}
          </span>
        </div>

        {/* Duplicates Found */}
        <div className={`p-4 sm:p-5 rounded-2xl border shadow-sm space-y-1 ${
          hasDuplicates ? 'bg-amber-50/70 border-amber-200' : 'bg-slate-50 border-slate-200'
        }`}>
          <div className="flex items-center justify-between text-amber-700">
            <span className="text-[10px] font-extrabold uppercase">Duplicates</span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className={`text-2xl sm:text-3xl font-black ${hasDuplicates ? 'text-amber-800' : 'text-slate-400'}`}>
            {summary.duplicate_count}
          </div>
          <span className={`text-[11px] font-semibold ${hasDuplicates ? 'text-amber-700' : 'text-slate-400'}`}>
            {hasDuplicates ? 'Auto-skip or review' : 'No duplicates detected'}
          </span>
        </div>

      </div>

      {/* Secondary Metrics Breakdown Ribbon: Hindi, Images, Difficulty */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Hindi Availability */}
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200 text-xs shadow-2xs space-y-1">
          <div className="text-[10px] font-black uppercase text-indigo-600 flex items-center justify-between">
            <span>Bilingual / Hindi Coverage</span>
            <span className="font-extrabold text-slate-500">
              {summary.total_count > 0 ? Math.round(((summary.hindi_available_count || 0) / summary.total_count) * 100) : 0}%
            </span>
          </div>
          <div className="flex items-center space-x-3 text-[11px]">
            <span className="text-emerald-700 font-bold">
              ✓ Hindi Available: {summary.hindi_available_count || 0}
            </span>
            <span className="text-slate-400 font-semibold">
              • Missing: {summary.hindi_missing_count || 0}
            </span>
          </div>
        </div>

        {/* Diagram & Image References */}
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200 text-xs shadow-2xs space-y-1">
          <div className="text-[10px] font-black uppercase text-cyan-600">
            Image & Diagram Counts
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-600 font-semibold">
            <span>Question: <strong className="text-slate-900">{summary.question_images_count || 0}</strong></span>
            <span>• Options: <strong className="text-slate-900">{summary.option_images_count || 0}</strong></span>
            <span>• Solution: <strong className="text-slate-900">{summary.explanation_images_count || 0}</strong></span>
          </div>
        </div>

        {/* Difficulty Breakdown */}
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200 text-xs shadow-2xs space-y-1">
          <div className="text-[10px] font-black uppercase text-amber-600">
            Difficulty Breakdown
          </div>
          <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-semibold">
            <span className="text-emerald-700">Easy: {summary.difficulty_counts?.easy || 0}</span>
            <span className="text-slate-300">•</span>
            <span className="text-amber-700">Med: {summary.difficulty_counts?.medium || 0}</span>
            <span className="text-slate-300">•</span>
            <span className="text-rose-700">Hard: {summary.difficulty_counts?.hard || 0}</span>
            <span className="text-slate-300">•</span>
            <span className="text-slate-500">Unrated: {summary.difficulty_counts?.unrated || 0}</span>
          </div>
        </div>
      </div>

      {/* Action and Filter Ribbon */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold w-full md:w-auto">
          <button
            type="button"
            onClick={() => onChangeFilterTab('all')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeFilterTab === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            All Rows ({summary.total_count})
          </button>

          <button
            type="button"
            onClick={() => onChangeFilterTab('valid')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeFilterTab === 'valid' ? 'bg-emerald-600 text-white shadow-sm' : 'text-emerald-700 hover:bg-emerald-50'
            }`}
          >
            Valid Ready ({summary.valid_count})
          </button>

          {summary.error_count > 0 && (
            <button
              type="button"
              onClick={() => onChangeFilterTab('errors')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeFilterTab === 'errors' ? 'bg-rose-600 text-white shadow-sm' : 'text-rose-700 hover:bg-rose-50'
              }`}
            >
              Errors ({summary.error_count})
            </button>
          )}

          {topicMissingCount > 0 && (
            <button
              type="button"
              onClick={() => onChangeFilterTab('topics')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeFilterTab === 'topics' ? 'bg-rose-600 text-white shadow-sm' : 'text-rose-700 hover:bg-rose-50'
              }`}
            >
              No topic ({topicMissingCount})
            </button>
          )}

          {summary.duplicate_count > 0 && (
            <button
              type="button"
              onClick={() => onChangeFilterTab('duplicates')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeFilterTab === 'duplicates' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-amber-700 hover:bg-amber-50'
              }`}
            >
              Duplicates ({summary.duplicate_count})
            </button>
          )}
        </div>

        {/* Quick Actions & Error Download */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
          {summary.error_count > 0 && (
            <button
              type="button"
              onClick={() => downloadErrorReportCsv(summary.rows)}
              className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 transition-colors flex items-center space-x-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Error Report</span>
            </button>
          )}

          <button
            type="button"
            onClick={onSelectAllValid}
            className="text-xs font-bold text-brand-600 hover:underline"
          >
            Select All Valid
          </button>
          <span className="text-slate-300">|</span>
          <button
            type="button"
            onClick={onDeselectAll}
            className="text-xs font-bold text-slate-500 hover:underline"
          >
            Deselect
          </button>

          <button
            type="button"
            disabled={selectedCount === 0 || isImporting}
            onClick={onProceedImport}
            className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-2 transition-all"
          >
            <Check className="w-4 h-4" />
            <span>Import Selected ({selectedCount})</span>
          </button>
        </div>

      </div>
    </div>
  );
};

export default ImportValidationPanel;
