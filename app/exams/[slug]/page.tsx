import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ExamHubContainer } from '@/components/exam/ExamHubContainer';
// Public, cookie-free client: this page only reads published exam data, and
// avoiding cookies() lets Vercel cache the page (ISR) instead of rendering it per request.
import { supabase } from '@/lib/supabase/client';
import { constructMetadata, getBreadcrumbJsonLd, getCourseJsonLd, getFAQJsonLd, JsonLdScript } from '@/lib/seo';
import { getCanonicalExam } from '@/lib/exams/canonicalExamRegistry';

interface Props {
  params: Promise<{ slug: string }>;
}

// Cache the rendered page and refresh it in the background at most every 5 minutes.
export const revalidate = 300;
// No pages are pre-built at deploy time; each one is rendered on first visit and then cached.
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

const FALLBACK_EXAM_TITLES: Record<string, { name: string; desc: string }> = {
  neet: {
    name: 'NEET UG 2026',
    desc: 'Complete medical entrance examination portal for NEET UG: Physics, Chemistry, Biology chapter-wise PYQs, CBT mock tests, cutoff trends, and official NTA syllabus.',
  },
  cuet: {
    name: 'CUET UG 2026',
    desc: 'Central Universities Entrance Test preparation hub: Domain subjects, General Test, Language section papers, official PYQs, and online CBT mock series.',
  },
  upsc: {
    name: 'UPSC CSE 2026',
    desc: 'Union Public Service Commission Civil Services Examination: Prelims GS Paper 1, CSAT Paper 2, Mains syllabus, previous years papers, and daily current affairs.',
  },
  ssc: {
    name: 'SSC CGL & Tier-1 2026',
    desc: 'Staff Selection Commission Combined Graduate Level Examination: Quantitative Aptitude, Reasoning, English, and General Awareness shift PYQs and mock series.',
  },
};


const YEAR = new Date().getFullYear();

function withYear(name: string) {
  return /\b20\d{2}\b/.test(name) ? name : `${name} ${YEAR}`;
}

function clamp(text: string, max = 158) {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : clean.slice(0, max - 1).replace(/[\s,;:.-]+\S*$/, '') + '…';
}

/** Factual Q&A built from the exam record: used for FAQPage JSON-LD (rich results + AI answer engines). */
function buildExamFaqs(name: string, exam: any): { question: string; answer: string }[] {
  if (!exam) return [];
  const faqs: { question: string; answer: string }[] = [];
  if (exam.conducting_body) faqs.push({ question: `Who conducts the ${name}?`, answer: `${name} is conducted by ${exam.conducting_body}.` });
  const tiers = exam.exam_pattern?.tiers;
  if (Array.isArray(tiers) && tiers.length) {
    const t = tiers
      .map((x: any) => {
        const bits = [x.mode, x.total_questions && `${x.total_questions} questions`, x.total_marks && `${x.total_marks} marks`, x.duration_minutes && `${x.duration_minutes} minutes`, x.negative_marking ? `${x.negative_marking} negative marking` : null].filter(Boolean);
        return `${x.tier}${bits.length ? ` (${bits.join(', ')})` : ''}`;
      })
      .join('; ');
    faqs.push({ question: `What is the exam pattern of ${name}?`, answer: `${name} has ${tiers.length} stage${tiers.length > 1 ? 's' : ''}: ${t}.` });
  }
  const sections = exam.syllabus?.sections;
  if (Array.isArray(sections) && sections.length) {
    faqs.push({ question: `What subjects are in the ${name} syllabus?`, answer: `The ${name} syllabus covers ${sections.map((x: any) => x.name).join(', ')}.` });
  }
  if (exam.eligibility) faqs.push({ question: `Who is eligible for ${name}?`, answer: String(exam.eligibility) });
  if (exam.selection_process) faqs.push({ question: `What is the selection process of ${name}?`, answer: String(exam.selection_process) });
  faqs.push({ question: `Where can I practise ${name} previous year questions for free?`, answer: `TaiyariBook has verified, shift-wise ${name} previous year questions with official answers and explanations, free to practise online.` });
  return faqs;
}

