import { SyllabusRoute, syllabusMetadata, syllabusParams, type SyllabusRouteProps } from '@/components/syllabus/syllabusRoute';

// Rebuilt hourly, so that a form shows as closed once its last date has passed
export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = syllabusParams;
export const generateMetadata = (props: SyllabusRouteProps) => syllabusMetadata(props, 'hi');

export default function Page({ params }: SyllabusRouteProps) {
  return <SyllabusRoute params={params} lang="hi" />;
}
