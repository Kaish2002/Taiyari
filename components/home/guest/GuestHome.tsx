'use client';

import { useEffect, useMemo, useState } from 'react';
import { HeroCarousel } from '@/components/home/hero/HeroCarousel';
import { LiveNotificationStrip } from '@/components/home/notifications/LiveNotificationStrip';
import { GuestHero } from '@/components/home/guest/GuestHero';
import { PublicMarketingHomepage } from '@/components/home/guest/PublicMarketingHomepage';
import { ExamSelectionModal } from '@/components/exam/ExamSelectionModal';
import { useAuth } from '@/lib/context/AuthContext';
import { isLaunchedExam } from '@/lib/exams/launchedExams';
import { supabase } from '@/lib/supabase/client';
import type { CurrentAffairsItem, Exam, LiveForm, MockTest, Question, Subject, Topic } from '@/lib/types';

const EXAM_SUBJECTS = [
  { name: 'Quantitative Aptitude', slug: 'quantitative-aptitude', topicNames: ['Percentage & Profit-Loss', 'Ratio & Proportion', 'Algebra'] },
  { name: 'Reasoning & Intelligence', slug: 'reasoning', topicNames: ['Coding-Decoding', 'Blood Relations', 'Syllogism'] },
  { name: 'English Comprehension', slug: 'english-comprehension', topicNames: ['Grammar & Error Spotting', 'Reading Comprehension'] },
  { name: 'General Awareness', slug: 'general-awareness', topicNames: ['Polity & Constitution', 'Modern Indian History'] },
];

/** The public home page. The server renders it too, so it is what search engines read. */
export function GuestHome() {
  const { setIsProfileModalOpen, isAdmin } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [mockTests, setMockTests] = useState<MockTest[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [currentAffairs, setCurrentAffairs] = useState<CurrentAffairsItem[]>([]);
  const [liveForms, setLiveForms] = useState<LiveForm[]>([]);
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [examRes, mockRes, subjRes, topRes, caRes, formRes] = await Promise.all([
          supabase.from('exams').select('*, category:exam_categories(*)').eq('active', true).order('name', { ascending: true }),
          supabase.from('mock_tests').select('*, exam:exams(*)').eq('status', 'published').order('created_at', { ascending: false }),
          supabase.from('subjects').select('*').order('name', { ascending: true }),
          supabase.from('topics').select('*').order('display_order', { ascending: true }),
          supabase.from('current_affairs').select('*').order('published_date', { ascending: false }).limit(6),
          supabase.from('live_forms').select('*').not('status', 'in', '("draft","archived")').order('application_last_date', { ascending: true }),
        ]);
        if (examRes.data) setExams(examRes.data);
        if (mockRes.data) setMockTests(mockRes.data);
        if (subjRes.data) setSubjects(subjRes.data);
        if (topRes.data) setTopics(topRes.data);
        if (caRes.data) setCurrentAffairs(caRes.data);
        if (formRes.data) setLiveForms(formRes.data);
      } catch (err) {
        console.error('Error fetching homepage data:', err);
      }
    };
    load();

    let isCurrent = true;
    fetch('/api/feed', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => { if (isCurrent && Array.isArray(body?.questions)) setQuestions(body.questions); })
      .catch((err) => console.error('Error fetching question feed:', err));
    return () => { isCurrent = false; };
  }, []);

  const featuredMock = useMemo(() => {
    if (mockTests.length === 0) return null;
    const dayIndex = typeof window !== 'undefined' ? new Date().getDate() % mockTests.length : 0;
    return mockTests[dayIndex];
  }, [mockTests]);

  // Four questions, first those of other exams than the featured mock test
  const displayPYQs = useMemo(() => {
    const named = questions.map((q) => ({
      ...q,
      exam: q.exam || exams.find((e) => e.id === q.exam_id),
      subject: q.subject || subjects.find((s) => s.id === q.subject_id),
      topic: q.topic || topics.find((t) => t.id === q.topic_id),
    }));
    const isFeatured = (q: Question) => q.exam_id === featuredMock?.exam_id;
    return [...named.filter((q) => !isFeatured(q)), ...named.filter(isFeatured)].slice(0, 4);
  }, [questions, exams, subjects, topics, featuredMock]);

  const displayLiveForms = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const active = liveForms.filter((f) => !f.application_last_date || f.application_last_date >= today);
    return active.length > 0 ? active : liveForms;
  }, [liveForms]);

  // Only launched exams (SSC, UPSC CSE, NEET UG)
  const launchedExams = exams.filter((e) => isLaunchedExam(e));

  return (
    <div className="space-y-14 sm:space-y-20 lg:space-y-24 pb-20">
      <div>
        <GuestHero exams={launchedExams} liveForms={displayLiveForms} onBrowseAllExams={() => setIsExamModalOpen(true)} />
        <LiveNotificationStrip />
      </div>
      <PublicMarketingHomepage
        displayPYQs={displayPYQs}
        displayMocks={mockTests.slice(0, 3)}
        examSubjects={EXAM_SUBJECTS}
        displayLiveForms={displayLiveForms}
        displayCurrentAffairs={currentAffairs}
        exams={launchedExams}
        featuredSlot={
          <section aria-label="Featured" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="overflow-hidden rounded-3xl">
              <HeroCarousel
                showTargetBadge={false}
                targetExamName="SSC CGL"
                targetExamSlug="ssc-cgl"
                isPersonalizedMode={false}
                hasTargetMocks={false}
                heroMockCandidate={featuredMock}
                setIsProfileModalOpen={setIsProfileModalOpen}
                isAdmin={isAdmin}
              />
            </div>
          </section>
        }
      />
      <ExamSelectionModal isOpen={isExamModalOpen} onClose={() => setIsExamModalOpen(false)} intent="practice" exams={launchedExams} />
    </div>
  );
}
