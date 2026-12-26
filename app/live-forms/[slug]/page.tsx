import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { supabase } from '@/lib/supabase/client';
import { LiveFormDetailClient } from '@/components/live-forms/LiveFormDetailClient';
import { constructMetadata, getBreadcrumbJsonLd, getArticleJsonLd, getFAQJsonLd, JsonLdScript } from '@/lib/seo';
import { getSyllabusGuideByForm, syllabusPath } from '@/lib/syllabus';
import type { LiveFormDocument } from '@/lib/types';
import { liveFormText } from '@/lib/pageTitles';
import { buildJobPostingJsonLd, buildLiveFormFaqs, isApplicationClosed } from '@/lib/live-forms/structuredData';

interface Props {
  params: Promise<{ slug: string }>;
}

// Kept for a minute; the admin panel clears it through the tag
const loadLiveForm = unstable_cache(async (slug: string) => {
  const { data, error } = await supabase
    .from('live_forms')
    .select('*')
    .eq('slug', slug)
    .not('status', 'in', '("draft","archived")')
    .not('publication_status', 'eq', 'draft')
    .maybeSingle();

  // Thrown, so that an error is not kept as a missing form
  if (error) throw error;
  return data;
}, ['live-form'], { revalidate: 60, tags: ['live-government-forms'] });

const getLiveForm = cache(loadLiveForm);

/**
 * The form's documents with links that open them. A link lives for an hour. The half hour is part
 * of the key, so a kept link is never more than 30 minutes old; this is also why the page itself
 * is not cached whole.
 */
const loadDocuments = unstable_cache(async (documents: LiveFormDocument[], _halfHour: number) => {
  const { resolveLiveFormDocuments } = await import('@/lib/live-forms/documentUrlResolver');
  return resolveLiveFormDocuments(documents);
}, ['live-form-documents'], { revalidate: 1800, tags: ['live-government-forms'] });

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

  const { title, description } = liveFormText(form, isApplicationClosed(form.application_last_date));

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
      const resolvedDocs = await loadDocuments(form.documents, Math.floor(Date.now() / 1_800_000));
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

  const guide = getSyllabusGuideByForm(slug);
  const jobPostingJsonLd = buildJobPostingJsonLd(form, slug);
  const faqs = buildLiveFormFaqs(form);
  const faqJsonLd = faqs.length ? getFAQJsonLd(faqs) : null;

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      {noticeJsonLd && <JsonLdScript data={noticeJsonLd} />}
      {jobPostingJsonLd && <JsonLdScript data={jobPostingJsonLd} />}
      {faqJsonLd && <JsonLdScript data={faqJsonLd} />}
      <LiveFormDetailClient slug={slug} initialForm={formWithResolvedDocs} syllabus={guide ? { en: syllabusPath(guide.slug, 'en'), hi: syllabusPath(guide.slug, 'hi') } : null} />
    </>
  );
}
