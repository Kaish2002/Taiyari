import type { Metadata } from 'next';
import {
  constructMetadata,
  getBreadcrumbJsonLd,
  getFAQJsonLd,
  JsonLdScript,
} from '@/lib/seo';
import { AgeCalculatorClient } from './AgeCalculatorClient';

export const metadata: Metadata = constructMetadata({
  title: 'Age Calculator by Date of Birth – Calculate Exact Age',
  description:
    "Calculate your exact age from date of birth in years, months and days. Find your age on any date — past or future — with TaiyariBook's free age calculator.",
  canonicalPath: '/age-calculator',
  keywords: [
    'Age Calculator',
    'Age Calculator by Date of Birth',
    'Calculate Age from DOB',
    'Exact Age Calculator India',
    'Age in Years Months Days',
    'DOB Calculator',
    'Age Calculator Online Free',
    'How Old Am I',
  ],
});

const FAQ_ITEMS = [
  {
    question: 'How do I calculate my age?',
    answer:
      "Enter your Date of Birth in the first field. The second field defaults to today's date — leave it as-is to get your current age, or change it to any past or future date. Click Calculate Age to see your exact age in years, months, and days instantly.",
  },
  {
    question: 'How old am I if I was born on a specific date?',
    answer:
      "Enter your birth date in the Date of Birth field and today's date (or any reference date) in the Calculate Age As Of field. The calculator shows your precise age along with total days lived, total weeks, and your next birthday countdown.",
  },
  {
    question: 'How many days old am I?',
    answer:
      'After calculating, look at the Total Days stat in the results. This counts every calendar day from your birth date to the reference date, including all leap-year days.',
  },
  {
    question: 'Can I calculate my age on a future date?',
    answer:
      "Yes — change the Calculate Age As Of field to any future date. This is especially useful for checking if you will meet an age requirement on a specific exam application deadline.",
  },
  {
    question: 'How is age calculated for government exams?',
    answer:
      "Most government exams (SSC, UPSC, RRB, Banking) calculate age as of the last date of application. Enter your DOB and set the As Of date to the exam's cutoff date to get your official eligibility age. Always verify the exact cutoff date with the official notification.",
  },
];

export default function AgeCalculatorPage() {
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Age Calculator', url: '/age-calculator' },
  ]);
  const faqJsonLd = getFAQJsonLd(FAQ_ITEMS);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <JsonLdScript data={faqJsonLd} />
      <AgeCalculatorClient faqs={FAQ_ITEMS} />
    </>
  );
}
