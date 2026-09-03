'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
  ShieldCheck,
  CheckCircle2,
  RotateCcw,
  BookMarked
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { ExamCategory, Exam, MockTest, CurrentAffairsItem, LiveForm, Question, Subject, Topic } from '@/lib/types';
import { calculateFormDeadline, formatIndianDate } from '@/lib/utils/deadlineHelper';
import { useAuth } from '@/lib/context/AuthContext';
import {
  resolveCanonicalTargetExam,
  hasSectionContent,
  hasAnyExamContent,
  isContentMatchingExam,
  normalizeExamToken,
  CatalogContentData
} from '@/lib/utils/personalization';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { SectionComingSoon } from '@/components/home/SectionComingSoon';

export function HomeClient() {
  const { profile, user, setIsProfileModalOpen } = useAuth();

  const [categories, setCategories] = useState<ExamCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ssc');
  const [exams, setExams] = useState<Exam[]>([]);
  const [mockTests, setMockTests] = useState<MockTest[]>([]);
  const [pyqQuestions, setPyqQuestions] = useState<Question[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [examSections, setExamSections] = useState<any[]>([]);
  const [currentAffairs, setCurrentAffairs] = useState<CurrentAffairsItem[]>([]);
  const [liveForms, setLiveForms] = useState<LiveForm[]>([]);
  const [activePill, setActivePill] = useState<string>('pyqs');
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [dataLoading, setDataLoading] = useState<boolean>(true);

  // OAuth code exchange fail-safe: if Supabase ever redirects to '/?code=...', forward to '/auth/callback'
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search) {
      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');
      if (code) {
        window.location.href = `/auth/callback${window.location.search}`;
      }
    }
  }, []);

  // 1. Initial Data Fetching for Public Catalog
  useEffect(() => {
    const loadHomeData = async () => {
      setDataLoading(true);
      try {
        const [catRes, examRes, mockRes, subjRes, topRes, secRes, caRes, formRes] = await Promise.all([
          supabase.from('exam_categories').select('*').order('display_order', { ascending: true }),
          supabase.from('exams').select('*, category:exam_categories(*)').eq('active', true).order('name', { ascending: true }),
          supabase.from('mock_tests').select('*, exam:exams(*)').eq('status', 'published').order('created_at', { ascending: false }),
          supabase.from('subjects').select('*').order('name', { ascending: true }),
          supabase.from('topics').select('*').order('display_order', { ascending: true }),
          supabase.from('exam_sections').select('id, exam_id, name, slug, stage_id, display_order, topics:exam_topics(id, name, slug, parent_topic_id, is_high_yield)').eq('is_active', true).order('display_order', { ascending: true }),
          supabase.from('current_affairs').select('*').order('published_date', { ascending: false }).limit(6),
          supabase.from('live_forms').select('*').eq('status', 'published').order('featured', { ascending: false }).order('application_last_date', { ascending: true }).limit(6),
        ]);

        if (catRes.data && catRes.data.length > 0) {
          setCategories(catRes.data);
          setSelectedCategory(catRes.data[0].slug);
        }
        if (examRes.data) setExams(examRes.data);
        if (mockRes.data) setMockTests(mockRes.data);
        if (subjRes.data) setSubjects(subjRes.data);
        if (topRes.data) setTopics(topRes.data);
        if (secRes.data) setExamSections(secRes.data);
        if (caRes.data) setCurrentAffairs(caRes.data);
        if (formRes.data) setLiveForms(formRes.data);
      } catch (err) {
        console.error('Error fetching homepage data:', err);
      } finally {
        setDataLoading(false);
      }
    };

    loadHomeData();
  }, []);

  // 2. Fetch/Refresh Question Feed dynamically on Auth & Target-Exam state changes
  // This ensures immediate update when user signs in, signs out, or switches accounts with NO stale data
  useEffect(() => {
    let isCancelled = false;

    const fetchQuestionFeed = async () => {
      try {
        const feedRes = await fetch('/api/feed', { cache: 'no-store' });
        if (feedRes.ok && !isCancelled) {
          const { questions } = await feedRes.json();
          if (Array.isArray(questions)) {
            setPyqQuestions(questions);
          }
        }
      } catch (feedErr) {
        console.error('Error fetching question feed:', feedErr);
      }
    };

    fetchQuestionFeed();

    return () => {
      isCancelled = true;
    };
  }, [user?.id, profile?.target_exams?.[0]]);

  // Ensure questions have exam and subject objects resolved from catalog if missing
  const enrichedQuestions = useMemo(() => {
    return pyqQuestions.map((q) => {
      const matchedExam = q.exam || (q.exam_id ? exams.find((e) => e.id === q.exam_id) : undefined);
      const matchedSubject = q.subject || (q.subject_id ? subjects.find((s) => s.id === q.subject_id) : undefined);
      const matchedTopic = q.topic || (q.topic_id ? topics.find((t) => t.id === q.topic_id) : undefined);
      return {
        ...q,
        exam: matchedExam,
        subject: matchedSubject,
        topic: matchedTopic,
      };
    });
  }, [pyqQuestions, exams, subjects, topics]);

  // 3. User & Target Exam Resolution
  const isAuthenticated = Boolean(user && profile);
  const canonicalTarget = resolveCanonicalTargetExam(profile?.target_exams, exams);
  const hasTargetExam = Boolean(isAuthenticated && canonicalTarget);
  const primaryTargetExam = hasTargetExam ? canonicalTarget?.exam || null : null;
  const targetExamName = hasTargetExam ? canonicalTarget?.canonicalName || '' : '';
  const targetExamSlug = hasTargetExam ? canonicalTarget?.canonicalSlug || '' : '';
  const isCustomExam = hasTargetExam ? canonicalTarget?.isCustom || false : false;

  // 4. Content Availability Checks
  const catalogData: CatalogContentData = useMemo(() => ({
    mockTests,
    pyqQuestions: enrichedQuestions,
    examSections,
    currentAffairs,
    liveForms,
  }), [mockTests, enrichedQuestions, examSections, currentAffairs, liveForms]);

  const hasTargetMocks = useMemo(() => hasSectionContent(primaryTargetExam, 'mocks', catalogData), [primaryTargetExam, catalogData]);
  const hasTargetPYQs = useMemo(() => hasSectionContent(primaryTargetExam, 'pyqs', catalogData), [primaryTargetExam, catalogData]);
  const hasTargetPractice = useMemo(() => hasSectionContent(primaryTargetExam, 'practice', catalogData), [primaryTargetExam, catalogData]);
  const hasTargetCurrentAffairs = useMemo(() => hasSectionContent(primaryTargetExam, 'currentAffairs', catalogData), [primaryTargetExam, catalogData]);
  const hasTargetForms = useMemo(() => hasSectionContent(primaryTargetExam, 'liveForms', catalogData), [primaryTargetExam, catalogData]);

  // Exam has meaningful content overall across ANY homepage section
  const hasAnyContent = useMemo(() => hasAnyExamContent(primaryTargetExam, catalogData), [primaryTargetExam, catalogData]);

  // Core Modes:
  // Case A: Authenticated user with target exam AND target exam has content overall -> Personalized Mode
  const isPersonalizedMode = Boolean(hasTargetExam && hasAnyContent);

  // Case B: Authenticated user with target exam AND target exam has ZERO content -> Zero Content Mode
  const isZeroContentMode = Boolean(hasTargetExam && !hasAnyContent);

  // Generic Experience: Logged out, logged in with no target exam, or zero-content target exam
  const isGenericExperience = !isPersonalizedMode;

  // Target Exam Badge Rule:
  // Show ONLY if authenticated AND has a target exam.
  // NEVER show for logged-out users or logged-in users with no target exam.
  const showTargetBadge = Boolean(hasTargetExam && targetExamName);

  // 5. Mock Tests Selection
  const targetMocks = useMemo(() => {
    if (!isPersonalizedMode || !primaryTargetExam) return [];
    return mockTests.filter((m) =>
      isContentMatchingExam(primaryTargetExam, {
        itemExamId: m.exam_id,
        itemExamSlug: m.exam?.slug,
        itemExamName: m.exam?.name,
      })
    );
  }, [isPersonalizedMode, primaryTargetExam, mockTests]);

  // For logged-out users & Case B: select dynamically from available published mocks (rotating/multi-exam, not hardcoded to NEET)
  const genericFeaturedMock = useMemo(() => {
    if (!mockTests || mockTests.length === 0) return null;
    const dayIndex = typeof window !== 'undefined' ? (new Date().getDate() % mockTests.length) : 0;
    return mockTests[dayIndex] || mockTests[0] || null;
  }, [mockTests]);

  const heroMockCandidate = isPersonalizedMode
    ? (targetMocks[0] || null)
    : genericFeaturedMock;

  const displayMocks = isPersonalizedMode ? targetMocks.slice(0, 3) : mockTests.slice(0, 3);

  // 6. PYQ Selection
  const targetPYQs = useMemo(() => {
    if (!isPersonalizedMode || !primaryTargetExam) return [];
    return enrichedQuestions.filter((q) =>
      isContentMatchingExam(primaryTargetExam, {
        itemExamId: q.exam_id,
        itemExamSlug: q.exam?.slug,
        itemExamName: q.exam?.name,
      })
    );
  }, [isPersonalizedMode, primaryTargetExam, enrichedQuestions]);

  // Generic PYQs: diverse selection across available exams, retaining real exam tags
  const genericPYQs = useMemo(() => {
    if (!enrichedQuestions || enrichedQuestions.length === 0) return [];
    const heroExamId = genericFeaturedMock?.exam_id;
    const nonHeroExamQuestions = enrichedQuestions.filter((q) => q.exam_id !== heroExamId);
    const heroExamQuestions = enrichedQuestions.filter((q) => q.exam_id === heroExamId);
    return [...nonHeroExamQuestions, ...heroExamQuestions].slice(0, 4);
  }, [enrichedQuestions, genericFeaturedMock]);

  const displayPYQs = isPersonalizedMode ? targetPYQs.slice(0, 4) : genericPYQs;

  // 7. Practice / Subjects & Topics
  let examSubjects: { id?: string; name: string; slug?: string; topicNames: string[] }[] = [];

  if (isPersonalizedMode && primaryTargetExam) {
    const targetSections = examSections.filter((sec) =>
      isContentMatchingExam(primaryTargetExam, {
        itemExamId: sec.exam_id,
        itemExamSlug: sec.exam?.slug,
        itemExamName: sec.exam?.name,
      })
    );

    if (targetSections.length > 0) {
      const uniqueSubjects: { id?: string; name: string; slug?: string; topicNames: string[] }[] = [];
      for (const sec of targetSections) {
        const rawName = sec?.name || '';
        const normalizedName = rawName.trim();
        if (!normalizedName) continue;
        const existing = uniqueSubjects.find((s) => s.name.toLowerCase() === normalizedName.toLowerCase());
        const rootTopics = (sec.topics || []).filter((t: any) => !t?.parent_topic_id);
        const newTopicNames = rootTopics.map((t: any) => t?.name || '').filter(Boolean);

        if (existing) {
          for (const tn of newTopicNames) {
            if (!existing.topicNames.includes(tn) && existing.topicNames.length < 6) {
              existing.topicNames.push(tn);
            }
          }
        } else {
          uniqueSubjects.push({
            id: sec.id,
            name: normalizedName,
            slug: sec.slug || normalizedName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
            topicNames: newTopicNames.slice(0, 4),
          });
        }
      }
      examSubjects = uniqueSubjects;
    } else if (primaryTargetExam.syllabus?.sections && primaryTargetExam.syllabus.sections.length > 0) {
      const uniqueSubjects: { id?: string; name: string; slug?: string; topicNames: string[] }[] = [];
      for (const sec of primaryTargetExam.syllabus.sections) {
        const rawName = sec?.name || '';
        const normalizedName = rawName.trim();
        if (!normalizedName) continue;
        const existing = uniqueSubjects.find((s) => s.name.toLowerCase() === normalizedName.toLowerCase());
        const rawTopics = Array.isArray(sec.topics) ? sec.topics : [];
        if (existing) {
          for (const tn of rawTopics) {
            if (typeof tn === 'string' && !existing.topicNames.includes(tn) && existing.topicNames.length < 6) {
              existing.topicNames.push(tn);
            }
          }
        } else {
          uniqueSubjects.push({
            name: normalizedName,
            slug: normalizedName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
            topicNames: rawTopics.filter((t): t is string => typeof t === 'string').slice(0, 4),
          });
        }
      }
      examSubjects = uniqueSubjects;
    }
  } else {
    // Fallback standard general sections for generic experience
    examSubjects = [
      { name: 'Quantitative Aptitude', slug: 'quantitative-aptitude', topicNames: ['Percentage & Profit-Loss', 'Ratio & Proportion', 'Algebra'] },
      { name: 'Reasoning & Intelligence', slug: 'reasoning', topicNames: ['Coding-Decoding', 'Blood Relations', 'Syllogism'] },
      { name: 'English Comprehension', slug: 'english-comprehension', topicNames: ['Grammar & Error Spotting', 'Reading Comprehension'] },
      { name: 'General Awareness', slug: 'general-awareness', topicNames: ['Polity & Constitution', 'Modern Indian History'] },
    ];
  }

  // 8. Current Affairs Selection
  const targetCurrentAffairs = useMemo(() => {
    if (!isPersonalizedMode || !primaryTargetExam) return [];
    return currentAffairs.filter((ca) => {
      if (isContentMatchingExam(primaryTargetExam, { tags: ca.exam_tags })) return true;
      if (ca.exam_relevance) {
        const normRel = normalizeExamToken(ca.exam_relevance);
        const normTarget = normalizeExamToken(primaryTargetExam.name);
        const normSlug = normalizeExamToken(primaryTargetExam.slug);
        if (normRel.includes(normTarget) || normRel.includes(normSlug)) return true;
      }
      return false;
    });
  }, [isPersonalizedMode, primaryTargetExam, currentAffairs]);

  const displayCurrentAffairs = isPersonalizedMode ? targetCurrentAffairs : currentAffairs;

  // 9. Live Forms Selection
  const targetLiveForms = useMemo(() => {
    if (!isPersonalizedMode || !primaryTargetExam) return [];
    const normTargetName = normalizeExamToken(primaryTargetExam.name);
    const normTargetSlug = normalizeExamToken(primaryTargetExam.slug);

    return liveForms.filter((f) => {
      const normOrg = normalizeExamToken(f.organization || '');
      const normTitle = normalizeExamToken(f.title || '');
      const normCategory = normalizeExamToken(f.category || '');

      return (
        normOrg.includes(normTargetName) ||
        normTitle.includes(normTargetName) ||
        normOrg.includes(normTargetSlug) ||
        normTitle.includes(normTargetSlug) ||
        (normCategory && normTargetSlug.includes(normCategory))
      );
    });
  }, [isPersonalizedMode, primaryTargetExam, liveForms]);

  const displayLiveForms = isPersonalizedMode ? targetLiveForms : liveForms.slice(0, 3);

  // Explore Navigation Pills
  const explorePills = [
    { name: 'PYQs', href: isPersonalizedMode ? `/pyqs/practice?exam=${targetExamSlug}` : '/pyqs', icon: FileText, id: 'pyqs' },
    { name: 'Mock Tests', href: '/mock-tests', icon: Clock, id: 'mock-tests' },
    { name: 'Subject Tests', href: isPersonalizedMode ? `/pyqs/practice?exam=${targetExamSlug}&mode=subject` : '/pyqs/practice?mode=subject', icon: Layers, id: 'subject-tests' },
    { name: 'Topic Drills', href: isPersonalizedMode ? `/pyqs/practice?exam=${targetExamSlug}&mode=adaptive` : '/pyqs/practice?mode=adaptive', icon: Target, id: 'topic-drills' },
    { name: 'Exam Hub', href: isPersonalizedMode ? `/exams/${targetExamSlug}` : '/exams', icon: GraduationCap, id: 'exam-hub' },
    { name: 'Study Material', href: '/study-material', icon: BookOpen, id: 'study-material' },
    { name: 'Live Forms', href: '/live-forms', icon: FileCheck, id: 'live-forms', isLive: true },
    { name: 'Current Affairs', href: '/current-affairs', icon: Sparkles, id: 'current-affairs' },
  ];

  const filteredExams = exams.filter(
    (e) => e.category?.slug === selectedCategory
  );

  const faqs = [
    {
      q: 'How realistic are TaiyariBook mock tests compared to actual exams?',
      a: 'TaiyariBook examination engine strictly mirrors the official CBT interfaces used by SSC, TCS, NTA, and IBPS. It incorporates accurate section timers, palette states, negative marking schemes, and question weightages.',
    },
    {
      q: 'Are the Previous Year Questions (PYQs) verified with official answer keys?',
      a: 'Yes, every PYQ is sourced from official shift papers and cross-verified against official final answer keys with detailed step-by-step solutions.',
    },
    {
      q: 'How does target-exam personalization work?',
      a: 'Once you choose your target exam, your dashboard, practice drills, mock series, and question feeds automatically filter to your selected exam curriculum.',
    },
    {
      q: 'Is TaiyariBook free to use?',
      a: 'Yes! Core mock tests, PYQ practice sets, live forms notifications, daily current affairs, and study materials are freely accessible for all registered aspirants.',
    },
  ];

  return (
    <div className="space-y-12 sm:space-y-16 lg:space-y-20 pb-20">
      
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-950 via-slate-900 to-slate-900 text-white pt-10 pb-16 lg:pt-16 lg:pb-20">
        <div className="absolute inset-0 bg-[radial-gradient(#4f46e5_1px,transparent_1px)] [background-size:24px_24px] opacity-20" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">

            {/* Left Hero Content */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">

              {/* Target Exam Badge — rendered ONLY when authenticated AND user has selected a target exam */}
              {showTargetBadge && (
                <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-brand-500/15 border border-brand-400/30 text-brand-300 text-xs font-bold tracking-wider backdrop-blur-md">
                  <Target className="w-4 h-4 text-amber-400" />
                  <span>TARGET EXAM: <strong className="text-white font-extrabold">{targetExamName}</strong></span>
                  <button
                    onClick={() => setIsProfileModalOpen(true)}
                    className="ml-2 px-2 py-0.5 rounded-full bg-brand-400/20 hover:bg-brand-400/30 text-[10px] font-black text-amber-300 transition-colors cursor-pointer"
                    title="Change target exam"
                  >
                    Change
                  </button>
                </div>
              )}

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight sm:leading-none">
                Your Complete Destination for{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 via-indigo-200 to-amber-300">
                  {isPersonalizedMode ? targetExamName : 'Competitive Exam'}
                </span>{' '}
                Preparation
              </h1>

              <p className="text-sm sm:text-base lg:text-lg text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                {isPersonalizedMode
                  ? `Practice verified Previous Year Questions, attempt realistic CBT mock tests, master subject & topic drills, and track your ${targetExamName} accuracy in real time.`
                  : 'Practice verified Previous Year Questions, attempt realistic CBT mock tests, master subject & topic drills, and track your accuracy in real time.'}
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
                <Link
                  href={isPersonalizedMode ? `/pyqs/practice?exam=${targetExamSlug}` : '/pyqs'}
                  className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-sm sm:text-base shadow-lg shadow-brand-600/30 hover:shadow-brand-500/40 hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>{isPersonalizedMode ? `Start ${targetExamName} Practice` : 'Start PYQ Practice'}</span>
                </Link>
                <Link
                  href={isPersonalizedMode ? `/exams/${targetExamSlug}` : '/exams'}
                  className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700/80 text-slate-200 border border-slate-700 font-semibold text-sm sm:text-base hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2"
                >
                  <GraduationCap className="w-4 h-4 text-brand-300" />
                  <span>{isPersonalizedMode ? `View ${targetExamName} Hub` : 'Explore Exams Hub'}</span>
                </Link>
              </div>

              {/* Trust Indicators */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-800/80 max-w-lg mx-auto lg:mx-0 text-left">
                <div>
                  <div className="text-xl sm:text-2xl font-black text-white">100%</div>
                  <div className="text-[11px] sm:text-xs text-slate-400">Verified Shift PYQs</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-black text-white">CBT Mode</div>
                  <div className="text-[11px] sm:text-xs text-slate-400">Official Exam Engine</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-black text-white">Target-Driven</div>
                  <div className="text-[11px] sm:text-xs text-slate-400">Adaptive Feed</div>
                </div>
              </div>
            </div>

            {/* Right Hero Live Interactive CBT Mock Card */}
            <div className="lg:col-span-5">
              {isPersonalizedMode && !hasTargetMocks ? (
                <div className="relative p-6 sm:p-8 rounded-3xl bg-slate-900/90 border border-slate-700/80 shadow-2xl backdrop-blur-xl space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="flex h-3 w-3 relative">
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-400"></span>
                      </span>
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                        CBT Simulation
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-400">
                      {targetExamName}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-xl font-bold text-white">
                      {targetExamName} CBT Mocks Coming Soon
                    </h2>
                    <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                      We&apos;re preparing official full-length CBT simulation tests with authentic sectional timers, negative marking schemes, and detailed analytics for {targetExamName}.
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 py-3 px-4 rounded-2xl bg-slate-800/60 border border-slate-700/50 text-center text-xs">
                    <div>
                      <span className="text-[10px] uppercase text-slate-400 block font-semibold">Status</span>
                      <span className="font-bold text-amber-400">In Prep</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase text-slate-400 block font-semibold">Curriculum</span>
                      <span className="font-bold text-white">Official</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase text-slate-400 block font-semibold">Interface</span>
                      <span className="font-bold text-emerald-400">CBT Engine</span>
                    </div>
                  </div>

                  <Link
                    href={`/pyqs/practice?exam=${targetExamSlug}`}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-bold text-sm text-center shadow-lg shadow-brand-600/30 transition-all flex items-center justify-center space-x-2 group"
                  >
                    <BookOpen className="w-4 h-4 fill-white group-hover:scale-110 transition-transform" />
                    <span>Practice {targetExamName} PYQs Instead</span>
                  </Link>
                </div>
              ) : (
                <div className="relative p-6 sm:p-8 rounded-3xl bg-slate-900/90 border border-slate-700/80 shadow-2xl backdrop-blur-xl space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="flex h-3 w-3 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                      </span>
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                        Live CBT Mock
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-400">
                      {heroMockCandidate?.exam?.name || 'All-India CBT Mock'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-xl font-bold text-white">
                      {heroMockCandidate?.title || 'All-India CBT Mock Test #1'}
                    </h2>
                    <p className="text-xs text-slate-400 line-clamp-2">
                      {heroMockCandidate?.description || 'Simulate official CBT examination patterns with sectional timing, instant scoring, and accurate negative marking.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 py-3 px-4 rounded-2xl bg-slate-800/60 border border-slate-700/50 text-center text-xs">
                    <div>
                      <span className="text-[10px] uppercase text-slate-400 block font-semibold">Duration</span>
                      <span className="font-bold text-white">{heroMockCandidate?.duration_minutes || 60} Mins</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase text-slate-400 block font-semibold">Total Marks</span>
                      <span className="font-bold text-white">{heroMockCandidate?.total_marks || 200} M</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase text-slate-400 block font-semibold">Interface</span>
                      <span className="font-bold text-emerald-400">CBT Simulation</span>
                    </div>
                  </div>

                  <Link
                    href={heroMockCandidate ? `/mock-tests/${heroMockCandidate.id}` : '/mock-tests'}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-bold text-sm text-center shadow-lg shadow-brand-600/30 transition-all flex items-center justify-center space-x-2 group"
                  >
                    <Play className="w-4 h-4 fill-white group-hover:scale-110 transition-transform" />
                    <span>Attempt CBT Mock Test</span>
                  </Link>
                </div>
              )}
            </div>

          </div>
        </div>
      </section>

      {/* 2. EXPLORE NAVIGATION PILLS */}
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

      {/* 3. SECTION 1: PREVIOUS YEAR QUESTIONS (PYQs) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-brand-600 text-xs font-bold uppercase tracking-wider mb-1">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Authentic Shift Papers</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              {isPersonalizedMode ? `${targetExamName} Previous Year Questions` : 'Previous Year Questions'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              {isPersonalizedMode
                ? `Practice verified ${targetExamName} shift questions with official answer keys, time tracking, and step-by-step solutions.`
                : 'Practice verified shift questions across top competitive exams with official answer keys, time tracking, and step-by-step solutions.'}
            </p>
          </div>
          <Link
            href={isPersonalizedMode ? `/pyqs/practice?exam=${targetExamSlug}` : '/pyqs'}
            className="inline-flex items-center space-x-1.5 text-xs sm:text-sm font-bold text-brand-600 hover:text-brand-700 shrink-0"
          >
            <span>{isPersonalizedMode ? `Practice All ${targetExamName} PYQs` : 'Practice All PYQs'}</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {dataLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-6 rounded-2xl bg-white border border-slate-200 skeleton-shimmer h-48" />
            ))}
          </div>
        ) : isPersonalizedMode && !hasTargetPYQs ? (
          <SectionComingSoon
            title="Content will be available soon"
            message={`We're actively preparing and verifying official shift question papers and step-by-step solutions for ${targetExamName}.`}
            subMessage="Check back shortly or explore PYQs across other competitive exams."
            icon={BookOpen}
            actionHref="/pyqs"
            actionLabel="Explore All Available PYQs"
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayPYQs.map((q) => (
              <div
                key={q.id}
                className="clay-card p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-brand-300 transition-all flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-brand-800 bg-brand-50 px-2 py-0.5 rounded-md">
                      {(q.exam?.name || exams.find((e) => e.id === q.exam_id)?.name || 'Competitive Exam')} • {q.subject?.name || 'PYQ'}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">
                      {q.year ? `${q.year} ${q.shift || ''}` : 'Official PYQ'}
                    </span>
                  </div>

                  <div className="text-xs font-bold text-slate-900 line-clamp-3">
                    <MathRenderer text={q.question_text} />
                  </div>
                  
                  {q.topic?.name && (
                    <span className="text-[10px] text-slate-500 font-medium block">
                      Topic: {q.topic.name}
                    </span>
                  )}
                </div>

                <Link
                  href={`/pyqs/practice?qid=${q.id}`}
                  className="w-full py-2 rounded-xl bg-slate-100 hover:bg-brand-600 hover:text-white text-slate-800 font-bold text-xs text-center transition-all flex items-center justify-center space-x-1"
                >
                  <span>Solve Question</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. SECTION 2: LIVE MOCK TESTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-amber-600 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Full-Length Simulations</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              {isPersonalizedMode ? `${targetExamName} Live Mock Tests` : 'All-India Live Mock Tests'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              {isPersonalizedMode
                ? `CBT testing environment for ${targetExamName} with official negative marking and All-India percentile calculations.`
                : 'CBT testing environment across top competitive exams with official negative marking and All-India percentile calculations.'}
            </p>
          </div>
          <Link
            href="/mock-tests"
            className="inline-flex items-center space-x-1 text-xs sm:text-sm font-bold text-brand-600 hover:text-brand-700 shrink-0"
          >
            <span>Explore All Mocks</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {dataLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-6 rounded-2xl bg-white border border-slate-200 skeleton-shimmer h-48" />
            ))}
          </div>
        ) : isPersonalizedMode && !hasTargetMocks ? (
          <SectionComingSoon
            title="Content will be available soon"
            message={`Full-length CBT mock tests for ${targetExamName} are currently in development. Our testing engine will soon provide official timer simulations and percentile rankings.`}
            subMessage="You can still practice verified PYQs and topic drills in the meantime."
            icon={Clock}
            actionHref="/mock-tests"
            actionLabel="Explore Available All-India Mocks"
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayMocks.map((test) => (
              <div
                key={test.id}
                className="clay-card p-6 rounded-2xl bg-white border border-slate-200 hover:border-amber-300 transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg">
                      {test.exam?.name || (isPersonalizedMode ? targetExamName : 'All-India CBT Mock')}
                    </span>
                    <span className="text-xs font-bold text-slate-400">{test.duration_minutes} Mins</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 line-clamp-2">{test.title}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2">
                    {test.description || `Official CBT test series with ${test.total_marks || 200} marks and detailed analytics.`}
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-slate-100 text-xs text-slate-500">
                  <span>🎯 {test.total_marks || 200} Total Marks</span>
                  <span className="font-bold text-emerald-600">CBT Active</span>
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

      {/* 5. SECTION 3: SUBJECT-WISE & TOPIC-WISE DRILLS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-purple-600 text-xs font-bold uppercase tracking-wider mb-1">
              <Layers className="w-3.5 h-3.5" />
              <span>Granular Mastery</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              {isPersonalizedMode ? `${targetExamName} Subject & Topic Tests` : 'Subject & Topic Practice Drills'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              {isPersonalizedMode
                ? `Strengthen weak concepts in ${targetExamName} with high-yield chapter drills and instant feedback.`
                : 'Strengthen core concepts across Quantitative Aptitude, Reasoning, English, and General Awareness with instant feedback.'}
            </p>
          </div>
          <Link
            href={isPersonalizedMode ? `/pyqs/practice?exam=${targetExamSlug}&mode=adaptive` : '/pyqs/practice?mode=adaptive'}
            className="inline-flex items-center space-x-1.5 text-xs sm:text-sm font-bold text-purple-700 hover:text-purple-800 shrink-0"
          >
            <span>Launch Adaptive Feed</span>
            <Zap className="w-3.5 h-3.5 fill-purple-600" />
          </Link>
        </div>

        {isPersonalizedMode && !hasTargetPractice ? (
          <SectionComingSoon
            title="Content will be available soon"
            message={`Topic-level chapter drills and syllabus breakdown for ${targetExamName} are currently being compiled.`}
            subMessage="We're mapping high-yield exam sections to provide focused practice."
            icon={Layers}
            actionHref="/pyqs/practice?mode=adaptive"
            actionLabel="Launch General Adaptive Feed"
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {examSubjects.map((subj, idx) => (
              <div
                key={subj.id ? `${subj.id}-${idx}` : `${subj.slug || subj.name}-${idx}`}
                className="clay-card p-6 rounded-2xl bg-white border border-slate-200 hover:border-purple-300 transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold text-sm">
                    {idx + 1}
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{subj.name}</h3>

                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Core Topics:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(subj.topicNames || []).slice(0, 3).map((t, tIdx) => (
                        <span key={`${t}-${tIdx}`} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <Link
                  href={isPersonalizedMode ? `/pyqs/practice?exam=${targetExamSlug}&subject=${subj.slug || ''}` : `/pyqs/practice?subject=${subj.slug || ''}`}
                  className="w-full py-2 rounded-xl bg-purple-50 hover:bg-purple-600 hover:text-white text-purple-700 font-bold text-xs text-center transition-all flex items-center justify-center space-x-1"
                >
                  <span>Drill {subj.name}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6. SECTION 4: EXAM HUB & STUDY MATERIAL */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="p-8 sm:p-10 rounded-3xl bg-gradient-to-tr from-slate-900 via-brand-950 to-slate-900 text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold uppercase tracking-wider">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>{isPersonalizedMode ? 'Official Syllabus & Cutoffs' : 'Competitive Exam Hubs'}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              {isPersonalizedMode ? `${targetExamName} Exam Hub` : 'Competitive Examinations Hub'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {isPersonalizedMode
                ? `Explore the complete examination pattern, official notification details, tier/stage breakdown, previous year cutoffs, and recommended booklist for ${targetExamName}.`
                : 'Explore complete examination patterns, official notification details, tier/stage breakdown, previous year cutoffs, and recommended booklists across top competitive exams.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
            <Link
              href={isPersonalizedMode ? `/exams/${targetExamSlug}` : '/exams'}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs sm:text-sm shadow-md transition-all text-center flex items-center justify-center space-x-2"
            >
              <span>{isPersonalizedMode ? `Explore ${targetExamName} Hub` : 'Explore All Exams'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/study-material"
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs sm:text-sm transition-all text-center flex items-center justify-center space-x-2"
            >
              <BookMarked className="w-4 h-4 text-amber-300" />
              <span>Revision Notes</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 7. SECTION 5: DAILY CURRENT AFFAIRS & QUIZ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-indigo-600 text-xs font-bold uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Stay Ahead</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              {isPersonalizedMode ? `${targetExamName} Current Affairs & Speed Quiz` : 'Daily Current Affairs & Speed Quiz'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              {isPersonalizedMode
                ? `Verified daily national, economy, and exam-relevant current affairs for ${targetExamName}.`
                : 'Verified daily national, economy, and science updates with daily quiz testing.'}
            </p>
          </div>
          <Link
            href="/current-affairs"
            className="inline-flex items-center space-x-1 text-xs sm:text-sm font-bold text-brand-600 hover:text-brand-700 shrink-0"
          >
            <span>View All Current Affairs</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {isPersonalizedMode && !hasTargetCurrentAffairs ? (
          <SectionComingSoon
            title="Content will be available soon"
            message={`Targeted current affairs capsules and daily speed quizzes for ${targetExamName} are currently being curated.`}
            subMessage="Stay updated with our daily national and editorial roundups in the meantime."
            icon={Sparkles}
            actionHref="/current-affairs"
            actionLabel="View Daily Current Affairs Hub"
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayCurrentAffairs.slice(0, 3).map((ca) => (
              <div
                key={ca.id}
                className="clay-card p-6 rounded-2xl bg-white border border-slate-200/90 hover:border-indigo-300 transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                      {ca.category || 'National News'}
                    </span>
                    <span>{formatIndianDate(ca.published_date)}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 line-clamp-2">
                    {ca.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">
                    {ca.summary || ca.content}
                  </p>
                </div>

                <Link
                  href={`/current-affairs/${ca.slug}`}
                  className="pt-2 text-xs text-indigo-600 font-bold hover:underline inline-flex items-center space-x-1"
                >
                  <span>Read Full Analysis</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 8. SECTION 6: LIVE RECRUITMENT FORMS TRACKER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-rose-600 text-xs font-bold uppercase tracking-wider mb-1">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              <span>Application Deadlines</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              {isPersonalizedMode ? `${targetExamName} & Related Application Deadlines` : 'Live Recruitment Forms'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              {isPersonalizedMode
                ? `Active recruitment application windows and direct official application portals for ${targetExamName}.`
                : 'Active central and state recruitment application windows with direct official portal links.'}
            </p>
          </div>
          <Link
            href="/live-forms"
            className="inline-flex items-center space-x-1 text-xs sm:text-sm font-bold text-brand-600 hover:text-brand-700 shrink-0"
          >
            <span>View All Active Forms</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {isPersonalizedMode && !hasTargetForms ? (
          <SectionComingSoon
            title="Content will be available soon"
            message={`There are currently no open application windows for ${targetExamName}.`}
            subMessage="We continuously track official notification releases and will display live forms as soon as registration opens."
            icon={FileCheck}
            actionHref="/live-forms"
            actionLabel="View All Live Government Forms"
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayLiveForms.slice(0, 3).map((form) => {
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
                      {form.vacancies && (
                        <span>
                          🎯 {typeof form.vacancies === 'number' ? form.vacancies.toLocaleString() : form.vacancies}
                        </span>
                      )}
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

      {/* 9. MARKETING & FAQ SECTIONS (SHOWN ONLY FOR GUEST USERS) */}
      {!isAuthenticated && (
        <>
          {/* About TaiyariBook Section */}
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

          {/* FAQs Accordion */}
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
        </>
      )}

    </div>
  );
}

export default HomeClient;
