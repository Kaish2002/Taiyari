import Link from 'next/link';
import { constructMetadata } from '@/lib/seo';
import { SYLLABUS_GUIDES, syllabusPath } from '@/lib/syllabus';
import { pick } from '@/lib/syllabus/types';

export const metadata = constructMetadata({
  title: 'Exam Syllabus in Hindi and English',
  description: 'Syllabus and exam pattern of UP Police Constable, BPSC AEDO, CUET PG, UP PCS J and Uttarakhand Police SI, in Hindi and English, from official notices.',
  canonicalPath: '/syllabus',
});

const COLOURS = ['#ffd166', '#9bdccb', '#a9cdf5', '#f6b5a2', '#d3c1f2'];

export default function SyllabusIndexPage() {
  return (
    <div className="bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 text-[#14222d] sm:px-6 lg:py-12">
        <h1 className="font-display text-[30px] font-extrabold leading-tight sm:text-[42px]">Exam syllabus</h1>
        <p className="mt-2 max-w-[60ch] text-slate-700">Topics, exam pattern and cut-offs, taken from the official notices. Every guide is in English and Hindi.</p>
        <ul className="mt-6 grid gap-1 overflow-hidden rounded-2xl sm:grid-cols-2">
          {SYLLABUS_GUIDES.map((guide, i) => (
            <li key={guide.slug} className={`flex min-h-[150px] flex-col justify-between gap-4 p-5 ${i === 0 ? 'sm:col-span-2' : ''}`} style={{ background: COLOURS[i % COLOURS.length] }}>
              <div>
                <h2 className="font-display text-xl font-extrabold">{pick(guide.exam, 'en')}</h2>
                <p>{guide.stats.map((s) => `${pick(s.value, 'en')} ${pick(s.label, 'en')}`).slice(0, 2).join(', ')}</p>
              </div>
              <div className="flex gap-2.5">
                <Link href={syllabusPath(guide.slug, 'en')} aria-label={`${pick(guide.exam, 'en')} in English`} className="flex min-h-[44px] items-center rounded-lg bg-[#0b3347] px-5 font-bold text-white">English</Link>
                <Link href={syllabusPath(guide.slug, 'hi')} lang="hi" aria-label={`${pick(guide.exam, 'hi')} हिंदी में`} className="flex min-h-[44px] items-center rounded-lg border-[1.5px] border-[#0b3347] px-5 font-bold">हिंदी</Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
