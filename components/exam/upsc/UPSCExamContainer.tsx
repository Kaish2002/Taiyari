'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { FileText, PenLine, Timer } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { LiveForm } from '@/lib/types';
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
import { ExamComingSoonStrip } from '../shared/ExamComingSoonStrip';
import { EXAM_THEMES } from '../shared/examThemes';
import { RevealOnScroll } from '../shared/RevealOnScroll';

const NAV_ITEMS: ExamNavItem[] = [
  { id: 'upsc-stages', label: 'Stages' },
  { id: 'upsc-pattern', label: 'Pattern' },
  { id: 'prelims-section', label: 'Prelims' },
  { id: 'mains-section', label: 'Mains' },
  { id: 'optional-section', label: 'Optionals' },
  { id: 'syllabus-section', label: 'Syllabus' },
  { id: 'cutoffs-section', label: 'Cut-offs' },
  { id: 'official-info-section', label: 'Eligibility' },
  { id: 'current-affairs-section', label: 'Current affairs' },
  { id: 'upsc-faqs', label: 'FAQs' },
];

const ANCHOR = 'scroll-mt-28 sm:scroll-mt-32 lg:scroll-mt-36';
const theme = EXAM_THEMES.upsc;

export const UPSCExamContainer: React.FC = () => {
  const [liveForms, setLiveForms] = useState<LiveForm[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await supabase
          .from('live_forms')
          .select('*')
          .in('category', ['UPSC', 'Other'])
          .not('status', 'in', '("draft","archived")')
          .order('application_last_date', { ascending: true })
          .limit(3);
        if (!cancelled && data && data.length > 0) setLiveForms(data);
      } catch (err) {
        console.error('Error fetching UPSC live forms:', err);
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
        <div id="mains-section" className={ANCHOR} data-reveal>
          <UPSCMainsSection />
        </div>
        <div id="optional-section" className={ANCHOR} data-reveal>
          <UPSCOptionalSubjects />
        </div>
        <div id="syllabus-section" className={ANCHOR} data-reveal>
          <UPSCSyllabus />
        </div>
        <div id="cutoffs-section" className={ANCHOR} data-reveal>
          <UPSCCutoffTrends />
        </div>
        <div id="official-info-section" className={ANCHOR} data-reveal>
          <UPSCOfficialInfo />
        </div>
        <div data-reveal>
          <UPSCImportantDates />
        </div>

        <div id="upsc-practice" className={ANCHOR} data-reveal>
          <ExamComingSoonStrip
            theme={theme}
            title="UPSC practice is being prepared"
            description="Questions and model answers are reviewed against official papers before they go live."
            items={[
              { icon: FileText, title: 'Prelims PYQs', body: 'GS Paper I and CSAT questions, year by year, with explanations.' },
              { icon: Timer, title: 'Prelims mock tests', body: 'Full 100-question GS tests with the 1/3 negative marking.' },
              { icon: PenLine, title: 'Mains answer writing', body: 'Daily questions with word limits and model answer outlines.' },
            ]}
          />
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
