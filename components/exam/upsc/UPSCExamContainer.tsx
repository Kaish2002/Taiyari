'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Calculator, FileClock, Landmark, MonitorPlay, Target } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { LiveForm, Question, PYQPaper, MockTest } from '@/lib/types';
import { ExamPYQShowcase, fetchExamHubPyqData } from '../ExamPYQShowcase';
import { ExamPracticeAndMocksShowcase, fetchExamPracticeAndMocksData } from '../ExamPracticeAndMocksShowcase';
import { PublicPracticeSetItem } from '@/components/practice-sets/PracticeSetsCatalogClient';
import { UPSCHero } from './UPSCHero';
import { UPSCJourney } from './UPSCJourney';
import { UPSCQuickStructure } from './UPSCQuickStructure';
import { UPSCPrelimsSection } from './UPSCPrelimsSection';
import { UPSCMainsSection } from './UPSCMainsSection';
import { UPSCOptionalSubjects } from './UPSCOptionalSubjects';
import { UPSCStudyResources } from './UPSCStudyResources';
import { UPSCCurrentAffairs } from './UPSCCurrentAffairs';
import { UPSCSyllabus } from './UPSCSyllabus';
import { UPSCOfficialInfo } from './UPSCOfficialInfo';
import { UPSCImportantDates } from './UPSCImportantDates';
import { UPSCCutoffTrends } from './UPSCCutoffTrends';
import { UPSCFAQs } from './UPSCFAQs';
import { UPSCCTA } from './UPSCCTA';
import { ExamLiveForms } from '../ExamLiveForms';
import { ExamSectionNav, type ExamNavItem } from '../shared/ExamSectionNav';
import { ExamPracticeBanner } from '../shared/ExamPracticeBanner';
import { PRACTICE_LIVE, EXAM_SUBJECTS, mockTestsHref, pyqHref, subjectHref } from '@/lib/practice/practiceLinks';
import { EXAM_THEMES } from '../shared/examThemes';
import { RevealOnScroll } from '../shared/RevealOnScroll';

const NAV_ITEMS: ExamNavItem[] = [
  { id: 'upsc-stages', label: 'Stages' },
  { id: 'upsc-pattern', label: 'Pattern' },
  { id: 'prelims-section', label: 'Prelims' },
  { id: 'upsc-mocks', label: 'Mock tests' },
  { id: 'mains-section', label: 'Mains' },
  { id: 'optional-section', label: 'Optionals' },
  { id: 'syllabus-section', label: 'Syllabus' },
  { id: 'cutoffs-section', label: 'Cut-offs' },
  { id: 'upsc-pyqs', label: 'PYQs' },
  { id: 'official-info-section', label: 'Eligibility' },
  { id: 'current-affairs-section', label: 'Current affairs' },
  { id: 'upsc-faqs', label: 'FAQs' },
];

const ANCHOR = 'scroll-mt-28 sm:scroll-mt-32 lg:scroll-mt-36';
const theme = EXAM_THEMES.upsc;

