'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Zap, 
  Clock, 
  FileText, 
  Sparkles, 
  CheckCircle2, 
  ArrowRight,
  BrainCircuit,
  FileEdit,
  Award
} from 'lucide-react';

export const UPSCDailyPractice: React.FC = () => {
  const dailyModules = [
    {
      id: 'prelims-10',
      title: 'Daily 10 Prelims Drill',
      subtitle: '5 GS 1 Questions + 5 CSAT Questions',
      type: '10 Mins Speed Drill',
      tag: 'Daily Habit',
      tagColor: 'bg-amber-100 text-amber-800 border-amber-200',
      desc: 'High-yield conceptual MCQs testing latest current linkages and mental math elimination techniques.',
      href: '/pyqs/practice',
      btnText: 'Start 10 MCQs Drill',
      icon: Zap,
    },
    {
      id: 'pyq-day',
      title: 'UPSC PYQ of the Day',
      subtitle: 'Polity: Preamble & Constitutional Morality',
      type: 'Authentic 2023 Question',
      tag: 'Verified Solution',
      tagColor: 'bg-blue-100 text-blue-800 border-blue-200',
      desc: 'Master the exact thinking process and distractors used by UPSC examiners with step-by-step logic.',
      href: '/pyqs',
      btnText: 'Solve Daily PYQ',
      icon: Award,
    },
    {
      id: 'mains-daw',
      title: 'Daily Mains Answer Prompt',
      subtitle: 'GS 2: Federalism & Inter-State Council',
      type: '10 Marks • 150 Words',
      tag: 'Self Evaluation',
      tagColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      desc: 'Write in 7 minutes and compare your points with model topper blueprints and committee citations.',
      href: '#answer-writing-section',
      btnText: 'Draft Today’s Answer',
      icon: FileEdit,
    },
    {
      id: 'ethics-case',
      title: 'Ethics Case Study of the Week',
      subtitle: 'Administrative Conflict of Interest',
      type: 'GS 4 • 20 Marks',
      tag: 'High Scoring',
      tagColor: 'bg-purple-100 text-purple-800 border-purple-200',
      desc: 'Step-by-step stakeholder mapping, moral dilemma identification, and institutional resolution framework.',
      href: '#mains-section',
      btnText: 'Solve Case Study',
      icon: BrainCircuit,
    }
  ];

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
              <Zap className="w-3.5 h-3.5 text-amber-600" />
              Consistency & Spaced Repetition
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Daily UPSC Preparation Drills
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Build discipline with bite-sized daily Prelims speed tests, editorial analysis, and Mains answer writing.
          </p>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {dailyModules.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.id}
              className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-amber-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-white shadow-xs border border-slate-200 flex items-center justify-center text-slate-800 group-hover:text-amber-600 transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${m.tagColor}`}>
                    {m.tag}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 text-base leading-snug">
                    {m.title}
                  </h3>
                  <span className="text-xs font-semibold text-amber-700 block mt-0.5">
                    {m.subtitle}
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {m.desc}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-200/80">
                <Link
                  href={m.href}
                  className="w-full py-2 px-3 rounded-xl bg-white hover:bg-amber-500 text-slate-800 hover:text-slate-950 border border-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs"
                >
                  <span>{m.btnText}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default UPSCDailyPractice;
