'use client';

import React, { useMemo } from 'react';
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
  LayoutGrid,
} from 'lucide-react';
import { Exam } from '@/lib/types';

interface ExamCategoryExplorerProps {
  exams: Exam[];
  onBrowseAllExams: () => void;
}

type CategoryDef = {
  id: string;
  label: string;
  hubHref: string;
  icon: React.ElementType;
  tile: string; // gradient icon tile
  glow: string; // soft card corner wash
  match: RegExp;
  fallback: { name: string; slug: string }[];
};

const CATEGORIES: CategoryDef[] = [
  {
    id: 'ssc',
    label: 'SSC',
    hubHref: '/exams/ssc',
    icon: Landmark,
    tile: 'from-indigo-500 to-violet-600 shadow-indigo-500/30',
    glow: 'bg-indigo-100',
    match: /\bssc\b|staff selection/i,
    fallback: [
      { name: 'CGL', slug: 'ssc-cgl' },
      { name: 'CHSL', slug: 'ssc-chsl' },
      { name: 'MTS', slug: 'ssc-mts' },
      { name: 'GD Constable', slug: 'ssc-gd' },
      { name: 'CPO', slug: 'ssc-cpo' },
    ],
  },
  {
    id: 'banking',
    label: 'Banking & Insurance',
    hubHref: '/exams?category=banking',
    icon: Building2,
    tile: 'from-emerald-500 to-teal-600 shadow-emerald-500/30',
    glow: 'bg-emerald-100',
    match: /bank|ibps|sbi|rbi|nabard|insurance/i,
    fallback: [
      { name: 'IBPS PO', slug: 'ibps-po' },
      { name: 'SBI PO', slug: 'sbi-po' },
      { name: 'IBPS Clerk', slug: 'ibps-clerk' },
      { name: 'RBI Grade B', slug: 'rbi-grade-b' },
    ],
  },
  {
    id: 'railways',
    label: 'Railways',
    hubHref: '/exams?category=railways',
    icon: TrainFront,
    tile: 'from-sky-500 to-blue-600 shadow-sky-500/30',
    glow: 'bg-sky-100',
    match: /rail|rrb|rpf/i,
    fallback: [
      { name: 'RRB NTPC', slug: 'rrb-ntpc' },
      { name: 'Group D', slug: 'rrb-group-d' },
      { name: 'ALP', slug: 'rrb-alp' },
      { name: 'RRB JE', slug: 'rrb-je' },
    ],
  },
  {
    id: 'civil',
    label: 'UPSC & State PSC',
    hubHref: '/exams/upsc',
    icon: Scale,
    tile: 'from-amber-400 to-orange-500 shadow-amber-500/30',
    glow: 'bg-amber-100',
    match: /upsc|psc|civil service|bpsc|uppsc|mppsc|rpsc/i,
    fallback: [
      { name: 'UPSC CSE', slug: 'upsc' },
      { name: 'BPSC', slug: 'bpsc' },
      { name: 'UPPSC', slug: 'uppsc' },
      { name: 'CDS', slug: 'upsc-cds' },
    ],
  },
  {
    id: 'defence',
    label: 'Defence & Police',
    hubHref: '/exams?category=defence',
    icon: ShieldHalf,
    tile: 'from-rose-500 to-red-600 shadow-rose-500/30',
    glow: 'bg-rose-100',
    match: /defen|nda|afcat|agniveer|police/i,
    fallback: [
      { name: 'NDA', slug: 'nda' },
      { name: 'AFCAT', slug: 'afcat' },
      { name: 'Agniveer', slug: 'agniveer' },
      { name: 'Delhi Police', slug: 'delhi-police' },
    ],
  },
  {
    id: 'teaching',
    label: 'Teaching',
    hubHref: '/exams?category=teaching',
    icon: GraduationCap,
    tile: 'from-violet-500 to-fuchsia-600 shadow-violet-500/30',
    glow: 'bg-violet-100',
    match: /teach|ctet|\btet\b|kvs|nvs|ugc/i,
    fallback: [
      { name: 'CTET', slug: 'ctet' },
      { name: 'UGC NET', slug: 'ugc-net' },
      { name: 'KVS', slug: 'kvs' },
      { name: 'Super TET', slug: 'super-tet' },
    ],
  },
  {
    id: 'entrance',
    label: 'NEET, JEE & CUET',
    hubHref: '/exams/neet',
    icon: Stethoscope,
    tile: 'from-teal-400 to-cyan-600 shadow-teal-500/30',
    glow: 'bg-teal-100',
    match: /neet|jee|cuet|medical|entrance|university/i,
    fallback: [
      { name: 'NEET UG', slug: 'neet' },
      { name: 'CUET UG', slug: 'cuet' },
      { name: 'JEE Main', slug: 'jee-main' },
    ],
  },
];

