'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Upload,
  FileCode,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  X,
  ChevronDown,
  ChevronUp,
  Download,
  Trash2,
  Edit3,
  ExternalLink,
  Layers,
  ArrowRight,
  FileText,
  Eye,
  RefreshCw,
} from 'lucide-react';
import { Exam } from '@/lib/types';
import { ExtractedQuestionData } from '@/lib/pyq/types';
import { MathRenderer } from '@/components/ui/MathRenderer';

interface StructuredImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  exams: Exam[];
  onImportComplete?: () => void;
}

async function safeParseApiResponse(res: Response): Promise<any> {
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      return await res.json();
    } catch {
      // JSON parse error fallback
    }
  }
  const text = await res.text().catch(() => '');
  return {
    error: text || `Server returned HTTP ${res.status}: ${res.statusText}`,
    success: false,
  };
}

interface ValidationSummary {

  totalQuestions: number;
  englishQuestions: number;
  hindiQuestions: number;
  validOptionsCount: number;
  questionImagesCount: number;
  optionImagesCount: number;
  explanationImagesCount: number;
  errors: string[];
  warnings: string[];
  isValid: boolean;
}

interface SuccessData {
  paperId: string;
  paperSlug: string;
  paperTitle: string;
  paperAdminCode?: string;
  jobId?: string;
  totalProcessed: number;
  updatedQuestions: number;
  insertedQuestions: number;
  replacedQuestions: number;
  archivedQuestions: number;
  uploadedImagesCount: number;
}

