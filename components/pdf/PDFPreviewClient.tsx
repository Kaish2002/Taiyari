'use client';

import React, { useState } from 'react';
import { Printer, Eye, EyeOff, Sparkles, CheckSquare, Layers, Shield } from 'lucide-react';
import { PdfDocumentData } from '@/lib/pdf/types';
import { PDFDocument } from './PDFDocument';

interface PDFPreviewClientProps {
  initialData: PdfDocumentData;
}

export const PDFPreviewClient: React.FC<PDFPreviewClientProps> = ({ initialData }) => {
  const [includeExplanations, setIncludeExplanations] = useState(true);
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true);
  const [includeWatermark, setIncludeWatermark] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="pdf-preview-root min-h-screen bg-slate-200/90 py-6 px-2 sm:px-4 text-slate-900 font-sans">

      {/* 1. Floating Preview Controls Toolbar (Hidden in Print) */}
      <div className="max-w-[210mm] mx-auto bg-white rounded-xl border border-slate-300 shadow-md p-3 mb-6 sticky top-4 z-50 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center space-x-2">
          <span className="w-7 h-7 rounded-lg bg-indigo-700 text-white font-black text-xs flex items-center justify-center shadow-xs">
            TB
          </span>
          <div>
            <div className="text-xs font-black text-slate-900 leading-tight">
              {initialData.meta.examName} {initialData.meta.tier} ({initialData.meta.year})
            </div>
            <div className="text-[10px] font-bold text-slate-500">
              {initialData.meta.shift} • {initialData.meta.totalQuestions} Questions (Real Database Feed)
            </div>
          </div>
        </div>

        {/* Action Toggles */}
        <div className="flex items-center flex-wrap gap-2 text-xs font-bold">
          <button
            type="button"
            onClick={() => setIncludeExplanations(!includeExplanations)}
            className={`px-3 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 ${
              includeExplanations
                ? 'bg-indigo-50 border-indigo-200 text-indigo-800'
                : 'bg-slate-100 border-slate-200 text-slate-500'
            }`}
          >
            {includeExplanations ? <Eye className="w-3.5 h-3.5 text-indigo-600" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
            <span>Explanations</span>
          </button>

          <button
            type="button"
            onClick={() => setIncludeAnswerKey(!includeAnswerKey)}
            className={`px-3 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 ${
              includeAnswerKey
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-slate-100 border-slate-200 text-slate-500'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5 text-emerald-600" />
            <span>Answer Key</span>
          </button>

          <button
            type="button"
            onClick={() => setIncludeWatermark(!includeWatermark)}
            className={`px-3 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 ${
              includeWatermark
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-slate-100 border-slate-200 text-slate-500'
            }`}
          >
            <Shield className="w-3.5 h-3.5 text-amber-600" />
            <span>Watermark</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white flex items-center gap-2 shadow-sm transition-all"
          >
            <Printer className="w-3.5 h-3.5 text-indigo-300" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* 2. A4 Document Canvas */}
      <div className="max-w-[210mm] mx-auto bg-white shadow-2xl rounded-sm print:shadow-none print:max-w-none print:m-0">
        <PDFDocument
          data={initialData}
          options={{
            includeExplanations,
            includeAnswerKey,
            includeWatermark,
            watermarkText: 'TAIYARI BOOK • WWW.TAIYARIBOOK.COM',
          }}
          logoSrc="/logo.png"
        />
      </div>
    </div>
  );
};
