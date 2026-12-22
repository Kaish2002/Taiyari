import React from 'react';
import type { QuestionSolution } from '@/lib/practice/solutions';
import { MathRenderer } from '@/components/ui/MathRenderer';

export function Solution({ solution, language }: { solution: QuestionSolution; language: 'en' | 'hi' }) {
  const text = (language === 'hi' && solution.explanation_hi?.trim()) || solution.explanation?.trim() || solution.explanation_hi?.trim();
  return (
    <div className="space-y-3 text-sm leading-relaxed text-slate-800">
      {text ? <MathRenderer text={text} /> : <p>No written solution for this question yet.</p>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {solution.explanation_image_path && <img src={solution.explanation_image_path} alt="Solution" className="max-h-72 max-w-full rounded-xl bg-white object-contain" />}
    </div>
  );
}
