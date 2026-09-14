import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { LiveFormDetailClient } from '@/components/live-forms/LiveFormDetailClient';
import { constructMetadata, getBreadcrumbJsonLd, getArticleJsonLd, JsonLdScript } from '@/lib/seo';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';

interface Props {
  params: Promise<{ slug: string }>;
}

async function getLiveForm(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from('live_forms')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const form = await getLiveForm(slug);

  if (!form) {
    return constructMetadata({
      title: 'Recruitment Notice Not Found — TaiyariBook',
      description: 'The requested government recruitment notification was not found on TaiyariBook.',
      canonicalPath: `/live-forms/${slug}`,
      noIndex: true,
    });
  }

  const title = `${form.title} — Online Application, Eligibility, Last Date`;
  const description =
    form.description ||
    `${form.title} recruitment by ${form.organization}. Total Vacancies: ${form.vacancies || 'Official'}. Last date to apply: ${formatIndianDate(form.application_last_date)}. Check eligibility, age limit, fee structure, and apply online.`;

  return constructMetadata({
    title,
    description,
    canonicalPath: `/live-forms/${slug}`,
    keywords: [
      form.title,
      form.organization,
      form.category,
      'Government Recruitment Form',
      'Eligibility Criteria',
      'Apply Online Form Link',
      'Last Date to Apply',
    ],
  });
}

export default async function LiveFormDetailPage({ params }: Props) {
  const { slug } = await params;
  const form = await getLiveForm(slug);

  if (!form) {
    notFound();
  }

  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Live Forms', url: '/live-forms' },
    { name: form?.title || 'Recruitment Notice', url: `/live-forms/${slug}` },
  ]);

  const noticeJsonLd = form
    ? getArticleJsonLd({
        headline: `${form.title} — Official Recruitment Notification`,
        description: form.description || `Official government job notification for ${form.title} by ${form.organization}.`,
        datePublished: form.notification_date || form.created_at,
        dateModified: form.updated_at || form.created_at,
        authorName: form.organization,
        publisherName: 'TaiyariBook Live Forms',
        url: `/live-forms/${slug}`,
      })
    : null;

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      {noticeJsonLd && <JsonLdScript data={noticeJsonLd} />}
      <LiveFormDetailClient slug={slug} initialForm={form} />
    </>
  );
}
