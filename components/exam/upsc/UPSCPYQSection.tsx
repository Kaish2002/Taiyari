'use client';

import React from 'react';
import { Question, PYQPaper } from '@/lib/types';
import { ExamPYQShowcase } from '@/components/exam/ExamPYQShowcase';

interface UPSCPYQSectionProps {
  questions?: Question[];
  papers?: PYQPaper[];
}

export const UPSCPYQSection: React.FC<UPSCPYQSectionProps> = ({ questions = [], papers = [] }) => {
  return (
    <ExamPYQShowcase
      sectionId="upsc-pyqs-section"
      examSlug="upsc"
      examName="UPSC CSE"
      title="UPSC CSE Previous Year Questions"
      emptySubtitle="Official UPSC Civil Services Prelims (GS & CSAT) and Mains question papers with model answers, scholarly frameworks, and detailed solutions are currently being cataloged and verified by our academic team."
      questions={questions}
      papers={papers}
    />
  );
};

export default UPSCPYQSection;
