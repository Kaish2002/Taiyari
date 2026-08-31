'use client';

import React, { useState } from 'react';
import { 
  BookOpen, 
  ChevronDown, 
  CheckCircle2, 
  Layers, 
  FileText,
  Sparkles
} from 'lucide-react';

export const CUETSyllabus: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'language' | 'domain' | 'gat'>('domain');
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    'dom-pcm': true,
    'gat-core': true
  });

  const toggle = (id: string) => {
    setExpandedSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const domainSyllabi = [
    {
      id: 'dom-pcm',
      title: 'Science Domains (Physics, Chemistry, Biology, Mathematics)',
      badge: 'NCERT Class 12 Only',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      topics: [
        'Physics: Electrostatics, Current Electricity, Magnetic Effects of Current & Magnetism, EMI & AC, Electromagnetic Waves, Optics, Dual Nature of Radiation & Matter, Atoms & Nuclei, Electronic Devices.',
        'Chemistry: Solid State, Solutions, Electrochemistry, Chemical Kinetics, Surface Chemistry, Isolation of Elements, p-Block, d & f Block, Coordination Compounds, Haloalkanes, Alcohols/Phenols/Ethers, Aldehydes/Ketones/Carboxylic Acids, Amines, Biomolecules, Polymers, Chemistry in Everyday Life.',
        'Biology: Reproduction in Organisms, Sexual Reproduction in Flowering Plants, Human Reproduction, Reproductive Health, Genetics & Evolution (Mendelism & Molecular Basis), Biotechnology Principles & Processes, Biotechnology Applications, Ecology & Environment.',
        'Mathematics: Relations & Functions, Inverse Trigonometric Functions, Matrices & Determinants, Continuity & Differentiability, Applications of Derivatives, Integrals, Applications of Integrals, Differential Equations, Vector Algebra, Three-Dimensional Geometry, Linear Programming, Probability.'
      ]
    },
    {
      id: 'dom-comm',
      title: 'Commerce Domains (Accountancy, Business Studies, Economics)',
      badge: 'NCERT Class 12 Only',
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
      topics: [
        'Accountancy: Accounting for Not-for-Profit Organisations, Accounting for Partnership (Admission, Retirement, Death, Dissolution), Accounting for Share Capital & Debentures, Analysis of Financial Statements, Ratio Analysis, Cash Flow Statement, Computerised Accounting System.',
        'Business Studies: Principles and Functions of Management (Nature, Principles, Business Environment, Planning, Organising, Staffing, Directing, Controlling), Business Finance and Marketing (Financial Management, Financial Markets, Marketing Mix, Consumer Protection).',
        'Economics: Introductory Microeconomics (Consumer Behaviour and Demand), Introductory Macroeconomics (National Income and Related Aggregates, Money and Banking, Determination of Income and Employment, Government Budget and the Economy, Balance of Payments), Indian Economic Development (Development Policies and Experience 1947-1990, Economic Reforms since 1991, Current Challenges facing Indian Economy, Development Experience of India with neighbours).'
      ]
    },
    {
      id: 'dom-hum',
      title: 'Humanities Domains (History, Political Science, Geography, Sociology, Psychology)',
      badge: 'NCERT Class 12 Only',
      badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      topics: [
        'History: Themes in Indian History Part I (Harappan Archaeology, Early States and Economies, Early Societies, Cultural Developments), Part II (Agrarian Society and Mughal Empire, Medieval Society through Travellers\' Accounts, Religious Histories: Bhakti-Sufi Tradition, New Architecture: Hampi), Part III (Colonialism and Rural Society, 1857 Revolt and Representations, Colonial Cities, Mahatma Gandhi through Contemporary Eyes, Partition through Oral Sources, Making of the Constitution).',
        'Political Science: Contemporary World Politics (Cold War Era, End of Bipolarity, US Hegemony, Alternative Centres of Power, South Asia, International Organisations, Security in Contemporary World, Environment and Natural Resources, Globalisation), Politics in India since Independence (Era of One-party Dominance, Nation-Building, Planned Development, India\'s External Relations, Challenge to and Restoration of Congress System, Democratic Order, Rise of Popular Movements, Regional Aspirations, Recent Developments in Indian Politics).',
        'Geography: Fundamentals of Human Geography (Human Geography: Nature and Scope, People, Human Activities, Transport/Communication/Trade, Human Settlements), India: People and Economy (Population, Human Settlements, Resources and Development, Transport/Communication/International Trade, Geographical Perspective on Selected Issues and Problems).',
        'Sociology: Structure of Indian Society, Social Institutions: Continuity and Change, Social Inequality and Exclusion, Challenges of Cultural Diversity, Structural and Cultural Change, The Story of Indian Democracy, Change and Development in Rural & Industrial Society, Globalisation and Social Change, Mass Media and Communications, Social Movements.'
      ]
    }
  ];

  const languageSyllabus = [
    {
      id: 'lang-core',
      title: 'Section IA & IB — Language Test Syllabus (All 13 Languages)',
      badge: 'Reading & Vocabulary',
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
      topics: [
        'Reading Comprehension: Testing through different types of passages — Factual, Narrative, and Literary (passage length approx. 300–350 words).',
        'Verbal Ability: Grammatical correctness, subject-verb agreement, tenses, active/passive voice, direct/indirect speech.',
        'Rearranging the Parts: Paragraph jumbles and logical sentence sequencing.',
        'Choosing the Correct Word: Fill in the blanks with contextually appropriate words.',
        'Synonyms and Antonyms: Testing active and contextual vocabulary understanding.',
        'Idioms, Phrases & Literary Aptitude: Contextual meaning of common idioms, figures of speech, and proverb interpretations.'
      ]
    }
  ];

  const gatSyllabus = [
    {
      id: 'gat-core',
      title: 'Section III — General Aptitude Test (GAT) Syllabus',
      badge: 'Comprehensive Section',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
      topics: [
        'General Knowledge & Current Affairs: National and international news, awards and honours, sports, books and authors, important days, science & tech innovations, Indian polity and basic geography.',
        'General Mental Ability: Coding-decoding, blood relations, direction sense test, series completion, analogy, classification, calendar and clock problems.',
        'Numerical Ability & Quantitative Reasoning: Application of basic mathematical concepts taught up to Class 8 (Arithmetic, Number Systems, LCM & HCF, Percentages, Ratio and Proportion, Simple & Compound Interest, Profit and Loss, Time & Work, Time & Distance, Mensuration 2D & 3D, Basic Algebra, Statistics & Averages).',
        'Logical & Analytical Reasoning: Syllogisms, statement & assumptions, statement & conclusions, Venn diagrams, seating arrangements, puzzles, and critical reasoning.'
      ]
    }
  ];

  return (
    <section id="syllabus-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
              Official NTA Syllabus Blueprint
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            CUET UG 2026 Official Syllabus
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Domain subjects strictly follow Class 12 NCERT curriculum. Languages assess verbal ability and comprehension.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
          <button
            onClick={() => setActiveTab('domain')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'domain' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            23 DOMAINS (NCERT)
          </button>
          <button
            onClick={() => setActiveTab('language')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'language' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            13 LANGUAGES
          </button>
          <button
            onClick={() => setActiveTab('gat')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'gat' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            GENERAL TEST (GAT)
          </button>
        </div>
      </div>

      {/* Accordions */}
      <div className="space-y-3.5">
        {(activeTab === 'domain' ? domainSyllabi : activeTab === 'language' ? languageSyllabus : gatSyllabus).map((item) => {
          const isExpanded = expandedSections[item.id];

          return (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50/50 transition-colors"
            >
              <button
                onClick={() => toggle(item.id)}
                className="w-full p-4.5 px-5 flex items-center justify-between text-left hover:bg-slate-100/70 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 pr-2">
                  <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border shrink-0 ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base truncate">
                    {item.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-slate-500 font-semibold hidden sm:inline">
                    {item.topics.length} Sections
                  </span>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isExpanded ? 'rotate-180 text-indigo-600' : ''}`} />
                </div>
              </button>

              {isExpanded && (
                <div className="p-5 pt-0 border-t border-slate-200/80 bg-white space-y-2.5 animate-in fade-in duration-150">
                  <ul className="space-y-2 text-xs text-slate-700 pt-3">
                    {item.topics.map((t, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                        <span className="leading-relaxed">{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default CUETSyllabus;
