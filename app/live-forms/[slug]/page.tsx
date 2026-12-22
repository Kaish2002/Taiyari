import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { LiveFormDetailClient } from '@/components/live-forms/LiveFormDetailClient';
import { constructMetadata, getBreadcrumbJsonLd, getArticleJsonLd, getFAQJsonLd, JsonLdScript } from '@/lib/seo';
import { buildJobPostingJsonLd, buildLiveFormFaqs, isApplicationClosed } from '@/lib/live-forms/structuredData';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';

interface Props {
  params: Promise<{ slug: string }>;
}

async function getLiveForm(slug: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('live_forms')
    .select('*')
    .eq('slug', slug)
    .not('status', 'in', '("draft","archived")')
    .not('publication_status', 'eq', 'draft')
    .maybeSingle();

  if (error) {
    console.error('[getLiveForm] Error fetching live form for slug:', slug, error);
  }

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

  const closed = isApplicationClosed(form.application_last_date);
  const title = closed
    ? `${form.title}: Eligibility, Fee & Dates (Applications Closed)`
    : `${form.title}: Last Date ${formatIndianDate(form.application_last_date)}, Apply Online`;
  const description =
    form.description ||
    `${form.title} recruitment by ${form.organization}. Total Vacancies: ${form.vacancies || 'Official'}. ${closed ? 'Applications closed on' : 'Last date to apply:'} ${formatIndianDate(form.application_last_date)}. Check eligibility, age limit and fee.`;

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

  // Pre-resolve official documents with fresh temporary signed URLs during server-side render
  let formWithResolvedDocs = form;
  try {
    if (Array.isArray(form.documents) && form.documents.length > 0) {
      const { resolveLiveFormDocuments } = await import('@/lib/live-forms/documentUrlResolver');
      const resolvedDocs = await resolveLiveFormDocuments(form.documents);
      formWithResolvedDocs = {
        ...form,
        documents: resolvedDocs.map((rd) => ({
          id: rd.id,
          title: rd.title,
          description: rd.description,
          type: rd.type,
          url: rd.previewUrl,
          download_url: rd.downloadUrl,
          file_size: rd.fileSize,
          updated_date: rd.updatedDate,
          is_verified: rd.isVerified,
          storage_bucket: rd.storageBucket,
          storage_path: rd.storagePath,
          mime_type: rd.mimeType,
        })),
      };
    }
  } catch (resolveErr) {
    console.warn('[LiveFormDetailPage] Could not pre-resolve document URLs server-side:', resolveErr);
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

  const jobPostingJsonLd = buildJobPostingJsonLd(form, slug);
  const faqs = buildLiveFormFaqs(form);
  const faqJsonLd = faqs.length ? getFAQJsonLd(faqs) : null;

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      {noticeJsonLd && <JsonLdScript data={noticeJsonLd} />}
      {jobPostingJsonLd && <JsonLdScript data={jobPostingJsonLd} />}
      {faqJsonLd && <JsonLdScript data={faqJsonLd} />}
      <LiveFormDetailClient slug={slug} initialForm={formWithResolvedDocs} />
    </>
  );
}
