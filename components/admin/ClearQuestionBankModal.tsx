'use client';

import React, { useState } from 'react';
import { 
  AlertTriangle, 
  Trash2, 
  X, 
  Loader2, 
  CheckCircle2, 
  ShieldAlert, 
  Layers, 
  FileQuestion,
  Info
} from 'lucide-react';

interface ClearQuestionBankModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (result: any) => void;
  currentQuestionCount?: number;
}

const REQUIRED_CONFIRMATION_TEXT = 'DELETE ALL QUESTIONS';

export const ClearQuestionBankModal: React.FC<ClearQuestionBankModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  currentQuestionCount,
}) => {
  const [typedConfirmation, setTypedConfirmation] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<any | null>(null);

  if (!isOpen) return null;

  const isConfirmed = typedConfirmation.trim() === REQUIRED_CONFIRMATION_TEXT;

  const handleClear = async () => {
    if (!isConfirmed || isProcessing) return;

    setIsProcessing(true);
    setError(null);

    try {
      const res = await fetch('/api/admin/questions/clear-bank', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: typedConfirmation.trim() }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to clear question bank.');
      }

      setSuccessData(data.data);
      onSuccess(data.data);
    } catch (err: any) {
      console.error('Error clearing question bank:', err);
      setError(err.message || 'An unexpected error occurred. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    if (isProcessing) return;
    setTypedConfirmation('');
    setError(null);
    setSuccessData(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-rose-200 overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-rose-50 border-b border-rose-100 p-6 flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-600 text-white flex items-center justify-center shadow-md shadow-rose-600/20 shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                Clear Question Bank
              </h2>
              <p className="text-xs font-semibold text-rose-700">
                Permanent deletion of question content
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            disabled={isProcessing}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-rose-100/50 transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5">
          {successData ? (
            <div className="space-y-4 py-2">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start space-x-3 text-emerald-900">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-bold">Question Bank Cleared Successfully!</p>
                  <p className="text-xs text-emerald-700">
                    Deleted {successData.deleted_questions ?? 0} unused questions. Archived {successData.archived_questions ?? 0} questions that students have already answered, so their results and bookmarks are kept.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5">
                <div className="flex justify-between font-semibold">
                  <span>Exams & Taxonomy:</span>
                  <span className="text-emerald-700 font-bold">100% Intact</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span>Exam Sections & Stages:</span>
                  <span className="text-emerald-700 font-bold">100% Intact</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span>Mock & Practice Definitions:</span>
                  <span className="text-emerald-700 font-bold">100% Intact</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span>Remaining Questions:</span>
                  <span className="text-slate-900 font-bold">0</span>
                </div>
              </div>

              <button
                onClick={handleClose}
                className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition-all shadow-md"
              >
                Close & Refresh Hub
              </button>
            </div>
          ) : (
            <>
              {/* Question Count Badge */}
              <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center space-x-2 text-slate-700">
                  <FileQuestion className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-bold">Total Questions to Delete:</span>
                </div>
                <span className="text-sm font-black text-rose-600 bg-rose-50 px-3 py-1 rounded-xl border border-rose-200">
                  {currentQuestionCount !== undefined ? `${currentQuestionCount} questions` : 'All questions'}
                </span>
              </div>

              {/* Warnings */}
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-rose-50/80 border border-rose-200 space-y-2 text-xs text-rose-900">
                  <div className="flex items-center space-x-2 font-bold text-rose-800">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>Warning: Scope of Deletion</span>
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-rose-700 leading-relaxed pl-1">
                    <li>Deletes questions across <strong>ALL examinations</strong> and <strong>ALL sections</strong>.</li>
                    <li>Questions students have already answered or bookmarked are <strong>archived</strong> (hidden from students) so their attempt history, results and bookmarks are preserved.</li>
                    <li>All other questions are permanently deleted with their answer options.</li>
                    <li>Question IDs referenced inside mock tests and practice sets will be detached.</li>
                  </ul>
                </div>

                <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-900 flex items-start space-x-2.5">
                  <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="text-[11px] leading-relaxed text-emerald-800">
                    <strong>Structure preserved:</strong> Exams, categories, stages, sections, subjects, topics, mock test definitions, practice set definitions, PYQ paper headers, and user accounts will <strong>NOT</strong> be deleted.
                  </div>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-3.5 rounded-2xl bg-rose-100 border border-rose-300 text-xs font-bold text-rose-800 flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Confirmation Input */}
              <div className="space-y-2 pt-1">
                <label className="block text-xs font-bold text-slate-700">
                  To confirm, type <span className="font-mono text-rose-600 font-extrabold select-all">{REQUIRED_CONFIRMATION_TEXT}</span> below:
                </label>
                <input
                  type="text"
                  value={typedConfirmation}
                  onChange={(e) => setTypedConfirmation(e.target.value)}
                  placeholder="Type DELETE ALL QUESTIONS"
                  disabled={isProcessing}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-300 bg-white text-slate-900 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-rose-500 focus:border-rose-500 placeholder:text-slate-400"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isProcessing}
                  className="flex-1 py-3 px-4 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={!isConfirmed || isProcessing}
                  className={`flex-1 py-3 px-4 rounded-2xl text-white font-bold text-xs flex items-center justify-center space-x-2 transition-all shadow-md ${
                    isConfirmed && !isProcessing
                      ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20 active:scale-[0.98]'
                      : 'bg-slate-300 cursor-not-allowed shadow-none'
                  }`}
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Clearing Bank...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      <span>Clear All Questions</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
