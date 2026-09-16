'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Question, LiveForm } from '@/lib/types';
import { UPSCHero } from './UPSCHero';
import { UPSCJourney } from './UPSCJourney';
import { UPSCQuickStructure } from './UPSCQuickStructure';
import { UPSCPrelimsSection } from './UPSCPrelimsSection';
import { UPSCMainsSection } from './UPSCMainsSection';
import { UPSCOptionalSubjects } from './UPSCOptionalSubjects';
import { UPSCPYQSection } from './UPSCPYQSection';
import { UPSCMockTests } from './UPSCMockTests';
import { UPSCStudyResources } from './UPSCStudyResources';
import { UPSCCurrentAffairs } from './UPSCCurrentAffairs';
import { UPSCMainsAnswerWriting } from './UPSCMainsAnswerWriting';
import { UPSCSyllabus } from './UPSCSyllabus';
import { UPSCDailyPractice } from './UPSCDailyPractice';
import { UPSCOfficialInfo } from './UPSCOfficialInfo';
import { UPSCImportantDates } from './UPSCImportantDates';
import { UPSCCutoffTrends } from './UPSCCutoffTrends';
import { UPSCFAQs } from './UPSCFAQs';
import { UPSCCTA } from './UPSCCTA';
import { ExamLiveForms } from '../ExamLiveForms';

export const UPSCExamContainer: React.FC = () => {
  const [pyqs, setPyqs] = useState<Question[]>([]);
  const [liveForms, setLiveForms] = useState<LiveForm[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchUPSCData = async () => {
      try {
        setLoading(true);
        const [pyqRes, formsRes] = await Promise.all([
          supabase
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
            .eq('exam_id', '22222222-2222-2222-2222-222222222214')
            .eq('is_pyq', true)
            .limit(10),
          supabase
            .from('live_forms')
            .select('*')
            .in('category', ['UPSC', 'Other'])
            .not('status', 'in', '("draft","archived")')
            .order('application_last_date', { ascending: true })
            .limit(3)
        ]);

        if (pyqRes.data && pyqRes.data.length > 0) {
          setPyqs(pyqRes.data);
        }
        if (formsRes.data && formsRes.data.length > 0) {
          setLiveForms(formsRes.data);
        }
      } catch (err) {
        console.error('Error fetching UPSC dynamic elements:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchUPSCData();
  }, []);

  return (
    <div className="space-y-16 lg:space-y-24 pb-24">
      
      {/* 1 & 2 & 3. Header, Breadcrumb & Hero */}
      <UPSCHero />

      {/* 4. UPSC Preparation Journey (01 Prelims -> 02 Mains -> 03 Interview -> 04 Final) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 lg:space-y-24">
        
        <UPSCJourney />

        {/* 5. Quick Exam Structure & Marks Scheme */}
        <UPSCQuickStructure />

        {/* 6. Prelims Preparation (GS 1 + CSAT) */}
        <UPSCPrelimsSection />

        {/* 7. Mains Preparation (Essay + GS I-IV + Optional) */}
        <UPSCMainsSection />

        {/* 8. Optional Subjects Explorer (25+ Subjects, Paper 1 & 2) */}
        <UPSCOptionalSubjects />

        {/* 9. Previous Year Questions (Triple-Tab: Prelims / Mains / Optional) */}
        <UPSCPYQSection questions={pyqs} />

        {/* 10. Mock Tests (Prelims CBT & Mains Descriptive) */}
        <UPSCMockTests />

        {/* 11. Study Resources (Segregated by Stage) */}
        <UPSCStudyResources />

        {/* 12. Current Affairs (Thematic & Tagged Prelims/Mains) */}
        <UPSCCurrentAffairs />

        {/* 13. Mains Answer Writing (Daily Prompts & Rubrics) */}
        <UPSCMainsAnswerWriting />

        {/* 14. Official UPSC Syllabus Checklist */}
        <UPSCSyllabus />

        {/* 15. Daily Practice Modules */}
        <UPSCDailyPractice />

        {/* 16. Official Exam Information Accordions */}
        <UPSCOfficialInfo />

        {/* 17. Important Dates & Calendar */}
        <UPSCImportantDates />

        {/* 18. UPSC Cutoff Trends (Prelims / Mains / Final) */}
        <UPSCCutoffTrends />

        {/* Active UPSC Live Forms (if available) */}
        {liveForms.length > 0 && (
          <ExamLiveForms forms={liveForms} examName="UPSC Civil Services" />
        )}

        {/* 19. UPSC FAQs */}
        <UPSCFAQs />

        {/* 20. Final Action CTA */}
        <UPSCCTA />

      </div>

    </div>
  );
};

export default UPSCExamContainer;
