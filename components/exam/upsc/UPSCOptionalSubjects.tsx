'use client';

import React, { useState } from 'react';
import { 
  BookOpen, 
  Search, 
  ArrowRight, 
  FileText, 
  CheckCircle2, 
  Layers, 
  Award,
  Sparkles,
  ChevronRight,
  Filter
} from 'lucide-react';

export const UPSCOptionalSubjects: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'humanities' | 'sciences' | 'engineering' | 'literature'>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('psir');

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const optionalSubjectsList = [
    // Humanities & Social Sciences
    { id: 'psir', name: 'Political Science & IR (PSIR)', cat: 'humanities', papers: 'Paper I: Political Theory & Indian Politics | Paper II: Comparative Politics & IR', popularity: 'High', avgScore: '280-310', syllabusSummary: 'Western & Indian Political Thought, Indian Constitution & Foreign Policy' },
    { id: 'sociology', name: 'Sociology', cat: 'humanities', papers: 'Paper I: Fundamentals of Sociology | Paper II: Indian Society: Structure and Change', popularity: 'High', avgScore: '275-305', syllabusSummary: 'Sociological Thinkers, Social Stratification, Caste, Social Movements' },
    { id: 'geography', name: 'Geography', cat: 'humanities', papers: 'Paper I: Physical & Human Geography | Paper II: Geography of India & Case Studies', popularity: 'High', avgScore: '270-300', syllabusSummary: 'Geomorphology, Climatology, Regional Planning, Map-based questions' },
    { id: 'history', name: 'History', cat: 'humanities', papers: 'Paper I: Ancient & Medieval India | Paper II: Modern India & World History', popularity: 'High', avgScore: '265-295', syllabusSummary: 'Archaeological sources, Indus Valley, Freedom struggle, Industrial Revolution' },
    { id: 'pub_ad', name: 'Public Administration', cat: 'humanities', papers: 'Paper I: Administrative Theory | Paper II: Indian Administration', popularity: 'Moderate', avgScore: '270-300', syllabusSummary: 'Administrative Thinkers, Financial Management, Public Policy, Disaster Mgmt' },
    { id: 'anthropology', name: 'Anthropology', cat: 'humanities', papers: 'Paper I: Physical & Socio-Cultural Anthropology | Paper II: Indian Tribal Anthropology', popularity: 'High', avgScore: '285-315', syllabusSummary: 'Human Evolution, Genetics, Tribal Development, Ethnographic profiles' },
    { id: 'philosophy', name: 'Philosophy', cat: 'humanities', papers: 'Paper I: Western & Indian Philosophy | Paper II: Socio-Political & Religious Philosophy', popularity: 'Moderate', avgScore: '270-300', syllabusSummary: 'Epistemology, Metaphysics, Secularism, Human Rights, Philosophy of Religion' },
    { id: 'economics', name: 'Economics', cat: 'humanities', papers: 'Paper I: Advanced Micro & Macro Economics | Paper II: Indian Economy in Post-Independence', popularity: 'Moderate', avgScore: '275-310', syllabusSummary: 'Price determination, Money & Banking, International Trade, Fiscal reforms' },
    { id: 'psychology', name: 'Psychology', cat: 'humanities', papers: 'Paper I: Foundations of Psychology | Paper II: Issues & Applied Psychology', popularity: 'Moderate', avgScore: '265-295', syllabusSummary: 'Cognitive processes, Learning, Mental health, Organizational behavior' },
    { id: 'law', name: 'Law', cat: 'humanities', papers: 'Paper I: Constitutional, Admin & International Law | Paper II: Law of Crimes, Torts & Contracts', popularity: 'Moderate', avgScore: '260-290', syllabusSummary: 'Constitutional law, International conventions, Criminal jurisprudence, IPC/BNS' },
    { id: 'commerce', name: 'Commerce & Accountancy', cat: 'humanities', papers: 'Paper I: Accounting, Taxation & Auditing | Paper II: Organization Theory & HRM', popularity: 'Moderate', avgScore: '270-305', syllabusSummary: 'Corporate Accounting, Direct & Indirect Tax, Organizational Dynamics' },
    { id: 'management', name: 'Management', cat: 'humanities', papers: 'Paper I: Managerial Economics & Quantitative Methods | Paper II: Strategic Mgmt & Marketing', popularity: 'Low', avgScore: '260-290', syllabusSummary: 'Operations Research, Financial Decision Making, Supply Chain' },

    // Pure & Applied Sciences
    { id: 'mathematics', name: 'Mathematics', cat: 'sciences', papers: 'Paper I: Linear Algebra, Calculus, 3D Geometry | Paper II: Real Analysis, Complex & Mechanics', popularity: 'Moderate', avgScore: '290-330', syllabusSummary: 'Pure algebra, ODEs, PDEs, Numerical analysis, Vector analysis' },
    { id: 'physics', name: 'Physics', cat: 'sciences', papers: 'Paper I: Classical Mechanics, Waves & Optics | Paper II: Quantum Mechanics, Atomic & Nuclear', popularity: 'Moderate', avgScore: '280-320', syllabusSummary: 'Lagrangian dynamics, Electrodynamics, Solid state physics' },
    { id: 'chemistry', name: 'Chemistry', cat: 'sciences', papers: 'Paper I: Atomic Structure & Physical Chemistry | Paper II: Organic Mechanisms & Spectroscopy', popularity: 'Moderate', avgScore: '275-310', syllabusSummary: 'Thermodynamics, Electrochemistry, Synthesis, Bio-inorganic' },
    { id: 'botany', name: 'Botany', cat: 'sciences', papers: 'Paper I: Microbiology, Cryptogams, Phanerogams | Paper II: Cell Biology, Genetics & Plant Physio', popularity: 'Moderate', avgScore: '270-300', syllabusSummary: 'Plant pathology, Plant breeding, Biotechnology, Ecology' },
    { id: 'zoology', name: 'Zoology', cat: 'sciences', papers: 'Paper I: Non-Chordata, Chordata & Ecology | Paper II: Cell Biology, Molecular Bio & Evolution', popularity: 'Moderate', avgScore: '270-300', syllabusSummary: 'Comparative anatomy, Economic zoology, Ethology, Genetics' },
    { id: 'agriculture', name: 'Agriculture', cat: 'sciences', papers: 'Paper I: Ecology, Agronomy, Weed Science, Soil | Paper II: Plant Breeding, Seed Tech & Horticulture', popularity: 'Moderate', avgScore: '275-305', syllabusSummary: 'Cropping systems, Soil fertility, Food production, Agricultural extension' },
    { id: 'med_sci', name: 'Medical Science', cat: 'sciences', papers: 'Paper I: Anatomy, Physiology, Biochem, Pathology | Paper II: Medicine, Surgery, OBG & Community Med', popularity: 'Moderate', avgScore: '280-315', syllabusSummary: 'Clinical diagnostics, Pharmacology, Preventive healthcare, Forensic medicine' },
    { id: 'vet_sci', name: 'Animal Husbandry & Vet. Sci.', cat: 'sciences', papers: 'Paper I: Animal Nutrition, Physiology, Genetics | Paper II: Vet Public Health & Milk Production', popularity: 'Low', avgScore: '270-300', syllabusSummary: 'Livestock management, Immunology, Pathophysiology' },
    { id: 'geology', name: 'Geology', cat: 'sciences', papers: 'Paper I: General Geology, Geomorphology, Petrology | Paper II: Mineralogy, Economic Geology & Mining', popularity: 'Low', avgScore: '265-295', syllabusSummary: 'Stratigraphy, Paleontology, Hydrogeology, Ore genesis' },
    { id: 'statistics', name: 'Statistics', cat: 'sciences', papers: 'Paper I: Probability & Statistical Inference | Paper II: Sampling, Applied Stats & Operations', popularity: 'Low', avgScore: '270-310', syllabusSummary: 'Hypothesis testing, Design of experiments, Time series' },

    // Engineering Subjects
    { id: 'civil_eng', name: 'Civil Engineering', cat: 'engineering', papers: 'Paper I: Building Materials, Structures, Soil Mech | Paper II: Fluid Mech, Hydrology, Environmental', popularity: 'Moderate', avgScore: '275-315', syllabusSummary: 'Strength of materials, Reinforced concrete, Transportation, Surveying' },
    { id: 'mech_eng', name: 'Mechanical Engineering', cat: 'engineering', papers: 'Paper I: Theory of Machines, Mechanics, Design | Paper II: Thermodynamics, Fluid Machines & Mfg', popularity: 'Moderate', avgScore: '270-310', syllabusSummary: 'Kinematics, Power plant engineering, Heat transfer, Mechatronics' },
    { id: 'elec_eng', name: 'Electrical Engineering', cat: 'engineering', papers: 'Paper I: Circuit Theory, Signals & Systems, E.M. | Paper II: Control Systems, Electrical Machines, Power', popularity: 'Moderate', avgScore: '270-310', syllabusSummary: 'Analog & digital electronics, Microprocessors, Power electronics' },

    // Literature Subjects
    { id: 'hindi_lit', name: 'Hindi Literature', cat: 'literature', papers: 'Paper I: History of Hindi Language & Nagari Script | Paper II: Textual Criticism of Poems, Drama, Prose', popularity: 'High', avgScore: '280-310', syllabusSummary: 'Kabir, Tulsi, Surdas, Premchand, Jayashankar Prasad, Mohan Rakesh' },
    { id: 'maithili_lit', name: 'Maithili Literature', cat: 'literature', papers: 'Paper I: History of Maithili Language & Literature | Paper II: Selected Texts (Vidyapati, Chanda Jha)', popularity: 'Moderate', avgScore: '280-315', syllabusSummary: 'Vidyapati Padavali, Govind Das, Modern Maithili poetry & drama' },
    { id: 'kannada_lit', name: 'Kannada Literature', cat: 'literature', papers: 'Paper I: Old, Medieval & Modern Kannada | Paper II: Poetics & Literary Criticism', popularity: 'Moderate', avgScore: '275-305', syllabusSummary: 'Pampa, Ranna, Vachana literature, Kuvempu, Bendre' },
    { id: 'malayalam_lit', name: 'Malayalam Literature', cat: 'literature', papers: 'Paper I: Linguistic History & Development | Paper II: Ancient to Modern Masterpieces', popularity: 'Moderate', avgScore: '275-305', syllabusSummary: 'Ezhuthachan, Cherusseri, Kumaran Asan, Vallathol' },
    { id: 'tamil_lit', name: 'Tamil Literature', cat: 'literature', papers: 'Paper I: Sangam Literature & Epics | Paper II: Devotional Literature & Modern Prose', popularity: 'Moderate', avgScore: '275-305', syllabusSummary: 'Tolkappiyam, Silappadikaram, Thirukkural, Bharathiyar' },
    { id: 'telugu_lit', name: 'Telugu Literature', cat: 'literature', papers: 'Paper I: History of Telugu Language & Grammar | Paper II: Classical & Modern Works', popularity: 'Moderate', avgScore: '275-305', syllabusSummary: 'Nannaya, Tikkana, Sri Sri, Gurazada Apparao' },
    { id: 'sanskrit_lit', name: 'Sanskrit Literature', cat: 'literature', papers: 'Paper I: Linguistics, Poetics & History of Sanskrit | Paper II: Kalidasa, Bhavabhuti, Vedic Texts', popularity: 'Moderate', avgScore: '285-320', syllabusSummary: 'Raghuvamsham, Abhijñānaśākuntalam, Bhagavad Gita, Upanishads' },
    { id: 'english_lit', name: 'English Literature', cat: 'literature', papers: 'Paper I: Renaissance to Romantic Age (Shakespeare, Milton) | Paper II: Victorian to Modern (Yeats, Eliot)', popularity: 'Moderate', avgScore: '265-295', syllabusSummary: 'Drama, Poetry, 19th-20th Century Novels, Critical Appreciation' },
  ];

  const filteredSubjects = optionalSubjectsList.filter((s) => {
    const matchCat = selectedCategory === 'all' || s.cat === selectedCategory;
    const matchSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.syllabusSummary.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const activeSubjectData = optionalSubjectsList.find((s) => s.id === selectedSubject) || optionalSubjectsList[0];

  return (
    <section id="optional-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200">
              <BookOpen className="w-3.5 h-3.5 text-rose-600" />
              1 Subject • 2 Papers • 500 Merit Marks
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            UPSC Optional Subjects Explorer
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Choose, study, and practice your UPSC Optional with complete Paper I & Paper II resources and PYQs.
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-rose-50/70 border border-rose-200 text-right shrink-0">
          <span className="text-[11px] font-bold uppercase text-rose-800 block">Optional Marks Weight</span>
          <span className="text-lg font-black text-rose-900">500 / 1750 (28.5% of Written)</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3 mb-6">
        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 scrollbar-none">
          {([
            { id: 'all', label: 'All Optionals (33)' },
            { id: 'humanities', label: 'Humanities & Social Sci' },
            { id: 'sciences', label: 'Pure & Applied Sciences' },
            { id: 'engineering', label: 'Engineering' },
            { id: 'literature', label: 'Literature Subjects' },
          ] as const).map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                selectedCategory === cat.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search optional subject..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white"
          />
        </div>
      </div>

      {/* Main Layout: Selector Grid + Active Subject Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Scrollable Subject Cards (7 Cols) */}
        <div className="lg:col-span-7 space-y-2.5 max-h-[520px] overflow-y-auto pr-1 scrollbar-thin">
          {filteredSubjects.map((s) => {
            const isSelected = selectedSubject === s.id;
            return (
              <div
                key={s.id}
                onClick={() => setSelectedSubject(s.id)}
                className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-rose-50/70 border-rose-300 shadow-xs ring-1 ring-rose-400/20'
                    : 'bg-slate-50/60 hover:bg-slate-50 border-slate-200/80 hover:border-rose-200'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-slate-900 text-sm truncate">
                      {s.name}
                    </span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded uppercase ${
                      s.popularity === 'High' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {s.popularity} Popularity
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-1">
                    {s.papers}
                  </p>
                </div>

                <ChevronRight className={`w-4 h-4 shrink-0 transition-transform ${isSelected ? 'text-rose-600 translate-x-0.5' : 'text-slate-400'}`} />
              </div>
            );
          })}
        </div>

        {/* Right: Active Subject Detailed Inspector (5 Cols) */}
        <div className="lg:col-span-5 rounded-2xl border border-rose-200 bg-gradient-to-b from-rose-50/30 to-white p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3.5">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-700 bg-rose-100 px-2 py-0.5 rounded">
                Selected Optional Subject
              </span>
              <h3 className="text-xl font-black text-slate-900 mt-1">
                {activeSubjectData.name}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {activeSubjectData.papers}
              </p>
            </div>

            {/* Scheme Cards */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-3 rounded-xl bg-white border border-slate-200">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Paper I</span>
                <span className="font-black text-slate-900 text-sm">250 Marks</span>
                <span className="text-[10.5px] text-slate-500 block mt-0.5">Theoretical Concepts</span>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Paper II</span>
                <span className="font-black text-slate-900 text-sm">250 Marks</span>
                <span className="text-[10.5px] text-slate-500 block mt-0.5">Indian Applications</span>
              </div>
            </div>

            {/* Syllabus Snapshot */}
            <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Key Syllabus Themes
              </span>
              <p className="text-xs text-slate-700 leading-relaxed font-medium">
                {activeSubjectData.syllabusSummary}
              </p>
            </div>

            {/* Scoring Potential Info */}
            <div className="p-3 rounded-xl bg-rose-50/80 border border-rose-200/80 text-xs text-rose-950 flex items-center justify-between">
              <span>Average Topper Benchmark:</span>
              <span className="font-bold text-rose-700">{activeSubjectData.avgScore} Marks</span>
            </div>
          </div>

          {/* Action Trigger Buttons */}
          <div className="space-y-2 pt-2 border-t border-slate-200">
            <button
              onClick={() => scrollTo('pyqs-section')}
              className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Explore {activeSubjectData.name} PYQs</span>
            </button>
            <button
              onClick={() => scrollTo('study-resources-section')}
              className="w-full py-2 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-slate-600" />
              <span>Download Syllabus & Topic Notes</span>
            </button>
          </div>
        </div>

      </div>
    </section>
  );
};

export default UPSCOptionalSubjects;
