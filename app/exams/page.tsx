import type { Metadata } from 'next';
import { ExamsCatalogClient } from '@/components/exam/ExamsCatalogClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript, SITE_URL } from '@/lib/seo';
import { createClient } from '@/lib/supabase/server';
import type { Exam, ExamCategory } from '@/lib/types';

export const revalidate = 3600;

async function getCatalog(): Promise<{ categories: ExamCategory[]; exams: Exam[] } | null> {
  try {
    const supabase = await createClient();
    const [catRes, examRes] = await Promise.all([
      supabase.from('exam_categories').select('*').eq('active', true).order('display_order', { ascending: true }),
      supabase
        .from('exams')
        .select('*, category:exam_categories(*)')
        .eq('active', true)
        .neq('status', 'inactive')
        .order('display_order', { ascending: true })
        .order('name', { ascending: true }),
    ]);
    if (catRes.error || examRes.error) return null;
    return { categories: (catRes.data ?? []) as ExamCategory[], exams: (examRes.data ?? []) as Exam[] };
  } catch {
    return null;
  }
}

export const metadata: Metadata = constructMetadata({
  title: 'Competitive Exams in India — Syllabus, PYQs, Mock Tests & Pattern',
  description:
    'Explore comprehensive exam hubs for SSC, Banking, Railways, Teaching, NEET UG, and UPSC Civil Services. Download shift PYQ PDFs and take online mock tests.',
  canonicalPath: '/exams',
  keywords: [
    'Competitive Exams India',
    'SSC CGL 2026 Exam Pattern',
    'NEET UG 2026 Preparation',
    'UPSC CSE Syllabus',
    'CUET UG 2026 Domain Papers',
    'Banking Exams IBPS PO SBI',
    'Railway RRB NTPC Recruitment',
  ],
});

export default async function ExamsCatalogPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  const { q, category } = await searchParams;
  const catalog = await getCatalog();
  const itemListJsonLd = catalog
    ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Competitive exams in India',
        numberOfItems: catalog.exams.length,
        itemListElement: catalog.exams.slice(0, 100).map((e, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: e.name,
          url: `${SITE_URL}/exams/${e.slug}`,
        })),
      }
    : null;
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Exams', url: '/exams' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      {itemListJsonLd && <JsonLdScript data={itemListJsonLd} />}
      <ExamsCatalogClient
        initialCategories={catalog?.categories}
        initialExams={catalog?.exams}
        initialQuery={typeof q === 'string' ? q.slice(0, 80) : ''}
        initialCategory={typeof category === 'string' ? category : 'all'}
      />
    </>
  );
}
