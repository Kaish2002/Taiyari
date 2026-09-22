'use client';

import React from 'react';
import { Question } from '@/lib/types';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

interface CUETPYQSectionProps {
  questions?: Question[];
}

export const CUETPYQSection: React.FC<CUETPYQSectionProps> = ({ questions = [] }) => {
  return (
    <section id="pyqs-section" className="scroll-mt-20">
      <SectionComingSoon
        isEmbedded={true}
        title="CUET UG Previous Year Questions"
        subtitle="Official CUET shift question papers across Language, Domain subjects, and General Aptitude are currently being cataloged and verified by our academic team."
        backUrl="/exams/cuet"
        backText="Back to CUET Hub"
      />
    </section>
  );
};

export default CUETPYQSection;
