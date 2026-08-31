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
  AlertCircle,
  Play,
  Layers,
  FileEdit,
  ShieldCheck
} from 'lucide-react';

export const UPSCMockTests: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'prelims' | 'mains'>('prelims');

  const prelimsMocks = [
    {
      id: 'mock-p-1',
      title: 'UPSC CSE Prelims GS 1 — All India Full Mock #1',
      type: 'Full Length CBT Simulation',
      questions: 100,
      marks: 200,
      duration: 120,
      negative: 0.66,
      badge: 'Merit Determining',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      desc: 'Complete GS Paper 1 syllabus coverage with modern statement-based elimination questions and live percentile rankings.',
    },
    {
      id: 'mock-p-2',
      title: 'UPSC CSAT (Paper II) — Full Speed Simulation #1',
      type: 'Full Length CBT Simulation',
      questions: 80,
      marks: 200,
      duration: 120,
      negative: 0.83,
      badge: '33% Qualifying Target',
      badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      desc: 'Real exam pattern with 27 Comprehensions, 30 Logical Reasoning, and 23 Numeracy/DI questions under strict countdown.',
    },
    {
      id: 'mock-p-3',
      title: 'Indian Polity & Constitution — Sectional Test #1',
      type: 'Subject Mastery Drill',
      questions: 50,
      marks: 100,
      duration: 60,
      negative: 0.66,
      badge: 'High Yield',
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
      desc: 'Articles, Fundamental Rights, Federalism, Parliamentary committees, Judicial reviews & statutory bodies.',
    },
    {
      id: 'mock-p-4',
      title: 'Environment & Climate Treaties — Sectional Test #1',
      type: 'Subject Mastery Drill',
      questions: 50,
      marks: 100,
      duration: 60,
      negative: 0.66,
      badge: 'High Yield',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      desc: 'IUCN Red List species, Ramsar wetlands, COP agreements, Wildlife Protection Act & national parks.',
    }
  ];

  const mainsMocks = [
    {
      id: 'mock-m-1',
      title: 'Essay Full-Length Mock Test (Paper I)',
      type: 'Descriptive Simulation',
      questions: 2,
      marks: 250,
      duration: 180,
      badge: 'Philosophical & Socio-Economic',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      desc: 'Section A & Section B prompt selections with self-evaluation rubrics and topper model frameworks.',
    },
    {
      id: 'mock-m-2',
      title: 'General Studies I (Heritage, History, Geography, Society)',
      type: 'Descriptive Simulation',
      questions: 20,
      marks: 250,
      duration: 180,
      badge: '10M & 15M Pattern',
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
      desc: '10 questions (150 words) + 10 questions (250 words) adhering strictly to the official UPSC question-cum-answer booklet format.',
    },
    {
      id: 'mock-m-3',
      title: 'General Studies II (Polity, Governance, Social Justice, IR)',
      type: 'Descriptive Simulation',
      questions: 20,
      marks: 250,
      duration: 180,
      badge: '10M & 15M Pattern',
      badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      desc: 'Contemporary constitutional issues, federal disputes, regulatory agencies, and multilateral diplomacy.',
    },
    {
      id: 'mock-m-4',
      title: 'General Studies IV (Ethics, Integrity, Aptitude & Case Studies)',
      type: 'Descriptive Simulation',
      questions: 18,
      marks: 250,
      duration: 180,
      badge: '6 Real Case Studies',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
      desc: 'Section A theory + Section B complex administrative case studies with ethical dilemma resolutions.',
    }
  ];

  return (
    <section id="mock-tests-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              Realistic Testing Series
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            UPSC Mock Test Series
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Simulate actual UPSC examination conditions with timed Prelims CBT tests and Mains descriptive answer-writing drills.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
          <button
            onClick={() => setActiveTab('prelims')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'prelims'
                ? 'bg-amber-500 text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            PRELIMS MOCKS (CBT)
          </button>
          <button
            onClick={() => setActiveTab('mains')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'mains'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            MAINS MOCKS (Descriptive)
          </button>
        </div>
      </div>

      {/* Mock Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {(activeTab === 'prelims' ? prelimsMocks : mainsMocks).map((test) => (
          <div
            key={test.id}
            className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-amber-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${test.badgeColor}`}>
                  {test.badge}
                </span>
                <span className="text-xs font-bold text-slate-500">
                  {test.type}
                </span>
              </div>

              <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-amber-700 transition-colors">
                {test.title}
              </h3>

              <p className="text-xs text-slate-600 leading-relaxed">
                {test.desc}
              </p>

              {/* Metrics */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80 text-xs">
                <div className="p-2 rounded-lg bg-white border border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 block font-bold">QUESTIONS</span>
                  <span className="font-black text-slate-900">{test.questions}</span>
                </div>
                <div className="p-2 rounded-lg bg-white border border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 block font-bold">MARKS</span>
                  <span className="font-black text-amber-600">{test.marks} M</span>
                </div>
                <div className="p-2 rounded-lg bg-white border border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 block font-bold">DURATION</span>
                  <span className="font-black text-slate-900">{test.duration} Min</span>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href="/mock-tests"
                className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-xs ${
                  activeTab === 'prelims'
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Attempt Test Series</span>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default UPSCMockTests;
