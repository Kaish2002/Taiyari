'use client';

import React, { useState } from 'react';
import { 
  Wrench, 
  FileText, 
  Languages, 
  Layers, 
  CheckCircle2, 
  Award,
  ChevronRight
} from 'lucide-react';

export type SpecializedTab = 'je' | 'steno' | 'jht' | 'selection_posts';

interface SSCSpecializedExamsProps {
  /** When set, the parent controls which exam is shown and the internal switcher is hidden. */
  activeTab?: SpecializedTab;
}

export const SSCSpecializedExams: React.FC<SSCSpecializedExamsProps> = ({ activeTab }) => {
  const [internalTab, setActiveSpecialized] = useState<SpecializedTab>('je');
  const activeSpecialized = activeTab ?? internalTab;

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-800 border border-purple-200">
              <Layers className="w-3.5 h-3.5 text-purple-600" />
              Technical, Stenography & Translation Cadres
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Specialized SSC Examinations
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Dedicated recruitment frameworks for Engineering, Stenography, Translation, and Phase Selection Posts.
          </p>
        </div>

        {/* Tab Switcher */}
        {!activeTab && (
        <div className="flex max-w-full items-center bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto scrollbar-none">
          {([
            { id: 'je', label: 'SSC JE (Engineering)' },
            { id: 'steno', label: 'Stenographer (C & D)' },
            { id: 'jht', label: 'SSC JHT (Hindi Translator)' },
            { id: 'selection_posts', label: 'Selection Posts' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveSpecialized(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                activeSpecialized === tab.id
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        )}
      </div>

      {/* Dynamic Content View */}
      {activeSpecialized === 'je' && (
        <div className="p-3.5 sm:p-5 rounded-2xl bg-purple-50/30 border border-purple-200 space-y-4 animate-in fade-in duration-150">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div>
              <span className="text-[10px] font-black uppercase text-purple-800 bg-purple-100 px-2.5 py-1 rounded-md">
                SSC JE 2026 • CPWD, MES, CWC, BRO
              </span>
              <h3 className="text-xl font-black text-slate-900 mt-1">
                Junior Engineer (Civil, Mechanical & Electrical)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Two-tier Computer Based Technical Examination with discipline-specific General Engineering.
              </p>
            </div>
            <span className="text-xs font-bold text-purple-900 bg-white border border-purple-200 px-3 py-1.5 rounded-xl">
              Pay Level 6 (₹35,400)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
              <span className="font-bold text-slate-900 block">Paper-I (CBT - 200 Marks / 2 Hours)</span>
              <ul className="space-y-1 text-slate-600">
                <li>• General Intelligence & Reasoning: 50 Qs / 50 Marks</li>
                <li>• General Awareness: 50 Qs / 50 Marks</li>
                <li>• General Engineering (Civil OR Electrical OR Mechanical): 100 Qs / 100 Marks</li>
              </ul>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
              <span className="font-bold text-slate-900 block">Paper-II (Technical CBT - 300 Marks / 2 Hours)</span>
              <p className="text-slate-600">
                100 specialized technical questions (3 marks each, -1 negative mark) in candidate&apos;s registered discipline:
                <br />• <strong>Part-A:</strong> Civil & Structural Engineering
                <br />• <strong>Part-B:</strong> Electrical Engineering
                <br />• <strong>Part-C:</strong> Mechanical Engineering
              </p>
            </div>
          </div>
        </div>
      )}

      {activeSpecialized === 'steno' && (
        <div className="p-3.5 sm:p-5 rounded-2xl bg-blue-50/30 border border-blue-200 space-y-4 animate-in fade-in duration-150">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div>
              <span className="text-[10px] font-black uppercase text-blue-800 bg-blue-100 px-2.5 py-1 rounded-md">
                SSC Stenographer 2026 • Grade &apos;C&apos; & Grade &apos;D&apos;
              </span>
              <h3 className="text-xl font-black text-slate-900 mt-1">
                Stenographer Group B & Group C Cadres
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Computer Based Examination without Quantitative Aptitude, followed by mandatory Stenography Skill Test.
              </p>
            </div>
            <span className="text-xs font-bold text-blue-900 bg-white border border-blue-200 px-3 py-1.5 rounded-xl">
              Pay Level 4 & Level 6
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
              <span className="font-bold text-slate-900 block">CBE Written Test (200 Qs / 200 Marks)</span>
              <ul className="space-y-1 text-slate-600">
                <li>• General Intelligence & Reasoning: 50 Qs / 50 Marks</li>
                <li>• General Awareness: 50 Qs / 50 Marks</li>
                <li>• English Language & Comprehension: <strong>100 Qs / 100 Marks (50% Weight)</strong></li>
              </ul>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
              <span className="font-bold text-slate-900 block">Stenography Skill Test (Qualifying)</span>
              <p className="text-slate-600 leading-relaxed">
                • <strong>Grade &apos;C&apos;:</strong> 10-minute dictation @ 100 wpm (Transcription on computer: 40 min Eng / 55 min Hindi).
                <br />• <strong>Grade &apos;D&apos;:</strong> 10-minute dictation @ 80 wpm (Transcription on computer: 50 min Eng / 65 min Hindi).
              </p>
            </div>
          </div>
        </div>
      )}

      {activeSpecialized === 'jht' && (
        <div className="p-3.5 sm:p-5 rounded-2xl bg-emerald-50/30 border border-emerald-200 space-y-4 animate-in fade-in duration-150">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div>
              <span className="text-[10px] font-black uppercase text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-md">
                SSC JHT 2026 • Central Rajbhasha Services
              </span>
              <h3 className="text-xl font-black text-slate-900 mt-1">
                Junior Hindi Translator, JTO & Senior Hindi Translator
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Combined Hindi Translators Examination comprising Objective CBT Paper-I and Descriptive Translation Paper-II.
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-900 bg-white border border-emerald-200 px-3 py-1.5 rounded-xl">
              Pay Level 6 & Level 7
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
              <span className="font-bold text-slate-900 block">Paper-I (CBT - 200 Marks / 2 Hours)</span>
              <ul className="space-y-1 text-slate-600">
                <li>• General Hindi: 100 Questions / 100 Marks</li>
                <li>• General English: 100 Questions / 100 Marks</li>
                <li>• Negative marking: 0.25 marks per incorrect response.</li>
              </ul>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
              <span className="font-bold text-slate-900 block">Paper-II (Descriptive - 200 Marks / 2 Hours)</span>
              <p className="text-slate-600 leading-relaxed">
                • Translation of passages from Hindi to English & English to Hindi.
                <br />• Essay writing in Hindi and English testing linguistic and grammatical competence.
              </p>
            </div>
          </div>
        </div>
      )}

      {activeSpecialized === 'selection_posts' && (
        <div className="p-3.5 sm:p-5 rounded-2xl bg-amber-50/30 border border-amber-200 space-y-4 animate-in fade-in duration-150">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div>
              <span className="text-[10px] font-black uppercase text-amber-800 bg-amber-100 px-2.5 py-1 rounded-md">
                SSC Selection Posts • Phase-XII / Phase-XIII
              </span>
              <h3 className="text-xl font-black text-slate-900 mt-1">
                Post-Specific Central Department Recruitments
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Recruitment across 3 distinct qualification levels: Matriculation, Higher Secondary, and Graduation & Above.
              </p>
            </div>
            <span className="text-xs font-bold text-amber-900 bg-white border border-amber-200 px-3 py-1.5 rounded-xl">
              Pay Level 1 to Level 7
            </span>
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 space-y-2">
            <span className="font-bold text-slate-900 block">Key Post-Specific Examination Rules:</span>
            <p className="leading-relaxed">
              • Separate Computer Based Examinations are conducted for candidates based on educational criteria: (1) Matriculation level, (2) 10+2 level, and (3) Graduate level.
              <br />• Standard 100 Qs / 200 Marks (60 min) format with 0.50 negative marking.
              <br />• Candidate must ensure they fulfill the specific experience and educational criteria detailed in the official post code notification.
            </p>
          </div>
        </div>
      )}

    </section>
  );
};

export default SSCSpecializedExams;
