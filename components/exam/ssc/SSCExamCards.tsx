'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Layers } from 'lucide-react';
import { Exam } from '@/lib/types';
import { SSC_PRESENTATION_DATA } from './sscData';

const DEFAULT_SSC_EXAMS: Partial<Exam>[] = [
  { id: '22222222-2222-2222-2222-222222222201', name: 'SSC CGL', slug: 'ssc-cgl', short_code: 'SSC CGL', status: 'active', display_order: 1, conducting_body: 'SSC' },
  { id: '22222222-2222-2222-2222-222222222202', name: 'SSC CHSL', slug: 'ssc-chsl', short_code: 'SSC CHSL', status: 'active', display_order: 2, conducting_body: 'SSC' },
  { id: '1b9a5736-c3bf-4627-8e5d-41ba0b98f180', name: 'SSC MTS (Multi-Tasking Staff)', slug: 'ssc-mts', short_code: 'SSC MTS', status: 'coming_soon', display_order: 3, conducting_body: 'SSC' },
  { id: 'bc145088-1587-44cc-898d-0ebc929aa125', name: 'SSC GD Constable', slug: 'ssc-gd', short_code: 'SSC GD', status: 'coming_soon', display_order: 4, conducting_body: 'SSC' },
  { id: 'fe99dc41-0866-465b-b2c1-2af9658d7cc5', name: 'SSC CPO (Central Police Organisation)', slug: 'ssc-cpo', short_code: 'SSC CPO', status: 'coming_soon', display_order: 5, conducting_body: 'SSC' },
  { id: '6063aba6-c412-4806-b693-a8879484fca3', name: 'SSC JE (Junior Engineer)', slug: 'ssc-je', short_code: 'SSC JE', status: 'coming_soon', display_order: 6, conducting_body: 'SSC' },
  { id: '93421124-b10e-4470-b270-93d0be9d6d4a', name: 'SSC Stenographer (Grade C & D)', slug: 'ssc-stenographer', short_code: 'SSC Steno', status: 'coming_soon', display_order: 7, conducting_body: 'SSC' },
  { id: '3fc69fe6-0314-4cd2-afdf-60138a84487d', name: 'SSC JHT (Junior Hindi Translator)', slug: 'ssc-jht', short_code: 'SSC JHT', status: 'coming_soon', display_order: 8, conducting_body: 'SSC' },
  { id: '0c86c8e9-f2ad-4262-b347-ea7f432b84e3', name: 'SSC Selection Post', slug: 'ssc-selection-post', short_code: 'SSC Phase', status: 'coming_soon', display_order: 9, conducting_body: 'SSC' },
];

export const SLUG_TO_SECTION_ID: Record<string, string> = {
  'ssc-cgl': 'cgl',
  'ssc-chsl': 'chsl',
  'ssc-mts': 'mts',
  'ssc-gd': 'gd',
  'ssc-cpo': 'cpo',
  'ssc-je': 'je',
  'ssc-stenographer': 'steno',
  'ssc-jht': 'jht',
  'ssc-selection-post': 'selection_posts',
};

interface SSCExamCardsProps {
  exams?: Exam[];
  onSelectExam: (examId: string) => void;
}

export const SSCExamCards: React.FC<SSCExamCardsProps> = ({ exams = [], onSelectExam }) => {
  const displayExams = exams.length > 0 ? exams : (DEFAULT_SSC_EXAMS as Exam[]);

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      <div className="mb-5 flex flex-col gap-1 sm:mb-6">
        <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
          Choose your SSC exam
        </h2>
        <p className="text-sm text-slate-600">
          {displayExams.length} exams by qualification, age limit and pay level. Tap &ldquo;Exam pattern&rdquo; to see the
          paper structure below.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {displayExams.map((exam) => {
          const meta = SSC_PRESENTATION_DATA[exam.slug] || {};
          const code = meta.code || exam.short_code || exam.slug.replace('ssc-', '').toUpperCase();
          const fullName = meta.fullName || exam.name;
          const qualification = meta.qualification || exam.eligibility || 'As per notification';
          const ageLimit = meta.ageLimit || 'As per notification';
          const payLevel = meta.payLevel || '7th CPC pay scale';
          const stages = meta.stages || (exam.selection_process ? [exam.selection_process] : []);
          const quickViewId = SLUG_TO_SECTION_ID[exam.slug] || exam.slug;

          return (
            <article
              key={exam.id || exam.slug}
              className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-brand-300 hover:shadow-md"
            >
              <div className="flex items-start gap-3">
                <span className="shrink-0 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold tracking-wide text-white">
                  {code}
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold leading-snug text-slate-900">{fullName}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">{payLevel}</p>
                </div>
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-slate-50 px-3 py-2">
                  <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Qualification</dt>
                  <dd className="mt-0.5 font-semibold leading-snug text-slate-800">{qualification}</dd>
                </div>
                <div className="rounded-xl bg-slate-50 px-3 py-2">
                  <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Age limit</dt>
                  <dd className="mt-0.5 font-semibold leading-snug text-slate-800">{ageLimit}</dd>
                </div>
              </dl>

              {stages.length > 0 && (
                <p className="mt-3 hidden text-[11px] leading-relaxed text-slate-500 sm:block">
                  <span className="font-semibold text-slate-700">Stages: </span>
                  {stages.join(' → ')}
                </p>
              )}

              <div className="mt-auto grid grid-cols-2 gap-2 pt-3 sm:pt-4">
                <button
                  type="button"
                  onClick={() => onSelectExam(quickViewId)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-800 ring-1 ring-slate-200 transition hover:bg-slate-100"
                >
                  <Layers className="h-3.5 w-3.5 text-brand-600" />
                  Exam pattern
                </button>
                <Link
                  href={`/exams/${exam.slug}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-bold text-white transition group-hover:bg-brand-600"
                >
                  Exam page
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

export default SSCExamCards;
