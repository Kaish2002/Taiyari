'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Question, Exam, PYQPaper, MockTest } from '@/lib/types';
import { ExamPYQShowcase, fetchExamHubPyqData } from '../ExamPYQShowcase';
import { ExamPracticeAndMocksShowcase, fetchExamPracticeAndMocksData } from '../ExamPracticeAndMocksShowcase';
import { PublicPracticeSetItem } from '@/components/practice-sets/PracticeSetsCatalogClient';
import { BookA, Brain, Calculator, FileClock, Globe2, MonitorPlay, Target } from 'lucide-react';
import { SSCHero } from './SSCHero';
import { ExamSectionNav, type ExamNavItem } from '../shared/ExamSectionNav';
import { ExamPracticeBanner } from '../shared/ExamPracticeBanner';
import { PRACTICE_LIVE, EXAM_SUBJECTS, mockTestsHref, pyqHref, subjectHref } from '@/lib/practice/practiceLinks';
import { EXAM_THEMES } from '../shared/examThemes';
import { RevealOnScroll } from '../shared/RevealOnScroll';
import { SSCExamCards } from './SSCExamCards';
import { SSCExamPatterns, isPatternTab, type SSCPatternTab } from './SSCExamPatterns';
import { SSCSyllabus } from './SSCSyllabus';
import { SSCCutoffTrends } from './SSCCutoffTrends';
import { SSCPostsAndVacancies } from './SSCPostsAndVacancies';
import { SSCExamComparison } from './SSCExamComparison';
import { SSCResources } from './SSCResources';
import { SSCOfficialUpdates } from './SSCOfficialUpdates';
import { SSCFAQs } from './SSCFAQs';
import { SSCCTA } from './SSCCTA';

const NAV_ITEMS: ExamNavItem[] = [
  { id: 'ssc-exams', label: 'Exams' },
  { id: 'ssc-pattern', label: 'Pattern' },
  { id: 'ssc-mocks', label: 'Mock tests' },
  { id: 'ssc-syllabus-section', label: 'Syllabus' },
  { id: 'ssc-cutoffs-section', label: 'Cut-offs' },
  { id: 'ssc-pyqs', label: 'PYQs' },
  { id: 'ssc-posts-section', label: 'Posts & pay' },
  { id: 'ssc-compare', label: 'Compare' },
  { id: 'ssc-resources-section', label: 'Resources' },
  { id: 'ssc-updates', label: 'Updates' },
  { id: 'ssc-faqs', label: 'FAQs' },
];

/** Offsets anchor jumps for the sticky site header + section nav. */
const ANCHOR = 'scroll-mt-28 sm:scroll-mt-32 lg:scroll-mt-36';
const theme = EXAM_THEMES.ssc;

const SSC_MOCKS = [
  { label: 'CGL', slug: 'ssc-cgl', detail: 'Tier-I · 100 Qs · 200 marks · 60 min · −0.50' },
  { label: 'CHSL', slug: 'ssc-chsl', detail: 'Tier-I · 100 Qs · 200 marks · 60 min · −0.50' },
  { label: 'MTS', slug: 'ssc-mts', detail: 'Session-I & II · 90 Qs · 270 marks' },
  { label: 'GD', slug: 'ssc-gd', detail: '80 Qs · 160 marks · 60 min · −0.25' },
  { label: 'CPO', slug: 'ssc-cpo', detail: 'Paper-I · 200 Qs · 200 marks · 2 hrs · −0.25' },
];
const SUBJECT_ICONS = [Calculator, Brain, BookA, Globe2];