/** Compact chip label: prefer short names, drop bracketed expansions and the category prefix. */
function shortExamName(e: Exam, catId: string): string {
  let name = (e.short_name || e.short_code || e.name).replace(/\s*\(.*?\)\s*/g, ' ').trim();
  if (catId === 'ssc') name = name.replace(/^SSC\s+/i, '');
  name = name
    .replace(/Office Assistant/gi, 'Clerk')
    .replace(/Officer Scale\s*I\b/gi, 'PO')
    .replace(/\b(Combined|Competitive|Examination|Exam|Services?|State Service)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return name.length > 22 ? `${name.slice(0, 20).trim()}…` : name;
}

export function ExamCategoryExplorer({ exams, onBrowseAllExams }: ExamCategoryExplorerProps) {
  // Each category shows its real catalog exams when available, else a curated list.
  const cards = useMemo(
    () =>
      CATEGORIES.map((cat) => {
        // Match on the exam's own category first; only fall back to its name when it has none.
        const live = exams.filter((e) =>
          e.category
            ? cat.match.test(`${e.category.name} ${e.category.slug}`)
            : cat.match.test(`${e.name} ${e.slug}`) && !(cat.id === 'railways' && /ibps/i.test(e.name))
        );
        const list = live.length
          ? live.map((e) => ({ name: shortExamName(e, cat.id), slug: e.slug }))
          : cat.fallback;
        return { ...cat, list, total: live.length || cat.fallback.length };
      }),
    [exams]
  );

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-labelledby="explore-exams-heading">
      <div data-reveal className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
        <h2 id="explore-exams-heading" className="font-display text-2xl sm:text-[2.1rem] font-extrabold tracking-tight text-slate-900">
          What are you preparing for?
        </h2>
        <p className="mt-2 text-sm sm:text-base text-slate-500">
          Pick your exam to get its syllabus, pattern, PYQs, mocks and cut-offs in one place.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        {cards.map((cat, i) => {
          const Icon = cat.icon;
          return (
            <div
              key={cat.id}
              data-reveal
              style={{ '--d': `${i * 70}ms` } as React.CSSProperties}
              className="tb-shine group relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/[0.06] hover:border-slate-300"
            >
              <span aria-hidden="true" className={`absolute -right-10 -top-10 h-28 w-28 rounded-full ${cat.glow} opacity-60 transition-transform duration-500 group-hover:scale-150`} />

              <Link href={cat.hubHref} className="relative flex items-center gap-3 sm:block">
                <span className={`flex h-11 w-11 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${cat.tile} text-white shadow-lg`}>
                  <Icon className="h-5 w-5 sm:h-7 sm:w-7" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="block sm:mt-5">
                  <span className="block font-display text-[15px] sm:text-lg font-bold leading-tight text-slate-900">{cat.label}</span>
                  <span className="mt-0.5 block text-xs text-slate-500">{cat.total} {cat.total === 1 ? 'exam' : 'exams'}</span>
                </span>
              </Link>

              <ul className="relative mt-4 hidden sm:flex flex-wrap gap-1.5">
                {cat.list.slice(0, 4).map((exam) => (
                  <li key={exam.slug}>
                    <Link
                      href={`/exams/${exam.slug}`}
                      className="block rounded-lg bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200/70 hover:bg-white hover:text-brand-700 hover:ring-brand-200 transition-colors"
                    >
                      {exam.name}
                    </Link>
                  </li>
                ))}
                {cat.list.length > 4 && (
                  <li className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-400">+{cat.list.length - 4} more</li>
                )}
              </ul>

              <Link
                href={cat.hubHref}
                className="relative mt-5 hidden sm:inline-flex items-center gap-1 text-sm font-semibold text-slate-900 group-hover:text-brand-700"
              >
                Explore <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          );
        })}

        {/* All exams */}
        <button
          type="button"
          onClick={onBrowseAllExams}
          data-reveal
          style={{ '--d': `${cards.length * 70}ms` } as React.CSSProperties}
          className="tb-shine group relative overflow-hidden rounded-3xl bg-slate-900 p-4 sm:p-6 text-left text-white transition-all hover:-translate-y-1 hover:shadow-xl"
        >
          <span aria-hidden="true" className="absolute -right-10 -bottom-10 h-36 w-36 rounded-full bg-brand-500/40 blur-2xl" />
          <span className="relative flex items-center gap-3 sm:block">
            <span className="flex h-11 w-11 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
              <LayoutGrid className="h-5 w-5 sm:h-7 sm:w-7" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="block sm:mt-5">
              <span className="block font-display text-[15px] sm:text-lg font-bold leading-tight">All exams</span>
              <span className="mt-0.5 block text-xs text-slate-400">Search the full list</span>
            </span>
          </span>
          <span className="relative mt-5 hidden sm:inline-flex items-center gap-1 text-sm font-semibold text-saffron-300">
            Browse all <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </button>
      </div>
    </section>
  );
}

export default ExamCategoryExplorer;
