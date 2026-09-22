'use client';

import React from 'react';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

export const SSCMockTests: React.FC = () => {
  return (
    <section id="ssc-mocks-section" className="scroll-mt-20">
      <SectionComingSoon
        isEmbedded={true}
        title="SSC Exam-Wise Mock Test Series"
        subtitle="Authentic computer-based CBT mock test series for SSC CGL, CHSL, MTS, GD, CPO, and JE are currently being prepared by our academic team with official timers and negative marking."
        backUrl="/exams/ssc"
        backText="Back to SSC Hub"
      />
    </section>
  );
};

export default SSCMockTests;
