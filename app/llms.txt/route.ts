import { SITE_URL } from '@/lib/seo';
import { createClient } from '@/lib/supabase/server';

// llms.txt: a plain-text guide that helps AI assistants (ChatGPT, Claude, Perplexity, Gemini)
// understand what TaiyariBook offers and which pages to cite. See https://llmstxt.org
export const revalidate = 3600;

export async function GET() {
  let forms: { slug: string; title: string; application_last_date?: string | null }[] = [];
  let exams: { slug: string; name: string }[] = [];
  try {
    const supabase = await createClient();
    const [formsRes, examsRes] = await Promise.all([
      supabase
        .from('live_forms')
        .select('slug, title, application_last_date')
        .not('status', 'in', '("draft","archived")')
        .not('publication_status', 'eq', 'draft')
        .gte('application_last_date', new Date().toISOString().slice(0, 10))
        .order('application_last_date', { ascending: true })
        .limit(40),
      supabase.from('exams').select('slug, name, status').eq('active', true).eq('status', 'active').order('display_order', { ascending: true }).limit(40),
    ]);
    forms = (formsRes.data as typeof forms) ?? [];
    exams = (examsRes.data as typeof exams) ?? [];
  } catch {
    // Serve the static part if the database is unreachable.
  }

  const lines: string[] = [
    '# TaiyariBook',
    '',
    '> TaiyariBook (taiyaribook.com) is a free exam-preparation platform for Indian government and entrance exams: SSC, Banking, Railways, UPSC, State PSC, Teaching, Defence, NEET and CUET. It offers verified shift-wise previous year questions (PYQs) with official answers, CBT-style mock tests, a live tracker of government job application forms (start date, last date, fee, eligibility, official apply link), exam results and cut-offs, and free tools such as an age eligibility calculator.',
    '',
    'Key facts:',
    '- Live form pages are checked against the official notification and link to the official website for applying.',
    '- PYQ answers are matched with the official final answer key where one is published.',
    '- Core practice and updates are free to use.',
    '',
    '## Main sections',
    `- [Live government forms](${SITE_URL}/live-forms): open recruitment forms with start date, last date, fee, age limit and vacancies`,
    `- [All exams](${SITE_URL}/exams): syllabus, exam pattern, eligibility and PYQs for each exam`,
    `- [Results and cut-offs](${SITE_URL}/results): declared results, category-wise cut-offs and merit lists`,
    `- [Age calculator](${SITE_URL}/age-calculator): check age eligibility for SSC, UPSC, RRB, IBPS with category relaxation`,
    `- [CGPA calculator](${SITE_URL}/cgpa-calculator): convert CGPA to percentage`,
    `- [About TaiyariBook](${SITE_URL}/about)`,
    '',
  ];

  if (exams.length) {
    lines.push('## Exam hubs');
    exams.forEach((e) => lines.push(`- [${e.name}](${SITE_URL}/exams/${e.slug})`));
    lines.push('');
  }

  if (forms.length) {
    lines.push('## Current live forms');
    forms.forEach((f) =>
      lines.push(`- [${f.title}](${SITE_URL}/live-forms/${f.slug})${f.application_last_date ? `: last date ${f.application_last_date}` : ''}`)
    );
    lines.push('');
  }

  lines.push('## Contact', '- Support: support@taiyaribook.com', `- Report an error: ${SITE_URL}/support`, '');

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
