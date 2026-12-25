import type { Metadata } from 'next';
import { LiveFormsCatalogClient } from '@/components/live-forms/LiveFormsCatalogClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';
import { getListSettings, getLiveGovernmentForms } from '@/lib/live-forms/serverLiveForms';

export const revalidate = 60;

export const metadata: Metadata = constructMetadata({
  title: 'Sarkari Job Forms: Latest Govt Vacancies & Last Dates',
  description:
    'Latest government job and exam forms open now, with last date, fee, vacancies, eligibility and official apply link. Police, bank, defence and state jobs.',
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
