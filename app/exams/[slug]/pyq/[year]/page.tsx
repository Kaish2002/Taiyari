import type { Metadata } from 'next';
import { getArchive } from '@/lib/pyq/archive';
import { archiveMetadata, ArchiveView, readYear } from '../archiveView';

interface Props {
  params: Promise<{ slug: string; year: string }>;
}

// The first page, cached whole and refreshed at most every 5 minutes (PYQ_CACHE_SECONDS).
// Reading searchParams here would switch that off, so next.config.ts sends links with
// ?page= or ?section= to ./browse instead.
export const revalidate = 300;
// Nothing is built at deploy time; each page is made on its first visit.
export async function generateStaticParams() {
  return [];
}

async function load(params: Props['params']) {
  const { slug, year: yearText } = await params;
  const year = readYear(yearText);
  return { archive: await getArchive(slug, 1, '', year), slug, page: 1, year };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return archiveMetadata(await load(params));
}

export default async function ExamYearPYQPage({ params }: Props) {
  return <ArchiveView {...await load(params)} />;
}
