import { redirect } from 'next/navigation';
import { isLaunchedExamSlug } from '@/lib/exams/launchedExams';

/**
 * Only launched exams (SSC, UPSC CSE, NEET UG) have public pages for now.
 * Any other exam URL, including its PYQ and subject pages, goes to /exams.
 */
export default async function ExamSlugLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!isLaunchedExamSlug(slug)) redirect('/exams');
  return <>{children}</>;
}
