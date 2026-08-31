'use client';

import React from 'react';
import { 
  CheckSquare, 
  FolderPlus, 
  Clock, 
  Edit3, 
  Trash2, 
  Download, 
  X,
  Layers,
  Sparkles
} from 'lucide-react';

interface BulkActionToolbarProps {
  selectedCount: number;
  onClearSelection: () => void;
  onAddToPracticeSet: () => void;
  onAddToMockTest: () => void;
  onBulkEditMetadata: () => void;
  onBulkDelete: () => void;
  onExportSelected: (type: 'csv' | 'json') => void;
}

export const BulkActionToolbar: React.FC<BulkActionToolbarProps> = ({
  selectedCount,
  onClearSelection,
  onAddToPracticeSet,
  onAddToMockTest,
  onBulkEditMetadata,
  onBulkDelete,
  onExportSelected,
}) => {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-full max-w-4xl px-4 animate-in fade-in slide-in-from-bottom-5 duration-200">
      <div className="bg-slate-900 text-white p-3.5 sm:p-4 rounded-3xl shadow-2xl border border-slate-700 flex flex-wrap items-center justify-between gap-3">
        
        {/* Left: Selected Counter */}
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-xl bg-brand-600 flex items-center justify-center font-black text-xs">
            {selectedCount}
          </div>
          <div>
            <div className="text-xs font-bold text-white flex items-center space-x-1.5">
              <span>{selectedCount} Question{selectedCount > 1 ? 's' : ''} Selected</span>
            </div>
            <p className="text-[10px] text-slate-400">Apply batch actions directly</p>
          </div>
        </div>

        {/* Middle / Right: Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Add to Practice Set */}
          <button
            type="button"
            onClick={onAddToPracticeSet}
            className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs flex items-center space-x-1.5 transition-all shadow-sm"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Add to Practice Set</span>
          </button>

          {/* Add to Mock Test */}
          <button
            type="button"
            onClick={onAddToMockTest}
            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center space-x-1.5 transition-all shadow-sm"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Add to Mock Test</span>
          </button>

          {/* Bulk Edit Metadata */}
          <button
            type="button"
            onClick={onBulkEditMetadata}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center space-x-1.5 transition-all"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Metadata</span>
          </button>

          {/* Export Selected */}
          <div className="flex items-center space-x-1 bg-slate-800 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => onExportSelected('csv')}
              className="px-2 py-1 hover:bg-slate-700 rounded-lg text-[11px] font-bold text-slate-300"
              title="Export as CSV"
            >
              CSV
            </button>
            <span className="text-slate-600">|</span>
            <button
              type="button"
              onClick={() => onExportSelected('json')}
              className="px-2 py-1 hover:bg-slate-700 rounded-lg text-[11px] font-bold text-slate-300"
              title="Export as JSON"
            >
              JSON
            </button>
          </div>

          {/* Bulk Delete */}
          <button
            type="button"
            onClick={onBulkDelete}
            className="p-2 rounded-xl bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white transition-colors"
            title="Bulk Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          {/* Clear Selection */}
          <button
            type="button"
            onClick={onClearSelection}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Clear Selection"
          >
            <X className="w-4 h-4" />
          </button>

        </div>

      </div>
    </div>
  );
};

export default BulkActionToolbar;
