import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { ExamSubjectClient } from '@/components/exam/ExamSubjectClient';
import { constructMetadata, getBreadcrumbJsonLd, getCourseJsonLd, JsonLdScript } from '@/lib/seo';

interface Props {
  params: Promise<{ slug: string; subject: string }>;
}

async function getSubjectData(examSlug: string, subjectSlug: string) {
  const { data: exam } = await supabase
    .from('exams')
    .select('*')
    .eq('slug', examSlug)
    .maybeSingle();

  if (!exam) return { exam: null, subject: null, topics: [], siblingSubjects: [], questionCount: 0 };

  const { data: subject } = await supabase
    .from('subjects')
    .select('*')
    .eq('slug', subjectSlug)
    .maybeSingle();

  if (!subject) return { exam, subject: null, topics: [], siblingSubjects: [], questionCount: 0 };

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

  return { exam, subject, topics, siblingSubjects, questionCount };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, subject: subjectSlug } = await params;
  const { exam, subject, topics, questionCount } = await getSubjectData(slug, subjectSlug);

  if (!exam || !subject) {
    return constructMetadata({
      title: 'Subject Preparation Hub — TaiyariBook',
      description: 'Chapter-wise syllabus, previous year questions and practice drills.',
      canonicalPath: `/exams/${slug}/${subjectSlug}`,
      noIndex: true,
    });
  }

  const hasContent = topics.length > 0 || questionCount > 0;
  const title = `${subject.name} for ${exam.name} — Chapter-wise Notes, Topics & PYQs`;
  const description = `Master ${subject.name} for ${exam.name}. Access chapter-wise syllabus, verified practice questions, official PYQs, key formulas, and topic-wise CBT test drills on TaiyariBook.`;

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
  const { exam, subject, topics, siblingSubjects, questionCount } = await getSubjectData(slug, subjectSlug);

  if (!exam || !subject) {
    notFound();
  }

  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Exams', url: '/exams' },
    { name: exam.name, url: `/exams/${slug}` },
    { name: subject.name, url: `/exams/${slug}/${subjectSlug}` },
  ]);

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
        topics={topics}
        siblingSubjects={siblingSubjects}
        questionCount={questionCount}
      />
    </>
  );
}
