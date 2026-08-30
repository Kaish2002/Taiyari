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
import { useAuth } from '@/lib/context/AuthContext';
import { rankContentByPreferences } from '@/lib/utils/personalization';

export function HomeClient() {
  const { profile, setIsProfileModalOpen } = useAuth();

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

        // Fetch Mock Tests & Personalize if target exams exist
        const { data: testData } = await supabase
          .from('mock_tests')
          .select('*, exam:exams(*)')
          .eq('status', 'published');
        
        if (testData && testData.length > 0) {
          const userTargets = profile?.target_exams || [];
          const rankedMocks = userTargets.length > 0
            ? rankContentByPreferences(testData, userTargets, (t) => [t.exam?.name, t.exam?.slug, t.title])
            : testData;

          setMockTests(rankedMocks.slice(0, 4));

          // Live Hero Mock: prioritize targeted exams or core fallback
          const heroCandidate = rankedMocks[0] || testData[0];
          setRandomLiveMock(heroCandidate);
        }

        // Fetch Current Affairs
        const { data: caData } = await supabase
          .from('current_affairs')
          .select('*')
          .order('published_date', { ascending: false })
          .limit(3);
        if (caData) setCurrentAffairs(caData);

        // Fetch Live Forms (Personalize by target exams)
        const { data: formsData } = await supabase
          .from('live_forms')
          .select('*')
          .eq('status', 'published')
          .order('featured', { ascending: false })
          .order('application_last_date', { ascending: true });
        
        if (formsData) {
          const userTargets = profile?.target_exams || [];
          const rankedForms = userTargets.length > 0
            ? rankContentByPreferences(formsData, userTargets, (f) => [f.title, f.organization, f.description])
            : formsData;

          setLiveForms(rankedForms.slice(0, 6));
        }

      } catch (err) {
        console.error('Error fetching homepage data:', err);
      } finally {
        setDataLoading(false);
      }
    };

    loadHomeData();
  }, [profile?.target_exams]);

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
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-800/80 max-w-lg mx-auto lg:mx-0 text-left">
                <div>
                  <div className="text-xl sm:text-2xl font-black text-white">100%</div>
                  <div className="text-[11px] sm:text-xs text-slate-400">Verified Shift PYQs</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-black text-white">All India</div>
                  <div className="text-[11px] sm:text-xs text-slate-400">Live Mock Series</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-black text-white">Daily</div>
                  <div className="text-[11px] sm:text-xs text-slate-400">Current Affairs</div>
                </div>
              </div>
            </div>

            {/* Right Hero Live Interactive CBT Mock Card */}
            <div className="lg:col-span-5">
              <div className="relative p-6 sm:p-8 rounded-3xl bg-slate-900/90 border border-slate-700/80 shadow-2xl backdrop-blur-xl space-y-6">
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="flex h-3 w-3 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                      Live Mock Test
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-400">
                    {randomLiveMock?.exam?.name || 'SSC CGL 2026 Tier-1'}
                  </span>
                </div>

                <div className="space-y-2">
                  <h2 className="text-xl font-bold text-white">
                    {randomLiveMock?.title || 'All India Full Mock Test #1'}
                  </h2>
                  <p className="text-xs text-slate-400 line-clamp-2">
                    {randomLiveMock?.description || 'Simulate official exam with sectional timing, instant scoring, and accurate negative marking.'}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 py-3 px-4 rounded-2xl bg-slate-800/60 border border-slate-700/50 text-center text-xs">
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 block font-semibold">Duration</span>
                    <span className="font-bold text-white">{randomLiveMock?.duration_minutes || 60} Mins</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 block font-semibold">Total Marks</span>
                    <span className="font-bold text-white">{randomLiveMock?.total_marks || 200} M</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 block font-semibold">Interface</span>
                    <span className="font-bold text-emerald-400">CBT Mode</span>
                  </div>
                </div>

                <Link
                  href={randomLiveMock ? `/mock-tests/${randomLiveMock.id}` : '/mock-tests'}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-bold text-sm text-center shadow-lg shadow-brand-600/30 transition-all flex items-center justify-center space-x-2 group"
                >
                  <Play className="w-4 h-4 fill-white group-hover:scale-110 transition-transform" />
                  <span>Attempt CBT Mock Test</span>
                </Link>

              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 2. EXPLORE PILLS NAVIGATION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center space-x-3 overflow-x-auto pb-2 scrollbar-none">
          {explorePills.map((pill) => {
            const Icon = pill.icon;
            const isActive = activePill === pill.id;
            return (
              <Link
                key={pill.id}
                href={pill.href}
                onClick={() => setActivePill(pill.id)}
                className={`flex items-center space-x-2.5 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all shadow-2xs border ${
                  isActive
                    ? 'bg-brand-600 text-white border-brand-600 shadow-brand-500/20'
                    : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200/90'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{pill.name}</span>
                {pill.isLive && (
                  <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[9px] font-black uppercase">
                    Live
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. LIVE FORMS HIGHLIGHT CAROUSEL / GRID */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-rose-600 text-xs font-bold uppercase tracking-wider mb-1">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              <span>Government Job Applications</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              Live Recruitment Forms
            </h2>
          </div>
          <Link
            href="/live-forms"
            className="inline-flex items-center space-x-1 text-sm font-bold text-brand-600 hover:text-brand-700"
          >
            <span>View All Active Forms</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {dataLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-6 rounded-2xl bg-white border border-slate-200 skeleton-shimmer h-48" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {liveForms.slice(0, 3).map((form) => {
              const deadline = calculateFormDeadline(form.application_start_date, form.application_last_date);
              return (
                <div
                  key={form.id}
                  className="clay-card p-6 rounded-2xl bg-white border border-slate-200/90 hover:border-brand-300 transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                        {form.organization}
                      </span>
                      <span className={`text-[11px] font-extrabold px-2.5 py-1 rounded-lg border ${deadline.badgeStyle.bg} ${deadline.badgeStyle.text} ${deadline.badgeStyle.border}`}>
                        {deadline.timeRemainingText}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 line-clamp-2">
                      {form.title}
                    </h3>

                    <div className="flex items-center gap-4 text-xs text-slate-500 font-medium">
                      {form.vacancies && <span>🎯 {form.vacancies.toLocaleString()} Vacancies</span>}
                      <span>📅 Last Date: {formatIndianDate(form.application_last_date)}</span>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center gap-2">
                    <Link
                      href={`/live-forms/${form.slug}`}
                      className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs text-center transition-colors"
                    >
                      View Details
                    </Link>
                    <a
                      href={form.official_application_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-600 transition-colors"
                      title="Apply on Official Portal"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. TARGET EXAM HUBS SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-brand-600 mb-1">
              Syllabus, Cutoffs & Shift Papers
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              Explore Competitive Exams
            </h2>
          </div>
          <Link
            href="/exams"
            className="inline-flex items-center space-x-1 text-sm font-bold text-brand-600 hover:text-brand-700"
          >
            <span>Browse All Exam Hubs</span>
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
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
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
            <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-amber-600 mb-1">
              {profile?.target_exams && profile.target_exams.length > 0 ? (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Personalized for {profile.target_exams.slice(0, 3).join(' • ')}</span>
                  <button
                    onClick={() => setIsProfileModalOpen(true)}
                    className="ml-1 text-[10px] text-slate-500 hover:text-brand-600 underline font-semibold normal-case cursor-pointer"
                  >
                    (edit targets)
                  </button>
                </>
              ) : (
                <span>Real Exam CBT Interface</span>
              )}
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
