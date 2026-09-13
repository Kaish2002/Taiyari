'use client';

import React, { useState, useRef } from 'react';
import {
  Upload,
  Download,
  FileCode,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Eye,
  ShieldAlert,
  FileText,
  HelpCircle,
  X
} from 'lucide-react';
import {
  validateLiveFormJson,
  ValidationResult,
  ValidationIssue,
  SUPPORTED_SCHEMA_VERSION,
} from '@/lib/live-forms/liveFormSchema';
import { normalizeLiveFormJson, NormalizedFormState } from '@/lib/live-forms/liveFormNormalizer';
import { generateLiveFormTemplateJson } from '@/lib/live-forms/templateGenerator';

interface LiveFormJsonImporterProps {
  onImportConfirmed: (normalized: NormalizedFormState) => void;
  hasExistingData: boolean;
}

export default function LiveFormJsonImporter({
  onImportConfirmed,
  hasExistingData,
}: LiveFormJsonImporterProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  // Validation & Preview States
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [normalizedData, setNormalizedData] = useState<NormalizedFormState | null>(null);
  const [showReplaceConfirm, setShowReplaceConfirm] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  // Download Canonical Template JSON
  const handleDownloadTemplate = () => {
    const templateObj = generateLiveFormTemplateJson();
    const jsonStr = JSON.stringify(templateObj, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `taiyarii-live-form-template-v${SUPPORTED_SCHEMA_VERSION}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Process File Reading & Validation
  const processJsonFile = async (file: File) => {
    setImportError(null);
    setFileName(file.name);
    setLoading(true);

    try {
      if (!file.name.endsWith('.json') && file.type !== 'application/json') {
        throw new Error('Please select a valid .json file.');
      }

      if (file.size > 10 * 1024 * 1024) {
        throw new Error('File size exceeds 10MB limit.');
      }

      const text = await file.text();
      let parsedJson: any;

      try {
        parsedJson = JSON.parse(text);
      } catch (e: any) {
        throw new Error(`Invalid JSON syntax: ${e.message || 'Malformed JSON file'}`);
      }

      // 1. Client-side canonical validation
      const result = validateLiveFormJson(parsedJson);
      setValidationResult(result);

      if (result.canImport) {
        const normalized = normalizeLiveFormJson(parsedJson);
        setNormalizedData(normalized);
      } else {
        setNormalizedData(null);
      }

      // 2. Server-side validation check (non-blocking secondary audit)
      try {
        const response = await fetch('/api/admin/live-forms/validate-json', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: text,
        });

        if (response.ok) {
          const serverRes = await response.json();
          if (serverRes?.validation) {
            // Combine any extra server-side warnings if necessary
            setValidationResult(serverRes.validation);
          }
        }
      } catch {
        // Fallback to client validation result cleanly if offline or dev mode
      }
    } catch (err: any) {
      setImportError(err.message || 'Failed to parse JSON file.');
      setValidationResult(null);
      setNormalizedData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processJsonFile(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processJsonFile(e.dataTransfer.files[0]);
    }
  };

  const handleClear = () => {
    setFileName(null);
    setValidationResult(null);
    setNormalizedData(null);
    setIsPreviewOpen(false);
    setShowReplaceConfirm(false);
    setImportError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleInitiateImport = () => {
    if (!normalizedData) return;
    if (hasExistingData) {
      setShowReplaceConfirm(true);
    } else {
      executeImport();
    }
  };

  const executeImport = () => {
    if (!normalizedData) return;
    onImportConfirmed(normalizedData);
    setIsPreviewOpen(false);
    setShowReplaceConfirm(false);
  };

  return (
    <div className="bg-gradient-to-br from-amber-500/5 via-blue-500/5 to-purple-500/5 dark:from-amber-950/20 dark:via-blue-950/20 dark:to-purple-950/20 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 mb-6 text-xs transition-all">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-600 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              ⚡ Fast AI JSON Importer
              <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 text-[10px] font-semibold">
                v{SUPPORTED_SCHEMA_VERSION}
              </span>
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-[11px]">
              Populate entire recruitment forms, cutoff datasets & exam guides automatically using AI JSON.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 shadow-sm transition-all text-xs shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-amber-500" />
          Download JSON Template
        </button>
      </div>

      {/* Drag & Drop Upload Box */}
      {!validationResult && !loading && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
            isDragging
              ? 'border-amber-500 bg-amber-500/10 scale-[0.99]'
              : 'border-slate-300 dark:border-slate-700 hover:border-amber-400 dark:hover:border-amber-600 bg-white/50 dark:bg-slate-900/50 hover:bg-amber-50/30'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center mb-2">
            <Upload className="w-5 h-5" />
          </div>
          <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
            Drag & Drop complete Live Form JSON here
          </p>
          <p className="text-slate-500 dark:text-slate-400 text-[11px]">
            or <span className="text-amber-600 dark:text-amber-400 underline font-medium">Choose JSON File</span> from computer (Supported: .json, Max 10MB)
          </p>
        </div>
      )}

      {/* Loading Spinner */}
      {loading && (
        <div className="py-8 text-center bg-white/60 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800">
          <RefreshCw className="w-6 h-6 text-amber-500 animate-spin mx-auto mb-2" />
          <p className="font-semibold text-slate-700 dark:text-slate-300 text-xs">
            Parsing & Validating Live Form JSON...
          </p>
        </div>
      )}

      {/* Parsing Error Message */}
      {importError && (
        <div className="mt-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2">
            <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">File Import Error</p>
              <p className="text-[11px] font-mono mt-0.5">{importError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="p-1 text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Validation Results UI */}
      {validationResult && !loading && (
        <div className="space-y-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
          
          {/* File Status & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <FileCode className="w-4 h-4 text-amber-500" />
              <span className="font-bold text-slate-800 dark:text-slate-200 truncate max-w-[220px]">
                {fileName}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  validationResult.canImport
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                }`}
              >
                {validationResult.canImport ? '✓ Validation Passed' : '✕ Validation Failed'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClear}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
              >
                Choose Another File
              </button>
              {validationResult.canImport && (
                <button
                  type="button"
                  onClick={() => setIsPreviewOpen(true)}
                  className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold flex items-center gap-1.5 shadow-sm shadow-amber-500/20"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Preview & Import
                </button>
              )}
            </div>
          </div>

          {/* Section Badges */}
          <div className="flex flex-wrap gap-2">
            {validationResult.summary.importedSections.map((sec) => (
              <span
                key={sec}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-[11px] flex items-center gap-1.5 border border-slate-200 dark:border-slate-700"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                {sec}
                {sec === 'Cutoff Trends' && ` (${validationResult.summary.cutoffEntriesCount} entries)`}
                {sec === 'Official Documents' && ` (${validationResult.summary.documentsCount})`}
                {sec === 'Lifecycle' && ` (${validationResult.summary.lifecycleEventsCount} events)`}
                {sec === 'Quiz Config' && ` (${validationResult.summary.quizQuestionsCount} questions)`}
              </span>
            ))}
          </div>

          {/* Errors List */}
          {validationResult.errors.length > 0 && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-300 space-y-1.5">
              <p className="font-bold flex items-center gap-1.5 text-rose-700 dark:text-rose-400">
                <XCircle className="w-4 h-4 shrink-0" />
                {validationResult.errors.length} Critical Validation Error(s) — Cannot Import Until Fixed:
              </p>
              <ul className="list-disc list-inside space-y-1 text-[11px] font-mono pl-1">
                {validationResult.errors.map((err, i) => (
                  <li key={i}>{err.message}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Warnings List */}
          {validationResult.warnings.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 space-y-1.5">
              <p className="font-bold flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {validationResult.warnings.length} Warning(s) to Review:
              </p>
              <ul className="list-disc list-inside space-y-1 text-[11px] pl-1">
                {validationResult.warnings.map((warn, i) => (
                  <li key={i}>{warn.message}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Info Notes */}
          {validationResult.info.length > 0 && (
            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/50 text-blue-800 dark:text-blue-300 space-y-1">
              <p className="font-bold flex items-center gap-1.5 text-blue-700 dark:text-blue-400">
                <Info className="w-4 h-4 shrink-0" />
                Import Summary Info:
              </p>
              <ul className="list-disc list-inside space-y-0.5 text-[11px] pl-1">
                {validationResult.info.map((inf, i) => (
                  <li key={i}>{inf.message}</li>
                ))}
              </ul>
            </div>
          )}

        </div>
      )}

      {/* IMPORT PREVIEW MODAL */}
      {isPreviewOpen && normalizedData && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Import Data Preview
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPreviewOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4 flex-1 text-xs">
              
              {/* AI Safety Warning Banner */}
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">AI Safety & Verification Notice</p>
                  <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5">
                    AI-generated recruitment details, official links, cutoffs, and dates should be verified against official notifications before publishing.
                  </p>
                </div>
              </div>

              {/* Sections Breakdown Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                
                {/* Overview Card */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-1.5">
                  <span className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                    Overview Section
                    {normalizedData.title ? (
                      <span className="text-emerald-600 dark:text-emerald-400 text-[10px]">✓ Ready</span>
                    ) : (
                      <span className="text-slate-400 text-[10px]">Skipped</span>
                    )}
                  </span>
                  {normalizedData.title && (
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                      <p><strong className="text-slate-800 dark:text-slate-200">Title:</strong> {normalizedData.title}</p>
                      <p><strong className="text-slate-800 dark:text-slate-200">Org:</strong> {normalizedData.organization}</p>
                      <p><strong className="text-slate-800 dark:text-slate-200">Category:</strong> {normalizedData.category}</p>
                      <p><strong className="text-slate-800 dark:text-slate-200">Vacancies:</strong> {normalizedData.vacancies || 'N/A'}</p>
                      <p><strong className="text-slate-800 dark:text-slate-200">Fee:</strong> {normalizedData.applicationFee}</p>
                    </div>
                  )}
                </div>

                {/* Cutoff Trends Card */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-1.5">
                  <span className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                    Cutoff Trends
                    {normalizedData.cutoffDatasets ? (
                      <span className="text-emerald-600 dark:text-emerald-400 text-[10px]">
                        ✓ {normalizedData.cutoffDatasets.length} Dataset(s)
                      </span>
                    ) : (
                      <span className="text-slate-400 text-[10px]">Skipped</span>
                    )}
                  </span>
                  {normalizedData.cutoffDatasets && (
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                      <p>
                        Total Cutoff Records:{' '}
                        <strong className="text-amber-600 dark:text-amber-400">
                          {normalizedData.cutoffDatasets.reduce((acc, ds) => acc + (ds.records?.length || 0), 0)} entries
                        </strong>
                      </p>
                      <ul className="list-disc list-inside text-[10px] text-slate-500">
                        {normalizedData.cutoffDatasets.map((ds, i) => (
                          <li key={i} className="truncate">{ds.title} ({ds.records.length} recs)</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Exam Guide Card */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-1.5">
                  <span className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                    Exam Guide
                    {normalizedData.examGuide ? (
                      <span className="text-emerald-600 dark:text-emerald-400 text-[10px]">✓ Configured</span>
                    ) : (
                      <span className="text-slate-400 text-[10px]">Skipped</span>
                    )}
                  </span>
                  {normalizedData.examGuide && (
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                      {normalizedData.examGuide.title}
                    </p>
                  )}
                </div>

                {/* Official Documents Card */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-1.5">
                  <span className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                    Official Documents
                    {normalizedData.documents ? (
                      <span className="text-emerald-600 dark:text-emerald-400 text-[10px]">
                        ✓ {normalizedData.documents.length} File(s)
                      </span>
                    ) : (
                      <span className="text-slate-400 text-[10px]">Skipped</span>
                    )}
                  </span>
                  {normalizedData.documents && (
                    <ul className="list-disc list-inside text-[10px] text-slate-600 dark:text-slate-300 space-y-0.5">
                      {normalizedData.documents.map((doc, i) => (
                        <li key={i} className="truncate">{doc.title}</li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Lifecycle Updates Card */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-1.5">
                  <span className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                    Lifecycle Timeline
                    {normalizedData.updates ? (
                      <span className="text-emerald-600 dark:text-emerald-400 text-[10px]">
                        ✓ {normalizedData.updates.length} Stage(s)
                      </span>
                    ) : (
                      <span className="text-slate-400 text-[10px]">Skipped</span>
                    )}
                  </span>
                  {normalizedData.updates && (
                    <ul className="list-disc list-inside text-[10px] text-slate-600 dark:text-slate-300 space-y-0.5">
                      {normalizedData.updates.map((upd, i) => (
                        <li key={i} className="truncate">{upd.stage} ({upd.status})</li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Quiz Config Card */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-1.5">
                  <span className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                    Quiz Practice Config
                    {normalizedData.quiz ? (
                      <span className="text-emerald-600 dark:text-emerald-400 text-[10px]">✓ Active</span>
                    ) : (
                      <span className="text-slate-400 text-[10px]">Skipped</span>
                    )}
                  </span>
                  {normalizedData.quiz && (
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      {normalizedData.quiz.title} ({normalizedData.quiz.questions_count} questions, {normalizedData.quiz.duration_minutes} mins)
                    </p>
                  )}
                </div>

              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsPreviewOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleInitiateImport}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold shadow-lg shadow-amber-500/25 flex items-center gap-2"
              >
                Confirm & Import Form Data
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>
      )}

      {/* RE-IMPORT REPLACE CONFIRMATION MODAL */}
      {showReplaceConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 text-amber-600 dark:text-amber-500">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Existing Form Data Warning
              </h3>
            </div>

            <p className="text-slate-600 dark:text-slate-300 text-xs">
              You already have form data loaded in the editor. Importing this JSON file will replace your active form fields for all imported sections ({normalizedData?.importedSections.join(', ')}).
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowReplaceConfirm(false)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeImport}
                className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-md shadow-rose-600/20"
              >
                Replace Existing Data
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
