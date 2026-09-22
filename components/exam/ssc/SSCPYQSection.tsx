'use client';

import React from 'react';
import { Question } from '@/lib/types';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

interface SSCPYQSectionProps {
  questions?: Question[];
}

export const SSCPYQSection: React.FC<SSCPYQSectionProps> = ({ questions = [] }) => {
  return (
    <section id="ssc-pyqs-section" className="scroll-mt-20">
      <SectionComingSoon
        isEmbedded={true}
        title="SSC Previous Year Questions"
        subtitle="Authentic shift-wise question papers with official answer keys and verified solutions across SSC CGL, CHSL, MTS, GD, CPO, and JE are currently being cataloged and verified by our academic team."
        backUrl="/exams/ssc"
        backText="Back to SSC Hub"
      />
    </section>
  );
};

export default SSCPYQSection;
