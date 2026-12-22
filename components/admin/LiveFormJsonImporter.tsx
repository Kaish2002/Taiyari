'use client';

import React, { useState, useRef } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Braces,
  CheckCircle2,
  Download,
  Eye,
  Info,
  RefreshCw,
  ShieldAlert,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  validateLiveFormJson,
  ValidationResult,
  ValidationIssue,
  SUPPORTED_SCHEMA_VERSION,
} from '@/lib/live-forms/liveFormSchema';
import { normalizeLiveFormJson, NormalizedFormState } from '@/lib/live-forms/liveFormNormalizer';
import { generateLiveFormTemplateJson } from '@/lib/live-forms/templateGenerator';
import { btn } from './live-forms/editorUi';

interface LiveFormJsonImporterProps {
  onImportConfirmed: (normalized: NormalizedFormState) => void;
  hasExistingData: boolean;
  /** Set when the admin came here to import, so the drop area stands out. */
  isProminent?: boolean;
}

export default function LiveFormJsonImporter({
  onImportConfirmed,
  hasExistingData,
  isProminent = false,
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
    // The same file can be chosen again after it was corrected
    e.target.value = '';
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
    handleClear();
  };

  return (
    <section
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      aria-label="Import from a JSON file"
      className={`mb-5 rounded-2xl border border-dashed text-[13px] transition-colors ${
        isDragging ? 'border-brand-500 bg-brand-50' : isProminent && !validationResult ? 'border-brand-400 bg-brand-50/50' : 'border-slate-300 bg-white'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileChange}
        className="hidden"
      />

      {(!validationResult || loading) && (
        <div className={`flex flex-col gap-3 px-4 sm:flex-row sm:items-center ${isProminent ? 'py-7 sm:px-6' : 'py-3.5'}`}>
          <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white sm:flex">
            {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Braces className="h-4 w-4" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-slate-900">{loading ? 'Checking the file' : isDragging ? 'Drop the file to check it' : 'Fill the form from a JSON file'}</p>
            <p className="text-slate-500">Drop a file here or choose one. You see what is in it before anything changes.</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={handleDownloadTemplate} className={btn.small}>
              <Download className="h-4 w-4" /> Template
            </button>
            <button type="button" disabled={loading} onClick={() => fileInputRef.current?.click()} className={btn.small}>
              <Upload className="h-4 w-4" /> Choose file
            </button>
          </div>
        </div>
      )}

      {importError && (
        <div className="mx-4 mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-900">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">This file could not be read</p>
            <p className="mt-0.5 break-words text-rose-800">{importError}</p>
          </div>
          <button type="button" onClick={handleClear} aria-label="Dismiss" className="rounded-lg p-1 text-rose-600 hover:bg-rose-100"><X className="h-4 w-4" /></button>
        </div>
      )}

      {validationResult && !loading && (
        <div className="space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              {validationResult.canImport ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" /> : <XCircle className="h-5 w-5 shrink-0 text-rose-600" />}
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">{fileName}</p>
                <p className="text-slate-500">{validationResult.canImport ? 'Ready to import' : 'Fix the errors below, then choose the file again'}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={handleClear} className={btn.small}>Another file</button>
              {validationResult.canImport && (
                <button type="button" onClick={() => setIsPreviewOpen(true)} className={`${btn.primary} !h-9 !text-[13px]`}><Eye className="h-4 w-4" /> Review and import</button>
              )}
            </div>
          </div>

          {validationResult.summary.importedSections.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {validationResult.summary.importedSections.map((sec) => (
                <li key={sec} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  {sec}
                  {sec === 'Cutoff Trends' && ` (${validationResult.summary.cutoffEntriesCount})`}
                  {sec === 'Official Documents' && ` (${validationResult.summary.documentsCount})`}
                  {sec === 'Lifecycle' && ` (${validationResult.summary.lifecycleEventsCount})`}
                  {sec === 'Quiz Config' && ` (${validationResult.summary.quizQuestionsCount})`}
                </li>
              ))}
            </ul>
          )}

          {[
            { items: validationResult.errors, title: 'Errors that stop the import', cls: 'border-rose-200 bg-rose-50 text-rose-900', icon: XCircle },
            { items: validationResult.warnings, title: 'Worth checking', cls: 'border-amber-200 bg-amber-50 text-amber-900', icon: AlertTriangle },
            { items: validationResult.info, title: 'Good to know', cls: 'border-slate-200 bg-slate-50 text-slate-700', icon: Info },
          ].filter((group) => group.items.length > 0).map((group) => (
            <div key={group.title} className={`rounded-xl border p-3 ${group.cls}`}>
              <p className="flex items-center gap-2 font-semibold"><group.icon className="h-4 w-4 shrink-0" /> {group.title}</p>
              <ul className="mt-1.5 list-inside list-disc space-y-1 pl-1">
                {group.items.map((item, i) => <li key={i} className="break-words">{item.message}</li>)}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* IMPORT PREVIEW MODAL */}
      {isPreviewOpen && normalizedData && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="font-display font-bold text-slate-900 text-base">
                  What this file adds
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPreviewOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4 flex-1 text-xs">
              
              {/* AI Safety Warning Banner */}
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Check these against the official notice</p>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Dates, links, fees and cutoffs written by an AI tool can be wrong.
                  </p>
                </div>
              </div>

              {/* Sections Breakdown Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                
                {/* Overview Card */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5">
                  <span className="font-semibold text-slate-900 flex items-center justify-between">
                    Overview Section
                    {normalizedData.title ? (
                      <span className="text-emerald-600 text-xs">Ready</span>
                    ) : (
                      <span className="text-slate-400 text-xs">Skipped</span>
                    )}
                  </span>
                  {normalizedData.title && (
                    <div className="text-xs text-slate-600 space-y-0.5">
                      <p><strong className="text-slate-800">Title:</strong> {normalizedData.title}</p>
                      <p><strong className="text-slate-800">Org:</strong> {normalizedData.organization}</p>
                      <p><strong className="text-slate-800">Category:</strong> {normalizedData.category}</p>
                      <p><strong className="text-slate-800">Vacancies:</strong> {normalizedData.vacancies || 'N/A'}</p>
                      <p><strong className="text-slate-800">Fee:</strong> {normalizedData.applicationFee}</p>
                    </div>
                  )}
                </div>

                {/* Cutoff Trends Card */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5">
                  <span className="font-semibold text-slate-900 flex items-center justify-between">
                    Cutoff Trends
                    {normalizedData.cutoffDatasets ? (
                      <span className="text-emerald-600 text-xs">
                        {normalizedData.cutoffDatasets.length} Dataset(s)
                      </span>
                    ) : (
                      <span className="text-slate-400 text-xs">Skipped</span>
                    )}
                  </span>
                  {normalizedData.cutoffDatasets && (
                    <div className="text-xs text-slate-600 space-y-0.5">
                      <p>
                        Total Cutoff Records:{' '}
                        <strong className="text-slate-800">
                          {normalizedData.cutoffDatasets.reduce((acc, ds) => acc + (ds.records?.length || 0), 0)} entries
                        </strong>
                      </p>
                      <ul className="list-disc list-inside text-xs text-slate-500">
                        {normalizedData.cutoffDatasets.map((ds, i) => (
                          <li key={i} className="truncate">{ds.title} ({ds.records.length} recs)</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Exam Guide Card */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5">
                  <span className="font-semibold text-slate-900 flex items-center justify-between">
                    Exam Guide
                    {normalizedData.examGuide ? (
                      <span className="text-emerald-600 text-xs">Configured</span>
                    ) : (
                      <span className="text-slate-400 text-xs">Skipped</span>
                    )}
                  </span>
                  {normalizedData.examGuide && (
                    <p className="text-xs text-slate-600 truncate">
                      {normalizedData.examGuide.title}
                    </p>
                  )}
                </div>

                {/* Official Documents Card */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5">
                  <span className="font-semibold text-slate-900 flex items-center justify-between">
                    Official Documents
                    {normalizedData.documents ? (
                      <span className="text-emerald-600 text-xs">
                        {normalizedData.documents.length} File(s)
                      </span>
                    ) : (
                      <span className="text-slate-400 text-xs">Skipped</span>
                    )}
                  </span>
                  {normalizedData.documents && (
                    <ul className="list-disc list-inside text-xs text-slate-600 space-y-0.5">
                      {normalizedData.documents.map((doc, i) => (
                        <li key={i} className="truncate">{doc.title}</li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Lifecycle Updates Card */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5">
                  <span className="font-semibold text-slate-900 flex items-center justify-between">
                    Lifecycle Timeline
                    {normalizedData.updates ? (
                      <span className="text-emerald-600 text-xs">
                        {normalizedData.updates.length} Stage(s)
                      </span>
                    ) : (
                      <span className="text-slate-400 text-xs">Skipped</span>
                    )}
                  </span>
                  {normalizedData.updates && (
                    <ul className="list-disc list-inside text-xs text-slate-600 space-y-0.5">
                      {normalizedData.updates.map((upd, i) => (
                        <li key={i} className="truncate">{upd.stage} ({upd.status})</li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Quiz Config Card */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5">
                  <span className="font-semibold text-slate-900 flex items-center justify-between">
                    Quiz Practice Config
                    {normalizedData.quiz ? (
                      <span className="text-emerald-600 text-xs">Active</span>
                    ) : (
                      <span className="text-slate-400 text-xs">Skipped</span>
                    )}
                  </span>
                  {normalizedData.quiz && (
                    <p className="text-xs text-slate-600">
                      {normalizedData.quiz.title} ({normalizedData.quiz.questions_count} questions, {normalizedData.quiz.duration_minutes} mins)
                    </p>
                  )}
                </div>

              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsPreviewOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleInitiateImport}
                className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold flex items-center gap-2"
              >
                Import into the form
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>
      )}

      {/* RE-IMPORT REPLACE CONFIRMATION MODAL */}
      {showReplaceConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 text-amber-600">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="font-bold text-slate-900 text-base">
                Replace what is in the form?
              </h3>
            </div>

            <p className="text-slate-600 text-xs">
              The form already has details in it. Importing replaces these sections: {normalizedData?.importedSections.join(', ')}.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowReplaceConfirm(false)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeImport}
                className="px-4 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold"
              >
                Replace
              </button>
            </div>
          </div>
        </div>
      )}

    </section>
  );
}
