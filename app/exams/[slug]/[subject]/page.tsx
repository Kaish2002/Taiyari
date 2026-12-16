import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { ExamSubjectClient } from '@/components/exam/ExamSubjectClient';
import { constructMetadata, getBreadcrumbJsonLd, getCourseJsonLd, JsonLdScript } from '@/lib/seo';
import { resolveExamSectionBySlug } from '@/lib/taxonomy';

interface Props {
  params: Promise<{ slug: string; subject: string }>;
}

// Cache the rendered page and refresh it in the background at most every 5 minutes.
export const revalidate = 300;
// No pages are pre-built at deploy time; each one is rendered on first visit and then cached.
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

async function getSubjectData(examSlug: string, subjectSlug: string, stageSlug?: string) {
  const { data: exam } = await supabase
    .from('exams')
    .select('*')
    .eq('slug', examSlug)
    .maybeSingle();

  if (!exam) return { exam: null, subject: null, stageName: null, topics: [], siblingSubjects: [], questionCount: 0 };

  // 1. PRIMARY AUTHORITATIVE RESOLUTION: resolveExamSectionBySlug
  const section = await resolveExamSectionBySlug(exam.id, subjectSlug, stageSlug);

  if (section) {
    // Section found in new authoritative taxonomy
    const [topicsRes, questionsCountRes, siblingSectionsRes, legacySubjRes] = await Promise.all([
      supabase
        .from('exam_topics')
        .select('*')
        .eq('section_id', section.id)
        .is('parent_topic_id', null)
        .eq('is_active', true)
        .order('display_order', { ascending: true }),
      supabase
        .from('questions')
        .select('id', { count: 'exact', head: true })
        .eq('exam_id', exam.id)
        .eq('section_id', section.id),
      supabase
        .from('exam_sections')
        .select('id, name, slug')
        .eq('exam_id', exam.id)
        .eq('is_active', true)
        .order('display_order', { ascending: true }),
      supabase
        .from('subjects')
        .select('id')
        .eq('slug', subjectSlug)
        .maybeSingle(),
    ]);

    let qCount = questionsCountRes.count || 0;
    // Safe dual-read: if newly classified question count is 0, check unmigrated legacy questions for this specific exam
    if (qCount === 0 && legacySubjRes.data?.id) {
      const { count: legacyCount } = await supabase
        .from('questions')
        .select('id', { count: 'exact', head: true })
        .eq('exam_id', exam.id)
        .eq('subject_id', legacySubjRes.data.id)
        .is('section_id', null);
      qCount = legacyCount || 0;
    }

    const topics = (topicsRes.data || []).map((t: any) => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      subject_id: section.id,
      is_high_yield: t.is_high_yield,
      description: t.description,
    }));

    const siblingSubjects = (siblingSectionsRes.data || []).map((s: any) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
    }));

    const subjectObj = {
      id: section.id,
      name: section.name,
      slug: section.slug,
      description: (section as any).description || null,
    };

    return {
      exam,
      subject: subjectObj,
      stageName: section.stage?.name || null,
      topics,
      siblingSubjects,
      questionCount: qCount,
    };
  }

  // 2. FALLBACK RESOLUTION: Legacy subjects table
  const { data: subject } = await supabase
    .from('subjects')
    .select('*')
    .eq('slug', subjectSlug)
    .maybeSingle();

  if (!subject) return { exam, subject: null, stageName: null, topics: [], siblingSubjects: [], questionCount: 0 };

  // Verify subject is part of exam_subjects or related
  const [topicsRes, questionsCountRes, examSubjectsRes] = await Promise.all([
    supabase
      .from('topics')
      .select('*')
      .eq('subject_id', subject.id)
      .order('name', { ascending: true }),
    supabase
      .from('questions')
      .select('id', { count: 'exact', head: true })
      .eq('exam_id', exam.id)
      .eq('subject_id', subject.id),
    supabase
      .from('exam_subjects')
      .select('subject:subjects(id, name, slug)')
      .eq('exam_id', exam.id),
  ]);

  const topics = topicsRes.data || [];
  const questionCount = questionsCountRes.count || 0;
  const siblingSubjects = (examSubjectsRes.data || [])
    .map((es: any) => es.subject)
    .filter(Boolean);

  return { exam, subject, stageName: null, topics, siblingSubjects, questionCount };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, subject: subjectSlug } = await params;
  const { exam, subject, stageName, topics, questionCount } = await getSubjectData(slug, subjectSlug);

  if (!exam || !subject) {
    return constructMetadata({
      title: 'Subject Preparation Hub — TaiyariBook',
      description: 'Chapter-wise syllabus, previous year questions and practice drills.',
      canonicalPath: `/exams/${slug}/${subjectSlug}`,
      noIndex: true,
    });
  }

  const hasContent = topics.length > 0 || questionCount > 0;
  const stagePrefix = stageName ? `${stageName} — ` : '';
  const title = `${stagePrefix}${subject.name} for ${exam.name} — Chapter-wise Notes, Topics & PYQs`;
  const description = `Master ${subject.name} for ${exam.name}${stageName ? ` (${stageName})` : ''}. Access chapter-wise syllabus, verified practice questions, official PYQs, key formulas, and topic-wise CBT test drills on TaiyariBook.`;

  return constructMetadata({
    title,
    description,
    canonicalPath: `/exams/${slug}/${subjectSlug}`,
    noIndex: !hasContent,
    keywords: [
      `${subject.name} ${exam.name}`,
      `${subject.name} PYQ with Solutions`,
      `${exam.name} ${subject.name} Chapter Wise Questions`,
      `${subject.name} Formulas and Notes`,
    ],
  });
}

export default async function ExamSubjectPage({ params }: Props) {
  const { slug, subject: subjectSlug } = await params;
  const { exam, subject, stageName, topics, siblingSubjects, questionCount } = await getSubjectData(slug, subjectSlug);

  if (!exam || !subject) {
    notFound();
  }

  const breadcrumbItems = [
    { name: 'Home', url: '/' },
    { name: 'Exams', url: '/exams' },
    { name: exam.name, url: `/exams/${slug}` },
  ];
  if (stageName) {
    breadcrumbItems.push({ name: stageName, url: `/exams/${slug}` });
  }
  breadcrumbItems.push({ name: subject.name, url: `/exams/${slug}/${subjectSlug}` });

  const breadcrumbJsonLd = getBreadcrumbJsonLd(breadcrumbItems);

  const courseJsonLd = getCourseJsonLd({
    name: `${subject.name} for ${exam.name}`,
    description: `Complete chapter-wise syllabus, formula notes, and question banks for ${subject.name} in ${exam.name}.`,
    providerName: 'TaiyariBook',
    url: `/exams/${slug}/${subjectSlug}`,
  });

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <JsonLdScript data={courseJsonLd} />
      <ExamSubjectClient
        exam={exam}
        subject={subject}
        stageName={stageName}
        topics={topics}
        siblingSubjects={siblingSubjects}
        questionCount={questionCount}
      />
    </>
  );
}
