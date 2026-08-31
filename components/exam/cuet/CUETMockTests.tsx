'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Clock, 
  Award, 
  FileText, 
  ArrowRight, 
  CheckCircle2, 
  Sparkles, 
  Play,
  Layers,
  BookOpen
} from 'lucide-react';

export const CUETMockTests: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<'all' | 'language' | 'domain' | 'gat' | 'chapter'>('all');

  const mockTests = [
    {
      id: 'mock-1',
      title: 'CUET UG English Language — Full Length CBT Mock #1',
      category: 'language',
      type: 'Full Subject Mock',
      questions: 50,
      marks: 250,
      duration: 60,
      negative: '-1 Mark',
      subject: 'English (Code 101)',
      difficulty: 'Moderate',
      badge: 'Language Section IA',
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
      desc: '3 Reading Comprehension passages (Factual, Narrative, Literary) + 20 Vocabulary & Grammar MCQs under 60-minute countdown.',
    },
    {
      id: 'mock-2',
      title: 'CUET UG Physics — NCERT Class 12 Complete Mock #1',
      category: 'domain',
      type: 'Domain Subject Mock',
      questions: 50,
      marks: 250,
      duration: 60,
      negative: '-1 Mark',
      subject: 'Physics (Code 319)',
      difficulty: 'Standard NTA Level',
      badge: 'Domain Section II',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      desc: 'Full NCERT Class 12 syllabus: Electrostatics, Magnetism, Optics, Modern Physics, and Semiconductor Devices with instant solutions.',
    },
    {
      id: 'mock-3',
      title: 'CUET UG Mathematics / Applied Math — Full Test #1',
      category: 'domain',
      type: 'Domain Subject Mock',
      questions: 50,
      marks: 250,
      duration: 60,
      negative: '-1 Mark',
      subject: 'Mathematics (Code 316)',
      difficulty: 'High Speed Required',
      badge: 'Domain Section II',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      desc: 'Calculus, Matrices, Vectors, 3D Geometry, and Linear Programming matching exact NTA 50-compulsory questions format.',
    },
    {
      id: 'mock-4',
      title: 'CUET UG General Aptitude Test (GAT) — Full Mock #1',
      category: 'gat',
      type: 'GAT Full Simulation',
      questions: 50,
      marks: 250,
      duration: 60,
      negative: '-1 Mark',
      subject: 'GAT (Code 501)',
      difficulty: 'Moderate',
      badge: 'Section III GAT',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
      desc: 'Balanced mix of General Knowledge, Current Affairs, Mental Ability, Numerical Ability, and Logical/Analytical Reasoning.',
    },
    {
      id: 'mock-5',
      title: 'CUET UG Economics — Micro & Macro NCERT Drill',
      category: 'domain',
      type: 'Domain Subject Mock',
      questions: 50,
      marks: 250,
      duration: 60,
      negative: '-1 Mark',
      subject: 'Economics (Code 309)',
      difficulty: 'Moderate',
      badge: 'Domain Section II',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      desc: 'National Income Accounting, Government Budget, Money and Banking, and Indian Economic Development.',
    },
    {
      id: 'mock-6',
      title: 'CUET UG Chemistry — Solutions & Electrochemistry Unit Test',
      category: 'chapter',
      type: 'Chapter / Topic Test',
      questions: 25,
      marks: 125,
      duration: 30,
      negative: '-1 Mark',
      subject: 'Chemistry (Code 306)',
      difficulty: 'Targeted Practice',
      badge: 'Chapter Test',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      desc: 'Focused 25-question speed test on Raoult law, Colligative properties, Nernst equation, and Kohlrausch law.',
    }
  ];

  const filteredMocks = activeCategory === 'all'
    ? mockTests
    : mockTests.filter((m) => m.category === activeCategory);

  return (
    <section id="mock-tests-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Clock className="w-3.5 h-3.5 text-indigo-600" />
              CBT Interface Simulation
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            CUET UG Mock Test Series
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Simulate real NTA testing conditions with 50 questions, 60 minutes, and +5 / -1 marking scheme.
          </p>
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {([
            { id: 'all', label: 'All Mocks' },
            { id: 'language', label: 'Language Mocks' },
            { id: 'domain', label: 'Domain Mocks' },
            { id: 'gat', label: 'GAT Mocks' },
            { id: 'chapter', label: 'Chapter Tests' },
          ] as const).map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeCategory === cat.id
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredMocks.map((test) => (
          <div
            key={test.id}
            className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${test.badgeColor}`}>
                  {test.badge}
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  {test.difficulty}
                </span>
              </div>

              <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-indigo-600 transition-colors">
                {test.title}
              </h3>

              <p className="text-xs text-slate-600 leading-relaxed">
                {test.desc}
              </p>

              {/* Metrics Grid: Questions, Marks, Duration */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80 text-xs">
                <div className="p-2 rounded-lg bg-white border border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 block font-bold">QUESTIONS</span>
                  <span className="font-black text-slate-900">{test.questions}</span>
                </div>
                <div className="p-2 rounded-lg bg-white border border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 block font-bold">MAX MARKS</span>
                  <span className="font-black text-indigo-600">{test.marks} M</span>
                </div>
                <div className="p-2 rounded-lg bg-white border border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 block font-bold">TIME</span>
                  <span className="font-black text-slate-900">{test.duration} Min</span>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href="/mock-tests"
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-xs"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Attempt Test in CBT Mode</span>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default CUETMockTests;
