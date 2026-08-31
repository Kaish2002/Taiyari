'use client';

import React from 'react';
import { 
  CheckCircle2, 
  ArrowRight, 
  Layers, 
  GraduationCap, 
  FileText, 
  Award, 
  Building,
  UserCheck,
  Sparkles
} from 'lucide-react';

export const CUETAdmissionJourney: React.FC = () => {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const steps = [
    {
      step: '01',
      title: 'Register & Select Subjects',
      subtitle: 'NTA CUET Online Application',
      description: 'Choose up to a maximum of 5 test subjects (Languages, NCERT Domains, and GAT) tailored to your desired university programme requirements.',
      badge: 'Subject Selection',
      badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      actionText: 'Explore 37 Subjects',
      targetId: 'subject-explorer-section',
      icon: Layers,
    },
    {
      step: '02',
      title: 'Appear for CBT Exam',
      subtitle: '50 Qs • 60 Mins per Paper',
      description: 'Attempt standard 50 compulsory MCQs with +5 / -1 marking under strict computerized test center conditions.',
      badge: 'CBT Mode',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      actionText: 'Practice Mock Tests',
      targetId: 'mock-tests-section',
      icon: FileText,
    },
    {
      step: '03',
      title: 'Receive NTA Scorecard',
      subtitle: 'Subject-wise NTA Scores',
      description: 'NTA declares your subject-wise scores and percentiles. NTA does NOT publish a common national cutoff.',
      badge: 'NTA Score',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      actionText: 'Understand Scores',
      targetId: 'score-explanation-section',
      icon: Award,
    },
    {
      step: '04',
      title: 'University Registration',
      subtitle: 'Apply on University Portals',
      description: 'Register separately on university admission portals (e.g. DU CSAS, BHU UET, JNU, Jamia) with your CUET application number.',
      badge: 'University Portals',
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
      actionText: 'University Directory',
      targetId: 'university-explorer-section',
      icon: Building,
    },
    {
      step: '05',
      title: 'Merit List Calculation',
      subtitle: 'Programme-Specific Mapping',
      description: 'Each university calculates merit based strictly on its approved subject combination (e.g. DU calculates out of 800 marks for B.Com).',
      badge: 'Merit Mapping',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
      actionText: 'View Cutoff Trends',
      targetId: 'admission-trends-section',
      icon: Sparkles,
    },
    {
      step: '06',
      title: 'Counselling & Allocation',
      subtitle: 'Seat Acceptance & Verification',
      description: 'Fill college/course preferences, accept allotted seat rounds, complete online document verification, and confirm admission.',
      badge: 'Final Admission',
      badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
      actionText: 'Admission Guides',
      targetId: 'resources-section',
      icon: UserCheck,
    },
  ];

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              Complete Admission Lifecycle
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            How CUET UG Admission Works
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Understanding the distinction: NTA conducts the entrance exam, while universities manage individual counselling and seat allotment.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {steps.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.step}
              className="flex flex-col justify-between p-5 rounded-2xl bg-slate-50 border border-slate-200/90 hover:border-indigo-300 hover:bg-slate-50/80 transition-all hover:shadow-md group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-black text-slate-300 group-hover:text-indigo-600 transition-colors">
                    {s.step}
                  </span>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${s.badgeColor}`}>
                    {s.badge}
                  </span>
                </div>

                <div className="w-9 h-9 rounded-xl bg-white shadow-xs border border-slate-200 flex items-center justify-center text-slate-800 group-hover:text-indigo-600 group-hover:border-indigo-300 transition-colors">
                  <Icon className="w-4 h-4" />
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 text-base leading-snug">
                    {s.title}
                  </h3>
                  <p className="text-xs font-semibold text-indigo-700 mt-0.5">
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
                  className="w-full inline-flex items-center justify-between text-xs font-bold text-slate-800 hover:text-indigo-700 p-2 rounded-xl bg-white hover:bg-indigo-50/60 border border-slate-200 transition-colors"
                >
                  <span>{s.actionText}</span>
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

export default CUETAdmissionJourney;
