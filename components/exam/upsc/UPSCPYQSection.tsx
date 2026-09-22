'use client';

import React from 'react';
import { Question } from '@/lib/types';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

interface UPSCPYQSectionProps {
  questions?: Question[];
}

export const UPSCPYQSection: React.FC<UPSCPYQSectionProps> = ({ questions = [] }) => {
  return (
    <section id="upsc-pyqs-section" className="scroll-mt-20">
      <SectionComingSoon
        isEmbedded={true}
        title="UPSC CSE Previous Year Questions"
        subtitle="Official UPSC Civil Services Prelims (GS & CSAT) and Mains question papers with model answers, scholarly frameworks, and detailed solutions are currently being cataloged and verified by our academic team."
        backUrl="/exams/upsc"
        backText="Back to UPSC Hub"
      />
    </section>
  );
};

export default UPSCPYQSection;
