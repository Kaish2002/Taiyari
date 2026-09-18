import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ExamHubContainer } from '@/components/exam/ExamHubContainer';
import { createClient } from '@/lib/supabase/server';
import { constructMetadata, getBreadcrumbJsonLd, getCourseJsonLd, JsonLdScript } from '@/lib/seo';
import { getCanonicalExam } from '@/lib/exams/canonicalExamRegistry';

interface Props {
  params: Promise<{ slug: string }>;
}

const FALLBACK_EXAM_TITLES: Record<string, { name: string; desc: string }> = {
  neet: {
    name: 'NEET UG 2026',
    desc: 'Complete medical entrance examination portal for NEET UG: Physics, Chemistry, Biology chapter-wise PYQs, CBT mock tests, cutoff trends, and official NTA syllabus.',
  },
  cuet: {
    name: 'CUET UG 2026',
    desc: 'Central Universities Entrance Test preparation hub: Domain subjects, General Test, Language section papers, official PYQs, and online CBT mock series.',
  },
  upsc: {
    name: 'UPSC CSE 2026',
    desc: 'Union Public Service Commission Civil Services Examination: Prelims GS Paper 1, CSAT Paper 2, Mains syllabus, previous years papers, and daily current affairs.',
  },
  ssc: {
    name: 'SSC CGL & Tier-1 2026',
    desc: 'Staff Selection Commission Combined Graduate Level Examination: Quantitative Aptitude, Reasoning, English, and General Awareness shift PYQs and mock series.',
  },
};

async function getExamData(slug: string) {
  const supabase = await createClient();
  const normalizedSlug = slug.toLowerCase();
  const canonical = getCanonicalExam(normalizedSlug);
  const fallback = FALLBACK_EXAM_TITLES[normalizedSlug] || (canonical ? { name: canonical.name, desc: canonical.description } : undefined);

  const { data: exam } = await supabase
    .from('exams')
    .select('*')
    .eq('slug', normalizedSlug)
    .maybeSingle();

  if (exam && (exam.status === 'inactive' || exam.active === false)) {
    return null;
  }

  if (!exam && !fallback) {
    return null;
  }

  const name = exam?.name || fallback?.name || slug.toUpperCase();
  const description =
    exam?.description ||
    fallback?.desc ||
    `Complete examination preparation hub for ${name}.`;

  return { exam, name, description, slug: normalizedSlug };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const examData = await getExamData(slug);

  if (!examData) {
    return constructMetadata({
      title: 'Exam Not Found — TaiyariBook',
      description: 'The requested competitive examination was not found on TaiyariBook.',
      canonicalPath: `/exams/${slug.toLowerCase()}`,
      noIndex: true,
    });
  }

  const { exam, name, description, slug: normalizedSlug } = examData;

  if (exam?.status === 'coming_soon') {
    return constructMetadata({
      title: `${name} — Syllabus, Eligibility & Pattern | TaiyariBook`,
      description: description || `Complete syllabus, exam pattern, eligibility criteria, and preparation details for ${name}. Full module coming soon on TaiyariBook.`,
      canonicalPath: `/exams/${normalizedSlug}`,
      keywords: [
        `${name} 2026`,
        `${name} Syllabus`,
        `${name} Eligibility Criteria`,
        `${name} Exam Pattern`,
        `${name} Preparation TaiyariBook`,
      ],
    });
  }

  return constructMetadata({
    title: `${name} Preparation, Shift PYQs & CBT Mock Tests`,
    description,
    canonicalPath: `/exams/${normalizedSlug}`,
    keywords: [
      `${name} 2026`,
      `${name} PYQ Papers`,
      `${name} Mock Tests Free`,
      `${name} Syllabus and Exam Pattern`,
      `${name} Previous Year Questions with Solutions`,
    ],
  });
}

export default async function DynamicExamPage({ params }: Props) {
  const { slug } = await params;
  const examData = await getExamData(slug);

  if (!examData) {
    notFound();
  }

  const { name, description, slug: normalizedSlug } = examData;

  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Exams', url: '/exams' },
    { name: name, url: `/exams/${normalizedSlug}` },
  ]);

  const courseJsonLd = getCourseJsonLd({
    name: `${name} Exam Preparation Program`,
    description,
    url: `/exams/${normalizedSlug}`,
  });

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <JsonLdScript data={courseJsonLd} />
      <ExamHubContainer slug={normalizedSlug} />
    </>
  );
}