async function getExamData(slug: string) {
  const normalizedSlug = slug.toLowerCase();
  const canonical = getCanonicalExam(normalizedSlug);
  const fallback = FALLBACK_EXAM_TITLES[normalizedSlug] || (canonical ? { name: canonical.name, desc: canonical.description } : undefined);

  const { data: exam } = await supabase
    .from('exams')
    .select('*')
    .eq('slug', normalizedSlug)
    .maybeSingle();

  if (exam && (exam.status === 'inactive' || exam.active === false)) {
    return null;
  }

  if (!exam && !fallback) {
    return null;
  }

  const name = exam?.name || fallback?.name || slug.toUpperCase();
  const description =
    exam?.description ||
    fallback?.desc ||
    `Complete examination preparation hub for ${name}.`;

  return { exam, name, description, slug: normalizedSlug };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const examData = await getExamData(slug);

  if (!examData) {
    return constructMetadata({
      title: 'Exam Not Found — TaiyariBook',
      description: 'The requested competitive examination was not found on TaiyariBook.',
      canonicalPath: `/exams/${slug.toLowerCase()}`,
      noIndex: true,
    });
  }

  const { exam, name, description, slug: normalizedSlug } = examData;

  if (exam?.status === 'coming_soon') {
    return constructMetadata({
      title: `${withYear(name)}: Syllabus, Exam Pattern & Eligibility`,
      description: description || `Complete syllabus, exam pattern, eligibility criteria, and preparation details for ${name}. Full module coming soon on TaiyariBook.`,
      canonicalPath: `/exams/${normalizedSlug}`,
      keywords: [
        `${name} 2026`,
        `${name} Syllabus`,
        `${name} Eligibility Criteria`,
        `${name} Exam Pattern`,
        `${name} Preparation TaiyariBook`,
      ],
    });
  }

  const factual = [
    exam?.conducting_body && `by ${exam.conducting_body}`,
  ].filter(Boolean).join(' ');
  const metaDescription = clamp(
    `${withYear(name)}${factual ? ` ${factual}` : ''}: syllabus, exam pattern, eligibility and verified shift-wise PYQs with solutions. Practise free on TaiyariBook.`
  );

  return constructMetadata({
    title: `${withYear(name)}: Syllabus, Exam Pattern, PYQs & Mock Tests`,
    description: metaDescription,
    canonicalPath: `/exams/${normalizedSlug}`,
    keywords: [
      `${name} 2026`,
      `${name} PYQ Papers`,
      `${name} Mock Tests Free`,
      `${name} Syllabus and Exam Pattern`,
      `${name} Previous Year Questions with Solutions`,
    ],
  });
}

export default async function DynamicExamPage({ params }: Props) {
  const { slug } = await params;
  const examData = await getExamData(slug);

  if (!examData) {
    notFound();
  }

  const { exam, name, description, slug: normalizedSlug } = examData;
  const faqs = buildExamFaqs(name, exam);
  const faqJsonLd = faqs.length > 1 ? getFAQJsonLd(faqs) : null;

  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Exams', url: '/exams' },
    { name: name, url: `/exams/${normalizedSlug}` },
  ]);

  const courseJsonLd = getCourseJsonLd({
    name: `${name} Exam Preparation Program`,
    description,
    url: `/exams/${normalizedSlug}`,
  });

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <JsonLdScript data={courseJsonLd} />
      {faqJsonLd && <JsonLdScript data={faqJsonLd} />}
      <ExamHubContainer slug={normalizedSlug} />
      {faqs.length > 1 && (
        <section aria-labelledby="exam-faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
          <h2 id="exam-faq" className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
            {name}: frequently asked questions
          </h2>
          <div className="mt-4 divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200 overflow-hidden">
            {faqs.map((f, i) => (
              <details key={f.question} className="group" open={i === 0}>
                <summary className="flex items-center justify-between gap-4 px-5 py-4 cursor-pointer list-none font-semibold text-slate-900 text-sm sm:text-base">
                  {f.question}
                  <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center shrink-0 text-slate-500 transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="px-5 pb-4 -mt-1 text-sm text-slate-600 leading-relaxed">{f.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
