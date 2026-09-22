'use client';

import React from 'react';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

export const NEETMockTests: React.FC = () => {
  return (
    <section id="mock-tests-section" className="scroll-mt-20">
      <SectionComingSoon
        isEmbedded={true}
        title="NEET UG 2026 Mock Test Series"
        subtitle="Simulate real NTA examination conditions with 180 questions, 720 marks, 200 minutes, and +4 / -1 scoring across Physics, Chemistry, Botany, and Zoology. Full series is being prepared by our medical faculty."
        backUrl="/exams/neet"
        backText="Back to NEET Hub"
      />
    </section>
  );
};

export default NEETMockTests;
