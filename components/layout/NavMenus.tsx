'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Landmark,
  Building2,
  TrainFront,
  Scale,
  ShieldHalf,
  GraduationCap,
  Stethoscope,
  School,
  FileText,
  MonitorCheck,
  Target,
  Bookmark,
  BarChart3,
  BookOpen,
  Brain,
  Zap,
  FileCheck,
  CalendarDays,
  Trophy,
  Calculator,
  Percent,
  HelpCircle,
  Flag,
  Info,
} from 'lucide-react';

/* Shared panel shell: one look for every desktop dropdown */
const panel =
  'absolute top-full mt-2 rounded-2xl bg-white shadow-2xl shadow-slate-900/10 ring-1 ring-slate-200/80 z-50 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150';

function GroupTitle({ children }: { children: React.ReactNode }) {
  return <p className="px-2 pb-2 text-[13px] font-semibold text-slate-400">{children}</p>;
}

function SoonTag() {
  return <span className="ml-1.5 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">Soon</span>;
}

/* ---------------- Exams ---------------- */

const EXAM_CATEGORIES = [
  { name: 'SSC', exams: 'CGL, CHSL, MTS, GD, CPO', href: '/exams/ssc', icon: Landmark, tile: 'from-indigo-500 to-violet-600' },
  { name: 'Banking', exams: 'IBPS PO, Clerk, SBI, RRB', href: '/exams?category=banking', icon: Building2, tile: 'from-emerald-500 to-teal-600' },
  { name: 'Railways', exams: 'NTPC, Group D, ALP, JE', href: '/exams?category=railway', icon: TrainFront, tile: 'from-sky-500 to-blue-600' },
  { name: 'Civil Services', exams: 'UPSC CSE, State PCS', href: '/exams?category=civil-services', icon: Scale, tile: 'from-amber-400 to-orange-500' },
  { name: 'Defence', exams: 'NDA, CDS, AFCAT, CAPF', href: '/exams?category=defence', icon: ShieldHalf, tile: 'from-rose-500 to-red-600' },
  { name: 'Teaching', exams: 'CTET, TET, DSSSB, KVS', href: '/exams?category=teaching', icon: GraduationCap, tile: 'from-violet-500 to-fuchsia-600' },
  { name: 'Medical', exams: 'NEET UG, AIIMS, Nursing', href: '/exams?category=medical', icon: Stethoscope, tile: 'from-teal-400 to-cyan-600' },
  { name: 'University', exams: 'CUET UG, CUET PG', href: '/exams?category=university', icon: School, tile: 'from-blue-500 to-indigo-600' },
];

const POPULAR_EXAMS = [
  { name: 'SSC CGL', href: '/exams/ssc-cgl' },
  { name: 'NEET UG', href: '/exams/neet' },
  { name: 'UPSC CSE', href: '/exams/upsc' },
  { name: 'CUET UG', href: '/exams/cuet' },
  { name: 'RRB NTPC', href: '/exams/rrb-ntpc' },
  { name: 'IBPS PO', href: '/exams/ibps-po' },
];

