'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Question, Exam, PYQPaper, MockTest } from '@/lib/types';
import { fetchExamHubPyqData } from '@/components/exam/ExamPYQShowcase';
import { fetchExamPracticeAndMocksData } from '@/components/exam/ExamPracticeAndMocksShowcase';
import { PublicPracticeSetItem } from '@/components/practice-sets/PracticeSetsCatalogClient';
import { SSCHero } from './SSCHero';
import { SSCExamCards } from './SSCExamCards';
import { SSCCGLSection } from './SSCCGLSection';
import { SSCCHSLSection } from './SSCCHSLSection';
import { SSCMTSSection } from './SSCMTSSection';
import { SSCGDSection } from './SSCGDSection';
import { SSCCPOSection } from './SSCCPOSection';
import { SSCSpecializedExams } from './SSCSpecializedExams';
import { SSCPYQSection } from './SSCPYQSection';
import { SSCMockTests } from './SSCMockTests';
import { SSCSyllabus } from './SSCSyllabus';
import { SSCCutoffTrends } from './SSCCutoffTrends';
import { SSCPostsAndVacancies } from './SSCPostsAndVacancies';
import { SSCExamComparison } from './SSCExamComparison';
import { SSCResources } from './SSCResources';
import { SSCOfficialUpdates } from './SSCOfficialUpdates';
import { SSCFAQs } from './SSCFAQs';
import { SSCCTA } from './SSCCTA';

export const SSCExamContainer: React.FC = () => {
  const [activeExamTab, setActiveExamTab] = useState<string>('all');
  const [exams, setExams] = useState<Exam[]>([]);
  const [pyqs, setPyqs] = useState<Question[]>([]);
  const [pyqPapers, setPyqPapers] = useState<PYQPaper[]>([]);
  const [practiceSets, setPracticeSets] = useState<PublicPracticeSetItem[]>([]);
  const [mockTests, setMockTests] = useState<MockTest[]>([]);

  useEffect(() => {
    const fetchSSCExams = async () => {
      try {
        const { data } = await supabase
          .from('exams')
          .select('*, category:exam_categories!inner(*)')
          .eq('category.slug', 'ssc')
          .eq('active', true)
          .neq('status', 'inactive')
          .order('display_order', { ascending: true });

        if (data && data.length > 0) {
          setExams(data);
        }
      } catch (err) {
        console.error('Error fetching SSC exams:', err);
      }
    };

    const fetchSSCPYQs = async () => {
      try {
        const examId = '22222222-2222-2222-2222-222222222201';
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
        console.error('Error fetching SSC PYQs:', err);
      }
    };

    fetchSSCExams();
    fetchSSCPYQs();
  }, []);

  const handleSelectExam = (examId: string) => {
    setActiveExamTab(examId);
    const targetElement = document.getElementById(`exam-hub-${examId}`) || document.getElementById('exam-hub-specialized');
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="space-y-16 lg:space-y-24 pb-24">
      
      {/* 1. Hero & Multi-Exam Header */}
      <SSCHero activeExamTab={activeExamTab} setActiveExamTab={setActiveExamTab} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 lg:space-y-24">
        
        {/* 2. Major SSC Exam Cards Directory */}
        <SSCExamCards exams={exams} onSelectExam={handleSelectExam} />

        {/* 3. SSC CGL 2026 Dedicated Hub */}
        {(activeExamTab === 'all' || activeExamTab === 'cgl') && (
          <SSCCGLSection />
        )}

        {/* 4. SSC CHSL 2026 Dedicated Hub */}
        {(activeExamTab === 'all' || activeExamTab === 'chsl') && (
          <SSCCHSLSection />
        )}

        {/* 5. SSC MTS & Havaldar 2026 Dedicated Hub */}
        {(activeExamTab === 'all' || activeExamTab === 'mts') && (
          <SSCMTSSection />
        )}

        {/* 6. SSC GD Constable 2026 Dedicated Hub */}
        {(activeExamTab === 'all' || activeExamTab === 'gd') && (
          <SSCGDSection />
        )}

        {/* 7. SSC CPO (Sub-Inspector) 2026 Dedicated Hub */}
        {(activeExamTab === 'all' || activeExamTab === 'cpo') && (
          <SSCCPOSection />
        )}

        {/* 8. Specialized SSC Exams (JE, Stenographer, JHT, Selection Posts) */}
        {(activeExamTab === 'all' || activeExamTab === 'je' || activeExamTab === 'steno' || activeExamTab === 'jht' || activeExamTab === 'selection_posts') && (
          <SSCSpecializedExams />
        )}

        {/* 9. Centralized SSC PYQ Ecosystem */}
        <SSCPYQSection questions={pyqs} papers={pyqPapers} />

        {/* 10. Exam-Specific Mock Test & Practice Sets Ecosystem */}
        <SSCMockTests practiceSets={practiceSets} mockTests={mockTests} />

        {/* 11. Comprehensive Syllabus Directory */}
        <SSCSyllabus />

        {/* 12. Exam-Specific Cutoff Trends */}
        <SSCCutoffTrends />

        {/* 13. Posts & Vacancies Directory */}
        <SSCPostsAndVacancies />

        {/* 14. Exam Comparison Matrix ("Which SSC Exam Should I Prepare For?") */}
        <SSCExamComparison exams={exams} />

        {/* 15. Preparation Resources Vault */}
        <SSCResources />

        {/* 16. Official Updates & Notices */}
        <SSCOfficialUpdates />

        {/* 17. Candidate FAQs */}
        <SSCFAQs />

        {/* 18. Final Action CTA */}
        <SSCCTA />

      </div>

    </div>
  );
};

export default SSCExamContainer;
