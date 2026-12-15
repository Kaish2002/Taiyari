'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Landmark,
  TrainFront,
  Building2,
  Scale,
  ShieldHalf,
  GraduationCap,
  Stethoscope,
  ChevronRight,
} from 'lucide-react';
import { Exam } from '@/lib/types';

interface ExamCategoryExplorerProps {
  exams: Exam[];
  onBrowseAllExams: () => void;
}

type CategoryDef = {
  id: string;
  label: string;
  icon: React.ElementType;
  accent: string; // tailwind classes for icon tile
  match: RegExp; // matches exam category name / slug / exam name
  fallback: { name: string; slug: string; note: string }[];
};

const CATEGORIES: CategoryDef[] = [
  {
    id: 'ssc',
    label: 'SSC',
    icon: Landmark,
    accent: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
    match: /\bssc\b|staff selection/i,
    fallback: [
      { name: 'SSC CGL', slug: 'ssc-cgl', note: 'Graduate level' },
      { name: 'SSC CHSL', slug: 'ssc-chsl', note: '10+2 level' },
      { name: 'SSC MTS', slug: 'ssc-mts', note: '10th level' },
      { name: 'SSC GD Constable', slug: 'ssc-gd', note: 'CAPF & Rifleman' },
      { name: 'SSC CPO', slug: 'ssc-cpo', note: 'Sub-Inspector' },
      { name: 'SSC JE', slug: 'ssc-je', note: 'Junior Engineer' },
    ],
  },
  {
    id: 'banking',
    label: 'Banking',
    icon: Building2,
    accent: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    match: /bank|ibps|sbi|rbi|nabard|insurance/i,
    fallback: [
      { name: 'IBPS PO', slug: 'ibps-po', note: 'Probationary Officer' },
      { name: 'IBPS Clerk', slug: 'ibps-clerk', note: 'Clerical cadre' },
      { name: 'SBI PO', slug: 'sbi-po', note: 'Probationary Officer' },
      { name: 'SBI Clerk', slug: 'sbi-clerk', note: 'Junior Associate' },
      { name: 'RBI Grade B', slug: 'rbi-grade-b', note: 'Officer cadre' },
      { name: 'IBPS RRB', slug: 'ibps-rrb', note: 'Regional rural banks' },
    ],
  },
  {
    id: 'railways',
    label: 'Railways',
    icon: TrainFront,
    accent: 'bg-sky-50 text-sky-600 ring-sky-100',
    match: /rail|rrb|rpf/i,
    fallback: [
      { name: 'RRB NTPC', slug: 'rrb-ntpc', note: 'CBT 1 & CBT 2' },
      { name: 'RRB Group D', slug: 'rrb-group-d', note: 'Level 1 posts' },
      { name: 'RRB ALP', slug: 'rrb-alp', note: 'Assistant Loco Pilot' },
      { name: 'RRB JE', slug: 'rrb-je', note: 'Junior Engineer' },
      { name: 'RPF Constable', slug: 'rpf-constable', note: 'Railway Protection Force' },
    ],
  },
  {
    id: 'civil',
    label: 'UPSC & State PSC',
    icon: Scale,
    accent: 'bg-amber-50 text-amber-600 ring-amber-100',
    match: /upsc|psc|civil service|bpsc|uppsc|mppsc|rpsc|state/i,
    fallback: [
      { name: 'UPSC CSE', slug: 'upsc', note: 'Prelims GS & CSAT' },
      { name: 'BPSC', slug: 'bpsc', note: 'Bihar PSC' },
      { name: 'UPPSC', slug: 'uppsc', note: 'Uttar Pradesh PSC' },
      { name: 'UPSC CDS', slug: 'upsc-cds', note: 'Combined Defence' },
    ],
  },
  {
    id: 'defence',
    label: 'Defence & Police',
    icon: ShieldHalf,
    accent: 'bg-rose-50 text-rose-600 ring-rose-100',
    match: /defen|nda|cds|afcat|agniveer|police|constable/i,
    fallback: [
      { name: 'NDA', slug: 'nda', note: 'Army, Navy & Air Force' },
      { name: 'AFCAT', slug: 'afcat', note: 'Air Force officer' },
      { name: 'Agniveer', slug: 'agniveer', note: 'Agnipath scheme' },
      { name: 'Delhi Police', slug: 'delhi-police', note: 'Constable' },
    ],
  },
  {
    id: 'teaching',
    label: 'Teaching',
    icon: GraduationCap,
    accent: 'bg-violet-50 text-violet-600 ring-violet-100',
    match: /teach|ctet|tet|kvs|nvs|ugc|net/i,
    fallback: [
      { name: 'CTET', slug: 'ctet', note: 'Paper 1 & Paper 2' },
      { name: 'UGC NET', slug: 'ugc-net', note: 'Paper 1 + subject' },
      { name: 'KVS', slug: 'kvs', note: 'PRT, TGT & PGT' },
      { name: 'Super TET', slug: 'super-tet', note: 'UP primary teachers' },
    ],
  },
  {
    id: 'entrance',
    label: 'NEET, JEE & CUET',
    icon: Stethoscope,
    accent: 'bg-teal-50 text-teal-600 ring-teal-100',
    match: /neet|jee|cuet|medical|engineering|entrance|university|nta/i,
    fallback: [
      { name: 'NEET UG', slug: 'neet', note: 'Physics, Chemistry, Biology' },
      { name: 'CUET UG', slug: 'cuet', note: 'Domain & general test' },
      { name: 'JEE Main', slug: 'jee-main', note: 'B.E. / B.Tech' },
    ],
  },
];

