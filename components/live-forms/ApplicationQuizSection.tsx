'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Clock, ListChecks } from 'lucide-react';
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
    <section aria-label={title} className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-brand-950 via-brand-900 to-indigo-800 text-white min-w-0">
      <div className="relative flex items-center justify-between gap-8 p-5 sm:p-7">
        <div className="min-w-0">
          <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight break-words">{title}</h2>
          <p className="mt-1 text-sm text-white/75 break-words">{subtitle}</p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] font-semibold text-white/85">
            <li className="inline-flex items-center gap-1.5"><ListChecks className="w-4 h-4 text-saffron-300" /> {questionCount} questions</li>
            <li className="inline-flex items-center gap-1.5"><Clock className="w-4 h-4 text-saffron-300" /> {duration} minutes</li>
          </ul>
          <Link
            href={targetUrl}
            className="group mt-5 inline-flex min-h-[44px] items-center gap-2 px-6 rounded-xl bg-saffron-400 hover:bg-saffron-300 text-slate-950 font-bold text-sm transition-colors"
          >
            Start practice
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* An OMR answer sheet, the thing every candidate fills in */}
        <div aria-hidden="true" className="hidden sm:block shrink-0 rotate-[5deg] rounded-xl bg-white px-4 py-3.5 shadow-2xl shadow-black/30">
          {[1, 3, 0, 2, null].map((marked, row) => (
            <div key={row} className="flex items-center gap-2 py-[3px]">
              <span className="w-4 text-right text-[11px] font-bold tabular-nums text-rose-400">{row + 1}</span>
              {['A', 'B', 'C', 'D'].map((option, i) => (
                <span key={option} className={`flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-bold ${marked === i ? 'border-slate-900 bg-slate-900 text-slate-900' : 'border-rose-300 text-rose-400'}`}>{option}</span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ApplicationQuizSection;
