'use client';

import React, { useState } from 'react';
import { 
  FileEdit, 
  BookOpen, 
  ArrowRight, 
  FileText, 
  CheckCircle2, 
  Layers, 
  Award,
  Sparkles,
  Scale,
  Landmark,
  Shield,
  TrendingUp,
  BrainCircuit
} from 'lucide-react';

export const UPSCMainsSection: React.FC = () => {
  const [selectedPaper, setSelectedPaper] = useState<string>('all');

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const mainsPapers = [
    {
      id: 'essay',
      code: 'Paper I',
      title: 'Essay',
      marks: '250 Marks',
      time: '3 Hours',
      nature: '2 Essays (1000-1200 words each)',
      icon: FileEdit,
      color: 'border-amber-200 bg-amber-50/40 text-amber-900',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      domains: ['Philosophical & Abstract Themes', 'Socio-Economic Development', 'Science, Tech & Humanity', 'Governance & Democratic Values'],
      frameworks: 'Multi-dimensional PESTLE + Temporal framework, impactful introductions, balanced argumentation, and constitutional conclusions.',
    },
    {
      id: 'gs1',
      code: 'Paper II',
      title: 'General Studies I (GS 1)',
      marks: '250 Marks',
      time: '3 Hours (20 Questions)',
      nature: 'Heritage, History, Society & Geography',
      icon: Landmark,
      color: 'border-blue-200 bg-blue-50/40 text-blue-900',
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
      domains: ['Indian Heritage & Culture (Art, Architecture, Literature)', 'Modern Indian History & Freedom Struggle', 'World History (18th Century to Modern World)', 'Indian Society, Diversity, Women Empowerment & Globalization', 'Physical & Human Geography of India & World (Resources & Location Factors)'],
      frameworks: 'Chronological linkage, society-culture interrelations, geographical diagramming, and map-based answer structuring.',
    },
    {
      id: 'gs2',
      code: 'Paper III',
      title: 'General Studies II (GS 2)',
      marks: '250 Marks',
      time: '3 Hours (20 Questions)',
      nature: 'Governance, Constitution, Polity & IR',
      icon: Scale,
      color: 'border-indigo-200 bg-indigo-50/40 text-indigo-900',
      badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      domains: ['Indian Constitution, Historical Underpinnings & Amendments', 'Functions & Responsibilities of Union & States, Federalism', 'Judiciary, Separation of Powers, Dispute Redressal Mechanisms', 'Governance, Accountability, E-governance & Citizen Charters', 'Social Justice: Health, Education, Human Resources & Vulnerable Sections', 'International Relations: Bilateral Treaties, Global Groupings (G20, Quad, BRICS)'],
      frameworks: 'Constitutional article references, Supreme Court landmark judgments, Law Commission reports, and committee recommendations.',
    },
    {
      id: 'gs3',
      code: 'Paper IV',
      title: 'General Studies III (GS 3)',
      marks: '250 Marks',
      time: '3 Hours (20 Questions)',
      nature: 'Economy, Agriculture, Sci-Tech, Environment & Security',
      icon: TrendingUp,
      color: 'border-emerald-200 bg-emerald-50/40 text-emerald-900',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      domains: ['Indian Economy & Planning, Mobilization of Resources, Growth', 'Agriculture: MSP, PDS, Irrigation, Cropping Patterns & Supply Chain', 'Science & Technology Developments, Applications, IT, Space, Robotics', 'Environment Conservation, Pollution, EIA & Climate Agreements', 'Disaster Management & Sendai Framework', 'Internal Security: Border Management, Cyber Security, Left-Wing Extremism & Money Laundering'],
      frameworks: 'Economic Survey & Budget statistics, flowcharts, institutional mechanisms, committee references (e.g. Swaminathan, Kelkar).',
    },
    {
      id: 'gs4',
      code: 'Paper V',
      title: 'General Studies IV (GS 4)',
      marks: '250 Marks',
      time: '3 Hours (12 Questions + Case Studies)',
      nature: 'Ethics, Integrity and Aptitude',
      icon: BrainCircuit,
      color: 'border-purple-200 bg-purple-50/40 text-purple-900',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
      domains: ['Ethics and Human Interface: Essence, Determinants & Consequences', 'Attitude: Content, Structure, Function & Moral/Political Attitudes', 'Aptitude & Foundational Values for Civil Service: Integrity, Impartiality, Empathy', 'Emotional Intelligence: Concepts and Utility in Administration', 'Moral Thinkers & Philosophers (Indian & Western)', 'Public/Civil Service Values and Ethics in Public Administration', 'Ethical Case Studies: Practical Dilemmas, Stakeholder Analysis & Action Plans'],
      frameworks: 'Stakeholder mapping, ethical dilemma identification, administrative options matrix with merits/demerits, and practical ethical resolution.',
    },
    {
      id: 'optional',
      code: 'Papers VI & VII',
      title: 'Optional Subject (Papers I & II)',
      marks: '500 Marks (2 × 250)',
      time: '2 × 3 Hours',
      nature: 'Candidate Chosen Specialized Subject',
      icon: BookOpen,
      color: 'border-rose-200 bg-rose-50/40 text-rose-900',
      badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
      domains: ['Paper I: Theoretical Foundations, Classical & Modern Frameworks', 'Paper II: Applied Dimensions, Indian Context & Case Studies', 'Full syllabus coverage for 25+ UPSC recognized optional subjects', 'High-scoring analytical depth equivalent to Honours/Master degree level'],
      frameworks: 'Scholarly citations, theoretical diagrams, empirical evidence, and case study applications.',
    },
  ];

  const filteredPapers = selectedPaper === 'all' 
    ? mainsPapers 
    : mainsPapers.filter((p) => p.id === selectedPaper);

  return (
    <section id="mains-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-900 border border-indigo-200">
              <FileEdit className="w-3.5 h-3.5 text-indigo-600" />
              Stage 2 • 1750 Merit Marks
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            UPSC Mains Preparation
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Build answer-writing skills across Essay, GS Papers and Optional to maximize your merit score.
          </p>
        </div>

        {/* Paper Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => setSelectedPaper('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              selectedPaper === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Papers (6)
          </button>
          {['essay', 'gs1', 'gs2', 'gs3', 'gs4', 'optional'].map((pid) => (
            <button
              key={pid}
              onClick={() => setSelectedPaper(pid)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all uppercase ${
                selectedPaper === pid
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {pid}
            </button>
          ))}
        </div>
      </div>

      {/* Mains Papers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPapers.map((paper) => {
          const Icon = paper.icon;
          return (
            <div
              key={paper.id}
              className={`rounded-2xl border ${paper.color} p-5 flex flex-col justify-between space-y-4 hover:shadow-md transition-all group`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${paper.badgeColor}`}>
                    {paper.code}
                  </span>
                  <div className="text-right">
                    <span className="text-xs font-black text-slate-900 block">{paper.marks}</span>
                    <span className="text-[10px] text-slate-500">{paper.time}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-white shadow-xs border border-slate-200 flex items-center justify-center text-slate-800 group-hover:text-indigo-600 transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-base leading-snug">
                      {paper.title}
                    </h3>
                    <span className="text-[11px] text-slate-500 block">
                      {paper.nature}
                    </span>
                  </div>
                </div>

                {/* Core Domains */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Syllabus Focus Areas
                  </span>
                  <ul className="space-y-1 text-xs text-slate-700">
                    {paper.domains.map((d, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-indigo-500 font-bold">•</span>
                        <span className="leading-snug">{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Framework Tip */}
                <div className="p-2.5 rounded-xl bg-white border border-slate-200/90 text-[11px] text-slate-600 leading-relaxed">
                  <strong className="text-slate-800">Answer Strategy:</strong> {paper.frameworks}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-200/80 flex items-center gap-2">
                <button
                  onClick={() => scrollTo('answer-writing-section')}
                  className="flex-1 py-2 px-3 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <FileEdit className="w-3.5 h-3.5" />
                  <span>Answer Writing</span>
                </button>
                <button
                  onClick={() => scrollTo('pyqs-section')}
                  className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Mains PYQs</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default UPSCMainsSection;
