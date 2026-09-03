import type { Metadata } from 'next';
import { HomeClient } from '@/components/home/HomeClient';
import { constructMetadata, getFAQJsonLd, JsonLdScript } from '@/lib/seo';

export const revalidate = 60;

export const metadata: Metadata = constructMetadata({
  title: 'TaiyariBook — Prepare Smart. Practice More. Succeed.',
  description:
    'Practice verified shift PYQs, attempt realistic CBT mock tests, track live government exam notifications, and revise daily current affairs on TaiyariBook.',
  canonicalPath: '/',
  keywords: [
    'Competitive Exam Preparation India',
    'Previous Year Questions',
    'Online Mock Tests',
    'Live Government Forms',
    'Daily Current Affairs',
    'SSC CGL',
    'NEET UG',
    'CUET UG',
    'UPSC CSE',
  ],
});

const homepageFaqs = [
  {
    question: 'How realistic are TaiyariBook mock tests compared to actual exams?',
    answer:
      'TaiyariBook examination engine strictly mirrors the official CBT interfaces used by SSC, TCS, and IBPS. It incorporates accurate section timers, palette states, negative marking schemes, and question weightages.',
  },
  {
    question: 'Are the Previous Year Questions (PYQs) verified with official answer keys?',
    answer:
      'Yes, every PYQ is sourced from official shift papers and cross-verified against official final answer keys with detailed step-by-step solutions.',
  },
  {
    question: 'How does the Live Forms tracker help aspirants?',
    answer:
      'Live Forms continuously tracks currently active central and state government exam application windows, eligibility criteria, vacancy counts, and provides verified direct links to official application portals with automated deadline countdowns.',
  },
  {
    question: 'Is TaiyariBook free to use?',
    answer:
      'Yes! Core mock tests, PYQ practice sets, live forms notifications, daily current affairs, and study materials are freely accessible for all registered aspirants.',
  },
];

export default function HomePage() {
  const faqJsonLd = getFAQJsonLd(homepageFaqs);

  return (
    <>
      <JsonLdScript data={faqJsonLd} />
      <HomeClient />
    </>
  );
}
