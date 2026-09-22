'use client';

import React from 'react';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

export const CUETMockTests: React.FC = () => {
  return (
    <section id="mock-tests-section" className="scroll-mt-20">
      <SectionComingSoon
        isEmbedded={true}
        title="CUET UG 2026 Mock Test Series"
        subtitle="Simulate real NTA examination conditions with 50 questions, 60 minutes, and +5 / -1 scoring across Language Section, NCERT Domain Subjects, and General Aptitude Test (GAT). Currently in development."
        backUrl="/exams/cuet"
        backText="Back to CUET Hub"
      />
    </section>
  );
};

export default CUETMockTests;
