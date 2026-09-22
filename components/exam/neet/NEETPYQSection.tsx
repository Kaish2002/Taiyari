'use client';

import React from 'react';
import { Question } from '@/lib/types';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

interface NEETPYQSectionProps {
  questions?: Question[];
}

export const NEETPYQSection: React.FC<NEETPYQSectionProps> = ({ questions = [] }) => {
  return (
    <section id="pyqs-section" className="scroll-mt-20">
      <SectionComingSoon
        isEmbedded={true}
        title="NEET UG Previous Year Questions"
        subtitle="Official NEET shift question papers with step-by-step derivations and verified solutions are currently being cataloged and verified by our medical academic team."
        backUrl="/exams/neet"
        backText="Back to NEET Hub"
      />
    </section>
  );
};

export default NEETPYQSection;
