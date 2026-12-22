'use client';

import React, { useState } from 'react';
import {
  FileUp,
  Sparkles,
  Download,
  Save,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { postFileForm } from '@/lib/uploads/postFileForm';

interface OcrQuestion {
  question_number: number;
  question_text: string;
  question_text_hi?: string | null;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correct_option: 'A' | 'B' | 'C' | 'D' | '';
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  subject?: string;
  topic?: string;
}

export default function AdminOcrPage() {
  const [file, setFile] = useState<File | null>(null);
  const [examName, setExamName] = useState('');
  const [subject, setSubject] = useState('');
  const [language, setLanguage] = useState<'en' | 'hi' | 'bilingual'>('en');

  // Branding & PDF options
  const [title, setTitle] = useState('Digitized Question Paper');
  const [year, setYear] = useState(new Date().getFullYear());
  const [copyrightText, setCopyrightText] = useState('© Taiyari. All Rights Reserved.');
  const [watermarkText, setWatermarkText] = useState('TAIYARI.IN');
  const [includeExplanations, setIncludeExplanations] = useState(true);
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true);
  const [includeWatermark, setIncludeWatermark] = useState(true);

  const [questions, setQuestions] = useState<OcrQuestion[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setStatusMessage({ type: 'error', text: 'Please select a PDF file first.' });
      return;
    }

    setExtracting(true);
    setStatusMessage(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('examName', examName);
      formData.append('subject', subject);
      formData.append('language', language);

      const res = await postFileForm('/api/admin/ocr/extract', formData, 'ocr');

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to extract questions from PDF.');
      }

      setQuestions(data.questions || []);
      if (data.detectedTitle) {
        setTitle(data.detectedTitle);
      }
      setStatusMessage({
        type: 'success',
        text: `Successfully extracted ${data.questions?.length || 0} questions from "${file.name}".`,
      });
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'OCR extraction failed.' });
    } finally {
      setExtracting(false);
    }
  };

  const handleSaveToBank = async () => {
    if (questions.length === 0) return;
    setSaving(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/admin/ocr/save-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questions,
          year,
          source: 'ocr_import',
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save questions.');
      }

      setStatusMessage({
        type: 'success',
        text: `Saved ${data.savedCount} of ${data.totalAttempted} questions to the Question Bank (status: draft).`,
      });
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to save questions.' });
    } finally {
      setSaving(false);
    }
  };

  const handleGeneratePdf = async () => {
    if (questions.length === 0) return;
    setGeneratingPdf(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/admin/ocr/generate-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          examName: examName || title,
          year,
          copyrightText,
          watermarkText,
          includeExplanations,
          includeAnswerKey,
          includeWatermark,
          questions,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to generate branded PDF.');
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'taiyari-ocr'}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      setStatusMessage({
        type: 'success',
        text: 'Branded digital PDF generated and downloaded!',
      });
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'PDF generation failed.' });
    } finally {
      setGeneratingPdf(false);
    }
  };

  const updateQuestion = (index: number, patch: Partial<OcrQuestion>) => {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  };

  const updateOption = (index: number, key: 'A' | 'B' | 'C' | 'D', value: string) => {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === index ? { ...q, options: { ...q.options, [key]: value } } : q
      )
    );
  };

  const removeQuestion = (index: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-indigo-600" />
            PDF OCR &amp; Digital Branded PDF Generator
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Upload any scanned or digital question paper PDF, extract MCQs with Gemini AI, store them in your Question Bank, and export a clean branded PDF.
          </p>
        </div>
      </div>

      {/* Status Banner */}
      {statusMessage && (
        <div
          className={`flex items-center gap-3 p-4 rounded-xl border text-sm ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Upload & Branding Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Step 1: Upload PDF */}
        <form
          onSubmit={handleExtract}
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <FileUp className="w-5 h-5 text-indigo-600" />
            1. Upload Source PDF
          </h2>

          <label className="block border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-xl p-6 text-center cursor-pointer transition-colors bg-slate-50/50">
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">
              {file ? file.name : 'Click to select a PDF file (max 20 MB)'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Supports both scanned image PDFs and digital text PDFs
            </p>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Exam Name</label>
              <input
                type="text"
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                placeholder="e.g. SSC"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Quant"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as any)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="en">English</option>
                <option value="hi">Hindi</option>
                <option value="bilingual">Bilingual</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={!file || extracting}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold py-2.5 px-4 text-sm transition-colors"
          >
            {extracting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Extracting Questions with Gemini OCR...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Extract Questions
              </>
            )}
          </button>
        </form>

        {/* Step 2: Copyright & Branding */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            2. Copyright &amp; Digital PDF Branding
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">PDF Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Year</label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Copyright Notice</label>
              <input
                type="text"
                value={copyrightText}
                onChange={(e) => setCopyrightText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Watermark Text</label>
              <input
                type="text"
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-1 text-sm text-slate-700">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeWatermark}
                onChange={(e) => setIncludeWatermark(e.target.checked)}
                className="rounded border-slate-300"
              />
              Show Watermark
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeAnswerKey}
                onChange={(e) => setIncludeAnswerKey(e.target.checked)}
                className="rounded border-slate-300"
              />
              Include Answer Key
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeExplanations}
                onChange={(e) => setIncludeExplanations(e.target.checked)}
                className="rounded border-slate-300"
              />
              Include Explanations
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              disabled={questions.length === 0 || saving}
              onClick={handleSaveToBank}
              className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold py-2.5 px-4 text-sm transition-colors"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save to Question Bank
            </button>
            <button
              type="button"
              disabled={questions.length === 0 || generatingPdf}
              onClick={handleGeneratePdf}
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold py-2.5 px-4 text-sm transition-colors"
            >
              {generatingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Download Branded PDF
            </button>
          </div>
        </div>
      </div>

      {/* Extracted Questions Review */}
      {questions.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              Extracted Questions ({questions.length})
            </h2>
          </div>

          <div className="space-y-4">
            {questions.map((q, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md">
                    Question {q.question_number}
                  </span>
                  <div className="flex items-center gap-3">
                    <select
                      value={q.correct_option}
                      onChange={(e) =>
                        updateQuestion(idx, { correct_option: e.target.value as any })
                      }
                      className="text-xs rounded-lg border border-slate-300 px-2 py-1 bg-white"
                    >
                      <option value="">Answer: Unknown</option>
                      <option value="A">Answer: A</option>
                      <option value="B">Answer: B</option>
                      <option value="C">Answer: C</option>
                      <option value="D">Answer: D</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => removeQuestion(idx)}
                      className="text-slate-400 hover:text-red-600 p-1"
                      title="Remove question"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <textarea
                  value={q.question_text}
                  onChange={(e) => updateQuestion(idx, { question_text: e.target.value })}
                  rows={2}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  placeholder="Question text..."
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(['A', 'B', 'C', 'D'] as const).map((optKey) => (
                    <div key={optKey} className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-500 w-5">{optKey}.</span>
                      <input
                        type="text"
                        value={q.options[optKey]}
                        onChange={(e) => updateOption(idx, optKey, e.target.value)}
                        className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                        placeholder={`Option ${optKey}`}
                      />
                    </div>
                  ))}
                </div>

                <input
                  type="text"
                  value={q.explanation}
                  onChange={(e) => updateQuestion(idx, { explanation: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700"
                  placeholder="Explanation (optional)..."
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