export function StructuredImportModal({
  isOpen,
  onClose,
  exams,
  onImportComplete,
}: StructuredImportModalProps) {
  // Paper Metadata State
  const [selectedExamId, setSelectedExamId] = useState(exams[0]?.id || '');
  const [year, setYear] = useState(new Date().getFullYear());
  const [tier, setTier] = useState('Tier 1');
  const [shift, setShift] = useState('Shift 1');
  const [examDate, setExamDate] = useState('');

  // Source Mode: 'upload' | 'paste'
  const [sourceTab, setSourceTab] = useState<'upload' | 'paste'>('upload');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pastedJson, setPastedJson] = useState('');

  // Step in Wizard: 'input' | 'preview' | 'success'
  const [wizardStep, setWizardStep] = useState<'input' | 'preview' | 'success'>('input');

  // Preview & Validation State
  const [validating, setValidating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishStatusText, setPublishStatusText] = useState('Publishing questions...');
  const [validationSummary, setValidationSummary] = useState<ValidationSummary | null>(null);
  const [parsedQuestions, setParsedQuestions] = useState<ExtractedQuestionData[]>([]);
  const [metadataConflict, setMetadataConflict] = useState<{
    hasConflict: boolean;
    details: string[];
  } | null>(null);

  // Replacement Confirmation State
  const [flaggedReplacements, setFlaggedReplacements] = useState<any[] | null>(null);

  // Success State
  const [successResult, setSuccessResult] = useState<SuccessData | null>(null);

  // UI State: active expanded question in preview
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);

  // In-modal Edit Question State
  const [editingQuestion, setEditingQuestion] = useState<{
    index: number;
    data: ExtractedQuestionData;
  } | null>(null);

  if (!isOpen) return null;

  const currentExam = exams.find((e) => e.id === selectedExamId);

  // 1. Format JSON helper for paste textarea
  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(pastedJson);
      setPastedJson(JSON.stringify(parsed, null, 2));
    } catch {
      alert('Cannot format: The text in the editor is not valid JSON.');
    }
  };

  // 2. Validate & Preview Action
  const handleValidateAndPreview = async () => {
    if (!selectedExamId) {
      alert('Please select a target exam.');
      return;
    }

    if (sourceTab === 'upload' && !selectedFile) {
      alert('Please choose a .json, .zip, or .csv file to import.');
      return;
    }

    if (sourceTab === 'paste' && !pastedJson.trim()) {
      alert('Please paste JSON questions into the editor.');
      return;
    }

    setValidating(true);
    setMetadataConflict(null);
    setFlaggedReplacements(null);

    try {
      let res: Response;

      if (sourceTab === 'upload' && selectedFile) {
        const fd = new FormData();
        fd.append('file', selectedFile);
        fd.append('exam_id', selectedExamId);
        fd.append('year', year.toString());
        fd.append('tier', tier);
        fd.append('shift', shift);
        fd.append('exam_date', examDate);
        fd.append('action', 'validate');

        res = await fetch('/api/admin/pyq/import-structured', {
          method: 'POST',
          body: fd,
        });
      } else {
        res = await fetch('/api/admin/pyq/import-structured', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            exam_id: selectedExamId,
            year,
            tier,
            shift,
            exam_date: examDate,
            json_content: pastedJson,
            action: 'validate',
          }),
        });
      }

      const data = await safeParseApiResponse(res);
      if (!res.ok) {
        throw new Error(data?.error || `Validation failed (HTTP ${res.status}).`);
      }

      setValidationSummary(data.validation);
      setParsedQuestions(data.questions || []);
      if (data.metadataConflict && data.metadataConflict.hasConflict) {
        setMetadataConflict(data.metadataConflict);
      }
      setWizardStep('preview');
    } catch (err: any) {
      alert(`Validation error: ${err.message}`);
    } finally {
      setValidating(false);
    }
  };

  // 3. Publish Action
  const handlePublish = async (confirmReplacements = false) => {
    if (parsedQuestions.length === 0) {
      alert('No valid questions available to publish.');
      return;
    }

    setPublishing(true);
    setPublishStatusText('Uploading images & reconciling questions...');

    try {
      let res: Response;

      if (sourceTab === 'upload' && selectedFile) {
        const fd = new FormData();
        fd.append('file', selectedFile);
        fd.append('exam_id', selectedExamId);
        fd.append('year', year.toString());
        fd.append('tier', tier);
        fd.append('shift', shift);
        fd.append('exam_date', examDate);
        fd.append('action', 'publish');
        if (confirmReplacements) fd.append('confirmReplacements', 'true');

        res = await fetch('/api/admin/pyq/import-structured', {
          method: 'POST',
          body: fd,
        });
      } else {
        res = await fetch('/api/admin/pyq/import-structured', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            exam_id: selectedExamId,
            year,
            tier,
            shift,
            exam_date: examDate,
            questions: parsedQuestions,
            action: 'publish',
            confirmReplacements,
          }),
        });
      }

      const data = await safeParseApiResponse(res);

      if (res.status === 409 && data?.requiresConfirmation) {
        // Flagged replacements requiring admin confirmation
        setFlaggedReplacements(data.flaggedReplacements || []);
        setPublishing(false);
        return;
      }

      if (!res.ok) {
        throw new Error(data?.error || `Failed to publish questions (HTTP ${res.status}).`);
      }


      setSuccessResult({
        paperId: data.paperId,
        paperSlug: data.paperSlug,
        paperTitle: data.paperTitle,
        paperAdminCode: data.paperAdminCode,
        jobId: data.jobId,
        totalProcessed: data.totalProcessed,
        updatedQuestions: data.updatedQuestions || 0,
        insertedQuestions: data.insertedQuestions || 0,
        replacedQuestions: data.replacedQuestions || 0,
        archivedQuestions: data.archivedQuestions || 0,
        uploadedImagesCount: data.uploadedImagesCount || 0,
      });

      setFlaggedReplacements(null);
      setWizardStep('success');
      if (onImportComplete) onImportComplete();
    } catch (err: any) {
      alert(`Publish error: ${err.message}`);
    } finally {
      setPublishing(false);
    }
  };

  // 4. Remove question from preview
  const handleRemoveQuestion = (idx: number) => {
    if (!confirm(`Remove Question #${parsedQuestions[idx]?.question_number} from this import?`)) return;
    const next = [...parsedQuestions];
    next.splice(idx, 1);
    setParsedQuestions(next);
    if (expandedIndex === idx) setExpandedIndex(null);
  };

  // 5. In-place edit question save
  const handleSaveEditedQuestion = () => {
    if (!editingQuestion) return;
    const next = [...parsedQuestions];
    next[editingQuestion.index] = editingQuestion.data;
    setParsedQuestions(next);
    setEditingQuestion(null);
  };

  // Reset entire wizard
  const handleReset = () => {
    setWizardStep('input');
    setSelectedFile(null);
    setPastedJson('');
    setValidationSummary(null);
    setParsedQuestions([]);
    setMetadataConflict(null);
    setFlaggedReplacements(null);
    setSuccessResult(null);
    setExpandedIndex(0);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-600">
              <FileCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight flex items-center space-x-2">
                <span>Import PYQ Questions</span>
                <span className="text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-brand-100 text-brand-700">
                  Structured & ZIP
                </span>
              </h2>
              <p className="text-xs text-slate-500 font-semibold">
                Import structured bilingual questions directly from JSON, CSV, or a ZIP package.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wizard Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">

          {/* ======================================================== */}
          {/* STEP 1 & 2: INPUT SCREEN                                 */}
          {/* ======================================================== */}
          {wizardStep === 'input' && (
            <div className="space-y-6">

              {/* Step 1: Paper Metadata */}
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-slate-800 text-xs uppercase tracking-wider flex items-center space-x-1.5">
                    <Layers className="w-4 h-4 text-brand-600" />
                    <span>Step 1: Paper Target & Session Metadata</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-3">
                    <label className="font-bold text-slate-700 block mb-1">Target Exam *</label>
                    <select
                      value={selectedExamId}
                      onChange={(e) => setSelectedExamId(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-bold text-xs"
                      required
                    >
                      {exams.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Exam Year *</label>
                    <input
                      type="number"
                      value={year}
                      onChange={(e) => setYear(parseInt(e.target.value, 10) || new Date().getFullYear())}
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-bold text-xs"
                      required
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Tier / Stage</label>
                    <input
                      type="text"
                      value={tier}
                      onChange={(e) => setTier(e.target.value)}
                      placeholder="e.g. Tier 1"
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-bold text-xs"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Shift</label>
                    <input
                      type="text"
                      value={shift}
                      onChange={(e) => setShift(e.target.value)}
                      placeholder="e.g. Shift 1"
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-bold text-xs"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="font-bold text-slate-700 block mb-1">Exam Date (Optional)</label>
                    <input
                      type="text"
                      value={examDate}
                      onChange={(e) => setExamDate(e.target.value)}
                      placeholder="e.g. 9 September 2024"
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-bold text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Step 2: Import Source Tabs */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setSourceTab('upload')}
                      className={`px-4 py-2 rounded-xl font-bold transition-all text-xs flex items-center space-x-1.5 ${
                        sourceTab === 'upload'
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload File (.json, .zip, .csv)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSourceTab('paste')}
                      className={`px-4 py-2 rounded-xl font-bold transition-all text-xs flex items-center space-x-1.5 ${
                        sourceTab === 'paste'
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <FileCode className="w-3.5 h-3.5" />
                      <span>Paste JSON</span>
                    </button>
                  </div>

                  {/* Sample Downloads */}
                  <div className="flex items-center space-x-2">
                    <a
                      href="/api/admin/pyq/sample-json"
                      download
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] inline-flex items-center space-x-1 transition-colors"
                    >
                      <Download className="w-3 h-3" />
                      <span>Sample JSON</span>
                    </a>
                    <a
                      href="/api/admin/pyq/sample-zip"
                      download
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] inline-flex items-center space-x-1 transition-colors"
                    >
                      <Download className="w-3 h-3" />
                      <span>Sample ZIP</span>
                    </a>
                  </div>
                </div>

                {/* TAB 1: UPLOAD FILE */}
                {sourceTab === 'upload' && (
                  <div className="border-2 border-dashed border-slate-300 rounded-3xl p-8 text-center hover:border-brand-500 transition-colors bg-slate-50/50 space-y-3">
                    <Upload className="w-10 h-10 text-slate-400 mx-auto" />
                    <div>
                      <label className="font-extrabold text-slate-800 text-sm cursor-pointer hover:text-brand-600">
                        <span>Click to choose file</span>
                        <input
                          type="file"
                          accept=".json,.zip,.csv"
                          className="hidden"
                          onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                        />
                      </label>
                      <span className="text-slate-500"> or drag and drop</span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-medium">
                      Supports questions.json, ZIP packages (with images/ directory), and questions.csv. Max 25MB.
                    </p>

                    {selectedFile && (
                      <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-brand-50 border border-brand-200 text-brand-800 font-bold text-xs mt-2">
                        <CheckCircle2 className="w-4 h-4 text-brand-600" />
                        <span>{selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)</span>
                        <button
                          type="button"
                          onClick={() => setSelectedFile(null)}
                          className="text-slate-400 hover:text-rose-600 ml-2"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: PASTE JSON */}
                {sourceTab === 'paste' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold px-1">
                      <span>Paste Taiyarii PYQ JSON generated by ChatGPT or AI structuring tool:</span>
                      <div className="space-x-2">
                        <button
                          type="button"
                          onClick={handleFormatJson}
                          className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                        >
                          Format JSON
                        </button>
                        <button
                          type="button"
                          onClick={() => setPastedJson('')}
                          className="px-2 py-1 rounded bg-slate-100 hover:bg-rose-100 text-rose-600 font-bold"
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    <textarea
                      value={pastedJson}
                      onChange={(e) => setPastedJson(e.target.value)}
                      placeholder={'{\n  "paper": {\n    "exam": "BPSC",\n    "year": 2024,\n    "tier": "Tier 1",\n    "shift": "Shift 1"\n  },\n  "questions": [\n    {\n      "question_number": 1,\n      "question_text": "Who is...",\n      "question_text_hi": "...",\n      "options": [\n        { "label": "A", "text": "..." }\n      ],\n      "correct_answer": "A",\n      "explanation": "..."\n    }\n  ]\n}'}
                      rows={12}
                      className="w-full p-3.5 rounded-2xl border border-slate-300 bg-slate-900 text-emerald-400 font-mono text-[11px] focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STEP 3: PREVIEW & VALIDATION STUDIO                      */}
          {/* ======================================================== */}
          {wizardStep === 'preview' && (
            <div className="space-y-5">
              {/* Top Banner: Paper Metadata & Session */}
              <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-brand-400">
                    Import Target Paper
                  </div>
                  <div className="text-base font-black text-white">
                    {currentExam?.name || 'Competitive Exam'}
                  </div>
                  <div className="text-xs text-slate-400 font-semibold">
                    {year} • {tier} • {shift} {examDate ? `• ${examDate}` : ''}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setWizardStep('input')}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
                  >
                    Back to Source
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePublish(false)}
                    disabled={publishing || (validationSummary ? !validationSummary.isValid : false)}
                    className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-brand-500/25 flex items-center space-x-1.5"
                  >
                    {publishing ? <span>{publishStatusText}</span> : <span>Publish Official Paper</span>}
                  </button>
                </div>
              </div>

              {/* Metadata Conflict Alert Banner */}
              {metadataConflict && metadataConflict.hasConflict && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 space-y-2">
                  <div className="font-extrabold flex items-center space-x-2 text-xs">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Paper Metadata Discrepancy Detected</span>
                  </div>
                  <ul className="list-disc list-inside text-[11px] font-semibold text-amber-800 space-y-1">
                    {metadataConflict.details.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-amber-700">
                    Questions will be published under the form values selected above ({currentExam?.name} {year} {tier} {shift}).
                  </p>
                </div>
              )}

              {/* Validation Summary Metrics */}
              {validationSummary && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-400 text-[10px] font-bold uppercase">Total Questions</div>
                    <div className="text-lg font-black text-slate-900">{validationSummary.totalQuestions}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-400 text-[10px] font-bold uppercase">Bilingual Hindi</div>
                    <div className="text-lg font-black text-emerald-600">
                      {validationSummary.hindiQuestions} / {validationSummary.totalQuestions}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-400 text-[10px] font-bold uppercase">Valid Options (4)</div>
                    <div className="text-lg font-black text-slate-900">{validationSummary.validOptionsCount}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-400 text-[10px] font-bold uppercase">Images Detected</div>
                    <div className="text-lg font-black text-indigo-600">
                      {validationSummary.questionImagesCount +
                        validationSummary.optionImagesCount +
                        validationSummary.explanationImagesCount}
                    </div>
                  </div>
                </div>
              )}

              {/* Blocking Errors Alert */}
              {validationSummary && validationSummary.errors.length > 0 && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 space-y-2">
                  <div className="font-extrabold flex items-center space-x-2 text-xs">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{validationSummary.errors.length} Critical Error(s) Blocking Publication</span>
                  </div>
                  <ul className="list-disc list-inside text-[11px] font-semibold text-rose-800 space-y-1">
                    {validationSummary.errors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Non-blocking Warnings */}
              {validationSummary && validationSummary.warnings.length > 0 && (
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-amber-900 space-y-1">
                  <div className="font-bold flex items-center space-x-2 text-[11px]">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Warnings ({validationSummary.warnings.length}):</span>
                  </div>
                  <ul className="list-disc list-inside text-[10px] text-amber-800 space-y-0.5">
                    {validationSummary.warnings.slice(0, 5).map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                    {validationSummary.warnings.length > 5 && (
                      <li className="italic text-slate-500">...and {validationSummary.warnings.length - 5} more warnings</li>
                    )}
                  </ul>
                </div>
              )}

              {/* Flagged Replacements Confirmation Dialog */}
              {flaggedReplacements && flaggedReplacements.length > 0 && (
                <div className="p-5 rounded-2xl bg-amber-100 border-2 border-amber-400 text-amber-950 space-y-3">
                  <div className="font-black text-sm flex items-center space-x-2">
                    <AlertTriangle className="w-5 h-5 text-amber-700" />
                    <span>Re-Ingestion Review Required: {flaggedReplacements.length} Question(s) Replaced</span>
                  </div>
                  <p className="text-xs font-semibold">
                    The following questions in this paper differ significantly from previously published questions at the same question numbers.
                    Confirming will <strong>archive the old questions</strong> (preserving student history) and assign <strong>brand new A-codes</strong> to the incoming questions:
                  </p>
                  <div className="max-h-40 overflow-y-auto space-y-2 bg-white/70 p-3 rounded-xl border border-amber-300">
                    {flaggedReplacements.map((fr, i) => (
                      <div key={i} className="text-[11px] space-y-0.5 border-b border-amber-200/60 pb-1.5 last:border-none">
                        <div className="font-bold text-amber-900">
                          Question #{fr.question_number} (Similarity: {fr.similarity_score}%)
                        </div>
                        <div className="text-slate-600">Old: {fr.existing_text?.slice(0, 80)}...</div>
                        <div className="text-brand-900 font-medium">New: {fr.incoming_text?.slice(0, 80)}...</div>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end space-x-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setFlaggedReplacements(null)}
                      className="px-4 py-2 rounded-xl bg-white text-slate-700 font-bold text-xs border border-slate-300"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePublish(true)}
                      className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow"
                    >
                      Confirm Replacements & Publish
                    </button>
                  </div>
                </div>
              )}

              {/* Question List Preview Cards */}
              <div className="space-y-3">
                <div className="font-extrabold text-slate-700 text-xs flex items-center justify-between">
                  <span>Questions Preview ({parsedQuestions.length})</span>
                  <span className="text-slate-400 font-normal">Click a question to inspect details</span>
                </div>

                <div className="space-y-2.5">
                  {parsedQuestions.map((q, idx) => {
                    const isExpanded = expandedIndex === idx;
                    return (
                      <div
                        key={idx}
                        className={`rounded-2xl border transition-all ${
                          isExpanded
                            ? 'border-brand-500 bg-white shadow-md ring-1 ring-brand-500/20'
                            : 'border-slate-200 bg-slate-50/70 hover:bg-white'
                        }`}
                      >
                        {/* Summary Header */}
                        <div
                          onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                          className="p-3.5 flex items-center justify-between cursor-pointer"
                        >
                          <div className="flex items-center space-x-3 overflow-hidden">
                            <span className="w-8 h-8 rounded-xl bg-brand-50 text-brand-700 font-black flex items-center justify-center shrink-0 border border-brand-200">
                              {q.question_number}
                            </span>
                            <div className="truncate font-bold text-slate-900 text-xs">
                              {q.question_text}
                            </div>
                          </div>

                          <div className="flex items-center space-x-2 shrink-0 ml-3">
                            {q.question_text_hi && (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-extrabold text-[10px] border border-emerald-200">
                                हिन्दी
                              </span>
                            )}
                            {q.question_image && (
                              <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-extrabold text-[10px] border border-indigo-200">
                                Image
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-black text-[10px]">
                              Ans: {q.correct_option}
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-slate-400" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                        </div>

                        {/* Expanded Question Card */}
                        {isExpanded && (
                          <div className="px-4 pb-4 pt-1 border-t border-slate-100 space-y-4">
                            {/* Question Statements (English + Hindi) */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                                <div className="text-[10px] font-extrabold uppercase text-slate-400">English</div>
                                <div className="text-slate-900 font-semibold text-xs leading-relaxed">
                                  <MathRenderer content={q.question_text} />
                                </div>
                              </div>

                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                                <div className="text-[10px] font-extrabold uppercase text-emerald-600">Hindi</div>
                                <div className="text-slate-800 font-medium text-xs leading-relaxed">
                                  {q.question_text_hi ? (
                                    <MathRenderer content={q.question_text_hi} />
                                  ) : (
                                    <span className="text-slate-400 italic">No Hindi translation provided</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Question Image Thumbnail */}
                            {q.question_image && (
                              <div className="space-y-1">
                                <div className="text-[10px] font-bold text-slate-400 uppercase">Question Image</div>
                                <div className="inline-block p-1 rounded-xl border border-slate-200 bg-white">
                                  <img
                                    src={q.question_image}
                                    alt="Question Diagram"
                                    className="max-h-40 rounded-lg object-contain"
                                  />
                                </div>
                              </div>
                            )}

                            {/* Options */}
                            <div className="space-y-1.5">
                              <div className="text-[10px] font-bold text-slate-400 uppercase">Options</div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {(['A', 'B', 'C', 'D'] as const).map((optKey) => {
                                  const isCorrect = q.correct_option === optKey;
                                  const optText = q.options[optKey] || '';
                                  const optTextHi = q.options_hi ? q.options_hi[optKey] : null;
                                  const optImg = q.option_images ? q.option_images[optKey] : null;

                                  return (
                                    <div
                                      key={optKey}
                                      className={`p-2.5 rounded-xl border flex items-start space-x-2 ${
                                        isCorrect
                                          ? 'border-emerald-500 bg-emerald-50/50 text-emerald-900 font-bold'
                                          : 'border-slate-200 bg-slate-50 text-slate-800 font-semibold'
                                      }`}
                                    >
                                      <span
                                        className={`w-5 h-5 rounded-md flex items-center justify-center font-black text-[10px] shrink-0 ${
                                          isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                                        }`}
                                      >
                                        {optKey}
                                      </span>
                                      <div className="flex-1 space-y-0.5 text-xs">
                                        <div>{optText}</div>
                                        {optTextHi && (
                                          <div className="text-[11px] text-slate-500 font-normal">{optTextHi}</div>
                                        )}
                                        {optImg && (
                                          <img
                                            src={optImg}
                                            alt={`Option ${optKey}`}
                                            className="max-h-20 rounded mt-1 border"
                                          />
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Explanation */}
                            <div className="p-3 rounded-xl bg-amber-50/40 border border-amber-200/60 space-y-1">
                              <div className="text-[10px] font-extrabold uppercase text-amber-700">Explanation</div>
                              <div className="text-slate-800 font-semibold text-xs leading-relaxed">
                                <MathRenderer content={q.explanation || 'Official verified solution.'} />
                              </div>
                              {q.explanation_hi && (
                                <div className="text-slate-700 font-medium text-xs pt-1 border-t border-amber-100">
                                  <MathRenderer content={q.explanation_hi} />
                                </div>
                              )}
                              {q.explanation_image && (
                                <img
                                  src={q.explanation_image}
                                  alt="Explanation Diagram"
                                  className="max-h-32 rounded-lg object-contain border mt-2"
                                />
                              )}
                            </div>

                            {/* Card Actions: Edit / Remove */}
                            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
                              <button
                                type="button"
                                onClick={() => setEditingQuestion({ index: idx, data: { ...q } })}
                                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center space-x-1"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveQuestion(idx)}
                                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs flex items-center space-x-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Remove</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STEP 4: SUCCESS SCREEN                                   */}
          {/* ======================================================== */}
          {wizardStep === 'success' && successResult && (
            <div className="py-6 text-center space-y-6">
              <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-xl font-black text-slate-900 tracking-tight">
                  PYQ Imported Successfully!
                </h3>
                <p className="text-xs text-slate-500 font-semibold mt-1">
                  Official paper created and questions reconciled into the permanent question bank.
                </p>
              </div>

              {/* Paper Session & Permanent Identity Badge */}
              <div className="p-5 rounded-3xl bg-slate-50 border border-slate-200 max-w-md mx-auto space-y-3 text-left">
                <div className="flex items-center justify-between border-b pb-2">
                  <span className="font-extrabold text-slate-800 text-xs">{successResult.paperTitle}</span>
                  {successResult.paperAdminCode && (
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-900 text-white font-mono font-black text-[11px]">
                      {successResult.paperAdminCode}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Processed</span>
                    <span className="font-black text-slate-900">{successResult.totalProcessed} MCQs</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Images Uploaded</span>
                    <span className="font-black text-indigo-600">{successResult.uploadedImagesCount}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">New Questions</span>
                    <span className="font-black text-emerald-600">+{successResult.insertedQuestions}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Updated Questions</span>
                    <span className="font-black text-blue-600">{successResult.updatedQuestions}</span>
                  </div>
                  {successResult.replacedQuestions > 0 && (
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Replaced & Archived</span>
                      <span className="font-black text-amber-600">{successResult.replacedQuestions}</span>
                    </div>
                  )}
                  {successResult.archivedQuestions > 0 && (
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Detached & Archived</span>
                      <span className="font-black text-slate-500">{successResult.archivedQuestions}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href={`/pyqs/${successResult.paperSlug}`}
                  target="_blank"
                  className="px-5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center space-x-1.5 shadow"
                >
                  <Eye className="w-4 h-4" />
                  <span>View PYQ Paper</span>
                </Link>

                {successResult.jobId && (
                  <Link
                    href={`/admin/pyqs/process/${successResult.jobId}`}
                    className="px-5 py-2.5 rounded-2xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Open Review Studio</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleReset}
                  className="px-5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center space-x-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Import Another</span>
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Wizard Footer (When in Input Step) */}
        {wizardStep === 'input' && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 font-bold hover:text-slate-900 text-xs"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleValidateAndPreview}
              disabled={validating}
              className="px-6 py-2.5 rounded-2xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-brand-500/25 flex items-center space-x-1.5 transition-all"
            >
              {validating ? <span>Validating Format...</span> : <span>Validate & Preview Questions</span>}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

      </div>

      {/* In-Modal Quick Editor */}
      {editingQuestion && (
        <div className="fixed inset-0 z-60 bg-slate-950/80 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between border-b pb-3">
              <h4 className="text-sm font-black text-slate-900">
                Edit Question #{editingQuestion.data.question_number}
              </h4>
              <button
                type="button"
                onClick={() => setEditingQuestion(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Question Statement (English)</label>
                <textarea
                  value={editingQuestion.data.question_text}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      data: { ...editingQuestion.data, question_text: e.target.value },
                    })
                  }
                  rows={3}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-medium"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Question Statement (Hindi)</label>
                <textarea
                  value={editingQuestion.data.question_text_hi || ''}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      data: { ...editingQuestion.data, question_text_hi: e.target.value },
                    })
                  }
                  rows={2}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-medium"
                />
              </div>

              {/* Options */}
              <div className="space-y-2">
                <label className="font-bold text-slate-700 block">Options & Correct Answer</label>
                {(['A', 'B', 'C', 'D'] as const).map((optKey) => (
                  <div key={optKey} className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name="editCorrectAnswer"
                      checked={editingQuestion.data.correct_option === optKey}
                      onChange={() =>
                        setEditingQuestion({
                          ...editingQuestion,
                          data: { ...editingQuestion.data, correct_option: optKey },
                        })
                      }
                      className="text-brand-600"
                    />
                    <span className="font-black text-slate-700 w-4">{optKey}</span>
                    <input
                      type="text"
                      value={editingQuestion.data.options[optKey] || ''}
                      onChange={(e) =>
                        setEditingQuestion({
                          ...editingQuestion,
                          data: {
                            ...editingQuestion.data,
                            options: { ...editingQuestion.data.options, [optKey]: e.target.value },
                          },
                        })
                      }
                      placeholder={`Option ${optKey} English`}
                      className="flex-1 p-2 rounded-xl border border-slate-200 text-xs"
                    />
                    <input
                      type="text"
                      value={editingQuestion.data.options_hi ? editingQuestion.data.options_hi[optKey] || '' : ''}
                      onChange={(e) =>
                        setEditingQuestion({
                          ...editingQuestion,
                          data: {
                            ...editingQuestion.data,
                            options_hi: {
                              ...(editingQuestion.data.options_hi || {}),
                              [optKey]: e.target.value,
                            },
                          },
                        })
                      }
                      placeholder={`Option ${optKey} Hindi`}
                      className="flex-1 p-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Explanation</label>
                <textarea
                  value={editingQuestion.data.explanation || ''}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      data: { ...editingQuestion.data, explanation: e.target.value },
                    })
                  }
                  rows={2}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-medium"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t">
              <button
                type="button"
                onClick={() => setEditingQuestion(null)}
                className="px-4 py-2 font-bold text-slate-600 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEditedQuestion}
                className="px-5 py-2 rounded-xl bg-brand-600 text-white font-bold text-xs"
              >
                Save Question
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
