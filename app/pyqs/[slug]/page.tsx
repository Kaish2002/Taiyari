import type { Metadata } from 'next';
import { PaperView, paperMetadata } from './paperView';

interface PageProps {
  params: Promise<{ slug: string }>;
}

// Cached whole and refreshed at most every 5 minutes. Reading searchParams here would switch
// that off, so next.config.ts sends links with ?view= to ./view instead.
export const revalidate = 300;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  return paperMetadata((await params).slug);
}

export default async function PyqPaperRoute({ params }: PageProps) {
  return <PaperView slug={(await params).slug} />;
}
