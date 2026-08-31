'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Zap, 
  CheckCircle2, 
  HelpCircle, 
  ArrowRight, 
  Sparkles, 
  Eye, 
  EyeOff,
  Flame,
  Clock
} from 'lucide-react';
import { MathRenderer } from '@/components/ui/MathRenderer';

export const NEETQuickPractice: React.FC = () => {
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isSolutionOpen, setIsSolutionOpen] = useState(false);

  // Authentic NEET Question of the Day
  const qotd = {
    subject: 'Physics • Ray Optics',
    year: 'NEET UG 2024 Official',
    questionText: 'A ray of monochromatic light is incident on an equilateral prism of refractive index $\\mu = \\sqrt{3}$ at the minimum deviation angle. What is the angle of incidence $i$?',
    options: [
      { key: 'A', text: '45°' },
      { key: 'B', text: '60°' },
      { key: 'C', text: '30°' },
      { key: 'D', text: '75°' },
    ],
    correctKey: 'B',
    explanation: 'For an equilateral prism, the prism angle $A = 60^\\circ$.\n\nAt minimum deviation condition ($\\delta = \\delta_m$):\n$$r = \\frac{A}{2} = \\frac{60^\\circ}{2} = 30^\\circ$$\n\nApplying Snell\'s Law at the first refracting surface:\n$$\\mu = \\frac{\\sin i}{\\sin r} \\implies \\sqrt{3} = \\frac{\\sin i}{\\sin 30^\\circ} \\implies \\sin i = \\sqrt{3} \\times \\frac{1}{2} = \\frac{\\sqrt{3}}{2} \\implies i = 60^\\circ$$\n\nTherefore, the angle of incidence is **60°**.',
    difficulty: 'Moderate'
  };

  const handleSelect = (key: string) => {
    setSelectedOption(key);
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
              <Flame className="w-3.5 h-3.5 text-amber-600" />
              Daily Active Practice
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            NEET Daily Drill & Question of the Day
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Build consistency with daily NCERT-standard challenges and speed tests.
          </p>
        </div>

        <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl shrink-0">
          Target: +4 Marks
        </span>
      </div>

      {/* Grid: Question Card (7 Cols) + Speed Drills (5 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Question of the Day (7 Cols) */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-slate-50/50 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs">
              <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold">
                {qotd.subject}
              </span>
              <span className="text-slate-500 font-semibold">{qotd.year}</span>
            </div>
            <span className="text-[11px] font-bold text-slate-400">Difficulty: {qotd.difficulty}</span>
          </div>

          <div className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed">
            <MathRenderer content={qotd.questionText} />
          </div>

          {/* Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {qotd.options.map((opt) => {
              const isSelected = selectedOption === opt.key;
              const isCorrect = isSolutionOpen && opt.key === qotd.correctKey;
              const isWrongSelected = isSolutionOpen && isSelected && opt.key !== qotd.correctKey;

              return (
                <button
                  key={opt.key}
                  onClick={() => handleSelect(opt.key)}
                  className={`p-3 rounded-xl border text-left text-xs font-semibold flex items-center gap-3 transition-all ${
                    isCorrect
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-950 ring-1 ring-emerald-400/30'
                      : isWrongSelected
                      ? 'bg-rose-50 border-rose-400 text-rose-950'
                      : isSelected
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-950'
                      : 'bg-white hover:bg-slate-100/80 border-slate-200 text-slate-800'
                  }`}
                >
                  <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                    isCorrect
                      ? 'bg-emerald-600 text-white'
                      : isWrongSelected
                      ? 'bg-rose-600 text-white'
                      : isSelected
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 border border-slate-200 text-slate-700'
                  }`}>
                    {opt.key}
                  </span>
                  <span className="flex-1">{opt.text}</span>
                </button>
              );
            })}
          </div>

          {/* Solution Trigger */}
          <div className="pt-2 flex items-center justify-between border-t border-slate-200/80">
            <button
              onClick={() => setIsSolutionOpen(!isSolutionOpen)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700"
            >
              {isSolutionOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{isSolutionOpen ? 'Hide Verified Solution' : 'View Step-by-Step Solution'}</span>
            </button>
            <span className="text-[11px] text-slate-400">+4 / -1 Marking Standard</span>
          </div>

          {isSolutionOpen && (
            <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 text-xs text-slate-800 space-y-2 animate-in fade-in duration-150">
              <div className="flex items-center gap-1.5 text-indigo-900 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Correct Option: ({qotd.correctKey})</span>
              </div>
              <div className="leading-relaxed text-slate-700 pl-5">
                <MathRenderer content={qotd.explanation} />
              </div>
            </div>
          )}
        </div>

        {/* Right: Rapid 10-Minute Speed Drills (5 Cols) */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-gradient-to-br from-indigo-50/50 to-white border border-indigo-200 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-800 bg-indigo-100 px-2.5 py-1 rounded-md">
                10-Minute Rapid Drills
              </span>
              <span className="text-xs font-bold text-slate-500">Instant Scoring</span>
            </div>

            <h3 className="text-lg font-black text-slate-900">
              Subject-Wise Speed Boosters
            </h3>

            <div className="space-y-2 text-xs">
              {[
                { name: 'Physics Mechanics Speed Drill', q: '15 Qs', time: '12 Mins' },
                { name: 'Organic Chemistry Reactions Drill', q: '20 Qs', time: '10 Mins' },
                { name: 'Botany Genetics High-Yield Test', q: '25 Qs', time: '15 Mins' },
                { name: 'Human Physiology Rapid MCQ Set', q: '25 Qs', time: '15 Mins' },
              ].map((drill, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between shadow-2xs hover:border-indigo-300 transition-colors"
                >
                  <span className="font-semibold text-slate-800">{drill.name}</span>
                  <span className="text-[11px] font-bold text-indigo-700">{drill.q} • {drill.time}</span>
                </div>
              ))}
            </div>
          </div>

          <Link
            href="/pyqs"
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-xs"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Launch Interactive Practice Room</span>
          </Link>
        </div>

      </div>

    </section>
  );
};

export default NEETQuickPractice;
