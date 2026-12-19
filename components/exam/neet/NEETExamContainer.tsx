'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Question, PYQPaper, MockTest } from '@/lib/types';
import { fetchExamHubPyqData } from '@/components/exam/ExamPYQShowcase';
import { fetchExamPracticeAndMocksData } from '@/components/exam/ExamPracticeAndMocksShowcase';
import { PublicPracticeSetItem } from '@/components/practice-sets/PracticeSetsCatalogClient';
import { NEETHero } from './NEETHero';
import { NEETPreparationModules } from './NEETPreparationModules';
import { NEETSubjectPreparation } from './NEETSubjectPreparation';
import { NEETQuickPractice } from './NEETQuickPractice';
import { NEETOfficialInfo } from './NEETOfficialInfo';
import { NEETMockTests } from './NEETMockTests';
import { NEETPYQSection } from './NEETPYQSection';
import { NEETCutoffTrends } from './NEETCutoffTrends';
import { NEETFAQs } from './NEETFAQs';
import { NEETCTA } from './NEETCTA';

export const NEETExamContainer: React.FC = () => {
  const [pyqs, setPyqs] = useState<Question[]>([]);
  const [pyqPapers, setPyqPapers] = useState<PYQPaper[]>([]);
  const [practiceSets, setPracticeSets] = useState<PublicPracticeSetItem[]>([]);
  const [mockTests, setMockTests] = useState<MockTest[]>([]);

  useEffect(() => {
    const fetchNEETPYQs = async () => {
      try {
        const examId = '22222222-2222-2222-2222-222222222212';
        const [{ questions, papers }, { practiceSets: sets, mockTests: mocks }] =
          await Promise.all([
            fetchExamHubPyqData(supabase, examId),
            fetchExamPracticeAndMocksData(supabase, examId),
          ]);
        if (questions.length > 0) setPyqs(questions);
        if (papers.length > 0) setPyqPapers(papers);
        if (sets.length > 0) setPracticeSets(sets);
        if (mocks.length > 0) setMockTests(mocks);
      } catch (err) {
        console.error('Error fetching NEET PYQs:', err);
      }
    };

    fetchNEETPYQs();
  }, []);

  return (
    <div className="space-y-16 lg:space-y-24 pb-24">
      
      {/* 1 & 2. NEET UG 2026 Hero + LIVE MOCK TEST Card */}
      <NEETHero />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 lg:space-y-24">
        
        {/* 3. Preparation Modules Hub */}
        <NEETPreparationModules />

        {/* 4. Subject-Wise Preparation (Physics, Chemistry, Botany, Zoology) */}
        <NEETSubjectPreparation />

        {/* 5. Quick Practice / Daily Drills */}
        <NEETQuickPractice />

        {/* 6. NEET UG 2026 Official Information (Eligibility, 180-Q Pattern, Dates) */}
        <NEETOfficialInfo />

        {/* 7. NEET Practice Sets & Mock Tests */}
        <NEETMockTests practiceSets={practiceSets} mockTests={mockTests} />

        {/* 8. Previous Year Questions (PYQs) */}
        <NEETPYQSection questions={pyqs} papers={pyqPapers} />

        {/* 9. Cutoff / Previous Year Trends (Qualifying percentiles & AIIMS closing ranks) */}
        <NEETCutoffTrends />

        {/* 10. Candidate FAQs */}
        <NEETFAQs />

        {/* 11. Final Action CTA */}
        <NEETCTA />

      </div>

    </div>
  );
};

export default NEETExamContainer;
