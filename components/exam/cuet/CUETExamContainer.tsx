'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Question } from '@/lib/types';
import { CUETHero } from './CUETHero';
import { CUETQuickFacts } from './CUETQuickFacts';
import { CUETAdmissionJourney } from './CUETAdmissionJourney';
import { CUETSubjectExplorer } from './CUETSubjectExplorer';
import { CUETPYQSection } from './CUETPYQSection';
import { CUETMockTests } from './CUETMockTests';
import { CUETSyllabus } from './CUETSyllabus';
import { CUETUniversityExplorer } from './CUETUniversityExplorer';
import { CUETEligibility } from './CUETEligibility';
import { CUETExamPattern } from './CUETExamPattern';
import { CUETScoreExplanation } from './CUETScoreExplanation';
import { CUETAdmissionTrends } from './CUETAdmissionTrends';
import { CUETResources } from './CUETResources';
import { CUETOfficialUpdates } from './CUETOfficialUpdates';
import { CUETFAQs } from './CUETFAQs';
import { CUETCTA } from './CUETCTA';

export const CUETExamContainer: React.FC = () => {
  const [pyqs, setPyqs] = useState<Question[]>([]);

  useEffect(() => {
    const fetchCUETPYQs = async () => {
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
        console.error('Error fetching CUET PYQs:', err);
      }
    };

    fetchCUETPYQs();
  }, []);

  return (
    <div className="space-y-16 lg:space-y-24 pb-24">
      
      {/* 1. Hero & Breadcrumbs */}
      <CUETHero />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 lg:space-y-24">
        
        {/* 2. Quick Exam Facts & 2026 Official Statistics */}
        <CUETQuickFacts />

        {/* 3. Preparation Ecosystem / Admission Journey */}
        <CUETAdmissionJourney />

        {/* 4. Previous Year Questions (PYQs) */}
        <CUETPYQSection questions={pyqs} />

        {/* 5. Mock Tests (50 Qs, 250 Marks, 60 Mins, +5/-1) */}
        <CUETMockTests />

        {/* 6. Subject-Wise Preparation (37 Subjects: 13 Lang, 23 Domain, 1 GAT) */}
        <CUETSubjectExplorer />

        {/* 7. Official Syllabus */}
        <CUETSyllabus />

        {/* 8. University & Programme Explorer */}
        <CUETUniversityExplorer />

        {/* 9. Eligibility Guidelines */}
        <CUETEligibility />

        {/* 10. Exam Pattern & Marking Scheme */}
        <CUETExamPattern />

        {/* 11. CUET Score / Admission Explanation */}
        <CUETScoreExplanation />

        {/* 12. Cutoff / Admission Trends (University-Specific) */}
        <CUETAdmissionTrends />

        {/* 13. Resources (Exam & Admission Resources) */}
        <CUETResources />

        {/* 14. Official Updates / Important Information */}
        <CUETOfficialUpdates />

        {/* 15. Candidate FAQs */}
        <CUETFAQs />

        {/* 16. Final Action CTA */}
        <CUETCTA />

      </div>

    </div>
  );
};

export default CUETExamContainer;
