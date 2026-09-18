'use client';

import React from 'react';
import Link from 'next/link';
import {
  Atom,
  FlaskConical,
  Dna,
  BookOpen,
  FileText,
  Clock,
  ArrowRight,
  CheckCircle2,
  Lock,
  Sparkles,
  Layers,
  Landmark,
  Compass,
  Calculator,
  Languages,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';
import { Subject, Topic } from '@/lib/types';

interface SubjectWithMeta {
  subject: Subject & { topics?: Topic[] };
  weightage_marks?: number;
  questions_count?: number;
  chapters_count?: number;
  pyqs_count?: number;
  mocks_count?: number;
}

interface SubjectCardsProps {
  examSlug: string;
  examSubjects: SubjectWithMeta[];
  onSelectSubject?: (subjectSlug: string) => void;
}

export const SubjectCards: React.FC<SubjectCardsProps> = ({
  examSlug,
  examSubjects,
  onSelectSubject
}) => {
  const { profile } = useAuth();
  const isNeet = examSlug === 'neet';

  // Comprehensive subject theme configurations for competitive exams
  const subjectThemes: Record<string, {
    icon: any;
    color: string;
    bgGradient: string;
    badgeBg: string;
    badgeText: string;
    desc: string;
    defaultChapters: string[];
    defaultWeightage: string;
  }> = {
    'general-studies': {
      icon: Landmark,
      color: 'text-blue-600',
      bgGradient: 'from-blue-50/50 via-white to-white',
      badgeBg: 'bg-blue-50 border-blue-200',
      badgeText: 'text-blue-700',
      desc: 'Master Indian History, Polity, Geography, Economy, General Science, and Current Affairs with conceptual depth and analytical clarity.',
      defaultChapters: ['Indian Polity', 'Modern History & National Movement', 'Geography of India', 'Indian Economy', 'General Science'],
      defaultWeightage: 'Core Examination Pillar',
    },
    'reasoning': {
      icon: Compass,
      color: 'text-purple-600',
      bgGradient: 'from-purple-50/50 via-white to-white',
      badgeBg: 'bg-purple-50 border-purple-200',
      badgeText: 'text-purple-700',
      desc: 'Enhance logical deduction, analytical puzzles, seating arrangements, coding-decoding, and pattern recognition skills.',
      defaultChapters: ['Puzzles & Seating Arrangement', 'Series & Analogy', 'Coding-Decoding', 'Syllogism', 'Direction Sense'],
      defaultWeightage: 'High-Scoring Pillar',
    },
    'quantitative-aptitude': {
      icon: Calculator,
      color: 'text-indigo-600',
      bgGradient: 'from-indigo-50/50 via-white to-white',
      badgeBg: 'bg-indigo-50 border-indigo-200',
      badgeText: 'text-indigo-700',
      desc: 'Build speed and precision across arithmetic foundations, algebra, geometry, mensuration, and complex data interpretation.',
      defaultChapters: ['Arithmetic Calculations', 'Algebra & Equations', 'Geometry & Mensuration', 'Data Interpretation', 'Number Systems'],
      defaultWeightage: 'Core Quantitative Section',
    },
    'english': {
      icon: Languages,
      color: 'text-emerald-600',
      bgGradient: 'from-emerald-50/50 via-white to-white',
      badgeBg: 'bg-emerald-50 border-emerald-200',
      badgeText: 'text-emerald-700',
      desc: 'Excel in reading comprehension, error spotting, vocabulary building, cloze tests, and active grammatical applications.',
      defaultChapters: ['Reading Comprehension', 'Grammar & Error Detection', 'Vocabulary & Synonyms', 'Idioms & Phrases', 'Sentence Improvement'],
      defaultWeightage: 'Language Section',
    },
    'hindi': {
      icon: BookOpen,
      color: 'text-amber-600',
      bgGradient: 'from-amber-50/50 via-white to-white',
      badgeBg: 'bg-amber-50 border-amber-200',
      badgeText: 'text-amber-800',
      desc: 'Master Hindi grammar rules, comprehension passages, vocabulary, and formal writing standards for competitive examinations.',
      defaultChapters: ['हिन्दी व्याकरण', 'गद्यांश एवं बोधगम्यता', 'शब्दावली एवं मुहावरे', 'वाक्य शुद्धि'],
      defaultWeightage: 'भाषा एवं साहित्य',
    },
    'physics': {
      icon: Atom,
      color: 'text-indigo-600',
      bgGradient: 'from-indigo-50/50 via-white to-white',
      badgeBg: 'bg-indigo-50 border-indigo-200',
      badgeText: 'text-indigo-700',
      desc: 'Master conceptual mechanics, electromagnetism, wave optics, thermodynamics, and modern physics with mathematical clarity.',
      defaultChapters: ['Mechanics', 'Electrostatics & Current', 'Optics & Waves', 'Thermodynamics', 'Modern Physics'],
      defaultWeightage: '45 Questions • 180 Marks',
    },
    'chemistry': {
      icon: FlaskConical,
      color: 'text-amber-600',
      bgGradient: 'from-amber-50/50 via-white to-white',
      badgeBg: 'bg-amber-50 border-amber-200',
      badgeText: 'text-amber-800',
      desc: 'Score maximum marks in Physical calculations, Organic reaction mechanisms, and NCERT line-by-line Inorganic chemistry.',
      defaultChapters: ['Physical Chemistry', 'Organic Mechanisms', 'Inorganic & Coordination', 'Chemical Bonding', 'Biomolecules'],
      defaultWeightage: '45 Questions • 180 Marks',
    },
    'biology': {
      icon: Dna,
      color: 'text-emerald-600',
      bgGradient: 'from-emerald-50/50 via-white to-white',
      badgeBg: 'bg-emerald-50 border-emerald-200',
      badgeText: 'text-emerald-700',
      desc: '50% of the entire NEET paper. Achieve 340+ in Botany & Zoology with exhaustive NCERT coverage, diagrams, and genetics tricks.',
      defaultChapters: ['Genetics & Evolution', 'Human Physiology', 'Plant Physiology', 'Cell Biology & Division', 'Ecology & Environment'],
      defaultWeightage: '90 Questions • 360 Marks',
    },
    'default': {
      icon: Layers,
      color: 'text-brand-600',
      bgGradient: 'from-brand-50/40 via-white to-white',
      badgeBg: 'bg-brand-50 border-brand-200',
      badgeText: 'text-brand-700',
      desc: 'Core examination pillar covering authoritative syllabus units, previous year questions, and chapter-wise tests.',
      defaultChapters: ['Core Concepts', 'High-Yield Units', 'Analytical Topics', 'Revision Capsules'],
      defaultWeightage: 'Key Subject Pillar',
    }
  };

  const getSubjectTheme = (slug: string, name: string) => {
    const s = `${slug} ${name}`.toLowerCase();
    if (s.includes('chem')) return subjectThemes.chemistry;
    if (s.includes('bio') || s.includes('botany') || s.includes('zoology')) return subjectThemes.biology;
    if (s.includes('phys')) return subjectThemes.physics;
    if (s.includes('reason') || s.includes('mental') || s.includes('intelligence')) return subjectThemes.reasoning;
    if (s.includes('quant') || s.includes('math') || s.includes('arithmetic') || s.includes('numer')) return subjectThemes['quantitative-aptitude'];
    if (s.includes('hindi')) return subjectThemes.hindi;
    if (s.includes('english') || s.includes('language') || s.includes('verbal')) return subjectThemes.english;
    if (s.includes('general') || s.includes('gs') || s.includes('gk') || s.includes('awareness') || s.includes('studies')) return subjectThemes['general-studies'];
    return subjectThemes.default;
  };

  // Subjects fallback strictly for NEET when unseeded
  const displaySubjects: SubjectWithMeta[] = examSubjects.length > 0
    ? examSubjects
    : isNeet ? [
    {
      subject: { id: '1', name: 'Physics', slug: 'physics', icon: 'Atom' },
      weightage_marks: 180,
      questions_count: 45,
      chapters_count: 28,
    },
    {
      subject: { id: '2', name: 'Chemistry', slug: 'chemistry', icon: 'FlaskConical' },
      weightage_marks: 180,
      questions_count: 45,
      chapters_count: 30,
    },
    {
      subject: { id: '3', name: 'Biology (Botany & Zoology)', slug: 'biology', icon: 'Dna' },
      weightage_marks: 360,
      questions_count: 90,
      chapters_count: 38,
    },
  ] : [];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-extrabold uppercase tracking-wider text-brand-600 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            <span>Academic Taxonomy</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Prepare Subject-Wise
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Deep dive into subject-level PYQs, mock tests, revision capsules, and chapter breakdowns.
          </p>
        </div>

        <Link
          href={`/pyqs?exam=${examSlug}`}
          className="inline-flex items-center space-x-1.5 text-xs sm:text-sm font-bold text-brand-600 hover:text-brand-700 transition-colors self-start sm:self-auto"
        >
          <span>Explore All Subject PYQs</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {displaySubjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displaySubjects.map((item, idx) => {
            const subj = item?.subject || item || {};
            const subjName = subj?.name || 'Subject';
            const subjSlug = (subj?.slug || '').toLowerCase();
            const theme = getSubjectTheme(subjSlug, subjName);
            const Icon = theme.icon;

            const topicsList = subj?.topics || [];
            const highYieldPills = topicsList.length > 0
              ? topicsList.slice(0, 4).map((t: any) => t.name)
              : theme.defaultChapters;

            const weightageText = item?.weightage_marks && item?.questions_count
              ? `${item.questions_count} Questions • ${item.weightage_marks} Marks`
              : (item?.weightage_marks ? `${item.weightage_marks} Marks` : theme.defaultWeightage);

            return (
              <div
                key={subj?.id || idx}
                className={`clay-card p-6 sm:p-7 rounded-3xl bg-gradient-to-b ${theme.bgGradient} border border-slate-200/90 hover:border-brand-300 hover:shadow-xl transition-all duration-200 flex flex-col justify-between space-y-6 group`}
              >
                <div className="space-y-4">

                  {/* Header: Icon + Name + Weightage */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center space-x-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200/90 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                        <Icon className={`w-6 h-6 ${theme.color}`} />
                      </div>
                      <div>
                        <h3 className="text-xl font-black text-slate-900 group-hover:text-brand-600 transition-colors">
                          {subjName}
                        </h3>
                        <span className="text-xs font-bold text-slate-500">
                          Core Examination Pillar
                        </span>
                      </div>
                    </div>

                    <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider border ${theme.badgeBg} ${theme.badgeText} shrink-0`}>
                      {item?.weightage_marks ? `${item.weightage_marks} Marks` : 'Core Subject'}
                    </span>
                  </div>

                  {/* Description */}
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {theme.desc}
                  </p>

                  {/* Subject Component Highlights */}
                  <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-white/90 border border-slate-100 text-xs">
                    <div className="flex items-center space-x-1.5 text-slate-700">
                      <BookOpen className="w-3.5 h-3.5 text-brand-600" />
                      <span className="font-bold">Chapters:</span>
                      <span className="text-slate-500">{topicsList.length || 10}+</span>
                    </div>
                    <div className="flex items-center space-x-1.5 text-slate-700">
                      <FileText className="w-3.5 h-3.5 text-indigo-600" />
                      <span className="font-bold">PYQs:</span>
                      <span className="text-slate-500">Shift Papers</span>
                    </div>
                    <div className="flex items-center space-x-1.5 text-slate-700">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      <span className="font-bold">Sectional Tests:</span>
                      <span className="text-slate-500">Available</span>
                    </div>
                    <div className="flex items-center space-x-1.5 text-slate-700">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="font-bold">Weightage:</span>
                      <span className="text-slate-500 truncate">{weightageText}</span>
                    </div>
                  </div>

                  {/* High Yield Chapters Preview */}
                  <div className="space-y-2 pt-1">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                      Core Syllabus Units:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {highYieldPills.map((chName: string, chIdx: number) => (
                        <span
                          key={chIdx}
                          className="px-2.5 py-1 rounded-lg bg-white/95 border border-slate-200/80 text-[11px] font-semibold text-slate-700 shadow-2xs group-hover:border-brand-200 transition-colors"
                        >
                          {chName}
                        </span>
                      ))}
                    </div>
                  </div>

                </div>

                {/* Card Action Button */}
                <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">
                    Explore Questions & Notes
                  </span>

                  <Link
                    href={`/exams/${examSlug}/${subjSlug || 'syllabus'}`}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-brand-600 text-white font-bold text-xs transition-all shadow-sm group-hover:translate-x-0.5 flex items-center space-x-1.5"
                  >
                    <span>Practice Subject</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

              </div>
            );
          })}
        </div>
      ) : (
        <div className="clay-card rounded-3xl bg-white border border-slate-200/90 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">
            Subject breakdown is being structured
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Academic subject modules and chapter-wise breakdowns for this examination stage will appear here shortly.
          </p>
        </div>
      )}

    </section>
  );
};

export default SubjectCards;
