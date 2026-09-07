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
import { HeroCarousel } from '@/components/home/hero/HeroCarousel';
import { MobilePreparationLauncher } from '@/components/home/mobile/MobilePreparationLauncher';
import { DesktopPreparationDashboard } from '@/components/home/desktop/DesktopPreparationDashboard';
import { MobilePYQCard } from '@/components/home/mobile/MobilePYQCard';
import { MobileMockCard } from '@/components/home/mobile/MobileMockCard';
import { MobileSubjectCard } from '@/components/home/mobile/MobileSubjectCard';
import { MobileLiveFormCard } from '@/components/home/mobile/MobileLiveFormCard';
import { MobileCurrentAffairsCard } from '@/components/home/mobile/MobileCurrentAffairsCard';

export function HomeClient() {
  const { profile, user, setIsProfileModalOpen, isAdmin } = useAuth();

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
    <div className="space-y-8 sm:space-y-12 lg:space-y-20 pb-20">
      
      {/* 0. HERO SECTION (HERO CAROUSEL FOR LAPTOP & PHONE VIEW) */}
      <HeroCarousel
        showTargetBadge={showTargetBadge}
        targetExamName={targetExamName || 'SSC CGL'}
        targetExamSlug={targetExamSlug || 'ssc-cgl'}
        isPersonalizedMode={isPersonalizedMode}
        hasTargetMocks={hasTargetMocks}
        heroMockCandidate={heroMockCandidate}
        setIsProfileModalOpen={setIsProfileModalOpen}
        isAdmin={isAdmin}
      />

      {/* 1. MOBILE PREPARATION LAUNCHER (< 768px) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 md:hidden">
        <MobilePreparationLauncher
          profile={profile}
          targetExamName={targetExamName || 'SSC CGL'}
          targetExamSlug={targetExamSlug || 'ssc-cgl'}
          isPersonalizedMode={isPersonalizedMode}
          hasTargetExam={hasTargetExam}
          onOpenExamSelector={() => setIsProfileModalOpen(true)}
          mockTestCount={mockTests.length}
          liveForms={displayLiveForms}
          currentAffairs={displayCurrentAffairs}
        />
      </section>

      {/* 2. DESKTOP PREPARATION DASHBOARD (>= 768px) */}
      <DesktopPreparationDashboard
        profile={profile}
        targetExamName={targetExamName || 'SSC CGL'}
        targetExamSlug={targetExamSlug || 'ssc-cgl'}
        isPersonalizedMode={isPersonalizedMode}
        hasTargetExam={hasTargetExam}
        onOpenExamSelector={() => setIsProfileModalOpen(true)}
        mockTests={mockTests}
        displayPYQs={displayPYQs}
        displayMocks={displayMocks}
        examSubjects={examSubjects}
        displayCurrentAffairs={displayCurrentAffairs}
        displayLiveForms={displayLiveForms}
        exams={exams}
      />

      {/* 9. MARKETING & FAQ SECTIONS (SHOWN ONLY FOR GUEST USERS) */}
      {!isAuthenticated && (
        <>
          {/* About TaiyariBook Section (Hidden on Mobile, Displayed on Tablet/Desktop) */}
          <section className="hidden md:block max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="p-5 sm:p-8 lg:p-12 rounded-3xl bg-gradient-to-tr from-slate-900 via-brand-950 to-slate-900 text-white shadow-xl space-y-6 sm:space-y-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-2">
                  <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>About TaiyariBook</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight leading-tight">
                    Designed for Serious Aspirants. Zero Clutter.
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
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

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-5 text-xs sm:text-sm">
                <div className="p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">
                    <FileText className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-white text-sm">100% Verified Shift PYQs</h3>
                  <p className="text-slate-400 text-xs leading-relaxed">
                    Every previous year question is sourced directly from authentic government examination shifts and cross-verified against official final answer keys.
                  </p>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                    <Clock className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-white text-sm">Authentic CBT Simulation</h3>
                  <p className="text-slate-400 text-xs leading-relaxed">
                    Mirrors official TCS/SSC and IBPS testing engines with section timers, palette states, negative marking schemes, and question weightages.
                  </p>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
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
          <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4 sm:space-y-8 pt-2 sm:pt-4">
            <div className="text-center space-y-1 sm:space-y-2">
              <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] sm:text-xs font-bold uppercase">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Got Questions?</span>
              </div>
              <h2 className="text-lg sm:text-2xl lg:text-3xl font-black text-slate-900">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="space-y-2 sm:space-y-3">
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-xl sm:rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden transition-all"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full p-3.5 sm:p-5 text-left flex items-center justify-between gap-3 select-none hover:bg-slate-50/60 transition-colors"
                    >
                      <h4 className="text-xs sm:text-base font-bold text-slate-900">{faq.q}</h4>
                      <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-brand-600' : ''}`} />
                    </button>
                    {isOpen && (
                      <div className="px-3.5 pb-3.5 sm:px-5 sm:pb-5 pt-0.5 sm:pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 animate-in fade-in duration-150">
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
