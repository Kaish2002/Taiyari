'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  Bell,
  BookOpen,
  Building2,
  ChevronDown,
  Clock,
  Cpu,
  FileText,
  GraduationCap,
  Landmark,
  Layers,
  ListChecks,
  MapPin,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Stethoscope,
  Train,
  Umbrella,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { ExamCategory, Exam } from '@/lib/types';

type Look = { icon: React.ElementType; tile: string; soft: string; text: string };

const LOOKS: { match: RegExp; look: Look }[] = [
  { match: /ssc|staff selection/i, look: { icon: FileText, tile: 'from-indigo-500 to-blue-600', soft: 'bg-indigo-50', text: 'text-indigo-700' } },
  { match: /bank|ibps|sbi|rbi/i, look: { icon: Banknote, tile: 'from-sky-500 to-cyan-600', soft: 'bg-sky-50', text: 'text-sky-700' } },
  { match: /insur|lic/i, look: { icon: Umbrella, tile: 'from-cyan-500 to-teal-600', soft: 'bg-cyan-50', text: 'text-cyan-700' } },
  { match: /rail|rrb/i, look: { icon: Train, tile: 'from-rose-500 to-red-600', soft: 'bg-rose-50', text: 'text-rose-700' } },
  { match: /teach|ctet|tet/i, look: { icon: GraduationCap, tile: 'from-violet-500 to-purple-600', soft: 'bg-violet-50', text: 'text-violet-700' } },
  { match: /state/i, look: { icon: MapPin, tile: 'from-orange-500 to-amber-600', soft: 'bg-orange-50', text: 'text-orange-700' } },
  { match: /civil|upsc|psc/i, look: { icon: Landmark, tile: 'from-amber-500 to-orange-600', soft: 'bg-amber-50', text: 'text-amber-700' } },
  { match: /defen|police|army|navy|air force|afcat|nda|cds/i, look: { icon: Shield, tile: 'from-emerald-600 to-green-700', soft: 'bg-emerald-50', text: 'text-emerald-700' } },
  { match: /engineer|gate|jee/i, look: { icon: Cpu, tile: 'from-slate-600 to-slate-800', soft: 'bg-slate-100', text: 'text-slate-700' } },
  { match: /medic|neet|nursing/i, look: { icon: Stethoscope, tile: 'from-teal-500 to-emerald-600', soft: 'bg-teal-50', text: 'text-teal-700' } },
  { match: /entrance|cuet|university|law|clat|mba|cat/i, look: { icon: BookOpen, tile: 'from-fuchsia-500 to-pink-600', soft: 'bg-fuchsia-50', text: 'text-fuchsia-700' } },
  { match: /psu|regulatory|other/i, look: { icon: Building2, tile: 'from-blue-600 to-indigo-700', soft: 'bg-blue-50', text: 'text-blue-700' } },
];

const DEFAULT_LOOK: Look = { icon: Layers, tile: 'from-brand-500 to-indigo-600', soft: 'bg-brand-50', text: 'text-brand-700' };

function lookFor(text?: string | null): Look {
  if (!text) return DEFAULT_LOOK;
  return LOOKS.find((l) => l.match.test(text))?.look ?? DEFAULT_LOOK;
}

function monogram(exam: Exam) {
  const code = exam.short_code || exam.short_name;
  if (code) return code.replace(/\s+/g, ' ').split(' ')[0].slice(0, 5).toUpperCase();
  const lead = exam.name.match(/^([A-Z][A-Z0-9-]{1,5})\b/);
  if (lead) return lead[1];
  const paren = exam.name.match(/\(([A-Z0-9 ]{2,8})\)/);
  if (paren) return paren[1].split(' ')[0].slice(0, 5);
  return exam.name.split(/\s+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 3).map((w) => w[0]).join('');
}

function splitName(name: string) {
  const m = name.match(/^(.*?)\s*\((.+)\)\s*$/);
  if (!m) return { title: name, sub: '' };
  // "AFCAT (Air Force Common Admission Test)" -> title AFCAT, sub = full form
  return { title: m[1], sub: m[2] };
}

const POPULAR = ['SSC CGL', 'IBPS PO', 'RRB NTPC', 'UPSC', 'NEET', 'CUET', 'CTET'];

