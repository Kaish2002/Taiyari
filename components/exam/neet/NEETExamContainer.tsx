'use client';

import React, { useCallback } from 'react';
import { Atom, FileClock, FlaskConical, Leaf, MonitorPlay, Target } from 'lucide-react';
import { NEETHero } from './NEETHero';
import { NEETSubjectPreparation } from './NEETSubjectPreparation';
import { NEETOfficialInfo } from './NEETOfficialInfo';
import { NEETCutoffTrends } from './NEETCutoffTrends';
import { NEETFAQs } from './NEETFAQs';
import { NEETCTA } from './NEETCTA';
import { ExamSectionNav, type ExamNavItem } from '../shared/ExamSectionNav';
import { ExamPracticeBanner } from '../shared/ExamPracticeBanner';
import { PRACTICE_LIVE, EXAM_SUBJECTS, mockTestsHref, pyqHref, subjectHref } from '@/lib/practice/practiceLinks';
import { EXAM_THEMES } from '../shared/examThemes';
import { RevealOnScroll } from '../shared/RevealOnScroll';

const NAV_ITEMS: ExamNavItem[] = [
  { id: 'official-info-section', label: 'Pattern & eligibility' },
  { id: 'neet-mocks', label: 'Mock tests' },
  { id: 'subject-prep-section', label: 'Subjects & chapters' },
  { id: 'cutoff-section', label: 'Cut-offs' },
  { id: 'neet-pyqs', label: 'PYQs' },
  { id: 'neet-faqs', label: 'FAQs' },
];

const ANCHOR = 'scroll-mt-28 sm:scroll-mt-32 lg:scroll-mt-36';
const theme = EXAM_THEMES.neet;
const SUBJECT_ICONS: Record<string, React.ElementType> = { physics: Atom, chemistry: FlaskConical, biology: Leaf };
const SUBJECT_HINTS: Record<string, string> = { physics: '45 Qs · 180 marks', chemistry: '45 Qs · 180 marks', biology: '90 Qs · 360 marks' };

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
        <div id="neet-mocks" className={ANCHOR} data-reveal>
          <ExamPracticeBanner
            theme={theme}
            icon={MonitorPlay}
            eyebrow="Full mock tests"
            title="Rehearse the full 3-hour NEET paper"
            body="All four subjects with +4 / −1 marking and a section-wise report showing where marks slipped."
            cta="Start mock"
            live={PRACTICE_LIVE.mocks}
            options={[{ label: 'NEET UG', href: mockTestsHref('neet'), detail: '180 Qs · 720 marks · 3 hrs · +4 / −1' }]}
          />
        </div>
        <div id="subject-prep-section" className={ANCHOR} data-reveal>
          <NEETSubjectPreparation />
        </div>
        <div data-reveal>
          <ExamPracticeBanner
            theme={theme}
            icon={Target}
            eyebrow="Subject practice"
            title="Practise chapter-wise, NCERT first"
            body="Pick a subject and work through its NCERT chapters with questions at NEET level and step-by-step solutions."
            cta="Practise"
            live={PRACTICE_LIVE.subjects}
            tiles={EXAM_SUBJECTS.neet.map((sub) => ({
              name: sub.name,
              href: subjectHref('neet', sub.slug),
              icon: SUBJECT_ICONS[sub.slug] ?? Target,
              hint: SUBJECT_HINTS[sub.slug],
            }))}
          />
        </div>
        <div id="cutoff-section" className={ANCHOR} data-reveal>
          <NEETCutoffTrends />
        </div>
        <div id="neet-pyqs" className={ANCHOR} data-reveal>
          <ExamPracticeBanner
            theme={theme}
            icon={FileClock}
            eyebrow="Previous year questions"
            title="Solve past NEET papers, chapter by chapter"
            body="Physics, Chemistry, Botany and Zoology questions from previous NEET exams, checked against NTA answer keys."
            cta="Open PYQs"
            live={PRACTICE_LIVE.pyqs}
            options={[{ label: 'NEET UG', href: pyqHref('neet') }]}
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
