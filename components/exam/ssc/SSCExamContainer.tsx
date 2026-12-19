'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Exam } from '@/lib/types';
import { FileText, Timer } from 'lucide-react';
import { SSCHero } from './SSCHero';
import { ExamSectionNav, type ExamNavItem } from '../shared/ExamSectionNav';
import { ExamComingSoonStrip } from '../shared/ExamComingSoonStrip';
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
  { id: 'ssc-syllabus-section', label: 'Syllabus' },
  { id: 'ssc-cutoffs-section', label: 'Cut-offs' },
  { id: 'ssc-posts-section', label: 'Posts & pay' },
  { id: 'ssc-compare', label: 'Compare' },
  { id: 'ssc-resources-section', label: 'Resources' },
  { id: 'ssc-updates', label: 'Updates' },
  { id: 'ssc-faqs', label: 'FAQs' },
];

/** Offsets anchor jumps for the sticky site header + section nav. */
const ANCHOR = 'scroll-mt-28 sm:scroll-mt-32 lg:scroll-mt-36';
const theme = EXAM_THEMES.ssc;

export const SSCExamContainer: React.FC = () => {
  const [patternTab, setPatternTab] = useState<SSCPatternTab>('cgl');
  const [exams, setExams] = useState<Exam[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await supabase
          .from('exams')
          .select('*, category:exam_categories!inner(*)')
          .eq('category.slug', 'ssc')
          .eq('active', true)
          .neq('status', 'inactive')
          .order('display_order', { ascending: true });
        if (!cancelled && data && data.length > 0) setExams(data);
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

        <div id="ssc-syllabus-section" className={ANCHOR} data-reveal>
          <SSCSyllabus />
        </div>

        <div id="ssc-cutoffs-section" className={ANCHOR} data-reveal>
          <SSCCutoffTrends />
        </div>

        <div id="ssc-posts-section" className={ANCHOR} data-reveal>
          <SSCPostsAndVacancies />
        </div>

        <div id="ssc-compare" className={ANCHOR} data-reveal>
          <SSCExamComparison exams={exams} />
        </div>

        <div data-reveal>
          <ExamComingSoonStrip
            theme={theme}
            title="SSC practice is being prepared"
            description="Every question is checked against the official answer key before it goes live."
            items={[
              { icon: FileText, title: 'Shift-wise PYQs', body: 'CGL, CHSL, MTS, GD, CPO and JE papers with answer keys and solutions.' },
              { icon: Timer, title: 'CBT mock tests', body: 'Full-length tests with the real timer, sections and negative marking.' },
            ]}
          />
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
