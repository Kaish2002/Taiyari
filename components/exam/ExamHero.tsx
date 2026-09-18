'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Shield, 
  ChevronRight, 
  Zap, 
  FileText, 
  Building2, 
  Clock, 
  Award, 
  CheckCircle2, 
  Flame,
  HelpCircle,
  Sparkles,
  Layers,
  GraduationCap
} from 'lucide-react';
import { Exam } from '@/lib/types';

interface ExamHeroProps {
  exam: Exam;
  onStartPracticing?: () => void;
  onExplorePYQs?: () => void;
}

export const ExamHero: React.FC<ExamHeroProps> = ({
  exam,
  onStartPracticing,
  onExplorePYQs
}) => {
  const isNeet = exam.slug === 'neet' || exam.name.toLowerCase().includes('neet');

  // Derive stats dynamically or from exam metadata
  const conductingBody = isNeet ? 'NTA (National Testing Agency)' : (exam.conducting_body || exam.category?.name || 'Central Commission');
  const examMode = isNeet ? 'Pen & Paper (OMR) / CBT Simulation' : (exam.exam_pattern?.tiers?.[0]?.mode || 'Computer Based Test (CBT)');
  const durationText = isNeet 
    ? '3 Hours 20 Mins (200 Mins)' 
    : `${exam.exam_pattern?.tiers?.[0]?.duration_minutes || 60} Minutes`;
  const totalQuestions = isNeet 
    ? '180 Questions (Out of 200)' 
    : `${exam.exam_pattern?.tiers?.[0]?.total_questions || 100} Questions`;
  const maxMarks = isNeet 
    ? '720 Marks' 
    : `${exam.exam_pattern?.tiers?.[0]?.total_marks || 200} Marks`;

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-brand-950 via-slate-900 to-slate-900 text-white pt-10 pb-16 lg:pt-14 lg:pb-20">
      {/* Background Subtle Grid Pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:24px_24px] opacity-15" />
      
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center space-x-2 text-xs text-slate-400">
          <Link href="/" className="hover:text-white transition-colors">Home</Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <Link href="/exams" className="hover:text-white transition-colors">Exams</Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          {exam.category && (
            <>
              <span className="text-brand-300">{exam.category.name}</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            </>
          )}
          <span className="text-white font-semibold truncate">{exam.name}</span>
        </nav>

        {/* Hero Main Header Content */}
        <div className="space-y-4 max-w-3xl">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-brand-500/20 border border-brand-400/30 text-brand-300 text-xs font-bold uppercase tracking-wider backdrop-blur-md">
            {isNeet ? (
              <>
                <GraduationCap className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-300">National Medical Entrance Hub</span>
              </>
            ) : (
              <>
                <Shield className="w-4 h-4 text-brand-400" />
                <span>{exam.category?.name || 'Competitive Exam'} Preparation Hub</span>
              </>
            )}
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight">
            {isNeet ? 'NEET UG 2026' : exam.name}
          </h1>

          <p className="text-base sm:text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-brand-300 via-indigo-100 to-amber-300">
            &ldquo;Prepare Smarter. Practice Better. Score Higher.&rdquo;
          </p>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
            {isNeet 
              ? 'Prepare for NEET with previous year questions, mock tests, study material, current affairs and exam updates — all in one place.'
              : (exam.description || 'Complete destination for syllabus, official PYQs, full CBT mock tests, and subject revision notes.')}
          </p>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-3.5 pt-3">
            <button
              onClick={() => onStartPracticing ? onStartPracticing() : scrollToSection('quick-practice')}
              className="px-6 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-black text-sm sm:text-base shadow-lg shadow-brand-600/30 hover:shadow-brand-500/40 hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2"
            >
              <Zap className="w-4 h-4 fill-white" />
              <span>Start Practicing</span>
            </button>

            <button
              onClick={() => onExplorePYQs ? onExplorePYQs() : scrollToSection('pyq-experience')}
              className="px-6 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-bold text-sm sm:text-base hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2 shadow-xs"
            >
              <FileText className="w-4 h-4 text-amber-400" />
              <span>Explore PYQs</span>
            </button>

            <button
              onClick={() => scrollToSection('mock-tests-preview')}
              className="px-5 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm sm:text-base hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2 shadow-md shadow-amber-500/20"
            >
              <Clock className="w-4 h-4 fill-slate-950" />
              <span>Take Full Mock</span>
            </button>
          </div>
        </div>

        {/* Compact Key Stats Overview Cards */}
        <div className="pt-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            
            {/* 1. Exam Name */}
            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 backdrop-blur-md space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Exam</span>
              <span className="text-xs sm:text-sm font-black text-white truncate block">
                {isNeet ? 'NEET UG' : (exam.name || 'Competitive Exam')}
              </span>
            </div>

            {/* 2. Conducting Body */}
            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 backdrop-blur-md space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Conducting Body</span>
              <span className="text-xs sm:text-sm font-bold text-white truncate block" title={conductingBody}>
                {isNeet ? 'NTA' : conductingBody}
              </span>
            </div>

            {/* 3. Mode */}
            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 backdrop-blur-md space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Exam Mode</span>
              <span className="text-xs sm:text-sm font-bold text-emerald-300 truncate block">
                {isNeet ? 'OMR / CBT' : examMode}
              </span>
            </div>

            {/* 4. Duration */}
            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 backdrop-blur-md space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Duration</span>
              <span className="text-xs sm:text-sm font-bold text-white truncate block">
                {isNeet ? '3 Hrs 20 Mins' : durationText}
              </span>
            </div>

            {/* 5. Total Questions */}
            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 backdrop-blur-md space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Total Questions</span>
              <span className="text-xs sm:text-sm font-bold text-white truncate block">
                {isNeet ? '180 / 200' : totalQuestions}
              </span>
            </div>

            {/* 6. Maximum Marks */}
            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 backdrop-blur-md space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Maximum Marks</span>
              <span className="text-xs sm:text-sm font-black text-amber-400 truncate block">
                {maxMarks}
              </span>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
};

export default ExamHero;
