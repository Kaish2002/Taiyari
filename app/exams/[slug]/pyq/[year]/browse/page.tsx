import type { Metadata } from 'next';
import { getCachedArchive } from '@/lib/pyq/archive';
import { archiveMetadata, ArchiveView, readArchiveSearch, readYear, type ArchiveSearch } from '../../archiveView';

interface Props {
  params: Promise<{ slug: string; year: string }>;
  searchParams: ArchiveSearch;
}

// Later pages and single sections. Students see the address without /browse: next.config.ts
// sends links with ?page= or ?section= here.
async function load({ params, searchParams }: Props) {
  const { slug, year: yearText } = await params;
  const year = readYear(yearText);
  const { page, section } = await readArchiveSearch(searchParams);
  return { archive: await getCachedArchive(slug, page, section, year), slug, page, year };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return archiveMetadata(await load(props));
}

export default async function ExamYearPYQBrowsePage(props: Props) {
  return <ArchiveView {...await load(props)} />;
}
