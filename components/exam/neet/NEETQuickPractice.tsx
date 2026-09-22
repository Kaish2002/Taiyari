'use client';

import React from 'react';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

export const NEETQuickPractice: React.FC = () => {
  return (
    <section id="quick-practice-section" className="scroll-mt-20">
      <SectionComingSoon
        isEmbedded={true}
        title="NEET Daily Drill & Question of the Day"
        subtitle="NCERT-standard daily practice drills and speed challenges are currently being prepared by our medical faculty."
        backUrl="/exams/neet"
        backText="Back to NEET Hub"
      />
    </section>
  );
};

export default NEETQuickPractice;
