import type { Metadata } from 'next';
import {
  constructMetadata,
  getBreadcrumbJsonLd,
  getFAQJsonLd,
  JsonLdScript,
} from '@/lib/seo';
import { CgpaCalculatorClient } from './CgpaCalculatorClient';

export const metadata: Metadata = constructMetadata({
  title: 'CGPA to Percentage Calculator – Convert CGPA & SGPA Online',
  description:
    'Free online CGPA to percentage converter. Convert 10-point CGPA into exact percentage using CBSE, AICTE and university conversion formulas for government exam applications.',
  canonicalPath: '/cgpa-calculator',
  keywords: [
    'CGPA Calculator',
    'CGPA to Percentage',
    'Convert CGPA to Percentage',
    'SGPA to CGPA Calculator',
    'CBSE CGPA Calculator',
    'AICTE CGPA Conversion',
    'CGPA Multiplier 9.5',
    'Government Exam Percentage Eligibility',
  ],
});

const FAQ_ITEMS = [
  {
    question: 'How to convert CGPA to percentage using CBSE formula?',
    answer:
      'According to the official CBSE and AICTE guidelines, multiply your Cumulative Grade Point Average (CGPA) on a 10-point scale by 9.5. For example, if your CGPA is 8.4, your percentage is 8.4 × 9.5 = 79.80%.',
  },
  {
    question: 'Why does CBSE multiply CGPA by 9.5?',
    answer:
      'CBSE analyzed marks scored by students across board examinations and found that candidates scoring a Grade Point of 10 average approximately 95% marks. Hence, the conversion factor was fixed at 9.5 to maintain consistency.',
  },
  {
    question: 'How do I calculate CGPA from semester SGPA?',
    answer:
      'To calculate cumulative CGPA across semesters, sum up the SGPAs of all semesters and divide by the total number of semesters (or calculate the credit-weighted average if semesters carry different credit totals).',
  },
  {
    question: 'How should I enter percentage in SSC or UPSC recruitment forms?',
    answer:
      'Most recruitment boards (SSC, UPSC, IBPS, Railways) accept the percentage calculated using your university or CBSE formula (CGPA × 9.5). Always verify if your university transcript mentions a specific custom formula on its reverse side.',
  },
  {
    question: 'What division is considered 75% or 8.0 CGPA?',
    answer:
      'Generally, 75% and above (around 7.9 CGPA and above) is classified as First Division with Distinction, 60% to 74.9% is First Division, 50% to 59.9% is Second Division, and 40% to 49.9% is Third Division.',
  },
];

export default function CgpaCalculatorPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'CGPA Calculator', url: '/cgpa-calculator' },
  ]);
  const faqJsonLd = getFAQJsonLd(FAQ_ITEMS);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <JsonLdScript data={faqJsonLd} />
      <CgpaCalculatorClient faqs={FAQ_ITEMS} />
    </>
  );
}
