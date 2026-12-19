'use client';

import React from 'react';
import { MockTest } from '@/lib/types';
import { PublicPracticeSetItem } from '@/components/practice-sets/PracticeSetsCatalogClient';
import { ExamPracticeAndMocksShowcase } from '@/components/exam/ExamPracticeAndMocksShowcase';

interface NEETMockTestsProps {
  practiceSets?: PublicPracticeSetItem[];
  mockTests?: MockTest[];
}

export const NEETMockTests: React.FC<NEETMockTestsProps> = ({
  practiceSets = [],
  mockTests = [],
}) => {
  return (
    <ExamPracticeAndMocksShowcase
      sectionId="mock-tests-section"
      examSlug="neet"
      examName="NEET UG"
      emptyTitle="NEET UG 2026 Mock Test Series"
      emptySubtitle="Simulate real NTA examination conditions with 180 questions, 720 marks, 200 minutes, and +4 / -1 scoring across Physics, Chemistry, Botany, and Zoology. Full series is being prepared by our medical faculty."
      practiceSets={practiceSets}
      mockTests={mockTests}
    />
  );
};

export default NEETMockTests;
