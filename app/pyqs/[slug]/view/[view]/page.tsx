import type { Metadata } from 'next';
import { PaperView, paperMetadata } from '../../paperView';

interface PageProps {
  params: Promise<{ slug: string; view: string }>;
}

// The paper opened at one part. Students see the address /pyqs/<paper>?view=<part>: next.config.ts
// sends those links here, so that they are cached too.
export const revalidate = 300;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  return paperMetadata((await params).slug);
}

export default async function PyqPaperViewRoute({ params }: PageProps) {
  const { slug, view } = await params;
  return <PaperView slug={slug} view={view} />;
}