interface CatalogProps {
  initialCategories?: ExamCategory[];
  initialExams?: Exam[];
  initialQuery?: string;
  initialCategory?: string;
}

export function ExamsCatalogClient({ initialCategories, initialExams, initialQuery = '', initialCategory = 'all' }: CatalogProps = {}) {
  const hasInitial = Array.isArray(initialExams) && initialExams.length > 0;
  const [categories, setCategories] = useState<ExamCategory[]>(initialCategories ?? []);
  const [exams, setExams] = useState<Exam[]>(initialExams ?? []);
  const [selectedCat, setSelectedCat] = useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'coming_soon'>('all');
  const [selectedState, setSelectedState] = useState<string>('all');
  const [loading, setLoading] = useState(!hasInitial);
  const [error, setError] = useState<string | null>(null);

  const fetchExamsData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [catRes, examRes] = await Promise.all([
        supabase
          .from('exam_categories')
          .select('*')
          .eq('active', true)
          .order('display_order', { ascending: true }),
        supabase
          .from('exams')
          .select('*, category:exam_categories(*)')
          .eq('active', true)
          .neq('status', 'inactive')
          .order('display_order', { ascending: true })
          .order('name', { ascending: true }),
      ]);

      if (catRes.error) throw catRes.error;
      if (examRes.error) throw examRes.error;

      if (catRes.data) setCategories(catRes.data);
      if (examRes.data) setExams(examRes.data);
    } catch (err: any) {
      console.error('Error fetching exams:', err);
      setError('Unable to load exam catalog. Please check your internet connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!hasInitial) fetchExamsData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedCatObj = categories.find((c) => c.slug === selectedCat);

  const availableStates = useMemo(
    () => (Array.from(new Set(exams.map((e) => e.state).filter((s) => s && s !== 'National'))).sort() as string[]),
    [exams]
  );

  const liveCount = exams.filter((e) => e.status === 'active').length;
  const soonCount = exams.filter((e) => e.status === 'coming_soon').length;

  const filteredExams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = exams.filter((exam) => {
      const matchesCat =
        selectedCat === 'all' ||
        exam.category?.slug === selectedCat ||
        (selectedCatObj && exam.secondary_category_ids?.includes(selectedCatObj.id));
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && exam.status === 'active') ||
        (statusFilter === 'coming_soon' && exam.status === 'coming_soon');
      const matchesState = selectedState === 'all' || exam.state === selectedState;
      const matchesSearch =
        !q ||
        exam.name.toLowerCase().includes(q) ||
        (exam.short_code && exam.short_code.toLowerCase().includes(q)) ||
        (exam.short_name && exam.short_name.toLowerCase().includes(q)) ||
        (exam.conducting_body && exam.conducting_body.toLowerCase().includes(q)) ||
        exam.description?.toLowerCase().includes(q) ||
        (exam.category?.name && exam.category.name.toLowerCase().includes(q));
      return matchesCat && matchesStatus && matchesState && matchesSearch;
    });
    // Live hubs first, keep original order otherwise
    return list
      .map((e, i) => ({ e, i }))
      .sort((a, b) => (a.e.status === 'active' ? 0 : 1) - (b.e.status === 'active' ? 0 : 1) || a.i - b.i)
      .map((x) => x.e);
  }, [exams, selectedCat, selectedCatObj, statusFilter, selectedState, searchQuery]);

  const getExamCountForCategory = (catSlug: string) => {
    if (catSlug === 'all') return exams.length;
    const cat = categories.find((c) => c.slug === catSlug);
    return exams.filter((e) => e.category?.slug === catSlug || (cat && e.secondary_category_ids?.includes(cat.id))).length;
  };

  const hasFilters = selectedCat !== 'all' || statusFilter !== 'all' || selectedState !== 'all' || !!searchQuery;
  const resetAll = () => {
    setSelectedCat('all');
    setStatusFilter('all');
    setSelectedState('all');
    setSearchQuery('');
  };

  return (
    <div className="bg-slate-50 min-h-screen pb-16">
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-indigo-800 text-white">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-saffron-400/20 blur-3xl tb-drift" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-indigo-400/20 blur-3xl tb-drift" />
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-14 pb-24 sm:pb-28">
          <div className="grid lg:grid-cols-[1fr_auto] gap-8 items-end">
            <div className="max-w-2xl min-w-0">
              <nav className="flex items-center gap-1.5 text-xs text-white/60">
                <Link href="/" className="hover:text-white">Home</Link>
                <span>/</span>
                <span className="text-white font-semibold">Exams</span>
              </nav>
              <h1 className="mt-3 font-display text-[28px] sm:text-4xl lg:text-[46px] font-extrabold tracking-tight leading-[1.1]">
                Find your exam. <span className="text-saffron-300">Start preparing today.</span>
              </h1>
              <p className="mt-3 text-sm sm:text-base text-white/70 leading-relaxed">
                Syllabus, exam pattern, shift-wise PYQs and mock tests for SSC, Banking, Railways, Teaching, State PSC, Defence and more.
              </p>

              {/* Search */}
              <div className="mt-6 relative">
                <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search SSC CGL, IBPS PO, RRB NTPC…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-11 py-3.5 sm:py-4 bg-white rounded-2xl text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-saffron-300/40 shadow-xl shadow-black/20"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="mt-3 flex items-center gap-2 overflow-x-auto scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0">
                <span className="text-xs text-white/50 shrink-0">Popular:</span>
                {POPULAR.map((p) => (
                  <button
                    key={p}
                    onClick={() => setSearchQuery(p)}
                    className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold ring-1 transition-colors ${
                      searchQuery === p ? 'bg-saffron-400 text-brand-950 ring-saffron-400' : 'bg-white/10 ring-white/15 hover:bg-white/15'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:w-[360px] min-w-0">
              {[
                { v: exams.length || '—', l: 'Exams' },
                { v: liveCount || '—', l: 'Live hubs' },
                { v: categories.length || '—', l: 'Categories' },
              ].map((s) => (
                <div key={s.l} className="rounded-2xl bg-white/[0.07] ring-1 ring-white/10 backdrop-blur px-4 py-3">
                  <span className="font-display text-2xl sm:text-3xl font-extrabold block">{s.v}</span>
                  <span className="text-[11px] sm:text-xs text-white/60">{s.l}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 sm:-mt-20 space-y-6">
        {/* CATEGORY PICKER */}
        <div className="rounded-3xl bg-white ring-1 ring-slate-200 shadow-xl shadow-slate-900/5 p-3 sm:p-4">
          <div className="flex items-center justify-between px-1 pb-3">
            <p className="text-sm font-bold text-slate-900">Browse by category</p>
            {selectedCat !== 'all' && (
              <button onClick={() => setSelectedCat('all')} className="text-xs font-semibold text-brand-600 hover:underline">
                Show all
              </button>
            )}
          </div>
          <div className="flex gap-2 sm:gap-3 overflow-x-auto scrollbar-none snap-x pb-1 lg:grid lg:grid-cols-7 lg:overflow-visible">
            <CategoryTile
              active={selectedCat === 'all'}
              onClick={() => setSelectedCat('all')}
              look={DEFAULT_LOOK}
              icon={Sparkles}
              name="All exams"
              count={getExamCountForCategory('all')}
            />
            {loading && categories.length === 0
              ? Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="shrink-0 w-[118px] lg:w-auto h-[104px] rounded-2xl bg-slate-100 animate-pulse" />
                ))
              : categories.map((cat) => {
                  const look = lookFor(`${cat.slug} ${cat.name}`);
                  return (
                    <CategoryTile
                      key={cat.id}
                      active={selectedCat === cat.slug}
                      onClick={() => setSelectedCat(cat.slug)}
                      look={look}
                      icon={look.icon}
                      name={cat.name}
                      count={getExamCountForCategory(cat.slug)}
                    />
                  );
                })}
          </div>
        </div>

        {/* TOOLBAR */}
        <div className="sticky top-14 sm:top-16 lg:top-20 z-20 -mx-4 px-4 sm:mx-0 sm:px-0 py-2 bg-slate-50/90 backdrop-blur">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="inline-flex items-center p-1 rounded-xl bg-white ring-1 ring-slate-200 text-xs sm:text-sm font-semibold text-slate-600">
              {([
                { id: 'all', label: 'All', count: exams.length, dot: '' },
                { id: 'active', label: 'Live hubs', count: liveCount, dot: 'bg-emerald-500' },
                { id: 'coming_soon', label: 'Coming soon', count: soonCount, dot: 'bg-amber-400' },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  onClick={() => setStatusFilter(t.id)}
                  className={`px-3 py-1.5 rounded-lg transition-all inline-flex items-center gap-1.5 ${
                    statusFilter === t.id ? 'bg-slate-900 text-white shadow-sm' : 'hover:text-slate-900'
                  }`}
                >
                  {t.dot && <span className={`w-1.5 h-1.5 rounded-full ${t.dot}`} />}
                  {t.label}
                  <span className={`text-[11px] ${statusFilter === t.id ? 'text-white/60' : 'text-slate-400'}`}>{t.count}</span>
                </button>
              ))}
            </div>

            {availableStates.length > 0 && (
              <label className="relative inline-flex items-center">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                <select
                  value={selectedState}
                  onChange={(e) => setSelectedState(e.target.value)}
                  className="appearance-none bg-white ring-1 ring-slate-200 rounded-xl pl-9 pr-8 py-2 text-xs sm:text-sm text-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
                  aria-label="Filter by state"
                >
                  <option value="all">All states</option>
                  {availableStates.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 pointer-events-none" />
              </label>
            )}

            <div className="ml-auto flex items-center gap-3 text-xs sm:text-sm">
              {!loading && (
                <span className="text-slate-500">
                  <span className="font-bold text-slate-900">{filteredExams.length}</span> exam{filteredExams.length === 1 ? '' : 's'}
                  {selectedCatObj ? <> in {selectedCatObj.name}</> : null}
                </span>
              )}
              {hasFilters && (
                <button onClick={resetAll} className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline">
                  <RotateCcw className="w-3.5 h-3.5" /> Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ERROR */}
        {error && (
          <div className="max-w-md mx-auto p-6 rounded-3xl bg-white ring-1 ring-rose-200 text-center space-y-3">
            <div className="inline-flex p-3 rounded-full bg-rose-50 text-rose-600">
              <AlertCircle className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-900">{error}</p>
            <button
              onClick={fetchExamsData}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Try again
            </button>
          </div>
        )}

        {/* LOADING */}
        {loading && !error && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="p-4 rounded-2xl bg-white ring-1 ring-slate-200 animate-pulse flex gap-4">
                <div className="w-14 h-14 rounded-2xl bg-slate-200 shrink-0" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 w-2/3 bg-slate-200 rounded" />
                  <div className="h-3 w-full bg-slate-100 rounded" />
                  <div className="h-3 w-1/2 bg-slate-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* GRID */}
        {!loading && !error && filteredExams.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {filteredExams.map((exam) => (
              <ExamCard key={exam.id} exam={exam} />
            ))}
          </div>
        )}

        {/* EMPTY */}
        {!loading && !error && filteredExams.length === 0 && (
          <div className="text-center py-14 px-6 bg-white rounded-3xl ring-1 ring-slate-200 space-y-4 max-w-md mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
              <Search className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-bold text-slate-900">No exams match</p>
              <p className="text-sm text-slate-500">
                {searchQuery ? `Nothing found for “${searchQuery}”. Try a shorter name like “CGL”.` : 'No exams in this filter yet.'}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <button onClick={resetAll} className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs">
                Reset filters
              </button>
              <Link href="/support" className="px-4 py-2 rounded-xl bg-white ring-1 ring-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs">
                Suggest an exam
              </Link>
            </div>
          </div>
        )}

        {/* HELP STRIP */}
        {!loading && !error && (
          <div className="mt-6 rounded-3xl bg-gradient-to-r from-brand-600 to-indigo-700 text-white p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-hidden relative">
            <div aria-hidden className="absolute -right-10 -bottom-16 w-56 h-56 rounded-full bg-saffron-400/25 blur-3xl" />
            <div className="relative">
              <p className="font-display text-lg sm:text-xl font-extrabold">Can’t find your exam?</p>
              <p className="text-sm text-white/75">Tell us which exam you’re preparing for and we’ll prioritise it.</p>
            </div>
            <Link href="/support" className="relative inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-brand-700 font-bold text-sm hover:bg-saffron-50 self-start sm:self-auto">
              Suggest an exam <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

function CategoryTile({
  active,
  onClick,
  look,
  icon: Icon,
  name,
  count,
}: {
  active: boolean;
  onClick: () => void;
  look: Look;
  icon: React.ElementType;
  name: string;
  count: number;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`snap-start shrink-0 w-[118px] lg:w-auto text-left rounded-2xl p-3 transition-all ring-1 ${
        active ? 'bg-slate-900 ring-slate-900 text-white shadow-lg' : 'bg-white ring-slate-200 hover:ring-brand-300 hover:-translate-y-0.5'
      }`}
    >
      <span className={`w-9 h-9 rounded-xl bg-gradient-to-br ${look.tile} text-white flex items-center justify-center shadow-sm`}>
        <Icon className="w-[18px] h-[18px]" />
      </span>
      <span className={`mt-2.5 block text-[13px] font-bold leading-tight line-clamp-2 min-h-[2.2em] ${active ? 'text-white' : 'text-slate-900'}`}>{name}</span>
      <span className={`text-[11px] font-medium ${active ? 'text-white/60' : 'text-slate-400'}`}>{count} exams</span>
    </button>
  );
}

function ExamCard({ exam }: { exam: Exam }) {
  const look = lookFor(`${exam.category?.slug ?? ''} ${exam.category?.name ?? ''}`);
  const isLive = exam.status === 'active';
  const { title, sub } = splitName(exam.name);
  const mono = monogram(exam);
  const showState = exam.state && exam.state !== 'National';

  return (
    <Link
      href={`/exams/${exam.slug}`}
      className="group relative flex flex-col rounded-2xl bg-white ring-1 ring-slate-200 hover:ring-brand-300 hover:shadow-xl hover:shadow-slate-900/5 hover:-translate-y-0.5 transition-all p-4 sm:p-5"
    >
      <div className="flex items-start gap-3.5">
        <span
          className={`w-14 h-14 shrink-0 rounded-2xl bg-gradient-to-br ${look.tile} text-white flex items-center justify-center font-display font-extrabold shadow-md ${
            mono.length > 4 ? 'text-[11px]' : mono.length > 3 ? 'text-xs' : 'text-sm'
          }`}
        >
          {mono || <look.icon className="w-6 h-6" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {isLive ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                <span className="relative flex w-1.5 h-1.5">
                  <span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
                  <span className="relative inline-flex w-1.5 h-1.5 rounded-full bg-emerald-500" />
                </span>
                Live hub
              </span>
            ) : (
              <span className="text-[11px] font-bold text-amber-700">Coming soon</span>
            )}
            <span className="text-slate-300">·</span>
            <span className={`text-[11px] font-semibold truncate ${look.text}`}>{exam.category?.name || 'National exam'}</span>
          </div>
          <h3 className="mt-0.5 font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-brand-700 transition-colors">{title}</h3>
          {sub && <p className="text-xs text-slate-500 leading-snug line-clamp-1">{sub}</p>}
        </div>
      </div>

      {(exam.conducting_body || showState) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {exam.conducting_body && (
            <span className="max-w-full truncate px-2 py-0.5 rounded-md bg-slate-50 ring-1 ring-slate-100 text-[11px] font-medium text-slate-600">
              {exam.conducting_body}
            </span>
          )}
          {showState && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 ring-1 ring-slate-100 text-[11px] font-medium text-slate-600">
              <MapPin className="w-3 h-3" /> {exam.state}
            </span>
          )}
        </div>
      )}

      <div className="mt-auto pt-4">
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-dashed border-slate-200">
          {isLive ? (
            <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1"><FileText className="w-3.5 h-3.5 text-indigo-500" /> PYQs</span>
              <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-amber-500" /> Mocks</span>
              <span className="inline-flex items-center gap-1"><ListChecks className="w-3.5 h-3.5 text-emerald-500" /> Syllabus</span>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
              <Bell className="w-3.5 h-3.5 text-amber-500" /> Syllabus & pattern available
            </span>
          )}
          <span
            className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-all ${
              isLive ? 'bg-brand-50 text-brand-600 group-hover:bg-brand-600 group-hover:text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-slate-900 group-hover:text-white'
            }`}
          >
            <ArrowRight className="w-4 h-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export default ExamsCatalogClient;
