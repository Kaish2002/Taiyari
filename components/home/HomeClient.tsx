'use client';

import React, { useState, useEffect, useLayoutEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase/client';
import { ExamCategory, Exam, MockTest, CurrentAffairsItem, LiveForm, Question, Subject, Topic, UserDashboardSummary } from '@/lib/types';
import { useAuth } from '@/lib/context/AuthContext';
import {
  resolveCanonicalTargetExam,
  hasSectionContent,
  hasAnyExamContent,
  isContentMatchingExam,
  normalizeExamToken,
  CatalogContentData
} from '@/lib/utils/personalization';
import { HeroCarousel } from '@/components/home/hero/HeroCarousel';
import { LiveNotificationStrip } from '@/components/home/notifications/LiveNotificationStrip';
import { MemberHome } from '@/components/home/member/MemberHome';
import { PublicMarketingHomepage } from '@/components/home/guest/PublicMarketingHomepage';
import { GuestHero } from '@/components/home/guest/GuestHero';
import { ExamSelectionModal } from '@/components/exam/ExamSelectionModal';
import { isLaunchedExam } from '@/lib/exams/launchedExams';

// useLayoutEffect warns during server rendering
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function HomeClient() {
  const { profile, user, loading: authLoading, setIsProfileModalOpen, isAdmin } = useAuth();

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
  const [dataLoading, setDataLoading] = useState<boolean>(true);
  const [isGuestExamModalOpen, setIsGuestExamModalOpen] = useState<boolean>(false);

  // Authenticated User Dashboard Summary State
  const [dashboardData, setDashboardData] = useState<UserDashboardSummary | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState<boolean>(true);

  // The server can't know who is visiting, so it renders the public page (that is what search engines read).
  // A browser holding a session cookie swaps to the skeleton once JavaScript runs, so a signed-in
  // visitor can glimpse the public page first.
  const [maybeSignedIn, setMaybeSignedIn] = useState<boolean>(false);
  useIsomorphicLayoutEffect(() => {
    setMaybeSignedIn(/(?:^|; )(?:__client_uat(?:_[^=]+)?=[1-9]|sb-[^=]+-auth-token)/.test(document.cookie));
  }, []);

  // Guard against hanging auth loading skeleton (never block page for more than 1.2s)
  const [authWaitTimeout, setAuthWaitTimeout] = useState<boolean>(false);
  useEffect(() => {
    const timer = setTimeout(() => setAuthWaitTimeout(true), 1200);
    return () => clearTimeout(timer);
  }, []);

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
          supabase.from('live_forms').select('*').not('status', 'in', '("draft","archived")').order('application_last_date', { ascending: true }),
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

  // 3. Fetch Authenticated Dashboard Summary strictly for Logged-In User
  useEffect(() => {
    let isCancelled = false;

    if (!authLoading && user && profile) {
      setDashboardLoading(true);
      fetch('/api/user/dashboard-summary', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!isCancelled && data && data.authenticated) {
            setDashboardData(data);
          }
        })
        .catch((err) => {
          console.error('Error fetching dashboard summary:', err);
        })
        .finally(() => {
          if (!isCancelled) {
            setDashboardLoading(false);
          }
        });
    } else if (!authLoading && !user) {
      setDashboardData(null);
      setDashboardLoading(false);
    }

    return () => {
      isCancelled = true;
    };
  }, [authLoading, user?.id, profile?.target_exams?.[0]]);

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

  // 4. User & Target Exam Resolution
  const isAuthenticated = Boolean(!authLoading && user && profile);
  const canonicalTarget = resolveCanonicalTargetExam(profile?.target_exams, exams);
  const hasTargetExam = Boolean(isAuthenticated && canonicalTarget);
  const primaryTargetExam = hasTargetExam ? canonicalTarget?.exam || null : null;
  const targetExamName = hasTargetExam ? canonicalTarget?.canonicalName || '' : '';
  const targetExamSlug = hasTargetExam ? canonicalTarget?.canonicalSlug || '' : '';

  // 5. Content Availability Checks
  const catalogData: CatalogContentData = useMemo(() => ({
    mockTests,
    pyqQuestions: enrichedQuestions,
    examSections,
    currentAffairs,
    liveForms,
  }), [mockTests, enrichedQuestions, examSections, currentAffairs, liveForms]);

  const hasTargetMocks = useMemo(() => hasSectionContent(primaryTargetExam, 'mocks', catalogData), [primaryTargetExam, catalogData]);
  const hasAnyContent = useMemo(() => hasAnyExamContent(primaryTargetExam, catalogData), [primaryTargetExam, catalogData]);
  const isPersonalizedMode = Boolean(hasTargetExam && hasAnyContent);
  const showTargetBadge = Boolean(hasTargetExam && targetExamName);

  // 6. Mock Tests Selection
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

  const genericFeaturedMock = useMemo(() => {
    if (!mockTests || mockTests.length === 0) return null;
    const dayIndex = typeof window !== 'undefined' ? (new Date().getDate() % mockTests.length) : 0;
    return mockTests[dayIndex] || mockTests[0] || null;
  }, [mockTests]);

  const heroMockCandidate = isPersonalizedMode
    ? (targetMocks[0] || null)
    : genericFeaturedMock;

  const displayMocks = isPersonalizedMode ? targetMocks.slice(0, 3) : mockTests.slice(0, 3);

  // 7. PYQ Selection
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

  const genericPYQs = useMemo(() => {
    if (!enrichedQuestions || enrichedQuestions.length === 0) return [];
    const heroExamId = genericFeaturedMock?.exam_id;
    const nonHeroExamQuestions = enrichedQuestions.filter((q) => q.exam_id !== heroExamId);
    const heroExamQuestions = enrichedQuestions.filter((q) => q.exam_id === heroExamId);
    return [...nonHeroExamQuestions, ...heroExamQuestions].slice(0, 4);
  }, [enrichedQuestions, genericFeaturedMock]);

  const displayPYQs = isPersonalizedMode ? targetPYQs.slice(0, 4) : genericPYQs;

  // 8. Practice / Subjects & Topics
  let examSubjects: { id?: string; name: string; slug?: string; topicNames: string[] }[] = [];

  // Signed-in users with a target exam only ever see that exam's sections (never the SSC defaults).
  if (hasTargetExam && primaryTargetExam) {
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
    examSubjects = [
      { name: 'Quantitative Aptitude', slug: 'quantitative-aptitude', topicNames: ['Percentage & Profit-Loss', 'Ratio & Proportion', 'Algebra'] },
      { name: 'Reasoning & Intelligence', slug: 'reasoning', topicNames: ['Coding-Decoding', 'Blood Relations', 'Syllogism'] },
      { name: 'English Comprehension', slug: 'english-comprehension', topicNames: ['Grammar & Error Spotting', 'Reading Comprehension'] },
      { name: 'General Awareness', slug: 'general-awareness', topicNames: ['Polity & Constitution', 'Modern Indian History'] },
    ];
  }

  // 9. Current Affairs Selection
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

  // 10. Live Forms Selection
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

  const displayLiveForms = useMemo(() => {
    if (isPersonalizedMode && targetLiveForms.length > 0) {
      return targetLiveForms;
    }
    const todayStr = new Date().toISOString().split('T')[0];
    const active = liveForms.filter((f) => !f.application_last_date || f.application_last_date >= todayStr);
    return active.length > 0 ? active : liveForms;
  }, [isPersonalizedMode, targetLiveForms, liveForms]);

  // Guests (signed out, auth resolved) get the conversion-focused hero; the CMS carousel moves lower.
  const isGuestView = !isAuthenticated && (!authLoading || !maybeSignedIn || authWaitTimeout);

  const heroCarousel = (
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
  );

  const featuredSlot = (
    <section aria-label="Featured" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-3xl">{heroCarousel}</div>
    </section>
  );

  // Guests only see launched exams (SSC, UPSC CSE, NEET UG); members keep their own targets.
  const launchedExams = exams.filter((e) => isLaunchedExam(e));

  return (
    <div className={`${isAuthenticated ? '' : 'space-y-14 sm:space-y-20 lg:space-y-24'} pb-20`}>
      {isAuthenticated ? (
        /* SIGNED IN: personal workspace in the same design language as the guest page */
        <>
          <MemberHome
            profile={profile}
            exams={exams}
            hasTargetExam={hasTargetExam}
            targetExamName={targetExamName}
            targetExamSlug={targetExamSlug}
            isPersonalizedMode={isPersonalizedMode}
            onOpenExamSelector={() => setIsProfileModalOpen(true)}
            dashboardData={dashboardData}
            isLoading={dashboardLoading}
            displayPYQs={displayPYQs}
            displayMocks={displayMocks}
            examSubjects={examSubjects}
            displayCurrentAffairs={displayCurrentAffairs}
            displayLiveForms={displayLiveForms}
            targetMockCount={targetMocks.length}
            notificationSlot={<LiveNotificationStrip />}
          />
        </>
      ) : !isGuestView ? (
        /* Auth still resolving: light skeleton (no dark carousel flash) */
        <section className="bg-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 space-y-5">
              <div className="h-7 w-48 rounded-full bg-slate-100 animate-pulse" />
              <div className="h-12 w-4/5 rounded-xl bg-slate-100 animate-pulse" />
              <div className="h-12 w-3/5 rounded-xl bg-slate-100 animate-pulse" />
              <div className="h-12 w-52 rounded-xl bg-slate-100 animate-pulse" />
            </div>
            <div className="lg:col-span-5 h-64 rounded-3xl bg-slate-100 animate-pulse" />
          </div>
        </section>
      ) : (
        /* SIGNED OUT: public marketing homepage */
        <>
          <div>
            <GuestHero exams={launchedExams} liveForms={displayLiveForms} onBrowseAllExams={() => setIsGuestExamModalOpen(true)} />
            <LiveNotificationStrip />
          </div>
          <PublicMarketingHomepage
            displayPYQs={displayPYQs}
            displayMocks={displayMocks}
            examSubjects={examSubjects}
            displayLiveForms={displayLiveForms}
            displayCurrentAffairs={displayCurrentAffairs}
            exams={launchedExams}
            featuredSlot={featuredSlot}
          />
          <ExamSelectionModal
            isOpen={isGuestExamModalOpen}
            onClose={() => setIsGuestExamModalOpen(false)}
            intent="practice"
            exams={launchedExams}
          />
        </>
      )}
    </div>
  );
}

export default HomeClient;
