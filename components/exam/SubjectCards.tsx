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
  Layers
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

  // Preset subject metadata mappings for visual polish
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
    physics: {
      icon: Atom,
      color: 'text-indigo-600',
      bgGradient: 'from-indigo-50/50 via-white to-white',
      badgeBg: 'bg-indigo-50 border-indigo-200',
      badgeText: 'text-indigo-700',
      desc: 'Master conceptual mechanics, electromagnetism, wave optics, thermodynamics, and modern physics with mathematical clarity.',
      defaultChapters: ['Mechanics', 'Electrostatics & Current', 'Optics & Waves', 'Thermodynamics', 'Modern Physics'],
      defaultWeightage: '45 Questions • 180 Marks',
    },
    chemistry: {
      icon: FlaskConical,
      color: 'text-amber-600',
      bgGradient: 'from-amber-50/50 via-white to-white',
      badgeBg: 'bg-amber-50 border-amber-200',
      badgeText: 'text-amber-800',
      desc: 'Score maximum marks in Physical calculations, Organic reaction mechanisms, and NCERT line-by-line Inorganic chemistry.',
      defaultChapters: ['Physical Chemistry', 'Organic Mechanisms', 'Inorganic & Coordination', 'Chemical Bonding', 'Biomolecules'],
      defaultWeightage: '45 Questions • 180 Marks',
    },
    biology: {
      icon: Dna,
      color: 'text-emerald-600',
      bgGradient: 'from-emerald-50/50 via-white to-white',
      badgeBg: 'bg-emerald-50 border-emerald-200',
      badgeText: 'text-emerald-700',
      desc: '50% of the entire NEET paper. Achieve 340+ in Botany & Zoology with exhaustive NCERT coverage, diagrams, and genetics tricks.',
      defaultChapters: ['Genetics & Evolution', 'Human Physiology', 'Plant Physiology', 'Cell Biology & Division', 'Ecology & Environment'],
      defaultWeightage: '90 Questions • 360 Marks',
    },
  };

  // Default subjects fallback for NEET if no database records loaded
  const displaySubjects = examSubjects.length > 0 ? examSubjects : [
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
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-extrabold uppercase tracking-wider text-brand-600 flex items-center gap-1.5">
            <Atom className="w-3.5 h-3.5" />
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {displaySubjects.map((item, idx) => {
          const subj = item?.subject || item || {};
          const subjName = subj?.name || 'Subject';
          const subjSlug = (subj?.slug || 'physics').toLowerCase();
          const themeKey = subjSlug.includes('chem') ? 'chemistry' 
            : subjSlug.includes('bio') ? 'biology' 
            : 'physics';
          const theme = subjectThemes[themeKey] || subjectThemes.physics;
          const Icon = theme.icon;

          const topicsList = subj?.topics || [];
          const highYieldPills = topicsList.length > 0 
            ? topicsList.slice(0, 4).map((t: any) => t.name)
            : theme.defaultChapters;

          const weightageText = item?.weightage_marks && item?.questions_count
            ? `${item.questions_count} Questions • ${item.weightage_marks} Marks`
            : theme.defaultWeightage;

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
                    {themeKey === 'biology' ? '50% Weightage' : '25% Weightage'}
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
                    <span className="text-slate-500">{topicsList.length || 28}+</span>
                  </div>
                  <div className="flex items-center space-x-1.5 text-slate-700">
                    <FileText className="w-3.5 h-3.5 text-indigo-600" />
                    <span className="font-bold">PYQs:</span>
                    <span className="text-slate-500">10+ Years</span>
                  </div>
                  <div className="flex items-center space-x-1.5 text-slate-700">
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    <span className="font-bold">Sectional Tests:</span>
                    <span className="text-slate-500">Available</span>
                  </div>
                  <div className="flex items-center space-x-1.5 text-slate-700">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="font-bold">NCERT Notes:</span>
                    <span className="text-slate-500">Included</span>
                  </div>
                </div>

                {/* High Yield Chapters Pills */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    High-Yield Topics
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {highYieldPills.map((pill, pIdx) => (
                      <span
                        key={pIdx}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white border border-slate-200 text-slate-700 shadow-2xs"
                      >
                        {pill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Progress Indicator Placeholder (No fake progress for unauthenticated users) */}
                <div className="pt-2">
                  <div className="p-3 rounded-2xl bg-white/70 border border-slate-100 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-600 flex items-center gap-1">
                        <Layers className="w-3 h-3 text-slate-400" />
                        <span>Syllabus Completion</span>
                      </span>
                      {profile ? (
                        <span className="font-extrabold text-brand-600">0% Tracked</span>
                      ) : (
                        <span className="text-slate-400 font-medium">Guest Mode</span>
                      )}
                    </div>
                    
                    {/* Progress Bar */}
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-brand-600 rounded-full transition-all duration-300"
                        style={{ width: profile ? '0%' : '0%' }}
                      />
                    </div>

                    {!profile && (
                      <div className="text-[10px] text-slate-400 flex items-center justify-between pt-0.5">
                        <span>Sign in to save your chapter progress</span>
                        <Link href="/auth/login" className="text-brand-600 font-bold hover:underline">
                          Sign In →
                        </Link>
                      </div>
                    )}
                  </div>
                </div>

              </div>

              {/* Bottom Explore Button */}
              <div className="pt-2 border-t border-slate-100">
                <Link
                  href={`/pyqs?exam=${examSlug}&subject=${subjSlug}`}
                  onClick={() => onSelectSubject && onSelectSubject(subjSlug)}
                  className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-brand-600 text-white font-bold text-xs text-center transition-all flex items-center justify-center space-x-2 shadow-sm group-hover:shadow-md"
                >
                  <span>Explore {subjName}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>

            </div>
          );
        })}
      </div>
    </section>
  );
};

export default SubjectCards;
