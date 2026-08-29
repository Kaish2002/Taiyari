import { Metadata } from 'next';
import { CUETExamContainer } from '@/components/exam/cuet/CUETExamContainer';

export const metadata: Metadata = {
  title: 'CUET UG 2026 Preparation, PYQs, Mock Tests, 37 Subjects & Cutoff Trends | TaiyariBook',
  description: 'Master CUET UG 2026 Common University Entrance Test conducted by NTA for Central Universities (DU, BHU, JNU, Jamia, AU). Access 13 Languages, 23 NCERT Domain Subjects, and General Aptitude Test PYQs, 50-Q mock tests, and university admission trends.',
  keywords: [
    'CUET UG 2026',
    'CUET preparation',
    'CUET PYQs 2025 2024',
    'CUET mock tests 50 questions',
    'CUET General Aptitude Test GAT',
    'CUET 23 domain subjects NCERT',
    'CUET 13 languages',
    'Delhi University DU CSAS cutoffs',
    'BHU UET admissions CUET',
    'NTA CUET entrance exam 2026',
    'Central University admission test'
  ],
  openGraph: {
    title: 'CUET UG 2026 Preparation Hub | TaiyariBook',
    description: 'Prepare for CUET UG Central Universities entrance with authentic previous year papers, domain-wise mock tests, and university admission cutoff trends.',
    type: 'website',
  },
};

export default function CUETExamPage() {
  return <CUETExamContainer />;
}
