import { redirect } from 'next/navigation';

const PAGE_FOR_TAB: Record<string, string> = {
  mocks: '/admin/mock-tests',
  practice: '/admin/practice-sets',
  pyqs: '/admin/pyqs',
};

/** The old content hub. Its four tabs are pages of their own now; old bookmarks still arrive here. */
export default async function OldContentHubPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { tab, exam, examId } = await searchParams;
  const chosen = examId || exam;
  redirect(`${PAGE_FOR_TAB[tab || ''] || '/admin/questions'}${chosen ? `?exam=${encodeURIComponent(chosen)}` : ''}`);
}
