import { Metadata } from 'next';
import { NEETExamContainer } from '@/components/exam/neet/NEETExamContainer';

export const metadata: Metadata = {
  title: 'NEET UG 2026 Preparation, Live Mock Tests (720M), PYQs & Syllabus | TaiyariBook',
  description: 'Master NEET UG 2026 medical entrance conducted by NTA with live 720-mark CBT full mock tests, 180 questions (Physics, Chemistry, Botany, Zoology), authentic previous year papers with step-by-step solutions, NCERT notes, and MCC cutoff trends.',
  keywords: [
    'NEET UG 2026',
    'NEET live mock test 720 marks',
    'NEET preparation',
    'NEET PYQs 2024 2025',
    'NEET Physics Chemistry Botany Zoology',
    'NEET 180 questions',
    'NTA NEET medical entrance',
    'AIIMS New Delhi cutoff ranks',
    'MCC 15% AIQ counselling',
    'NEET question bank with solutions'
  ],
  openGraph: {
    title: 'NEET UG 2026 Preparation Hub & Live Mock Tests | TaiyariBook',
    description: 'Prepare for NEET UG with live 720-mark CBT mock tests, authentic PYQs with step-by-step solutions, NCERT high-yield notes, and MCC cutoff trends.',
    type: 'website',
  },
};

export default function NEETExamPage() {
  return <NEETExamContainer />;
}
