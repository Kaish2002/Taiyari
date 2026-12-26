import type { Metadata } from 'next';
import { getCachedArchive } from '@/lib/pyq/archive';
import { archiveMetadata, ArchiveView, readArchiveSearch, type ArchiveSearch } from '../archiveView';

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: ArchiveSearch;
}

// Later pages and single sections. Students see the address without /browse: next.config.ts
// sends links with ?page= or ?section= here.
async function load({ params, searchParams }: Props) {
  const { slug } = await params;
  const { page, section } = await readArchiveSearch(searchParams);
  return { archive: await getCachedArchive(slug, page, section), slug, page };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return archiveMetadata(await load(props));
}

export default async function ExamPYQBrowsePage(props: Props) {
  return <ArchiveView {...await load(props)} />;
}
