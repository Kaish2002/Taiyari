'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Question, Exam } from '@/lib/types';
import { MathRenderer } from '@/components/ui/MathRenderer';

interface MobilePYQCardProps {
  question: Question;
  exams?: Exam[];
}

export const MobilePYQCard: React.FC<MobilePYQCardProps> = ({ question, exams = [] }) => {
  const examName =
    question.exam?.name ||
    exams.find((e) => e.id === question.exam_id)?.name ||
    'Competitive Exam';

  const subjectName = question.subject?.name || 'General Paper';
  const topicName = question.topic?.name;
  const yearShift = question.year
    ? `${question.year}${question.shift ? ` • ${question.shift}` : ''}`
    : 'Official PYQ';

  return (
    <div className="clay-card h-full p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between space-y-3">
      {/* Top Meta Badges */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-800 bg-brand-50 border border-brand-200/60 px-2 py-0.5 rounded-md truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-500 shrink-0" />
              <span className="truncate">{examName}</span>
            </span>
          </div>
          <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md shrink-0 whitespace-nowrap">
            {yearShift}
          </span>
        </div>

        {/* Subject & Topic Pill */}
        <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-medium">
          <span className="text-slate-700 font-semibold">{subjectName}</span>
          {topicName && (
            <>
              <span className="text-slate-300">•</span>
              <span className="truncate text-slate-500">{topicName}</span>
            </>
          )}
        </div>

        {/* Question Text Preview (clamped with LaTeX math rendering) */}
        <div className="text-xs font-semibold text-slate-900 line-clamp-3 leading-relaxed pt-0.5">
          <MathRenderer text={question.question_text} />
        </div>
      </div>

      {/* Primary CTA Button */}
      <Link
        href={`/pyqs/practice?qid=${question.id}`}
        className="w-full min-h-[42px] rounded-xl bg-gradient-to-r from-blue-600 via-sky-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:from-blue-700 active:to-indigo-700 text-white font-bold text-xs text-center transition-all flex items-center justify-center space-x-1.5 shadow-md shadow-blue-500/25 group"
      >
        <span>Solve Question</span>
        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
      </Link>
    </div>
  );
};

export default MobilePYQCard;
