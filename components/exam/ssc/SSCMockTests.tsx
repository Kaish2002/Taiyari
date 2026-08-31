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
  Zap
} from 'lucide-react';

export const SSCMockTests: React.FC = () => {
  const [selectedExam, setSelectedExam] = useState<string>('all');

  const sscMockSeries = [
    {
      id: 'cgl-mock-1',
      examId: 'cgl',
      examName: 'SSC CGL',
      title: 'SSC CGL Tier-I All-India Live Mock Test #1',
      type: 'Tier-I Full Mock',
      questions: 100,
      marks: 200,
      duration: 60,
      negative: '-0.50 per wrong answer',
      badge: 'Tier-I Standard',
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
      desc: 'Exact 25 Qs each in Quant, Reasoning, English, and General Awareness matching latest difficulty level.',
    },
    {
      id: 'cgl-mock-2',
      examId: 'cgl',
      examName: 'SSC CGL',
      title: 'SSC CGL Tier-II (Paper-I) Section-I & II Simulation #1',
      type: 'Tier-II Merit Mock',
      questions: 130,
      marks: 390,
      duration: 120,
      negative: '-1.00 per wrong answer',
      badge: 'Tier-II Merit Focus',
      badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      desc: 'Section-I (60 Qs / 180M) + Section-II (70 Qs / 210M) + 20 Qs Computer Knowledge qualifying module.',
    },
    {
      id: 'chsl-mock-1',
      examId: 'chsl',
      examName: 'SSC CHSL',
      title: 'SSC CHSL Tier-I Complete Speed Test #1',
      type: 'Tier-I Full Mock',
      questions: 100,
      marks: 200,
      duration: 60,
      negative: '-0.50 per wrong answer',
      badge: '10+2 Standard',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      desc: 'Basic Arithmetic, General Intelligence, English, and Current Affairs timed under 60-minute countdown.',
    },
    {
      id: 'mts-mock-1',
      examId: 'mts',
      examName: 'SSC MTS',
      title: 'SSC MTS & Havaldar Session-I & II Combined CBT Mock #1',
      type: 'Session-I & II Mock',
      questions: 90,
      marks: 270,
      duration: 90,
      negative: 'Session-I: Nil | Session-II: -1 Mark',
      badge: 'Session-I & II Mode',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      desc: 'Session-I (40 Qs / 120M without negative marks) + Session-II (50 Qs / 150M with negative marks).',
    },
    {
      id: 'gd-mock-1',
      examId: 'gd',
      examName: 'SSC GD',
      title: 'SSC GD Constable Full Length 80-Question Mock #1',
      type: 'CBE Simulation',
      questions: 80,
      marks: 160,
      duration: 60,
      negative: '-0.50 per wrong answer',
      badge: '80 Qs / 160M Pattern',
      badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
      desc: '20 Questions each in Reasoning, GK, Elementary Math, and Hindi/English in 60 minutes.',
    },
    {
      id: 'cpo-mock-1',
      examId: 'cpo',
      examName: 'SSC CPO',
      title: 'SSC CPO Sub-Inspector Paper-I Full Mock #1',
      type: 'Paper-I Full Mock',
      questions: 200,
      marks: 200,
      duration: 120,
      negative: '-0.25 per wrong answer',
      badge: '200 Qs / 200M',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
      desc: 'Comprehensive 2-hour test with 50 Qs each in Reasoning, GA, Quantitative Aptitude, and English.',
    }
  ];

  const filteredMocks = selectedExam === 'all'
    ? sscMockSeries
    : sscMockSeries.filter((m) => m.examId === selectedExam);

  return (
    <section id="ssc-mocks-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Clock className="w-3.5 h-3.5 text-indigo-600" />
              Accurate Computerized CBT Simulations
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            SSC Exam-Wise Mock Test Series
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Every mock test is strictly tied to its specific exam configuration, question count, and marking scheme.
          </p>
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'all', label: 'All Mocks' },
            { id: 'cgl', label: 'CGL Mocks' },
            { id: 'chsl', label: 'CHSL Mocks' },
            { id: 'mts', label: 'MTS Mocks' },
            { id: 'gd', label: 'GD Mocks' },
            { id: 'cpo', label: 'CPO Mocks' },
          ].map((ex) => (
            <button
              key={ex.id}
              onClick={() => setSelectedExam(ex.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                selectedExam === ex.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {ex.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mock Grid */}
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
                  {test.examName}
                </span>
              </div>

              <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-indigo-600 transition-colors">
                {test.title}
              </h3>

              <p className="text-xs text-slate-600 leading-relaxed">
                {test.desc}
              </p>

              {/* Metrics Grid */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80 text-xs">
                <div className="p-2 rounded-lg bg-white border border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 block font-bold">QUESTIONS</span>
                  <span className="font-black text-slate-900">{test.questions} Qs</span>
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
                <span>Start Test in CBT Mode</span>
              </Link>
            </div>
          </div>
        ))}
      </div>

    </section>
  );
};

export default SSCMockTests;