export function ExamsMenu({ pathname }: { pathname: string }) {
  return (
    <div className={`${panel} left-0 w-[720px]`}>
      <div className="grid grid-cols-3">
        <div className="col-span-2 p-4">
          <GroupTitle>Browse by category</GroupTitle>
          <div className="grid grid-cols-2 gap-1">
            {EXAM_CATEGORIES.map((c) => {
              const Icon = c.icon;
              const active = pathname === c.href;
              return (
                <Link
                  key={c.name}
                  href={c.href}
                  className={`group flex items-center gap-3 rounded-xl p-2 transition-colors ${active ? 'bg-brand-50' : 'hover:bg-slate-50'}`}
                >
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${c.tile} text-white shadow-sm`}>
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-slate-900 group-hover:text-brand-700">{c.name}</span>
                    <span className="block truncate text-xs text-slate-500">{c.exams}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col bg-slate-50 p-4 border-l border-slate-100">
          <GroupTitle>Popular exams</GroupTitle>
          <ul className="space-y-0.5">
            {POPULAR_EXAMS.map((e) => (
              <li key={e.name}>
                <Link
                  href={e.href}
                  className="group flex items-center justify-between rounded-lg px-2 py-1.5 text-sm font-medium text-slate-700 hover:bg-white hover:text-brand-700"
                >
                  {e.name}
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-brand-600" />
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/exams"
            className="mt-auto flex items-center justify-between rounded-xl bg-slate-900 px-3.5 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
          >
            See all exams <ArrowRight className="h-4 w-4 text-saffron-300" />
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Practice ---------------- */

const PRACTICE_ITEMS = [
  { name: 'Previous year papers', desc: 'Shift-wise PYQs with solutions', href: '/pyqs', icon: FileText, tile: 'from-indigo-500 to-violet-600', soon: true },
  { name: 'Mock tests', desc: 'Full-length CBT test series', href: '/mock-tests', icon: MonitorCheck, tile: 'from-amber-400 to-orange-500', soon: true },
  { name: 'Topic-wise practice', desc: 'Drills by subject and difficulty', href: '/pyqs/practice', icon: Target, tile: 'from-teal-400 to-emerald-600', soon: true },
  { name: 'Saved questions', desc: 'Your bookmarked MCQs and papers', href: '/bookmarks', icon: Bookmark, tile: 'from-rose-500 to-pink-600', soon: false },
];

export function PracticeMenu() {
  return (
    <div className={`${panel} left-0 w-[600px]`}>
      <div className="grid grid-cols-2 gap-1 p-3">
        {PRACTICE_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.name} href={item.href} className="group flex items-start gap-3 rounded-xl p-2.5 hover:bg-slate-50 transition-colors">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${item.tile} text-white shadow-sm`}>
                <Icon className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <span className="min-w-0">
                <span className="flex items-center whitespace-nowrap text-sm font-semibold text-slate-900 group-hover:text-brand-700">
                  {item.name}
                  {item.soon && <SoonTag />}
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-slate-500">{item.desc}</span>
              </span>
            </Link>
          );
        })}
      </div>
      <Link
        href="/dashboard"
        className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-700 hover:text-brand-700"
      >
        <span className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-brand-600" /> My performance dashboard
        </span>
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

/* ---------------- More ---------------- */

type MoreItem = { name: string; href: string; icon: React.ElementType; tint: string; soon?: boolean; live?: boolean };

const MORE_GROUPS: { title: string; items: MoreItem[] }[] = [
  {
    title: 'Learn',
    items: [
      { name: 'Study material', href: '/study-material', icon: BookOpen, tint: 'bg-indigo-50 text-indigo-600', soon: true },
      { name: 'Revision notes', href: '/revision', icon: Brain, tint: 'bg-violet-50 text-violet-600', soon: true },
      { name: 'Daily quiz', href: '/current-affairs/quiz', icon: Zap, tint: 'bg-emerald-50 text-emerald-600', soon: true },
    ],
  },
  {
    title: 'Stay updated',
    items: [
      { name: 'Live forms', href: '/live-forms', icon: FileCheck, tint: 'bg-rose-50 text-rose-600', live: true },
      { name: 'Exam calendar', href: '/live-forms', icon: CalendarDays, tint: 'bg-sky-50 text-sky-600' },
      { name: 'Results & cut-offs', href: '/results', icon: Trophy, tint: 'bg-amber-50 text-amber-600' },
    ],
  },
  {
    title: 'Free tools',
    items: [
      { name: 'Age calculator', href: '/age-calculator', icon: Calculator, tint: 'bg-orange-50 text-orange-600' },
      { name: 'CGPA calculator', href: '/cgpa-calculator', icon: Percent, tint: 'bg-teal-50 text-teal-600' },
    ],
  },
  {
    title: 'Help',
    items: [
      { name: 'Help & support', href: '/support', icon: HelpCircle, tint: 'bg-brand-50 text-brand-600' },
      { name: 'Report an error', href: '/support', icon: Flag, tint: 'bg-slate-100 text-slate-600' },
      { name: 'About TaiyariBook', href: '/about', icon: Info, tint: 'bg-slate-100 text-slate-600' },
    ],
  },
];

export function MoreMenu({ pathname }: { pathname: string }) {
  return (
    <div className={`${panel} right-0 w-[540px] p-4`}>
      <div className="grid grid-cols-2 gap-x-4 gap-y-5">
        {MORE_GROUPS.map((group) => (
          <div key={group.title}>
            <GroupTitle>{group.title}</GroupTitle>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      className={`group flex items-center gap-2.5 rounded-lg p-1.5 transition-colors ${active ? 'bg-brand-50' : 'hover:bg-slate-50'}`}
                    >
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.tint}`}>
                        <Icon className="h-4 w-4" strokeWidth={1.75} />
                      </span>
                      <span className="flex items-center text-sm font-medium text-slate-800 group-hover:text-brand-700">
                        {item.name}
                        {item.soon && <SoonTag />}
                        {item.live && (
                          <span className="ml-1.5 inline-flex items-center gap-1 rounded-full bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-600">
                            <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" /> Live
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
