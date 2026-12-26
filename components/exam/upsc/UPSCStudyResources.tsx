'use client';

import React, { useState } from 'react';
import { 
  BookOpen, 
  FileText, 
  Download, 
  ArrowRight, 
  Layers, 
  CheckCircle2, 
  Sparkles,
  Bookmark,
  ShieldCheck
} from 'lucide-react';

export const UPSCStudyResources: React.FC = () => {
  const [activeStage, setActiveStage] = useState<'prelims' | 'mains' | 'optional'>('prelims');

  const prelimsResources = [
    { title: 'Indian Polity Key Articles & Constitutional Amendments Compendium', type: 'Formula Sheet', size: '2.4 MB', pages: '45 Pages', tag: 'High Yield', desc: 'Articles 1 to 395 summary, schedule checklists, basic structure doctrine cases, and statutory commissions.' },
    { title: 'Modern Indian History: Chronological Timeline & Freedom Struggle', type: 'Quick Capsule', size: '3.1 MB', pages: '60 Pages', tag: 'Must Read', desc: '1757 to 1947 events, Governor Generals/Viceroys, tribal/peasant movements, and INC sessions.' },
    { title: 'Environment Treaties, Ramsar Sites & National Parks Atlas', type: 'Atlas & Maps', size: '4.8 MB', pages: '72 Pages', tag: 'Visual Guide', desc: 'Indian biosphere reserves, national parks, Ramsar wetlands, IUCN status, and UNFCCC/CBD summits.' },
    { title: 'CSAT Quantitative Aptitude & Mental Math Formula Book', type: 'Formula Sheet', size: '1.9 MB', pages: '38 Pages', tag: 'CSAT 33%', desc: 'Quick multiplication tricks, number system divisibility rules, percentage fractions, and logic shortcuts.' },
  ];

  const mainsResources = [
    { title: '2nd Administrative Reforms Commission (ARC) Key Recommendations', type: 'Mains Digest', size: '3.6 MB', pages: '85 Pages', tag: 'GS 2 & GS 4', desc: 'Ethics in Governance, Citizen-Centric Administration, Promoting E-Governance, and Local Governance.' },
    { title: 'GS IV Ethics: 100 Landmark Case Studies & Resolution Rubrics', type: 'Case Studies', size: '4.2 MB', pages: '110 Pages', tag: 'GS 4 Scoring', desc: 'Administrative dilemmas, conflict of interest, whistleblower scenarios, and crisis decision frameworks.' },
    { title: 'Supreme Court Landmark Judgments Compendium (1950-2024)', type: 'Legal Digest', size: '2.8 MB', pages: '55 Pages', tag: 'GS 2 Essential', desc: 'Right to Privacy, Electoral Bonds, Federal Disputes, Sedition, Affirmative Action, and Gender Justice.' },
    { title: 'Mains Essay Master Blueprint: 25 Thematic Frameworks', type: 'Essay Guide', size: '2.1 MB', pages: '48 Pages', tag: 'Essay 250M', desc: 'Philosophical intros, quotes, multi-dimensional paragraph transitions, and impactful constitutional conclusions.' },
  ];

  const optionalResources = [
    { title: 'PSIR: Western & Indian Political Thinkers Core Notes', type: 'Optional Notes', size: '5.2 MB', pages: '140 Pages', tag: 'Paper I', desc: 'Plato, Aristotle, Machiavelli, Hobbes, Locke, Mill, Marx, Gramsci, Kautilya, Gandhi, and Ambedkar.' },
    { title: 'Sociology: Classical & Modern Thinkers Theoretical Matrix', type: 'Optional Notes', size: '4.7 MB', pages: '125 Pages', tag: 'Paper I', desc: 'Marx, Durkheim, Weber, Parsons, Merton, Mead, and Indian sociologists (Ghurye, Srinivas).' },
    { title: 'Geography: Geomorphology & Climatology Diagram Handbook', type: 'Diagram Guide', size: '6.1 MB', pages: '90 Pages', tag: 'Paper I & II', desc: 'Plate tectonics, cycle of erosion, atmospheric circulation, monsoon mechanisms, and Indian regional planning.' },
    { title: 'Anthropology: Physical Anthropology & Human Evolution Charts', type: 'Charts Guide', size: '4.4 MB', pages: '80 Pages', tag: 'Paper I', desc: 'Primate evolutionary trees, fossil hominids, Mendelian genetics, forensic anthropology, and tribal profiles.' },
  ];

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
              <BookOpen className="w-3.5 h-3.5 text-amber-600" />
              Curated Study Vault
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            UPSC Study Material & High-Yield Notes
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Exam-stage segregated revision capsules, 2nd ARC summaries, case study banks, and topper frameworks.
          </p>
        </div>

        {/* Stage Filter Chips */}
        <div className="flex max-w-full items-center bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto scrollbar-none shrink-0">
          <button
            onClick={() => setActiveStage('prelims')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeStage === 'prelims' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            PRELIMS (Capsules)
          </button>
          <button
            onClick={() => setActiveStage('mains')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeStage === 'mains' ? 'bg-upsc-400 text-upsc-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            MAINS (GS & Ethics)
          </button>
          <button
            onClick={() => setActiveStage('optional')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeStage === 'optional' ? 'bg-rose-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            OPTIONALS
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {(activeStage === 'prelims' ? prelimsResources : activeStage === 'mains' ? mainsResources : optionalResources).map((item, idx) => (
          <div
            key={idx}
            className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-amber-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                  {item.type}
                </span>
                <span className="text-[11px] font-extrabold px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                  {item.tag}
                </span>
              </div>

              <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-amber-700 transition-colors">
                {item.title}
              </h3>

              <p className="text-xs text-slate-600 leading-relaxed">
                {item.desc}
              </p>

              <div className="flex items-center gap-3 text-[11px] text-slate-400 font-medium pt-1">
                <span>{item.pages}</span>
                <span>•</span>
                <span>PDF Format ({item.size})</span>
                <span>•</span>
                <span className="text-emerald-600 font-semibold">Verified Syllabus</span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center gap-2">
              <span
                aria-disabled="true"
                className="flex-1 py-2 px-3 rounded-xl bg-stone-100 text-stone-500 ring-1 ring-stone-200 font-bold text-xs flex items-center justify-center gap-2 cursor-not-allowed"
              >
                <Download className="w-3.5 h-3.5" />
                <span>PDF coming soon</span>
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default UPSCStudyResources;
