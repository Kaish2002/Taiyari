import { Metadata } from 'next';
import { SSCExamContainer } from '@/components/exam/ssc/SSCExamContainer';

export const metadata: Metadata = {
  title: 'SSC Exams 2026 Preparation Hub | SSC CGL, CHSL, MTS, GD, CPO, JE | TaiyariBook',
  description: 'Complete multi-exam portal for Staff Selection Commission (SSC) examinations including SSC CGL, CHSL, MTS & Havaldar, GD Constable, CPO Sub-Inspector, JE, Stenographer, and JHT. Access authentic PYQs, exam-specific CBT mock tests, official syllabi, cutoff trends, and vacancies.',
  keywords: [
    'SSC CGL 2026',
    'SSC CHSL 2026',
    'SSC MTS Havaldar 2026',
    'SSC GD Constable',
    'SSC CPO SI Delhi Police',
    'SSC JE Engineering',
    'SSC Stenographer Grade C D',
    'SSC JHT Hindi Translator',
    'SSC Selection Posts',
    'SSC PYQs Tier 1 Tier 2',
    'SSC CBT mock tests',
    'Staff Selection Commission exam calendar 2026'
  ],
  openGraph: {
    title: 'SSC Exams 2026 Preparation Ecosystem | TaiyariBook',
    description: 'Prepare for SSC CGL, CHSL, MTS, GD Constable, CPO, and JE with shift-wise PYQs, full CBT mock tests, official cutoffs, and recruitment notifications.',
    type: 'website',
  },
};

export default function SSCExamPage() {
  return <SSCExamContainer />;
}
