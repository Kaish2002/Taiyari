'use client';

import React from 'react';
import { MockTest } from '@/lib/types';
import { PublicPracticeSetItem } from '@/components/practice-sets/PracticeSetsCatalogClient';
import { ExamPracticeAndMocksShowcase } from '@/components/exam/ExamPracticeAndMocksShowcase';

interface SSCMockTestsProps {
  practiceSets?: PublicPracticeSetItem[];
  mockTests?: MockTest[];
}

export const SSCMockTests: React.FC<SSCMockTestsProps> = ({
  practiceSets = [],
  mockTests = [],
}) => {
  return (
    <ExamPracticeAndMocksShowcase
      sectionId="ssc-mocks-section"
      examSlug="ssc"
      examName="SSC"
      emptyTitle="SSC Exam-Wise Mock Test Series"
      emptySubtitle="Authentic computer-based CBT mock test series for SSC CGL, CHSL, MTS, GD, CPO, and JE are currently being prepared by our academic team with official timers and negative marking."
      practiceSets={practiceSets}
      mockTests={mockTests}
    />
  );
};

export default SSCMockTests;
