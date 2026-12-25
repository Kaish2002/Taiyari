import type { Metadata } from 'next';
import { HomeClient } from '@/components/home/HomeClient';
import { HOME_FAQS } from '@/lib/config/homeFaqs';
import { constructMetadata, getFAQJsonLd, JsonLdScript } from '@/lib/seo';

export const revalidate = 60;

export const metadata: Metadata = constructMetadata({
  title: 'TaiyariBook: Free Mock Tests, PYQs & Sarkari Job Forms',
  description:
    'Practise free PYQs and mock tests for SSC, Banking, Railway, UPSC and NEET. Track the latest sarkari job forms with last dates and fees.',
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

export default function HomePage() {
  const faqJsonLd = getFAQJsonLd(HOME_FAQS);

  return (
    <>
      <JsonLdScript data={faqJsonLd} />
      <HomeClient />
    </>
  );
}