export const SSCExamContainer: React.FC = () => {
  const [patternTab, setPatternTab] = useState<SSCPatternTab>('cgl');
  const [exams, setExams] = useState<Exam[]>([]);
  const [pyqs, setPyqs] = useState<Question[]>([]);
  const [pyqPapers, setPyqPapers] = useState<PYQPaper[]>([]);
  const [practiceSets, setPracticeSets] = useState<PublicPracticeSetItem[]>([]);
  const [mockTests, setMockTests] = useState<MockTest[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const sscExamId = '22222222-2222-2222-2222-222222222201';
        const [{ data }, pyqData, practiceData] = await Promise.all([
          supabase
            .from('exams')
            .select('*, category:exam_categories!inner(*)')
            .eq('category.slug', 'ssc')
            .eq('active', true)
            .neq('status', 'inactive')
            .order('display_order', { ascending: true }),
          fetchExamHubPyqData(supabase, sscExamId),
          fetchExamPracticeAndMocksData(supabase, sscExamId),
        ]);
        if (!cancelled && data && data.length > 0) setExams(data);
        if (!cancelled) {
          setPyqs(pyqData.questions);
          setPyqPapers(pyqData.papers);
          setPracticeSets(practiceData.practiceSets);
          setMockTests(practiceData.mockTests);
        }
      } catch (err) {
        console.error('Error fetching SSC exams:', err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const jumpTo = useCallback((id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleSelectExam = useCallback(
    (examId: string) => {
      if (isPatternTab(examId)) setPatternTab(examId);
      jumpTo('ssc-pattern');
    },
    [jumpTo]
  );

  return (
    <div className={`${theme.root} bg-slate-50/60 pb-24`}>
      <RevealOnScroll />
      <SSCHero onJump={jumpTo} />
      <ExamSectionNav items={NAV_ITEMS} onJump={jumpTo} theme={theme} />

      <div className="mx-auto max-w-7xl space-y-10 px-4 pt-8 sm:px-6 lg:space-y-14 lg:px-8 lg:pt-12">
        <div id="ssc-exams" className={ANCHOR} data-reveal>
          <SSCExamCards exams={exams} onSelectExam={handleSelectExam} />
        </div>

        <div id="ssc-pattern" className={ANCHOR} data-reveal>
          <SSCExamPatterns activeTab={patternTab} onChange={setPatternTab} />
        </div>

        <div id="ssc-mocks" className={ANCHOR} data-reveal>
          <ExamPracticeBanner
            theme={theme}
            icon={MonitorPlay}
            eyebrow="Mock tests"
            title="Take a full SSC mock in the real CBT interface"
            body="Same sections, timer and negative marking as the exam, with a score and section-wise analysis at the end."
            cta="Start mock"
            live={PRACTICE_LIVE.mocks}
            options={SSC_MOCKS.map((m) => ({ label: m.label, href: mockTestsHref(m.slug), detail: m.detail }))}
          />
          {(practiceSets.length > 0 || mockTests.length > 0) && (
            <div className="mt-8">
              <ExamPracticeAndMocksShowcase
                sectionId="ssc-live-practice-sets"
                examSlug="ssc"
                examName="SSC"
                emptyTitle="SSC Practice Sets & Mock Tests"
                emptySubtitle=""
                practiceSets={practiceSets}
                mockTests={mockTests}
              />
            </div>
          )}
        </div>

        <div id="ssc-syllabus-section" className={ANCHOR} data-reveal>
          <SSCSyllabus />
        </div>

        <div data-reveal>
          <ExamPracticeBanner
            theme={theme}
            icon={Target}
            eyebrow="Subject practice"
            title="Practise one subject at a time"
            body="Topic-wise questions for each SSC Tier-I subject, from easy to exam level, with explanations."
            cta="Practise"
            live={PRACTICE_LIVE.subjects}
            tiles={EXAM_SUBJECTS.ssc.map((sub, i) => ({
              name: sub.name,
              href: subjectHref('ssc-cgl', sub.slug),
              icon: SUBJECT_ICONS[i] ?? Target,
              hint: 'CGL Tier-I · 25 Qs',
            }))}
          />
        </div>

        <div id="ssc-cutoffs-section" className={ANCHOR} data-reveal>
          <SSCCutoffTrends />
        </div>

        <div id="ssc-pyqs" className={ANCHOR} data-reveal>
          <ExamPracticeBanner
            theme={theme}
            icon={FileClock}
            eyebrow="Previous year questions"
            title="Solve real SSC papers, shift by shift"
            body="Questions from past CGL, CHSL, MTS, GD and CPO shifts, checked against the official answer keys."
            cta="Open PYQs"
            live={PRACTICE_LIVE.pyqs}
            options={SSC_MOCKS.map((m) => ({ label: m.label, href: pyqHref(m.slug) }))}
          />
          {(pyqs.length > 0 || pyqPapers.length > 0) && (
            <div className="mt-8">
              <ExamPYQShowcase
                sectionId="ssc-live-pyqs"
                examSlug="ssc"
                examName="SSC"
                title="Latest SSC Shift PYQs"
                emptySubtitle=""
                questions={pyqs}
                papers={pyqPapers}
              />
            </div>
          )}
        </div>

        <div id="ssc-posts-section" className={ANCHOR} data-reveal>
          <SSCPostsAndVacancies />
        </div>

        <div id="ssc-compare" className={ANCHOR} data-reveal>
          <SSCExamComparison exams={exams} />
        </div>


        <div id="ssc-resources-section" className={ANCHOR} data-reveal>
          <SSCResources />
        </div>

        <div id="ssc-updates" className={ANCHOR} data-reveal>
          <SSCOfficialUpdates />
        </div>

        <div id="ssc-faqs" className={ANCHOR} data-reveal>
          <SSCFAQs />
        </div>

        <div data-reveal>
          <SSCCTA onJump={jumpTo} />
        </div>
      </div>
    </div>
  );
};

export default SSCExamContainer;
