'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  FileText, 
  Clock, 
  Sparkles, 
  BookOpen, 
  ArrowRight, 
  CheckCircle, 
  Flame, 
  Layers, 
  Target, 
  BarChart, 
  Play, 
  ChevronRight, 
  Shield, 
  HelpCircle, 
  ChevronDown, 
  Award, 
  Zap,
  FileCheck,
  Building2,
  Calendar,
  ExternalLink,
  GraduationCap,
  IndianRupee,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { ExamCategory, Exam, MockTest, CurrentAffairsItem, LiveForm } from '@/lib/types';
import { calculateFormDeadline, formatIndianDate } from '@/lib/utils/deadlineHelper';

export default function HomePage() {
  const [categories, setCategories] = useState<ExamCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ssc');
  const [exams, setExams] = useState<Exam[]>([]);
  const [mockTests, setMockTests] = useState<MockTest[]>([]);
  const [randomLiveMock, setRandomLiveMock] = useState<MockTest | null>(null);
  const [currentAffairs, setCurrentAffairs] = useState<CurrentAffairsItem[]>([]);
  const [liveForms, setLiveForms] = useState<LiveForm[]>([]);
  const [activePill, setActivePill] = useState<string>('live-forms');
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [dataLoading, setDataLoading] = useState<boolean>(true);

  useEffect(() => {
    const loadHomeData = async () => {
      setDataLoading(true);
      try {
        // Fetch Categories
        const { data: catData } = await supabase
          .from('exam_categories')
          .select('*')
          .order('display_order', { ascending: true });
        
        if (catData && catData.length > 0) {
          setCategories(catData);
          setSelectedCategory(catData[0].slug);
        }

        // Fetch Exams
        const { data: examData } = await supabase
          .from('exams')
          .select('*, category:exam_categories(*)')
          .eq('active', true);
        if (examData) setExams(examData);

        // Fetch Mock Tests & Random Selection across UPSC, SSC, CUET, NEET
        const { data: testData } = await supabase
          .from('mock_tests')
          .select('*, exam:exams(*)')
          .eq('status', 'published');
        
        if (testData && testData.length > 0) {
          setMockTests(testData.slice(0, 4));

          // Target 4 core exams: UPSC, SSC, CUET, NEET
          const corePool = testData.filter((t) => {
            const slug = t.exam?.slug?.toLowerCase() || '';
            return (
              slug === 'upsc' || slug === 'upsc-cse' ||
              slug === 'ssc' || slug.startsWith('ssc-') ||
              slug === 'cuet' || slug === 'cuet-ug' ||
              slug === 'neet'
            );
          });

          const pool = corePool.length > 0 ? corePool : testData;
          const chosen = pool[Math.floor(Math.random() * pool.length)];
          setRandomLiveMock(chosen);
        }

        // Fetch Current Affairs
        const { data: caData } = await supabase
          .from('current_affairs')
          .select('*')
          .order('published_date', { ascending: false })
          .limit(3);
        if (caData) setCurrentAffairs(caData);

        // Fetch Live Forms (Prioritize active & closing soon)
        const { data: formsData } = await supabase
          .from('live_forms')
          .select('*')
          .eq('status', 'published')
          .order('featured', { ascending: false })
          .order('application_last_date', { ascending: true })
          .limit(6);
        if (formsData) setLiveForms(formsData);

      } catch (err) {
        console.error('Error fetching homepage data:', err);
      } finally {
        setDataLoading(false);
      }
    };

    loadHomeData();
  }, []);

  const filteredExams = exams.filter(
    (e) => e.category?.slug === selectedCategory || (e as any).category_slug === selectedCategory
  );

  const explorePills = [
    { name: 'PYQs', href: '/pyqs', icon: FileText, id: 'pyqs' },
    { name: 'Mock Tests', href: '/mock-tests', icon: Clock, id: 'mock-tests' },
    { name: 'Live Forms', href: '/live-forms', icon: FileCheck, id: 'live-forms', isLive: true },
    { name: 'Current Affairs', href: '/current-affairs', icon: Sparkles, id: 'current-affairs' },
    { name: 'Study Material', href: '/study-material', icon: BookOpen, id: 'study-material' },
    { name: 'Daily Quiz', href: '/current-affairs/quiz', icon: Zap, id: 'daily-quiz' },
  ];

  const faqs = [
    {
      q: 'How realistic are TaiyariBook mock tests compared to actual exams?',
      a: 'TaiyariBook examination engine strictly mirrors the official CBT interfaces used by SSC, TCS, and IBPS. It incorporates accurate section timers, palette states, negative marking schemes, and question weightages.',
    },
    {
      q: 'Are the Previous Year Questions (PYQs) verified with official answer keys?',
      a: 'Yes, every PYQ is sourced from official shift papers and cross-verified against official final answer keys with detailed step-by-step solutions.',
    },
    {
      q: 'How does the Live Forms tracker help aspirants?',
      a: 'Live Forms continuously tracks currently active central and state government exam application windows, eligibility criteria, vacancy counts, and provides verified direct links to official application portals with automated deadline countdowns.',
    },
    {
      q: 'Is TaiyariBook free to use?',
      a: 'Yes! Core mock tests, PYQ practice sets, live forms notifications, daily current affairs, and study materials are freely accessible for all registered aspirants.',
    },
  ];

  return (
    <div className="space-y-14 lg:space-y-20 pb-20">
      
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-950 via-slate-900 to-slate-900 text-white pt-12 pb-20 lg:pt-18 lg:pb-24">
        <div className="absolute inset-0 bg-[radial-gradient(#4f46e5_1px,transparent_1px)] [background-size:24px_24px] opacity-20" />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Hero Content */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-brand-500/10 border border-brand-400/30 text-brand-300 text-xs font-bold uppercase tracking-wider backdrop-blur-md">
                <Flame className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span>Modern Exam Preparation Platform</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight sm:leading-none">
                Your Complete Destination for{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 via-indigo-200 to-amber-300">
                  Exam Preparation
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                Practice Previous Year Questions, attempt realistic CBT mock tests, track live government application forms, and stay updated with current affairs — all in one place.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
                <Link
                  href="/mock-tests"
                  className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-sm sm:text-base shadow-lg shadow-brand-600/30 hover:shadow-brand-500/40 hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2"
                >
                  <span>Start Preparing Free</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/live-forms"
                  className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700/80 text-slate-200 border border-slate-700 font-semibold text-sm sm:text-base hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2"
                >
                  <FileCheck className="w-4 h-4 text-rose-400" />
                  <span>Check Live Forms</span>
                </Link>
              </div>

              {/* Trust Indicators */}
              <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-slate-400">
                <div className="flex items-center space-x-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  <span>Real Exam-Pattern CBT</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  <span>Step-by-Step Solutions</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  <span>Verified Official Job Alerts</span>
                </div>
              </div>
            </div>

            {/* Right Hero Visual Card */}
            <div className="lg:col-span-5">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-brand-600 to-amber-500 opacity-30 blur-xl" />
                <div className="relative rounded-2xl bg-slate-800/90 border border-slate-700/80 p-6 shadow-2xl backdrop-blur-xl space-y-5">
                  
                  {randomLiveMock ? (
                    <>
                      <div className="flex items-center justify-between border-b border-slate-700/80 pb-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-xl bg-brand-500/20 text-brand-400 flex items-center justify-center shrink-0">
                            <Clock className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider block">
                              {randomLiveMock.exam?.name ? `${randomLiveMock.exam.name} • LIVE MOCK` : 'LIVE MOCK TEST'}
                            </span>
                            <h4 className="text-sm font-bold text-white line-clamp-1">
                              {randomLiveMock.title}
                            </h4>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full shrink-0">
                          Active
                        </span>
                      </div>

                      {/* Section Breakdown Mini Preview */}
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-700/50">
                          <span className="text-slate-400 block text-[10px]">Total Marks</span>
                          <span className="text-sm font-bold text-white">{randomLiveMock.total_marks} Marks</span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-700/50">
                          <span className="text-slate-400 block text-[10px]">Duration</span>
                          <span className="text-sm font-bold text-white">{randomLiveMock.duration_minutes} Minutes</span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-700/50">
                          <span className="text-slate-400 block text-[10px]">Sections</span>
                          <span className="text-sm font-bold text-white">
                            {Array.isArray(randomLiveMock.sections_config) ? `${randomLiveMock.sections_config.length} Sections` : 'All Sections'}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-700/50">
                          <span className="text-slate-400 block text-[10px]">Negative Marks</span>
                          <span className="text-sm font-bold text-rose-400">-{randomLiveMock.default_negative_marks || '0.50'} Marks</span>
                        </div>
                      </div>

                      <Link
                        href={`/mock-tests/${randomLiveMock.id}/attempt`}
                        className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-sm text-center flex items-center justify-center space-x-2 shadow-md transition-all"
                      >
                        <span>Attempt Full Mock Now</span>
                        <Zap className="w-4 h-4 fill-slate-950" />
                      </Link>
                    </>
                  ) : (
                    <div className="text-center py-6 space-y-4">
                      <div className="w-12 h-12 rounded-2xl bg-slate-700/50 text-amber-400 flex items-center justify-center mx-auto">
                        <Clock className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-base font-bold text-white">No Live Mock Right Now</h4>
                        <p className="text-xs text-slate-400 max-w-xs mx-auto">
                          Check our complete testing catalog for available full-length and subject mock series.
                        </p>
                      </div>
                      <Link
                        href="/mock-tests"
                        className="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold transition-colors"
                      >
                        <span>Explore Mock Tests</span>
                        <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                      </Link>
                    </div>
                  )}

                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 2. EXPLORE TAIYARIBOOK: COMPACT ROUNDED CAPSULE PILL NAVIGATION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-7 sm:-mt-9 relative z-20">
        <div className="p-2 sm:p-2.5 rounded-full bg-white border border-slate-200/90 shadow-xl shadow-slate-900/5 backdrop-blur-md max-w-4xl mx-auto">
          
          <div className="flex items-center space-x-1.5 sm:space-x-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none justify-start sm:justify-center px-1">
            {explorePills.map((pill) => {
              const Icon = pill.icon;
              const isSelected = activePill === pill.id;
              
              return (
                <Link
                  key={pill.id}
                  href={pill.href}
                  onClick={() => setActivePill(pill.id)}
                  className={`inline-flex items-center space-x-2 px-4 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-150 whitespace-nowrap select-none ${
                    isSelected
                      ? 'bg-brand-600 text-white font-bold shadow-sm shadow-brand-500/25'
                      : 'bg-transparent hover:bg-slate-100 text-slate-700 hover:text-slate-950'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-white' : 'text-slate-500'}`} />
                  <span>{pill.name}</span>

                  {pill.isLive && (
                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase leading-none ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-rose-50 text-rose-600 border border-rose-200/80'
                    }`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
                      <span>LIVE</span>
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

        </div>
      </section>

      {/* 3. LIVE GOVERNMENT FORMS SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 text-xs font-extrabold uppercase tracking-wider text-rose-600 mb-1">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              <span>Real-Time Application Alerts</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Live Government Forms
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Verified active exam applications with eligibility criteria, fee structures, and direct official portal links.
            </p>
          </div>

          <Link
            href="/live-forms"
            className="inline-flex items-center space-x-1.5 text-xs sm:text-sm font-bold text-brand-600 hover:text-brand-700 transition-colors shrink-0"
          >
            <span>View All Live Forms</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Live Forms Cards Grid */}
        {dataLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 skeleton-shimmer h-64" />
            ))}
          </div>
        ) : liveForms.length === 0 ? (
          <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center text-slate-500 text-sm">
            No live forms closing in the immediate window. Check all recruitment notices.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {liveForms.map((form) => {
              const deadline = calculateFormDeadline(form.application_start_date, form.application_last_date);

              return (
                <div
                  key={form.id}
                  className="clay-card p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-brand-300 transition-all flex flex-col justify-between space-y-4 group"
                >
                  <div className="space-y-3.5">
                    
                    {/* Top Badges */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase bg-brand-50 text-brand-700 border border-brand-200/60">
                        {form.category}
                      </span>

                      <span
                        className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${deadline.badgeStyle.bg} ${deadline.badgeStyle.text} ${deadline.badgeStyle.border}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${deadline.badgeStyle.dot}`} />
                        <span>{deadline.timeRemainingText}</span>
                      </span>
                    </div>

                    {/* Title & Organization */}
                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-slate-900 group-hover:text-brand-600 transition-colors line-clamp-1">
                        <Link href={`/live-forms/${form.slug}`}>
                          {form.title}
                        </Link>
                      </h3>
                      <div className="flex items-center space-x-1.5 text-xs text-slate-500">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{form.organization}</span>
                      </div>
                    </div>

                    {/* Quick Meta Stats */}
                    <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-slate-50/80 border border-slate-100 text-xs">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Vacancies</span>
                        <span className="font-extrabold text-slate-900 truncate block">
                          {form.vacancies || 'As per norms'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Last Date</span>
                        <span className={`font-black truncate block ${deadline.status === 'Closing Soon' ? 'text-rose-600' : 'text-slate-900'}`}>
                          {formatIndianDate(form.application_last_date)}
                        </span>
                      </div>
                    </div>

                    {/* Eligibility */}
                    <p className="text-xs text-slate-600 line-clamp-1">
                      <strong>Eligibility:</strong> {form.eligibility}
                    </p>

                  </div>

                  {/* Card CTAs */}
                  <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                    <Link
                      href={`/live-forms/${form.slug}`}
                      className="flex-1 py-2.5 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs text-center transition-all"
                    >
                      View Details
                    </Link>

                    <a
                      href={form.official_application_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs text-center transition-all flex items-center justify-center space-x-1 shadow-xs"
                    >
                      <span>Apply</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. POPULAR EXAMS SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-brand-600 mb-1">
              Explore by Target Exam
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              Popular Exam Categories
            </h2>
          </div>
          <Link
            href="/exams"
            className="inline-flex items-center space-x-1 text-sm font-bold text-brand-600 hover:text-brand-700"
          >
            <span>View All Categories</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-none">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.slug)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all select-none ${
                  isSelected
                    ? 'bg-brand-600 text-white shadow-md shadow-brand-500/20'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {/* Exams Grid */}
        {dataLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-6 rounded-2xl bg-white border border-slate-200 skeleton-shimmer h-48" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredExams.slice(0, 4).map((exam) => (
              <div
                key={exam.id}
                className="clay-card p-6 rounded-2xl bg-white border border-slate-200/90 hover:border-brand-300 transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <span className="text-[11px] font-bold text-brand-700 bg-brand-50 px-2.5 py-1 rounded-lg">
                    {exam.category?.name || 'National Exam'}
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">{exam.name}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {exam.description}
                  </p>
                </div>

                <Link
                  href={`/exams/${exam.slug}`}
                  className="w-full py-2.5 rounded-xl bg-brand-50 hover:bg-brand-600 hover:text-white text-brand-700 font-bold text-xs text-center transition-all flex items-center justify-center space-x-1.5"
                >
                  <span>View Exam Hub</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. MOCK TESTS SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-600 mb-1">
              Real Exam CBT Interface
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              All India Live Mock Tests
            </h2>
          </div>
          <Link
            href="/mock-tests"
            className="inline-flex items-center space-x-1 text-sm font-bold text-brand-600 hover:text-brand-700"
          >
            <span>Explore All Mock Tests</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {dataLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-6 rounded-2xl bg-white border border-slate-200 skeleton-shimmer h-48" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {mockTests.map((test) => (
              <div
                key={test.id}
                className="clay-card p-6 rounded-2xl bg-white border border-slate-200 hover:border-amber-300 transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg">
                      {test.exam?.name || 'Mock Series'}
                    </span>
                    <span className="text-xs font-bold text-slate-400">{test.duration_minutes} Mins</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 line-clamp-2">{test.title}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2">{test.description}</p>
                </div>

                <Link
                  href={`/mock-tests/${test.id}`}
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs text-center transition-all flex items-center justify-center space-x-1 shadow-2xs"
                >
                  <span>Take Mock Test</span>
                  <Play className="w-3.5 h-3.5 fill-slate-950" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6. ABOUT TAIYARIBOOK / WHY ASPIRANTS CHOOSE US */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-tr from-slate-900 via-brand-950 to-slate-900 text-white shadow-xl space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>About TaiyariBook</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                Designed for Serious Aspirants. Zero Clutter.
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
                We believe high-stakes government exam preparation should be authentic, ad-free, and backed by verified answer keys.
              </p>
            </div>

            <Link
              href="/about"
              className="inline-flex items-center space-x-1.5 text-xs sm:text-sm font-bold text-brand-400 hover:text-brand-300 transition-colors shrink-0"
            >
              <span>Read Our Full Story & Mission</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs sm:text-sm">
            <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">
                <FileText className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-white text-sm">100% Verified Shift PYQs</h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                Every previous year question is sourced directly from authentic government examination shifts and cross-verified against official final answer keys.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                <Clock className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-white text-sm">Authentic CBT Simulation</h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                Mirrors official TCS/SSC and IBPS testing engines with section timers, palette states, negative marking schemes, and question weightages.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold">
                <FileCheck className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-white text-sm">Live Recruitment Alerts</h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                Real-time tracking of active central and state exam vacancies, eligibility criteria, and direct links to official recruitment portals.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQS ACCORDION SECTION */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 pt-4">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold uppercase">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Got Questions?</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden transition-all"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 select-none hover:bg-slate-50/60 transition-colors"
                >
                  <h4 className="text-sm sm:text-base font-bold text-slate-900">{faq.q}</h4>
                  <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-brand-600' : ''}`} />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 animate-in fade-in duration-150">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

    </div>
  );
}
