'use client';

import React from 'react';
import { 
  CheckCircle2, 
  ArrowRight, 
  Layers, 
  FileEdit, 
  UserCheck, 
  Award,
  Sparkles
} from 'lucide-react';

export const UPSCJourney: React.FC = () => {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const steps = [
    {
      step: '01',
      title: 'Preliminary Examination',
      subtitle: 'GS Paper I + CSAT Paper II',
      description: 'Build core concept clarity, factual accuracy, speed, and question elimination skills across GS 1 and qualify CSAT (33% minimum).',
      badge: 'Screening Stage',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      actionText: 'Prepare for Prelims',
      targetId: 'prelims-section',
      icon: Layers,
    },
    {
      step: '02',
      title: 'Main Examination',
      subtitle: 'Essay + GS I-IV + Optional Subjects',
      description: 'Master structured answer writing, analytical frameworks, ethical case studies, and deep domain knowledge in your chosen Optional.',
      badge: '1750 Merit Marks',
      badgeColor: 'bg-maroon-100 text-maroon-800 border-maroon-200',
      actionText: 'Prepare for Mains',
      targetId: 'mains-section',
      icon: FileEdit,
    },
    {
      step: '03',
      title: 'Personality Test',
      subtitle: 'Board Interview (275 Marks)',
      description: 'Develop balanced opinions on national & international issues, DAF readiness, critical communication, and ethical decision-making.',
      badge: '275 Merit Marks',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      actionText: 'Interview Preparation',
      targetId: 'official-info-section',
      icon: UserCheck,
    },
    {
      step: '04',
      title: 'Final Merit & Allocation',
      subtitle: 'Total: 2025 Marks',
      description: 'Combined merit based on 1750 Mains written marks + 275 Personality Test marks for allocation to IAS, IPS, IFS, IRS, and central services.',
      badge: 'Final Selection',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      actionText: 'View Cutoff Trends',
      targetId: 'cutoffs-section',
      icon: Award,
    },
  ];

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              Structured 4-Stage Roadmap
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Your UPSC Preparation Journey
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Navigate the multi-stage Civil Services selection process with a clear step-by-step strategy.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 relative">
        {steps.map((s, idx) => {
          const Icon = s.icon;
          return (
            <div
              key={s.step}
              className="flex flex-col justify-between p-5 rounded-2xl bg-slate-50 border border-slate-200/90 hover:border-amber-300 hover:bg-slate-50/80 transition-all hover:shadow-md group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-black text-slate-300 group-hover:text-amber-500 transition-colors">
                    {s.step}
                  </span>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${s.badgeColor}`}>
                    {s.badge}
                  </span>
                </div>

                <div className="w-9 h-9 rounded-xl bg-white shadow-xs border border-slate-200 flex items-center justify-center text-slate-800 group-hover:text-amber-600 group-hover:border-amber-300 transition-colors">
                  <Icon className="w-4 h-4" />
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 text-base leading-snug">
                    {s.title}
                  </h3>
                  <p className="text-xs font-semibold text-amber-700 mt-0.5">
                    {s.subtitle}
                  </p>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {s.description}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-200/80">
                <button
                  onClick={() => scrollTo(s.targetId)}
                  className="w-full inline-flex items-center justify-between text-xs font-bold text-slate-800 hover:text-amber-700 p-2 rounded-xl bg-white hover:bg-amber-50/60 border border-slate-200 transition-colors"
                >
                  <span>{s.actionText}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-amber-600 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default UPSCJourney;
