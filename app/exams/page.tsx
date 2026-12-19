import type { Metadata } from 'next';
import { ExamHubsLanding } from '@/components/exam/ExamHubsLanding';
import { RevealOnScroll } from '@/components/exam/shared/RevealOnScroll';
import { isLaunchedExam } from '@/lib/exams/launchedExams';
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
    return {
      categories: (catRes.data ?? []) as ExamCategory[],
      exams: ((examRes.data ?? []) as Exam[]).filter((e) => isLaunchedExam(e)),
    };
  } catch {
    return null;
  }
}

export const metadata: Metadata = constructMetadata({
  title: 'Exam Hubs — SSC, UPSC Civil Services & NEET UG Preparation',
  description:
    'Exam-specific preparation hubs for SSC (CGL, CHSL, MTS, GD, CPO, JE), UPSC Civil Services and NEET UG: patterns, syllabus, cut-offs and official updates.',
  canonicalPath: '/exams',
  keywords: [
    'Competitive Exams India',
    'SSC CGL 2026 Exam Pattern',
    'NEET UG 2026 Preparation',
    'UPSC CSE Syllabus',
    'SSC CHSL MTS GD CPO',
  ],
});

export default async function ExamsCatalogPage() {
  const catalog = await getCatalog();
  const itemListJsonLd = catalog
    ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Exam hubs on TaiyariBook',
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
      <RevealOnScroll />
      <ExamHubsLanding exams={catalog?.exams ?? []} />
    </>
  );
}
