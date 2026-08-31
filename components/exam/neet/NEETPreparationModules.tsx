'use client';

import React from 'react';
import Link from 'next/link';
import { 
  FileText, 
  Award, 
  BookOpen, 
  TrendingUp, 
  Calendar, 
  Bell, 
  ArrowRight,
  Sparkles,
  Layers,
  GraduationCap
} from 'lucide-react';

export const NEETPreparationModules: React.FC = () => {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const modules = [
    {
      id: 'pyqs',
      title: 'Previous Year Questions (PYQs)',
      desc: 'Practice chapter-wise and full-length official NEET papers with step-by-step solutions from 2021 to 2025.',
      badge: 'NCERT Aligned',
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
      icon: FileText,
      action: () => scrollTo('pyqs-section'),
      btnLabel: 'Explore PYQs',
    },
    {
      id: 'mocks',
      title: 'Full CBT Mock Tests',
      desc: 'Simulate the exact 180 questions / 720 marks test format with 200-minute timers and instant performance reports.',
      badge: '720 Marks Format',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      icon: Award,
      action: () => scrollTo('mock-tests-section'),
      btnLabel: 'Take Mock Tests',
    },
    {
      id: 'study-material',
      title: 'NCERT Notes & Formula Sheets',
      desc: 'Download high-yield handwritten formulas for Physics, Organic Chemistry reaction charts, and Biology mindmaps.',
      badge: 'PDF Downloads',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      icon: BookOpen,
      action: () => scrollTo('subject-prep-section'),
      btnLabel: 'View Study Notes',
    },
    {
      id: 'syllabus',
      title: 'Official NTA Syllabus Blueprint',
      desc: 'Review the complete Class 11 & 12 syllabus across Physics, Chemistry, Botany, and Zoology.',
      badge: 'Class 11 & 12',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
      icon: Layers,
      action: () => scrollTo('official-info-section'),
      btnLabel: 'Explore Syllabus',
    },
    {
      id: 'cutoffs',
      title: 'Cutoff & Admission Trends',
      desc: 'Qualifying percentiles, marks ranges, and closing ranks across AIIMS, MAMC, JIPMER, and Central Medical Colleges.',
      badge: 'MCC Counselling',
      badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
      icon: TrendingUp,
      action: () => scrollTo('cutoff-section'),
      btnLabel: 'View Cutoff Trends',
    },
    {
      id: 'updates',
      title: 'Important Dates & Bulletins',
      desc: 'Official NTA updates, application windows, admit cards, exam schedules, and MCC AIQ 15% counselling milestones.',
      badge: 'NTA Official',
      badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      icon: Bell,
      action: () => scrollTo('official-info-section'),
      btnLabel: 'Read Updates',
    }
  ];

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">
      
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              Complete Preparation Architecture
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            NEET UG Preparation Modules
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Everything you need for comprehensive medical entrance preparation in one structured platform.
          </p>
        </div>
      </div>

      {/* Grid of 6 Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {modules.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.id}
              className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-white shadow-xs border border-slate-200 flex items-center justify-center text-slate-800 group-hover:text-indigo-600 group-hover:border-indigo-300 transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${m.badgeColor}`}>
                    {m.badge}
                  </span>
                </div>

                <h3 className="font-black text-slate-900 text-base leading-snug group-hover:text-indigo-600 transition-colors">
                  {m.title}
                </h3>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {m.desc}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-200/80">
                <button
                  onClick={m.action}
                  className="w-full inline-flex items-center justify-between text-xs font-bold text-slate-800 hover:text-indigo-700 p-2 rounded-xl bg-white hover:bg-indigo-50/60 border border-slate-200 transition-colors"
                >
                  <span>{m.btnLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-indigo-600 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

    </section>
  );
};

export default NEETPreparationModules;
