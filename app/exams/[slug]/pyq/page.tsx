import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { ExamPYQClient } from '@/components/exam/ExamPYQClient';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';
import { constructMetadata, getBreadcrumbJsonLd, getQuizJsonLd, JsonLdScript } from '@/lib/seo';

interface Props {
  params: Promise<{ slug: string }>;
}

async function getExamAndPYQData(slug: string) {
  const { data: exam } = await supabase
    .from('exams')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (!exam) return { exam: null, papers: [], questions: [], years: [], subjects: [] };

  const [papersRes, questionsRes, examSectionsRes] = await Promise.all([
    supabase
      .from('pyq_papers')
      .select('id, exam_id, title, slug, year, shift, tier, exam_date, pdf_storage_path, total_questions, duration_minutes, has_answer_key, download_count, created_at')
      .eq('exam_id', exam.id)
      .eq('status', 'published')
      .eq('is_archived', false)
      .order('year', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('questions')
      .select(`
        id,
        question_number,
        section_id,
        exam_topic_id,
        question_text,
        question_text_hi,
        question_image,
        explanation,
        explanation_hi,
        explanation_image_path,
        correct_option,
        difficulty,
        year,
        shift,
        marks,
        negative_marks,
        is_pyq,
        section:exam_sections(id, name, slug),
        exam_topic:exam_topics(id, name, slug),
        options:question_options(id, option_key, option_text, option_text_hi, option_image)
      `)
      .eq('exam_id', exam.id)
      .eq('is_pyq', true)
      .eq('status', 'published')
      .order('year', { ascending: false })
      .order('question_number', { ascending: true }),
    supabase
      .from('exam_sections')
      .select('id, name, slug')
      .eq('exam_id', exam.id)
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('name', { ascending: true }),
  ]);

  const paperList = papersRes.data || [];
  const questionList = (questionsRes.data || []).map((q: any) => ({
    ...q,
    options: (q.options || []).sort((a: any, b: any) => (a.option_key || '').localeCompare(b.option_key || '')),
  }));

  const paperYears = paperList.map((p) => p.year);
  const questionYears = questionList.map((q) => q.year).filter((y): y is number => typeof y === 'number');
  const years = Array.from(new Set([...paperYears, ...questionYears])).sort((a, b) => b - a);

  const subjects = examSectionsRes.data || [];

  return { exam, papers: paperList, questions: questionList, years, subjects };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { exam, papers, questions } = await getExamAndPYQData(slug);

  if (!exam) {
    return constructMetadata({
      title: 'Previous Year Question Papers — TaiyariBook',
      description: 'Official previous year question papers in PDF format with answer keys.',
      canonicalPath: `/exams/${slug}/pyq`,
      noIndex: true,
    });
  }

  const title = `${exam.name} Previous Year Question Papers (PYQs) PDF with Solutions`;
  const description = `Practice official shift questions and download ${exam.name} previous year question papers with official answer keys on TaiyariBook.`;

  return constructMetadata({
    title,
    description,
    canonicalPath: `/exams/${slug}/pyq`,
    keywords: [
      `${exam.name} PYQ PDF`,
      `${exam.name} Previous Year Papers`,
      `${exam.name} Question Papers with Solutions`,
      `${exam.name} Shift Wise Solved Papers`,
      `${exam.name} Official Answer Key`,
    ],
  });
}

export default async function ExamPYQArchivePage({ params }: Props) {
  const { slug } = await params;
  const { exam, papers, questions, years, subjects } = await getExamAndPYQData(slug);

  if (!exam) {
    notFound();
  }

  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Exams', url: '/exams' },
    { name: exam.name, url: `/exams/${slug}` },
    { name: 'Previous Year Papers', url: `/exams/${slug}/pyq` },
  ]);

  if (papers.length === 0 && questions.length === 0) {
    return (
      <>
        <JsonLdScript data={breadcrumbJsonLd} />
        <SectionComingSoon
          title={`${exam.name} Previous Year Papers`}
          subtitle="High-quality exam content is being prepared. Stay tuned."
          description={`Verified shift papers, step-by-step solutions, and answer keys for ${exam.name} are currently being curated by our subject specialists.`}
        />
      </>
    );
  }

  const quizJsonLd = questions.length > 0
    ? getQuizJsonLd({
        name: `${exam.name} Previous Year Questions Bank`,
        description: `Official shift previous year questions for ${exam.name} with step-by-step solutions.`,
        educationalLevel: exam.name,
        url: `/exams/${slug}/pyq`,
        questionsCount: questions.length,
      })
    : null;

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      {quizJsonLd && <JsonLdScript data={quizJsonLd} />}
      <ExamPYQClient
        exam={exam}
        papers={papers}
        questions={questions}
        years={years}
        subjects={subjects}
      />
    </>
  );
}
