'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Question } from '@/lib/types';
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
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

export const NEETExamContainer: React.FC = () => {
  const [pyqs, setPyqs] = useState<Question[]>([]);

  useEffect(() => {
    const fetchNEETPYQs = async () => {
      try {
        const { data } = await supabase
          .from('questions')
          .select(`
            id,
            question_text,
            question_text_hi,
            question_image,
            explanation,
            explanation_hi,
            explanation_image_path,
            correct_option,
            difficulty,
            subject:subjects(id, name, slug),
            options:question_options(id, option_key, option_text, option_text_hi, option_image)
          `)
          .eq('exam_id', '22222222-2222-2222-2222-222222222212')
          .eq('is_pyq', true)
          .limit(10);

        if (data && data.length > 0) {
          setPyqs(data);
        }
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

        {/* 5. Quick Practice / Daily Drills (Question of the Day) */}
        <section id="quick-practice-section" className="scroll-mt-20">
          <SectionComingSoon
            isEmbedded={true}
            title="NEET Daily Drill & Question of the Day"
            subtitle="NCERT-standard daily practice drills and speed challenges are currently being prepared by our medical faculty."
            backUrl="/exams/neet"
            backText="Back to NEET Hub"
          />
        </section>

        {/* 6. NEET UG 2026 Official Information (Eligibility, 180-Q Pattern, Dates) */}
        <NEETOfficialInfo />

        {/* 7. NEET Mock Tests (Full 720M / 180Q CBT Mocks) */}
        <NEETMockTests />

        {/* 8. Previous Year Questions (PYQs) */}
        <NEETPYQSection questions={pyqs} />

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
