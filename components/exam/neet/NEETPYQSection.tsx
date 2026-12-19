'use client';

import React from 'react';
import { Question, PYQPaper } from '@/lib/types';
import { ExamPYQShowcase } from '@/components/exam/ExamPYQShowcase';

interface NEETPYQSectionProps {
  questions?: Question[];
  papers?: PYQPaper[];
}

export const NEETPYQSection: React.FC<NEETPYQSectionProps> = ({ questions = [], papers = [] }) => {
  return (
    <ExamPYQShowcase
      sectionId="pyqs-section"
      examSlug="neet"
      examName="NEET UG"
      title="NEET UG Previous Year Questions"
      emptySubtitle="Official NEET shift question papers with step-by-step derivations and verified solutions are currently being cataloged and verified by our medical academic team."
      questions={questions}
      papers={papers}
    />
  );
};

export default NEETPYQSection;
