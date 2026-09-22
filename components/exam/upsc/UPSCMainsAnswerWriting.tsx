'use client';

import React from 'react';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

export const UPSCMainsAnswerWriting: React.FC = () => {
  return (
    <section id="answer-writing-section" className="scroll-mt-20">
      <SectionComingSoon
        isEmbedded={true}
        title="UPSC Mains Daily Answer Writing & Evaluation"
        subtitle="Practice structured GS and Essay answer writing with real word limits, timer countdowns, model topper answers, and committee citation rubrics. Currently in development."
        backUrl="/exams/upsc"
        backText="Back to UPSC Hub"
      />
    </section>
  );
};

export default UPSCMainsAnswerWriting;
