'use client';

import React from 'react';
import Link from 'next/link';
import { Brain, ArrowRight, Sparkles, CheckCircle2, Clock, Target } from 'lucide-react';
import { LiveForm } from '@/lib/types';

interface ApplicationQuizSectionProps {
  form: LiveForm;
}

export const ApplicationQuizSection: React.FC<ApplicationQuizSectionProps> = ({ form }) => {
  // If quiz is explicitly disabled in config, don't show
  if (form.quiz && form.quiz.enabled === false) {
    return null;
  }

  // Map category to exam slug if present
  const categorySlugMap: Record<string, string> = {
    'SSC': 'ssc',
    'UPSC': 'upsc',
    'CUET': 'cuet',
    'NEET': 'neet',
    'Banking': 'banking',
    'Railways': 'railways',
  };

  const examSlug = form.quiz?.exam_slug || categorySlugMap[form.category] || '';
  
  let targetUrl = form.quiz?.target_url;
  if (!targetUrl) {
    if (examSlug) {
      targetUrl = `/pyqs/practice?exam=${examSlug}`;
    } else {
      targetUrl = '/pyqs/practice';
    }
  }

  const title = form.quiz?.title || 'Test Your Preparation';
  const subtitle = form.quiz?.subtitle || 'How well do you know this recruitment?';
  const questionCount = form.quiz?.questions_count || 10;
  const duration = form.quiz?.duration_minutes || 15;

  return (
    <div className="relative overflow-hidden p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-indigo-900 via-slate-900 to-brand-950 text-white shadow-xl border border-indigo-900/60">
      
      {/* Decorative background glow elements */}
      <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        
        {/* Left Content */}
        <div className="space-y-3 max-w-xl">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Interactive Recruitment Assessment</span>
          </div>

          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-white tracking-tight flex items-center gap-2">
              <span>🧠</span>
              <span>{title}</span>
            </h2>
            <p className="text-sm sm:text-base text-slate-300 font-medium">
              {subtitle}
            </p>
          </div>

          {/* Quiz Stats Pill */}
          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-indigo-200">
            <div className="flex items-center space-x-1.5 bg-white/10 px-3 py-1 rounded-xl border border-white/10">
              <Target className="w-3.5 h-3.5 text-brand-300" />
              <span>{questionCount} Questions</span>
            </div>

            <div className="flex items-center space-x-1.5 bg-white/10 px-3 py-1 rounded-xl border border-white/10">
              <Clock className="w-3.5 h-3.5 text-brand-300" />
              <span>{duration} Minutes</span>
            </div>

            <div className="flex items-center space-x-1.5 bg-white/10 px-3 py-1 rounded-xl border border-white/10">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Syllabus & Pattern Check</span>
            </div>
          </div>
        </div>

        {/* Right CTA */}
        <div className="shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <Link
            href={targetUrl}
            className="px-7 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm shadow-lg shadow-amber-500/20 hover:shadow-amber-500/30 transition-all flex items-center justify-center space-x-2 group shrink-0"
          >
            <span>Start Quiz</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

      </div>
    </div>
  );
};

export default ApplicationQuizSection;
