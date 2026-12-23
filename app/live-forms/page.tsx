import type { Metadata } from 'next';
import { LiveFormsCatalogClient } from '@/components/live-forms/LiveFormsCatalogClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';
import { getListSettings, getLiveGovernmentForms } from '@/lib/live-forms/serverLiveForms';

export const revalidate = 60;

export const metadata: Metadata = constructMetadata({
  title: 'Live Government Exam Application Forms & Recruitment Alerts 2026',
  description:
    'Real-time verified tracker for active government recruitment forms, deadlines, eligibility criteria, vacancies, and official apply links for SSC, UPSC, Banking, Railways, and State Exams.',
  canonicalPath: '/live-forms',
  keywords: [
    'Live Government Forms 2026',
    'Sarkari Exam Application Dates',
    'Upcoming Govt Job Notifications',
    'SSC CGL Application Form Link',
    'UPSC CSE Online Form',
    'Railway Recruitment Live Forms',
  ],
});

export default async function LiveFormsCatalogPage() {
  const [forms, { priorityIds, ranks }] = await Promise.all([getLiveGovernmentForms(), getListSettings()]);

  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Live Forms', url: '/live-forms' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <LiveFormsCatalogClient initialForms={forms} initialPriorityIds={priorityIds} initialRanks={ranks} />
    </>
  );
}
