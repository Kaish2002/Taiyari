'use client';

import React, { useCallback } from 'react';
import { FileText, Target, Timer } from 'lucide-react';
import { NEETHero } from './NEETHero';
import { NEETSubjectPreparation } from './NEETSubjectPreparation';
import { NEETOfficialInfo } from './NEETOfficialInfo';
import { NEETCutoffTrends } from './NEETCutoffTrends';
import { NEETFAQs } from './NEETFAQs';
import { NEETCTA } from './NEETCTA';
import { ExamSectionNav, type ExamNavItem } from '../shared/ExamSectionNav';
import { ExamComingSoonStrip } from '../shared/ExamComingSoonStrip';
import { EXAM_THEMES } from '../shared/examThemes';
import { RevealOnScroll } from '../shared/RevealOnScroll';

const NAV_ITEMS: ExamNavItem[] = [
  { id: 'official-info-section', label: 'Pattern & eligibility' },
  { id: 'subject-prep-section', label: 'Subjects & chapters' },
  { id: 'cutoff-section', label: 'Cut-offs' },
  { id: 'neet-practice', label: 'Practice' },
  { id: 'neet-faqs', label: 'FAQs' },
];

const ANCHOR = 'scroll-mt-28 sm:scroll-mt-32 lg:scroll-mt-36';
const theme = EXAM_THEMES.neet;

export const NEETExamContainer: React.FC = () => {
  const jumpTo = useCallback((id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return (
    <div className={`${theme.root} bg-slate-50/60 pb-24`}>
      <RevealOnScroll />
      <NEETHero onJump={jumpTo} />
      <ExamSectionNav items={NAV_ITEMS} onJump={jumpTo} theme={theme} />

      <div className="mx-auto max-w-7xl space-y-10 px-4 pt-8 sm:px-6 lg:space-y-14 lg:px-8 lg:pt-12">
        <div id="official-info-section" className={ANCHOR} data-reveal>
          <NEETOfficialInfo />
        </div>
        <div id="subject-prep-section" className={ANCHOR} data-reveal>
          <NEETSubjectPreparation />
        </div>
        <div id="cutoff-section" className={ANCHOR} data-reveal>
          <NEETCutoffTrends />
        </div>
        <div id="neet-practice" className={ANCHOR} data-reveal>
          <ExamComingSoonStrip
            theme={theme}
            title="NEET practice is being prepared"
            description="Every question is matched to its NCERT chapter and checked against the official answer key."
            items={[
              { icon: FileText, title: 'Chapter-wise PYQs', body: 'Physics, Chemistry, Botany and Zoology from past NEET papers.' },
              { icon: Timer, title: 'Full mock tests', body: '180 questions, 720 marks, 3 hours, +4 / −1 — like the real paper.' },
              { icon: Target, title: 'Daily NCERT drill', body: 'A short set of high-yield questions every day.' },
            ]}
          />
        </div>
        <div id="neet-faqs" className={ANCHOR} data-reveal>
          <NEETFAQs />
        </div>
        <div data-reveal>
          <NEETCTA onJump={jumpTo} />
        </div>
      </div>
    </div>
  );
};

export default NEETExamContainer;