export const UPSCExamContainer: React.FC = () => {
  const [liveForms, setLiveForms] = useState<LiveForm[]>([]);
  const [pyqs, setPyqs] = useState<Question[]>([]);
  const [pyqPapers, setPyqPapers] = useState<PYQPaper[]>([]);
  const [practiceSets, setPracticeSets] = useState<PublicPracticeSetItem[]>([]);
  const [mockTests, setMockTests] = useState<MockTest[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const upscExamId = '22222222-2222-2222-2222-222222222214';
        const [formsRes, pyqData, practiceData] = await Promise.all([
          supabase
            .from('live_forms')
            .select('*')
            .in('category', ['UPSC', 'Other'])
            .not('status', 'in', '("draft","archived")')
            .order('application_last_date', { ascending: true })
            .limit(3),
          fetchExamHubPyqData(supabase, upscExamId),
          fetchExamPracticeAndMocksData(supabase, upscExamId),
        ]);
        if (!cancelled && formsRes.data && formsRes.data.length > 0) setLiveForms(formsRes.data);
        if (!cancelled) {
          setPyqs(pyqData.questions);
          setPyqPapers(pyqData.papers);
          setPracticeSets(practiceData.practiceSets);
          setMockTests(practiceData.mockTests);
        }
      } catch (err) {
        console.error('Error fetching UPSC live data:', err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const jumpTo = useCallback((id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return (
    <div className={`${theme.root} pb-24`}>
      <RevealOnScroll />
      <UPSCHero onJump={jumpTo} />
      <ExamSectionNav items={NAV_ITEMS} onJump={jumpTo} theme={theme} />

      <div className="mx-auto max-w-7xl space-y-10 px-4 pt-8 sm:px-6 lg:space-y-14 lg:px-8 lg:pt-12">
        <div id="upsc-stages" className={ANCHOR} data-reveal>
          <UPSCJourney />
        </div>
        <div id="upsc-pattern" className={ANCHOR} data-reveal>
          <UPSCQuickStructure />
        </div>
        <div id="prelims-section" className={ANCHOR} data-reveal>
          <UPSCPrelimsSection />
        </div>

        <div id="upsc-mocks" className={ANCHOR} data-reveal>
          <ExamPracticeBanner
            theme={theme}
            icon={MonitorPlay}
            eyebrow="Prelims mock tests"
            title="Sit a full Prelims paper under exam conditions"
            body="A two-hour GS Paper I with one-third negative marking, then a detailed score and topic breakdown."
            cta="Start mock"
            live={PRACTICE_LIVE.mocks}
            options={[
              { label: 'GS Paper I', href: mockTestsHref('upsc'), detail: '100 Qs · 200 marks · 2 hrs · −1/3' },
              { label: 'CSAT', href: mockTestsHref('upsc'), detail: '80 Qs · 200 marks · 2 hrs · qualifying 33%' },
            ]}
          />
          {(practiceSets.length > 0 || mockTests.length > 0) && (
            <div className="mt-8">
              <ExamPracticeAndMocksShowcase
                sectionId="upsc-live-practice-sets"
                examSlug="upsc"
                examName="UPSC CSE"
                emptyTitle="UPSC Practice Sets & Mock Tests"
                emptySubtitle=""
                practiceSets={practiceSets}
                mockTests={mockTests}
              />
            </div>
          )}
        </div>
        <div id="mains-section" className={ANCHOR} data-reveal>
          <UPSCMainsSection />
        </div>
        <div id="optional-section" className={ANCHOR} data-reveal>
          <UPSCOptionalSubjects />
        </div>
        <div id="syllabus-section" className={ANCHOR} data-reveal>
          <UPSCSyllabus />
        </div>

        <div data-reveal>
          <ExamPracticeBanner
            theme={theme}
            icon={Target}
            eyebrow="Subject practice"
            title="Practise GS and CSAT topic by topic"
            body="Polity, History, Geography, Economy, Environment and Science for GS — and comprehension, reasoning and maths for CSAT."
            cta="Practise"
            live={PRACTICE_LIVE.subjects}
            tiles={EXAM_SUBJECTS.upsc.map((sub) => ({
              name: sub.name,
              href: subjectHref('upsc', sub.slug),
              icon: sub.slug === 'csat' ? Calculator : Landmark,
              hint: sub.slug === 'csat' ? 'Paper II · qualifying' : 'Paper I · merit',
            }))}
          />
        </div>
        <div id="cutoffs-section" className={ANCHOR} data-reveal>
          <UPSCCutoffTrends />
        </div>

        <div id="upsc-pyqs" className={ANCHOR} data-reveal>
          <ExamPracticeBanner
            theme={theme}
            icon={FileClock}
            eyebrow="Previous year questions"
            title="Learn from a decade of Prelims papers"
            body="Year-wise GS Paper I and CSAT questions with explanations, so you see which themes UPSC keeps returning to."
            cta="Open PYQs"
            live={PRACTICE_LIVE.pyqs}
            options={[{ label: 'UPSC CSE', href: pyqHref('upsc') }]}
          />
          {(pyqs.length > 0 || pyqPapers.length > 0) && (
            <div className="mt-8">
              <ExamPYQShowcase
                sectionId="upsc-live-pyqs"
                examSlug="upsc"
                examName="UPSC CSE"
                title="Latest UPSC CSE PYQs"
                emptySubtitle=""
                questions={pyqs}
                papers={pyqPapers}
              />
            </div>
          )}
        </div>
        <div id="official-info-section" className={ANCHOR} data-reveal>
          <UPSCOfficialInfo />
        </div>
        <div data-reveal>
          <UPSCImportantDates />
        </div>


        <div id="current-affairs-section" className={ANCHOR} data-reveal>
          <UPSCCurrentAffairs />
        </div>
        <div id="study-resources-section" className={ANCHOR} data-reveal>
          <UPSCStudyResources />
        </div>

        {liveForms.length > 0 && (
          <div data-reveal>
            <ExamLiveForms forms={liveForms} examName="UPSC Civil Services" />
          </div>
        )}

        <div id="upsc-faqs" className={ANCHOR} data-reveal>
          <UPSCFAQs />
        </div>
        <div data-reveal>
          <UPSCCTA onJump={jumpTo} />
        </div>
      </div>
    </div>
  );
};

export default UPSCExamContainer;
