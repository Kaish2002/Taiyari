'use client';

import React, { useState } from 'react';
import { 
  BookOpen, 
  ChevronDown, 
  CheckCircle2, 
  Layers, 
  Sparkles,
  Calculator,
  Compass,
  FileText,
  Cpu,
  Wrench
} from 'lucide-react';

export const SSCSyllabus: React.FC = () => {
  const [activeSubject, setActiveSubject] = useState<'quant' | 'reasoning' | 'english' | 'ga' | 'computer' | 'engg'>('quant');
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({
    'quant-arith': true,
    'quant-adv': true
  });

  const toggle = (id: string) => {
    setExpandedTopics((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const syllabusData = {
    quant: [
      {
        id: 'quant-arith',
        title: 'Arithmetic Mathematics (Common to CGL, CHSL, MTS, GD, CPO)',
        badge: 'Core Arithmetic',
        badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
        topics: [
          'Number Systems: Computation of Whole Numbers, Decimals, Fractions, Relationships between numbers, Divisibility Rules, LCM & HCF.',
          'Fundamental Arithmetical Operations: Percentages, Ratio and Proportion, Square roots, Averages, Interest (Simple and Compound), Profit and Loss, Discount.',
          'Business Math: Partnership Business, Mixture and Alligation, Time and Distance, Time and Work, Pipes and Cisterns.'
        ]
      },
      {
        id: 'quant-adv',
        title: 'Advanced Mathematics (CGL, CHSL, CPO Specific)',
        badge: 'Higher Weightage',
        badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
        topics: [
          'Algebra: Basic algebraic identities of School Algebra, Elementary surds, Graphs of Linear Equations.',
          'Geometry: Familiarity with elementary geometric figures and facts (Triangle and its various kinds of centres, Congruence and similarity, Circle and its chords, tangents, angles subtended by chords).',
          'Mensuration: Triangle, Quadrilaterals, Regular Polygons, Right Prism, Right Circular Cone, Right Circular Cylinder, Sphere, Hemispheres, Rectangular Parallelepiped, Right Pyramid with triangular or square Base.',
          'Trigonometry: Trigonometric ratios, Degree and Radian Measures, Standard Identities, Complementary angles, Heights and Distances.',
          'Statistics & Probability: Use of Tables and Graphs (Histogram, Frequency polygon, Bar-diagram, Pie-chart), Measures of Central Tendency (Mean, Median, Mode, Standard Deviation), Calculation of Simple Probabilities.'
        ]
      }
    ],
    reasoning: [
      {
        id: 'reas-core',
        title: 'General Intelligence & Reasoning (Verbal & Non-Verbal)',
        badge: 'All SSC Exams',
        badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
        topics: [
          'Verbal Reasoning: Semantic Analogy, Symbolic/Number Analogy, Figural Analogy, Semantic Classification, Symbolic/Number Classification, Figural Classification.',
          'Logical Structures: Semantic Series, Number Series, Figural Series, Problem Solving, Word Building, Coding and de-coding, Numerical Operations, Symbolic Operations.',
          'Analytical Topics: Trends, Space Orientation, Space Visualization, Venn Diagrams, Drawing inferences, Punched hole/pattern-folding & unfolding, Figural Pattern-folding and completion, Indexing, Address matching, Date & city matching, Classification of centre codes/roll numbers.',
          'Critical Reasoning: Critical thinking, Emotional Intelligence, Social Intelligence, Syllogisms, Statement and Assumptions, Statement and Conclusions.'
        ]
      }
    ],
    english: [
      {
        id: 'eng-core',
        title: 'English Language & Comprehension',
        badge: 'Crucial for Merit',
        badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
        topics: [
          'Grammar & Usage: Spot the Error, Fill in the Blanks, Active/Passive Voice of Verbs, Conversion into Direct/Indirect narration, Shuffling of Sentence parts, Shuffling of Sentences in a passage.',
          'Vocabulary: Synonyms/Homonyms, Antonyms, Spellings/detecting misspelled words, Idioms & Phrases, One word substitution, Improvement of Sentences.',
          'Comprehension: Cloze Passage, Comprehension Passage (Testing direct inference, contextual tone, and central theme understanding).'
        ]
      }
    ],
    ga: [
      {
        id: 'ga-core',
        title: 'General Awareness & Static GK',
        badge: 'High Yield',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        topics: [
          'Indian Polity & Constitution: Fundamental Rights, Directive Principles, Preamble, Parliament, Supreme Court, Constitutional Amendments, President & Prime Minister powers.',
          'History & Culture: Ancient India (Indus Valley, Mauryas, Guptas), Medieval India (Delhi Sultanate, Mughals), Modern India & Freedom Movement, Art & Classical Dances, Music, Festivals.',
          'Geography: Physical Geography of India & World, Rivers, Dams, Mountains, Climate, Soils, National Parks, Minerals and Agriculture.',
          'Economy: Basic Economic Concepts, National Income, Inflation, Monetary Policy, Union Budget, Government Schemes, Banking and Taxation.',
          'General Science: Everyday Physics, Basic Chemistry, Biology (Human Anatomy, Diseases, Nutrition, Plant & Animal Classification).',
          'Current Affairs: National & International Events, Awards & Honours, Sports, Books & Authors, Important Days, Science & Technology advancements.'
        ]
      }
    ],
    computer: [
      {
        id: 'comp-core',
        title: 'Computer Knowledge Module (CGL & CHSL Tier-II)',
        badge: 'Mandatory Qualifying',
        badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
        topics: [
          'Computer Basics: Organization of a computer, Central Processing Unit (CPU), Input/Output devices, Computer memory (RAM, ROM, Cache, Secondary Storage), Memory organization, Back-up devices, Ports, Windows Explorer, Keyboard shortcuts.',
          'Software: Windows Operating System, Microsoft Office (MS Word, MS Excel, and MS PowerPoint).',
          'Working with Internet and E-mails: Web Browsing & Searching, Downloading & Uploading, Managing An E-mail Account, e-Banking.',
          'Basics of Networking and Cyber Security: Networking devices and protocols, Network and information security threats (like hacking, virus, worms, Trojans, and spyware), Preventive measures.'
        ]
      }
    ],
    engg: [
      {
        id: 'engg-core',
        title: 'General Engineering for SSC JE (Civil, Electrical, Mechanical)',
        badge: 'Technical Paper',
        badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
        topics: [
          'Civil Engineering: Building Materials, Estimating, Costing and Valuation, Surveying, Soil Mechanics, Hydraulics, Irrigation Engineering, Transportation Engineering, Environmental Engineering, Structural Theory, RCC Design, Steel Design.',
          'Electrical Engineering: Basic concepts, Circuit law, Magnetic Circuit, AC Fundamentals, Measurement and measuring instruments, Electrical Machines, Fractional Kilowatt Motors and Single Phase Induction Motors, Synchronous Machines, Generation, Transmission and Distribution, Estimation and costing, Utilization of Electrical Energy, Basic Electronics.',
          'Mechanical Engineering: Theory of Machines and Machine Design, Engineering Mechanics and Strength of Materials, Thermal Engineering (Properties of Pure Substances, 1st & 2nd Law of Thermodynamics, Air standard Cycles for IC engines, Rankine cycle of steam), Fluid Mechanics & Machinery, Production Engineering.'
        ]
      }
    ]
  };

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
              Official SSC Syllabus Blueprint
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            SSC Subject-Wise Syllabus Directory
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Exhaustive topic-wise breakdown mapped strictly to the official Staff Selection Commission examination notifications.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex max-w-full items-center bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto scrollbar-none">
          {([
            { id: 'quant', label: 'Quant / Math' },
            { id: 'reasoning', label: 'Reasoning' },
            { id: 'english', label: 'English' },
            { id: 'ga', label: 'General Awareness' },
            { id: 'computer', label: 'Computer' },
            { id: 'engg', label: 'JE Engineering' },
          ] as const).map((sub) => (
            <button
              key={sub.id}
              onClick={() => setActiveSubject(sub.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                activeSubject === sub.id ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {sub.label}
            </button>
          ))}
        </div>
      </div>

      {/* Accordions */}
      <div className="space-y-3.5">
        {syllabusData[activeSubject].map((item) => {
          const isExpanded = expandedTopics[item.id] !== false;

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
                    {item.topics.length} Sub-modules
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

export default SSCSyllabus;
