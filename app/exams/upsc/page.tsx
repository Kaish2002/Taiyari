import { Metadata } from 'next';
import { UPSCExamContainer } from '@/components/exam/upsc/UPSCExamContainer';

export const metadata: Metadata = {
  title: 'UPSC Civil Services (CSE) 2026 Preparation, IAS/IPS/IFS Prelims, Mains & PYQs | TaiyariBook',
  description: 'Master UPSC Civil Services Examination (IAS, IPS, IFS, IRS) with authentic GS Paper 1 & CSAT Paper 2 PYQs, daily current affairs analysis, Mains syllabus breakdown, optional subjects guidance, and official cutoff benchmarks.',
  keywords: [
    'UPSC CSE 2026',
    'UPSC Civil Services preparation',
    'IAS IPS IFS preparation',
    'UPSC Prelims GS 1 PYQs',
    'UPSC CSAT Paper 2 practice',
    'UPSC Mains syllabus',
    'UPSC Optional subjects',
    'UPSC cut off marks',
    'Union Public Service Commission',
    'Civil Services Examination India'
  ],
  openGraph: {
    title: 'UPSC Civil Services (CSE) 2026 Preparation Hub | TaiyariBook',
    description: 'Prepare for UPSC Civil Services with authentic Prelims PYQs, CSAT practice drills, Mains syllabus breakdowns, and official cut-off trends.',
    type: 'website',
  },
};

export default function UPSCExamPage() {
  return <UPSCExamContainer />;
}
