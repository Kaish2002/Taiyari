'use client';

import React from 'react';
import { MockTest } from '@/lib/types';
import { PublicPracticeSetItem } from '@/components/practice-sets/PracticeSetsCatalogClient';
import { ExamPracticeAndMocksShowcase } from '@/components/exam/ExamPracticeAndMocksShowcase';

interface UPSCMockTestsProps {
  practiceSets?: PublicPracticeSetItem[];
  mockTests?: MockTest[];
}

export const UPSCMockTests: React.FC<UPSCMockTestsProps> = ({
  practiceSets = [],
  mockTests = [],
}) => {
  return (
    <ExamPracticeAndMocksShowcase
      sectionId="mock-tests-section"
      examSlug="upsc"
      examName="UPSC CSE"
      emptyTitle="UPSC CSE 2026 Mock Test Series"
      emptySubtitle="Simulate actual UPSC examination conditions with timed Prelims GS 1 & CSAT CBT tests and Mains descriptive answer-writing drills with model evaluation frameworks. Currently in development."
      practiceSets={practiceSets}
      mockTests={mockTests}
    />
  );
};

export default UPSCMockTests;
