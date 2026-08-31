'use client';

import React from 'react';
import { 
  Layers, 
  BookOpen, 
  CheckCircle2, 
  ArrowRight, 
  FileText, 
  Clock, 
  ShieldCheck, 
  Calculator, 
  Landmark, 
  Globe, 
  TrendingUp, 
  Trees, 
  Cpu, 
  Sparkles 
} from 'lucide-react';

interface UPSCPrelimsSectionProps {
  onExploreGS1?: () => void;
  onExploreCSAT?: () => void;
}

export const UPSCPrelimsSection: React.FC<UPSCPrelimsSectionProps> = ({
  onExploreGS1,
  onExploreCSAT
}) => {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const gs1Subjects = [
    { name: 'Indian Polity & Governance', desc: 'Constitution, Political System, Panchayati Raj, Public Policy, Rights Issues', icon: Landmark, color: 'text-blue-600 bg-blue-50 border-blue-200' },
    { name: 'History of India & National Movement', desc: 'Ancient, Medieval, Modern India, Indian National Movement & Art and Culture', icon: BookOpen, color: 'text-amber-600 bg-amber-50 border-amber-200' },
    { name: 'Indian & World Geography', desc: 'Physical, Social, Economic Geography of India and the World, Mapping Drills', icon: Globe, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
    { name: 'Economic & Social Development', desc: 'Sustainable Development, Poverty, Inclusion, Demographics, Fiscal Policies', icon: TrendingUp, color: 'text-indigo-600 bg-indigo-50 border-indigo-200' },
    { name: 'Environment, Ecology & Climate Change', desc: 'Biodiversity, Ecosystems, Climate Treaties, Wildlife & National Parks', icon: Trees, color: 'text-teal-600 bg-teal-50 border-teal-200' },
    { name: 'General Science & Technology', desc: 'Space tech, Biotechnology, Defense tech, AI, Nanotechnology & Daily Science', icon: Cpu, color: 'text-purple-600 bg-purple-50 border-purple-200' },
    { name: 'Current Events of National & Int. Importance', desc: 'Govt Schemes, Bilateral summits, International bodies, Reports & Indices', icon: Sparkles, color: 'text-rose-600 bg-rose-50 border-rose-200' },
  ];

  const csatSubjects = [
    { name: 'Reading Comprehension', desc: 'Passage inference, critical assumptions, author tone & central themes', weight: '25-30 Questions' },
    { name: 'Logical Reasoning & Analytical Ability', desc: 'Syllogisms, direction sense, blood relations, seating arrangement, puzzles', weight: '15-20 Questions' },
    { name: 'Basic Numeracy & Arithmetic', desc: 'Number system, percentages, ratios, time & work, permutations & probability', weight: '20-25 Questions' },
    { name: 'Data Interpretation (DI)', desc: 'Tables, graphs, pie charts, data sufficiency and visual interpretation', weight: '5-10 Questions' },
    { name: 'Decision Making & Problem Solving', desc: 'Situational judgment, administrative problem solving without negative marks', weight: 'Standard Module' },
  ];

  return (
    <section id="prelims-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200">
              <Layers className="w-3.5 h-3.5 text-amber-600" />
              Stage 1 • Objective Screening
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            UPSC Prelims Preparation
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Build your GS Paper I score and clear CSAT with targeted practice and authentic previous year papers.
          </p>
        </div>
      </div>

      {/* Two Major Cards: GS Paper I & CSAT */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Card A: General Studies Paper I */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 flex flex-col justify-between space-y-6 hover:border-amber-300 transition-all shadow-xs">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded">
                  Paper I • Merit Deciding
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-1.5">
                  General Studies Paper I (GS 1)
                </h3>
              </div>
              <div className="text-right">
                <span className="text-base font-black text-amber-600">200 Marks</span>
                <span className="text-[11px] text-slate-500 block">100 MCQs • 2 Hours</span>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              General Studies Paper 1 determines whether you clear the Prelims cutoff. Practice elimination techniques, statement-based questions, and static-to-current linkages.
            </p>

            {/* Subject Breakdown List */}
            <div className="space-y-2 pt-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Core Subject Domains
              </span>
              <div className="grid grid-cols-1 gap-2">
                {gs1Subjects.map((subj) => {
                  const Icon = subj.icon;
                  return (
                    <div
                      key={subj.name}
                      className="p-3 rounded-xl bg-white border border-slate-200/90 flex items-start gap-3 hover:border-amber-300 transition-colors"
                    >
                      <div className={`w-7 h-7 rounded-lg ${subj.color} flex items-center justify-center shrink-0`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-xs font-bold text-slate-900 block truncate">
                          {subj.name}
                        </span>
                        <span className="text-[11px] text-slate-500 line-clamp-1">
                          {subj.desc}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center gap-3">
            <button
              onClick={() => scrollTo('pyqs-section')}
              className="w-full sm:flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Practice GS 1 PYQs</span>
            </button>
            <button
              onClick={() => scrollTo('mock-tests-section')}
              className="w-full sm:flex-1 py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Full GS 1 Mocks</span>
            </button>
          </div>
        </div>

        {/* Card B: CSAT (Paper II) */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 flex flex-col justify-between space-y-6 hover:border-indigo-300 transition-all shadow-xs">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-800 bg-indigo-100 px-2.5 py-0.5 rounded">
                  Paper II • Qualifying (33%)
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-1.5">
                  General Studies Paper II (CSAT)
                </h3>
              </div>
              <div className="text-right">
                <span className="text-base font-black text-indigo-600">200 Marks</span>
                <span className="text-[11px] text-slate-500 block">80 MCQs • 2 Hours</span>
              </div>
            </div>

            {/* Qualifying Badge Alert */}
            <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-900 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <strong>Minimum Qualifying Standard: 33% (66.67 Marks).</strong> CSAT marks are not added for ranking, but you MUST score 66+ marks to have your GS Paper 1 evaluated.
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Master rapid passage comprehension, mental math tricks, logic patterns, and precision accuracy under timed 2-hour exam conditions.
            </p>

            {/* CSAT Subject Breakdown */}
            <div className="space-y-2 pt-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                CSAT Skill Modules & Weightage
              </span>
              <div className="grid grid-cols-1 gap-2">
                {csatSubjects.map((item) => (
                  <div
                    key={item.name}
                    className="p-3 rounded-xl bg-white border border-slate-200/90 flex items-start justify-between gap-3 hover:border-indigo-300 transition-colors"
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-slate-900 block truncate">
                        {item.name}
                      </span>
                      <span className="text-[11px] text-slate-500 line-clamp-1">
                        {item.desc}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded shrink-0">
                      {item.weight}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center gap-3">
            <button
              onClick={() => scrollTo('pyqs-section')}
              className="w-full sm:flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Practice CSAT PYQs</span>
            </button>
            <button
              onClick={() => scrollTo('mock-tests-section')}
              className="w-full sm:flex-1 py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>CSAT Speed Mocks</span>
            </button>
          </div>
        </div>

      </div>
    </section>
  );
};

export default UPSCPrelimsSection;
