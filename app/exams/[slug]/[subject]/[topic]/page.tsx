import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { ExamTopicClient } from '@/components/exam/ExamTopicClient';
import { constructMetadata, getBreadcrumbJsonLd, getQuizJsonLd, JsonLdScript } from '@/lib/seo';
import { resolveExamSectionBySlug, resolveExamTopicBySlug } from '@/lib/taxonomy';

interface Props {
  params: Promise<{ slug: string; subject: string; topic: string }>;
}

// Cache the rendered page and refresh it in the background at most every 5 minutes.
export const revalidate = 300;
// No pages are pre-built at deploy time; each one is rendered on first visit and then cached.
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

async function getTopicData(examSlug: string, subjectSlug: string, topicSlug: string, stageSlug?: string) {
  const { data: exam } = await supabase
    .from('exams')
    .select('*')
    .eq('slug', examSlug)
    .maybeSingle();

  if (!exam) return { exam: null, subject: null, topic: null, stageName: null, siblingTopics: [], questions: [] };

  // 1. PRIMARY AUTHORITATIVE RESOLUTION:
  // Step 1A: Resolve Section scoped to Exam
  const section = await resolveExamSectionBySlug(exam.id, subjectSlug, stageSlug);

  if (section) {
    // Step 1B: Resolve Topic scoped strictly to Section
    const topic = await resolveExamTopicBySlug(section.id, topicSlug);

    if (topic) {
      // Step 1C: Fetch Root Sibling Topics for this section
      const [siblingTopicsRes, questionsRes, legacyTopicRes] = await Promise.all([
        supabase
          .from('exam_topics')
          .select('*')
          .eq('section_id', section.id)
          .is('parent_topic_id', null)
          .eq('is_active', true)
          .order('display_order', { ascending: true }),
        supabase
          .from('questions')
          .select(`
            id,
            question_number,
            question_text,
            question_text_hi,
            question_image,
            explanation,
            explanation_hi,
            explanation_image_path,
            correct_option,
            difficulty,
            question_type,
            subject_id,
            topic_id,
            exam_id,
            section_id,
            exam_topic_id,
            year,
            shift,
            marks,
            negative_marks,
            language,
            source,
            is_pyq,
            status,
            created_at,
            options:question_options(id, option_key, option_text, option_text_hi, option_image)
          `)
          .eq('exam_id', exam.id)
          .eq('exam_topic_id', topic.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('topics')
          .select('id')
          .eq('slug', topicSlug)
          .maybeSingle(),
      ]);

      let rawQuestions = questionsRes.data || [];

      // Safe dual-read: if 0 newly classified questions, fallback to unmigrated legacy questions for this specific exam
      if (rawQuestions.length === 0 && legacyTopicRes.data?.id) {
        const { data: legacyQuestions } = await supabase
          .from('questions')
          .select(`
            id,
            question_number,
            question_text,
            question_text_hi,
            question_image,
            explanation,
            explanation_hi,
            explanation_image_path,
            correct_option,
            difficulty,
            question_type,
            subject_id,
            topic_id,
            exam_id,
            section_id,
            exam_topic_id,
            year,
            shift,
            marks,
            negative_marks,
            language,
            source,
            is_pyq,
            status,
            created_at,
            options:question_options(id, option_key, option_text, option_text_hi, option_image)
          `)
          .eq('exam_id', exam.id)
          .eq('topic_id', legacyTopicRes.data.id)
          .is('exam_topic_id', null)
          .order('created_at', { ascending: false });

        if (legacyQuestions && legacyQuestions.length > 0) {
          rawQuestions = legacyQuestions;
        }
      }

      const formattedQuestions = rawQuestions.map((q: any) => ({
        ...q,
        options: (q.options || []).sort((a: any, b: any) => (a.option_key || '').localeCompare(b.option_key || '')),
      }));

      const siblingTopics = (siblingTopicsRes.data || []).map((t: any) => ({
        id: t.id,
        name: t.name,
        slug: t.slug,
        subject_id: section.id,
        is_high_yield: t.is_high_yield,
        description: t.description,
      }));

      const subjectObj = {
        id: section.id,
        name: section.name,
        slug: section.slug,
        description: (section as any).description || null,
      };

      const topicObj = {
        id: topic.id,
        name: topic.name,
        slug: topic.slug,
        subject_id: section.id,
        is_high_yield: topic.is_high_yield,
        description: topic.description,
      };

      return {
        exam,
        subject: subjectObj,
        topic: topicObj,
        stageName: section.stage?.name || null,
        siblingTopics,
        questions: formattedQuestions,
      };
    }
  }

  // 2. FALLBACK RESOLUTION: Legacy subjects and topics tables
  const { data: subject } = await supabase
    .from('subjects')
    .select('*')
    .eq('slug', subjectSlug)
    .maybeSingle();

  if (!subject) return { exam, subject: null, topic: null, stageName: null, siblingTopics: [], questions: [] };

  const { data: topic } = await supabase
    .from('topics')
    .select('*')
    .eq('slug', topicSlug)
    .eq('subject_id', subject.id)
    .maybeSingle();

  if (!topic) return { exam, subject, topic: null, stageName: null, siblingTopics: [], questions: [] };

  const [siblingTopicsRes, questionsRes] = await Promise.all([
    supabase
      .from('topics')
      .select('*')
      .eq('subject_id', subject.id)
      .order('name', { ascending: true }),
    supabase
      .from('questions')
      .select(`
        id,
        question_number,
        question_text,
        question_text_hi,
        question_image,
        explanation,
        explanation_hi,
        explanation_image_path,
        correct_option,
        difficulty,
        question_type,
        subject_id,
        topic_id,
        exam_id,
        section_id,
        exam_topic_id,
        year,
        shift,
        marks,
        negative_marks,
        language,
        source,
        is_pyq,
        status,
        created_at,
        options:question_options(id, option_key, option_text, option_text_hi, option_image)
      `)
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

  return { exam, subject, topic, stageName: null, siblingTopics, questions: formattedQuestions };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, subject: subjectSlug, topic: topicSlug } = await params;
  const { exam, subject, topic, stageName, questions } = await getTopicData(slug, subjectSlug, topicSlug);

  if (!exam || !subject || !topic) {
    return constructMetadata({
      title: 'Topic Practice Drills — TaiyariBook',
      description: 'Topic-wise practice questions with detailed solutions.',
      canonicalPath: `/exams/${slug}/${subjectSlug}/${topicSlug}`,
      noIndex: true,
    });
  }

  const hasQuestions = questions.length > 0;
  const stageSuffix = stageName ? ` (${stageName})` : '';
  const title = `${topic.name} Questions & PYQs for ${exam.name} — ${subject.name}${stageSuffix}`;
  const description = `Practice ${topic.name} chapter questions and official previous year questions for ${exam.name} (${subject.name}${stageSuffix}). Includes step-by-step verified explanations, answer keys, and timed CBT drills on TaiyariBook.`;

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
  const { exam, subject, topic, stageName, siblingTopics, questions } = await getTopicData(slug, subjectSlug, topicSlug);

  if (!exam || !subject || !topic) {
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
  breadcrumbItems.push({ name: topic.name, url: `/exams/${slug}/${subjectSlug}/${topicSlug}` });

  const breadcrumbJsonLd = getBreadcrumbJsonLd(breadcrumbItems);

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
        stageName={stageName}
        topic={topic}
        siblingTopics={siblingTopics}
        questions={questions}
      />
    </>
  );
}
