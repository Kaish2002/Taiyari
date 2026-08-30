import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { ExamTopicClient } from '@/components/exam/ExamTopicClient';
import { constructMetadata, getBreadcrumbJsonLd, getQuizJsonLd, JsonLdScript } from '@/lib/seo';

interface Props {
  params: Promise<{ slug: string; subject: string; topic: string }>;
}

async function getTopicData(examSlug: string, subjectSlug: string, topicSlug: string) {
  const { data: exam } = await supabase
    .from('exams')
    .select('*')
    .eq('slug', examSlug)
    .maybeSingle();

  if (!exam) return { exam: null, subject: null, topic: null, siblingTopics: [], questions: [] };

  const { data: subject } = await supabase
    .from('subjects')
    .select('*')
    .eq('slug', subjectSlug)
    .maybeSingle();

  if (!subject) return { exam, subject: null, topic: null, siblingTopics: [], questions: [] };

  const { data: topic } = await supabase
    .from('topics')
    .select('*')
    .eq('slug', topicSlug)
    .eq('subject_id', subject.id)
    .maybeSingle();

  if (!topic) return { exam, subject, topic: null, siblingTopics: [], questions: [] };

  const [siblingTopicsRes, questionsRes] = await Promise.all([
    supabase
      .from('topics')
      .select('*')
      .eq('subject_id', subject.id)
      .order('name', { ascending: true }),
    supabase
      .from('questions')
      .select('*, options:question_options(*)')
      .eq('exam_id', exam.id)
      .eq('subject_id', subject.id)
      .eq('topic_id', topic.id)
      .order('created_at', { ascending: false }),
  ]);

  const siblingTopics = siblingTopicsRes.data || [];
  const formattedQuestions = (questionsRes.data || []).map((q: any) => ({
    ...q,
    options: (q.options || []).sort((a: any, b: any) => (a.option_key || '').localeCompare(b.option_key || '')),
  }));

  return { exam, subject, topic, siblingTopics, questions: formattedQuestions };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, subject: subjectSlug, topic: topicSlug } = await params;
  const { exam, subject, topic, questions } = await getTopicData(slug, subjectSlug, topicSlug);

  if (!exam || !subject || !topic) {
    return constructMetadata({
      title: 'Topic Practice Drills — TaiyariBook',
      description: 'Topic-wise practice questions with detailed solutions.',
      canonicalPath: `/exams/${slug}/${subjectSlug}/${topicSlug}`,
      noIndex: true,
    });
  }

  const hasQuestions = questions.length > 0;
  const title = `${topic.name} Questions & PYQs for ${exam.name} (${subject.name})`;
  const description = `Practice ${topic.name} chapter questions and official previous year questions for ${exam.name} (${subject.name}). Includes step-by-step verified explanations, answer keys, and timed CBT drills on TaiyariBook.`;

  return constructMetadata({
    title,
    description,
    canonicalPath: `/exams/${slug}/${subjectSlug}/${topicSlug}`,
    noIndex: !hasQuestions,
    keywords: [
      `${topic.name} ${exam.name}`,
      `${topic.name} PYQs`,
      `${topic.name} Questions with Solutions`,
      `${subject.name} ${topic.name} Practice Test`,
    ],
  });
}

export default async function ExamTopicPage({ params }: Props) {
  const { slug, subject: subjectSlug, topic: topicSlug } = await params;
  const { exam, subject, topic, siblingTopics, questions } = await getTopicData(slug, subjectSlug, topicSlug);

  if (!exam || !subject || !topic) {
    notFound();
  }

  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Exams', url: '/exams' },
    { name: exam.name, url: `/exams/${slug}` },
    { name: subject.name, url: `/exams/${slug}/${subjectSlug}` },
    { name: topic.name, url: `/exams/${slug}/${subjectSlug}/${topicSlug}` },
  ]);

  const quizJsonLd = questions.length > 0
    ? getQuizJsonLd({
        name: `${topic.name} (${subject.name}) Drill Bank`,
        description: `Targeted chapter practice question bank for ${topic.name} in ${exam.name}.`,
        educationalLevel: exam.name,
        url: `/exams/${slug}/${subjectSlug}/${topicSlug}`,
        questionsCount: questions.length,
      })
    : null;

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      {quizJsonLd && <JsonLdScript data={quizJsonLd} />}
      <ExamTopicClient
        exam={exam}
        subject={subject}
        topic={topic}
        siblingTopics={siblingTopics}
        questions={questions}
      />
    </>
  );
}
