'use client';

import React from 'react';
import { Question, PYQPaper } from '@/lib/types';
import { ExamPYQShowcase } from '@/components/exam/ExamPYQShowcase';

interface SSCPYQSectionProps {
  questions?: Question[];
  papers?: PYQPaper[];
}

export const SSCPYQSection: React.FC<SSCPYQSectionProps> = ({ questions = [], papers = [] }) => {
  return (
    <ExamPYQShowcase
      sectionId="ssc-pyqs-section"
      examSlug="ssc"
      examName="SSC"
      title="SSC Previous Year Questions"
      emptySubtitle="Authentic shift-wise question papers with official answer keys and verified solutions across SSC CGL, CHSL, MTS, GD, CPO, and JE are currently being cataloged and verified by our academic team."
      questions={questions}
      papers={papers}
    />
  );
};

export default SSCPYQSection;
