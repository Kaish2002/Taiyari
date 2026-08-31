'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Clock, 
  Award, 
  Play, 
  CheckCircle2, 
  Layers, 
  Sparkles,
  Zap,
  ArrowRight
} from 'lucide-react';

export const NEETMockTests: React.FC = () => {
  const [activeFilter, setActiveFilter] = useState<'all' | 'full' | 'sectional' | 'chapter'>('all');

  const neetMocks = [
    {
      id: 'neet-mock-1',
      title: 'NEET UG 2026 All India Full Mock Test #1',
      type: 'Full Length Test',
      category: 'full',
      questions: 180,
      marks: 720,
      duration: 200,
      negative: '-1 Mark',
      badge: 'Full Syllabus 720M',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      desc: 'Complete NTA exam pattern test with 45 Physics, 45 Chemistry, 45 Botany, and 45 Zoology questions.',
      attemptUrl: '/mock-tests/55555555-5555-5555-5555-555555555504'
    },
    {
      id: 'neet-mock-2',
      title: 'NEET Biology Master 360-Mark Complete Mock',
      type: 'Sectional Test',
      category: 'sectional',
      questions: 90,
      marks: 360,
      duration: 90,
      negative: '-1 Mark',
      badge: 'Botany + Zoology',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      desc: 'High-intensity 90-question test covering NCERT Genetics, Human Physiology, Ecology, and Cell Biology.',
      attemptUrl: '/mock-tests/55555555-5555-5555-5555-555555555505'
    },
    {
      id: 'neet-mock-3',
      title: 'NEET Physics High-Yield Mechanics & Electrodynamics Mock',
      type: 'Sectional Test',
      category: 'sectional',
      questions: 45,
      marks: 180,
      duration: 50,
      negative: '-1 Mark',
      badge: 'Physics 180M',
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
      desc: 'Numerical problems on Laws of Motion, Work-Energy, Current Electricity, Magnetism, and Ray Optics.',
      attemptUrl: '/mock-tests'
    },
    {
      id: 'neet-mock-4',
      title: 'NEET Chemistry Organic Mechanisms & GOC Speed Test',
      type: 'Chapter Test',
      category: 'chapter',
      questions: 45,
      marks: 180,
      duration: 45,
      negative: '-1 Mark',
      badge: 'Organic Chemistry',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
      desc: 'Named reactions, reaction mechanisms, functional group conversions, and biomolecules questions.',
      attemptUrl: '/mock-tests'
    }
  ];

  const filteredMocks = activeFilter === 'all'
    ? neetMocks
    : neetMocks.filter((m) => m.category === activeFilter);

  return (
    <section id="mock-tests-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Clock className="w-3.5 h-3.5 text-indigo-600" />
              NTA CBT Simulation Suite
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            NEET UG Mock Test Series
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Simulate real NTA examination conditions with 180 questions, 720 marks, 200 minutes, and +4 / -1 scoring.
          </p>
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {([
            { id: 'all', label: 'All Mocks' },
            { id: 'full', label: '720M Full Mocks' },
            { id: 'sectional', label: 'Sectional Tests' },
            { id: 'chapter', label: 'Chapter Drills' },
          ] as const).map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveFilter(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeFilter === cat.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredMocks.map((test) => (
          <div
            key={test.id}
            className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${test.badgeColor}`}>
                  {test.badge}
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  {test.type}
                </span>
              </div>

              <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-indigo-600 transition-colors">
                {test.title}
              </h3>

              <p className="text-xs text-slate-600 leading-relaxed">
                {test.desc}
              </p>

              {/* Metrics */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80 text-xs">
                <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 block font-bold">QUESTIONS</span>
                  <span className="font-black text-slate-900">{test.questions} Qs</span>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 block font-bold">MAX MARKS</span>
                  <span className="font-black text-indigo-600">{test.marks} M</span>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 block font-bold">TIME</span>
                  <span className="font-black text-slate-900">{test.duration} Min</span>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href={test.attemptUrl}
                className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-xs"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start Test in CBT Mode</span>
              </Link>
            </div>
          </div>
        ))}
      </div>

    </section>
  );
};

export default NEETMockTests;
