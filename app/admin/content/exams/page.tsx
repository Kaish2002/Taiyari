import React, { Suspense } from 'react';
import { Metadata } from 'next';
import { ExamContentHubClient } from '@/components/admin/ExamContentHubClient';

export const metadata: Metadata = {
  title: 'Exam Content Hub — TaiyariBook Admin',
  description: 'Unified content architecture across Question Bank, Mock Tests, Practice Sets, and PYQs for each exam.',
};

export default function ExamContentHubPage() {
  return (
    <Suspense
      fallback={
        <div className="p-16 text-center space-y-3 bg-white rounded-3xl border border-slate-200">
          <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Loading Exam Content Hub...</p>
        </div>
      }
    >
      <ExamContentHubClient />
    </Suspense>
  );
}
