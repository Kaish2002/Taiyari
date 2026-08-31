'use client';

import React from 'react';
import { 
  Award, 
  HelpCircle, 
  CheckCircle2, 
  AlertCircle, 
  Layers, 
  TrendingUp, 
  Sparkles,
  ShieldCheck
} from 'lucide-react';

export const CUETScoreExplanation: React.FC = () => {
  return (
    <section id="score-explanation-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Award className="w-3.5 h-3.5 text-indigo-600" />
              NTA Scorecard vs University Merit
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            How CUET Scores Are Evaluated for Admission
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Understand how NTA test scores translate into university-specific merit rankings and seat allotments.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Box A: What NTA Provides */}
        <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white font-bold text-xs flex items-center justify-center">1</span>
            <h3 className="font-bold text-slate-900 text-base">What NTA Declares</h3>
          </div>
          <ul className="space-y-2 text-xs text-slate-700">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
              <span><strong>Subject-wise NTA Scorecard:</strong> Raw marks obtained out of 250 and normalized percentile scores per subject.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
              <span><strong>No Centralized AIR:</strong> NTA does NOT release an overall common All-India Rank (AIR) or universal national cutoff score.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
              <span><strong>Digital Score Sharing:</strong> NTA securely transmits candidate scores to the participating universities chosen during application.</span>
            </li>
          </ul>
        </div>

        {/* Box B: What Universities Do */}
        <div className="p-5 rounded-2xl bg-indigo-50/50 border border-indigo-200 space-y-3">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white font-bold text-xs flex items-center justify-center">2</span>
            <h3 className="font-bold text-slate-900 text-base">How Universities Calculate Merit</h3>
          </div>
          <ul className="space-y-2 text-xs text-slate-700">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Programme Mapping:</strong> The university aggregates scores only for the specific subjects required for that degree.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Example (DU B.Com Hons):</strong> Aggregate of 1 Language (200M) + Math/Accountancy (200M) + 2 Domains (400M) = <strong>800 Total Marks</strong>.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Example (BHU B.A. Arts):</strong> Language (200M) + General Aptitude Test (250M) = <strong>450 Total Marks</strong>.</span>
            </li>
          </ul>
        </div>

      </div>
    </section>
  );
};

export default CUETScoreExplanation;
