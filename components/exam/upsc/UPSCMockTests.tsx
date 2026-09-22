'use client';

import React from 'react';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

export const UPSCMockTests: React.FC = () => {
  return (
    <section id="mock-tests-section" className="scroll-mt-20">
      <SectionComingSoon
        isEmbedded={true}
        title="UPSC CSE 2026 Mock Test Series"
        subtitle="Simulate actual UPSC examination conditions with timed Prelims GS 1 & CSAT CBT tests and Mains descriptive answer-writing drills with model evaluation frameworks. Currently in development."
        backUrl="/exams/upsc"
        backText="Back to UPSC Hub"
      />
    </section>
  );
};

export default UPSCMockTests;
