import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { addPublicAnswers } from '@/lib/questions/publicAnswers';
import { supabase } from '@/lib/supabase/client';
import { ExamPYQClient } from '@/components/exam/ExamPYQClient';
import { constructMetadata, getBreadcrumbJsonLd, getQuizJsonLd, JsonLdScript } from '@/lib/seo';

interface Props {
  params: Promise<{ slug: string; year: string }>;
}

async function getExamAndYearPYQData(slug: string, yearStr: string) {
  const year = parseInt(yearStr, 10);
  const { data: exam } = await supabase
    .from('exams')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (!exam || isNaN(year)) return { exam: null, papers: [], questions: [], years: [], subjects: [], year };

  const [papersRes, questionsRes, allPapersRes, allQuestionsRes, examSectionsRes] = await Promise.all([
    supabase
      .from('pyq_papers')
      .select('id, exam_id, title, slug, year, shift, tier, exam_date, pdf_storage_path, total_questions, duration_minutes, has_answer_key, download_count, created_at')
      .eq('exam_id', exam.id)
      .eq('year', year)
      .eq('status', 'published')
      .eq('is_archived', false)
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
      .eq('year', year)
      .eq('status', 'published')
      .order('question_number', { ascending: true }),
    supabase
      .from('pyq_papers')
      .select('year')
      .eq('exam_id', exam.id)
      .eq('status', 'published')
      .eq('is_archived', false),
    supabase
      .from('questions')
      .select('year')
      .eq('exam_id', exam.id)
      .eq('is_pyq', true)
      .eq('status', 'published'),
    supabase
      .from('exam_sections')
      .select('id, name, slug')
      .eq('exam_id', exam.id)
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('name', { ascending: true }),
  ]);

  const paperList = papersRes.data || [];
  const questionList = (await addPublicAnswers(questionsRes.data as any[] | null)).map((q: any) => ({
    ...q,
    options: (q.options || []).sort((a: any, b: any) => (a.option_key || '').localeCompare(b.option_key || '')),
  }));

  const paperYears = (allPapersRes.data || []).map((p) => p.year);
  const questionYears = (allQuestionsRes.data || []).map((q) => q.year).filter((y): y is number => typeof y === 'number');
  const years = Array.from(new Set([...paperYears, ...questionYears])).sort((a, b) => b - a);

  const subjects = examSectionsRes.data || [];

  return { exam, papers: paperList, questions: questionList, years, subjects, year };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, year: yearStr } = await params;
  const { exam, papers, questions, year } = await getExamAndYearPYQData(slug, yearStr);

  if (!exam) {
    return constructMetadata({
      title: 'Previous Year Question Papers — TaiyariBook',
      description: 'Official previous year question papers in PDF format.',
      canonicalPath: `/exams/${slug}/pyq/${yearStr}`,
      noIndex: true,
    });
  }

  const hasContent = papers.length > 0 || questions.length > 0;
  // Some exam names already carry a year ("NEET UG 2026")
  const examName = exam.name.replace(/\s*\b20\d{2}\b/, '');
  const title = `${examName} ${year} Solved Questions & Shift Papers with Solutions`;
  const description = `Solve official shifts of ${examName} ${year} previous year questions with step-by-step verified solutions, answer keys, and PDF question papers on TaiyariBook.`;

  return constructMetadata({
    title,
    description,
    canonicalPath: `/exams/${slug}/pyq/${yearStr}`,
    noIndex: !hasContent,
    keywords: [
      `${examName} ${year} Question Paper PDF`,
      `${examName} ${year} Solved Shift Questions`,
      `${examName} ${year} Answer Key`,
      `${examName} ${year} PYQ with Explanation`,
    ],
  });
}

export default async function ExamYearPYQPage({ params }: Props) {
  const { slug, year: yearStr } = await params;
  const { exam, papers, questions, years, subjects, year } = await getExamAndYearPYQData(slug, yearStr);

  if (!exam || isNaN(year)) {
    notFound();
  }

  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Exams', url: '/exams' },
    { name: exam.name, url: `/exams/${slug}` },
    { name: 'Previous Year Papers', url: `/exams/${slug}/pyq` },
    { name: `${year} Solved PYQs`, url: `/exams/${slug}/pyq/${yearStr}` },
  ]);

  const quizJsonLd = questions.length > 0
    ? getQuizJsonLd({
        name: `${exam.name.replace(/\s*\b20\d{2}\b/, '')} ${year} Solved Previous Year Questions`,
        description: `Official shift questions for ${exam.name.replace(/\s*\b20\d{2}\b/, '')} ${year} with verified step-by-step solutions.`,
        educationalLevel: exam.name,
        url: `/exams/${slug}/pyq/${yearStr}`,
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
        currentYear={year}
      />
    </>
  );
}
