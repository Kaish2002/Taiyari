'use client';

import React from 'react';

interface PyqDocumentFooterProps {
  examName: string;
  year: number;
  shift?: string;
  tier?: string;
}

export const PyqDocumentFooter: React.FC<PyqDocumentFooterProps> = ({
  examName,
  year,
  shift,
  tier,
}) => {
  return (
    <footer className="mt-12 pt-6 border-t-2 border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 font-semibold gap-3 print:mt-6 print:pt-4 print:text-[10px] print:border-slate-300">
      
      <div className="flex items-center space-x-2">
        <span className="font-black text-slate-900 tracking-tight">TAIYARIBOOK.COM</span>
        <span>•</span>
        <span>Official Exam Preparation & PYQ Archive</span>
      </div>

      <div className="text-center sm:text-right font-medium">
        <span>{[`${examName} ${year}`, tier, shift].filter(Boolean).join(', ')}</span>
      </div>

    </footer>
  );
};