export function ExamCategoryExplorer({ exams, onBrowseAllExams }: ExamCategoryExplorerProps) {
  const [activeId, setActiveId] = useState<string>(CATEGORIES[0].id);
  const active = CATEGORIES.find((c) => c.id === activeId) || CATEGORIES[0];

  // Use live catalog exams when available, fall back to a curated list.
  const examsForActive = useMemo(() => {
    const live = exams.filter((e) =>
      active.match.test([e.category?.name, e.category?.slug, e.name, e.slug].filter(Boolean).join(' '))
    );
    if (live.length > 0) {
      return live.slice(0, 8).map((e) => ({
        name: e.short_name || e.name,
        slug: e.slug,
        note: e.conducting_body || e.exam_level || e.category?.name || 'Exam hub',
      }));
    }
    return active.fallback;
  }, [active, exams]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-labelledby="explore-exams-heading">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6">
        <div>
          <p className="text-sm font-semibold text-brand-600">Pick your goal</p>
          <h2 id="explore-exams-heading" className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            What are you preparing for?
          </h2>
          <p className="mt-1 text-sm sm:text-base text-slate-500">
            Every exam hub has its syllabus, pattern, PYQs, mocks and cut-offs together.
          </p>
        </div>
        <button
          type="button"
          onClick={onBrowseAllExams}
          className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
        >
          See all exams <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {/* Category tabs */}
        <div
          role="tablist"
          aria-label="Exam categories"
          className="flex gap-2 overflow-x-auto scrollbar-none border-b border-slate-100 p-3 sm:p-4"
        >
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isActive = cat.id === activeId;
            return (
              <button
                key={cat.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveId(cat.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Exams in category */}
        <div role="tabpanel" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 p-3 sm:p-5">
          {examsForActive.map((exam) => {
            const Icon = active.icon;
            return (
              <Link
                key={exam.slug}
                href={`/exams/${exam.slug}`}
                className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 hover:border-brand-300 hover:shadow-md hover:shadow-brand-900/5 transition-all"
              >
                <span className={`hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${active.accent}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm sm:text-[15px] font-bold text-slate-900 group-hover:text-brand-700">
                    {exam.name}
                  </span>
                  <span className="block truncate text-xs text-slate-500">{exam.note}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-brand-600 group-hover:translate-x-0.5 transition-all" />
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default ExamCategoryExplorer;
