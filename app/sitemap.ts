import type { MetadataRoute } from 'next';
import { unstable_cache } from 'next/cache';
import { SITE_URL } from '@/lib/seo';
import { createClient } from '@/lib/supabase/server';
import { supabase as publicSupabase } from '@/lib/supabase/client';
import { SYLLABUS_GUIDES, syllabusPath } from '@/lib/syllabus';
import { NOT_FOR_A_MOCK } from '@/lib/taxonomy';
import { getLatestDeclaredResults } from '@/lib/data/resultsData';
import { isLaunchedExam } from '@/lib/exams/launchedExams';
import {
  MIN_QUESTIONS_TO_LIST,
  countQuestions,
  emptyCounts,
  fetchAllRows,
  pyqYearsOf,
  type QuestionRow,
} from '@/lib/sitemap/questionCounts';

export const revalidate = 3600; // Revalidate sitemap hourly

/** Reading every question takes many requests, so the counts are kept for an hour. */
const getQuestionCounts = unstable_cache(
  async () =>
    countQuestions(
      await fetchAllRows<QuestionRow>((from, to) =>
        publicSupabase
          .from('questions')
          .select('exam_id, section_id, exam_topic_id, subject_id, topic_id, year, is_pyq', { count: 'exact' })
          .eq('status', 'published')
          .or(NOT_FOR_A_MOCK)
          .order('id', { ascending: true })
          .range(from, to)
      )
    ),
  ['sitemap-question-counts'],
  { revalidate: 3600 }
);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient();
  const currentDate = new Date().toISOString();

  // 1. Static Core Landing Pages
  // Coming-soon hubs (/pyqs, /mock-tests, /current-affairs, /current-affairs/quiz, /study-material)
  // are noindex until they have real content, so they are left out of the sitemap on purpose.
  // /pyqs is added below once it lists a paper. No lastModified here: a date that always says "now"
  // teaches Google to ignore the sitemap's dates.
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}`,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/exams`,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/exams/neet`,
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/exams/upsc`,
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/exams/ssc`,
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/practice-sets`,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/pyqs/practice`,
      changeFrequency: 'daily',
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/live-forms`,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/results`,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/about`,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/support`,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/privacy-policy`,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/terms`,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/disclaimer`,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/age-calculator`,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/cgpa-calculator`,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
  ];

  const dynamicRoutes: MetadataRoute.Sitemap = [];

  staticRoutes.push({ url: `${SITE_URL}/syllabus`, changeFrequency: 'weekly', priority: 0.8 });
  SYLLABUS_GUIDES.forEach((guide) => {
    const en = `${SITE_URL}${syllabusPath(guide.slug, 'en')}`;
    const hi = `${SITE_URL}${syllabusPath(guide.slug, 'hi')}`;
    [en, hi].forEach((url) =>
      staticRoutes.push({ url, lastModified: guide.updated, changeFrequency: 'weekly', priority: 0.85, alternates: { languages: { 'en-IN': en, 'hi-IN': hi } } }),
    );
  });

  try {
    const [
      examsRes,
      liveFormsRes,
      currentAffairsRes,
      mockTestsRes,
      pyqPapersRes,
      examSubjectsRes,
      topicsRes,
      questionCounts,
      examSectionsRes,
      examTopics,
      examGuidesRes,
      practiceSetsRes,
    ] = await Promise.all([
      supabase.from('exams').select('id, slug, updated_at, status').eq('active', true).neq('status', 'inactive'),
      supabase.from('live_forms').select('slug, updated_at').not('status', 'in', '("draft","archived")').not('publication_status', 'eq', 'draft'),
      supabase.from('current_affairs').select('slug, published_date, created_at').eq('status', 'published').limit(100),
      supabase.from('mock_tests').select('id, slug, published_at').eq('status', 'published').limit(100),
      supabase.from('pyq_papers').select('id, exam_id, year, slug, updated_at').eq('status', 'published').eq('is_archived', false).limit(500),
      supabase.from('exam_subjects').select('exam_id, subject:subjects(id, slug, name)'),
      supabase.from('topics').select('id, subject_id, slug, name'),
      getQuestionCounts().catch((error) => {
        console.error('Error counting questions for the sitemap:', error);
        return emptyCounts();
      }),
      supabase.from('exam_sections').select('id, exam_id, slug, is_active').eq('is_active', true),
      // Subtopics too: they hold the questions and have their own pages
      fetchAllRows<{ id: string; section_id: string; slug: string | null; parent_topic_id: string | null }>((from, to) =>
        supabase
          .from('exam_topics')
          .select('id, section_id, slug, parent_topic_id', { count: 'exact' })
          .eq('is_active', true)
          .order('id', { ascending: true })
          .range(from, to)
      ),
      supabase.from('exam_guides').select('slug, exam_slug, is_current_published, updated_at').eq('status', 'published').limit(100),
      supabase.from('practice_sets').select('id, slug, updated_at, published_at').eq('status', 'published').limit(150),
    ]);

    const exams = examsRes.data || [];
    const liveForms = liveFormsRes.data || [];
    const currentAffairs = currentAffairsRes.data || [];
    const mockTests = mockTestsRes.data || [];
    const practiceSets = practiceSetsRes.data || [];
    const pyqPapers = pyqPapersRes.data || [];
    const examSubjects = examSubjectsRes.data || [];
    const topics = topicsRes.data || [];
    const examSections = examSectionsRes.data || [];

    const dedicatedSlugs = new Set(['neet', 'upsc', 'ssc']);

    // 2. Process Exams
    // Only launched exams (SSC, UPSC CSE, NEET UG) are public for now.
    exams.filter((exam: any) => isLaunchedExam(exam)).forEach((exam: any) => {
      const examSlug = exam.slug;
      const lastMod = exam.updated_at || currentDate;

      // Add dynamic exam landing page if not dedicated
      if (!dedicatedSlugs.has(examSlug)) {
        dynamicRoutes.push({
          url: `${SITE_URL}/exams/${examSlug}`,
          lastModified: lastMod,
          changeFrequency: exam.status === 'coming_soon' ? 'weekly' : 'daily',
          priority: exam.status === 'coming_soon' ? 0.75 : 0.9,
        });
      }

      // 3. PYQ Archives (Only if papers or questions exist for this exam)
      const examPapers = pyqPapers.filter((p: any) => p.exam_id === exam.id);
      const examYears = Array.from(
        new Set([
          ...examPapers.map((p: any) => p.year),
          ...pyqYearsOf(questionCounts, exam.id),
        ])
      );

      if (examYears.length > 0) {
        dynamicRoutes.push({
          url: `${SITE_URL}/exams/${examSlug}/pyq`,
          lastModified: lastMod,
          changeFrequency: 'weekly',
          priority: 0.85,
        });

        examYears.forEach((year) => {
          dynamicRoutes.push({
            url: `${SITE_URL}/exams/${examSlug}/pyq/${year}`,
            lastModified: lastMod,
            changeFrequency: 'monthly',
            priority: 0.8,
          });
        });
      }

      // 4. Subjects & Topics (Authoritative exam_sections, fallback to exam_subjects)
      const sectionsForExam = examSections.filter((sec: any) => sec.exam_id === exam.id && sec.slug);

      if (sectionsForExam.length > 0) {
        sectionsForExam.forEach((sec: any) => {
          const secTopics = examTopics.filter((t) => t.section_id === sec.id && t.slug);
          const hasAnyQuestions = Boolean(questionCounts.sections[`${exam.id}:${sec.id}`]);
          const hasSectionContent = secTopics.length > 0 || hasAnyQuestions;

          // Only include section hub if it has substantive content (topics or questions)
          if (hasSectionContent) {
            dynamicRoutes.push({
              url: `${SITE_URL}/exams/${examSlug}/${sec.slug}`,
              lastModified: lastMod,
              changeFrequency: 'weekly',
              priority: 0.8,
            });

            // Exam Section Topic Banks: Only include topics with enough questions
            secTopics.forEach((topic) => {
              const hasQuestions = (questionCounts.topics[`${exam.id}:${topic.id}`] ?? 0) >= MIN_QUESTIONS_TO_LIST;

              if (hasQuestions) {
                dynamicRoutes.push({
                  url: `${SITE_URL}/exams/${examSlug}/${sec.slug}/${topic.slug}`,
                  lastModified: lastMod,
                  changeFrequency: 'weekly',
                  priority: 0.75,
                });
              }
            });
          }
        });
      } else {
        // Fallback: Legacy subjects for unmigrated exams
        const subjectsForExam = examSubjects
          .filter((es: any) => es.exam_id === exam.id && es.subject?.slug)
          .map((es: any) => es.subject);

        subjectsForExam.forEach((subj: any) => {
          const subjTopics = topics.filter((t: any) => t.subject_id === subj.id);
          const hasAnyLegacyQuestions = Boolean(questionCounts.sections[`${exam.id}:${subj.id}`]);
          const hasSubjectContent = subjTopics.length > 0 || hasAnyLegacyQuestions;

          if (hasSubjectContent) {
            dynamicRoutes.push({
              url: `${SITE_URL}/exams/${examSlug}/${subj.slug}`,
              lastModified: lastMod,
              changeFrequency: 'weekly',
              priority: 0.8,
            });

            subjTopics.forEach((topic: any) => {
              const hasQuestions = (questionCounts.topics[`${exam.id}:${topic.id}`] ?? 0) >= MIN_QUESTIONS_TO_LIST;

              if (hasQuestions) {
                dynamicRoutes.push({
                  url: `${SITE_URL}/exams/${examSlug}/${subj.slug}/${topic.slug}`,
                  lastModified: lastMod,
                  changeFrequency: 'weekly',
                  priority: 0.75,
                });
              }
            });
          }
        });
      }
    });

    // 4b. PYQ papers, for launched exams only (same rule as the /pyqs library)
    const launchedExamIds = new Set(exams.filter((exam: any) => isLaunchedExam(exam)).map((exam: any) => exam.id));
    const publicPapers = pyqPapers.filter((p: any) => p.slug && launchedExamIds.has(p.exam_id));
    if (publicPapers.length > 0) {
      dynamicRoutes.push({ url: `${SITE_URL}/pyqs`, changeFrequency: 'weekly', priority: 0.9 });
      publicPapers.forEach((p: any) => {
        dynamicRoutes.push({
          url: `${SITE_URL}/pyqs/${p.slug}`,
          lastModified: p.updated_at || currentDate,
          changeFrequency: 'monthly',
          priority: 0.8,
        });
      });
    }

    // 5. Live Forms
    liveForms.forEach((form: any) => {
      dynamicRoutes.push({
        url: `${SITE_URL}/live-forms/${form.slug}`,
        lastModified: form.updated_at || currentDate,
        changeFrequency: 'daily',
        priority: 0.85,
      });
    });

    // 6. Current Affairs Articles
    currentAffairs.forEach((article: any) => {
      dynamicRoutes.push({
        url: `${SITE_URL}/current-affairs/${article.slug}`,
        lastModified: article.published_date || article.created_at || currentDate,
        changeFrequency: 'monthly',
        priority: 0.75,
      });
    });

    // 7. Mock Tests (prefer slug over ID for clean URLs)
    mockTests.forEach((test: any) => {
      const testSlugOrId = test.slug || test.id;
      dynamicRoutes.push({
        url: `${SITE_URL}/mock-tests/${testSlugOrId}`,
        lastModified: test.published_at || currentDate,
        changeFrequency: 'weekly',
        priority: 0.75,
      });
    });

    // 7b. Practice Sets
    practiceSets.forEach((ps: any) => {
      const setSlugOrId = ps.slug || ps.id;
      dynamicRoutes.push({
        url: `${SITE_URL}/practice-sets/${setSlugOrId}`,
        lastModified: ps.updated_at || ps.published_at || currentDate,
        changeFrequency: 'weekly',
        priority: 0.8,
      });
    });

    // 8. Declared Examination Results
    const declaredResults = getLatestDeclaredResults();
    declaredResults.filter((result) => result.verified).forEach((result) => {
      dynamicRoutes.push({
        url: `${SITE_URL}/results/${result.slug}`,
        lastModified: result.declaredDate ? `${result.declaredDate}T00:00:00.000Z` : currentDate,
        changeFrequency: 'weekly',
        priority: 0.85,
      });
    });

    // 9. Exam Intelligence Guides
    const examGuides = examGuidesRes?.data || [];
    examGuides.forEach((guide: any) => {
      // The current version is served at the exam's short URL, which is its canonical
      dynamicRoutes.push({
        url: `${SITE_URL}/exam-guides/${guide.is_current_published ? guide.exam_slug : guide.slug}`,
        lastModified: guide.updated_at || currentDate,
        changeFrequency: 'weekly',
        priority: 0.85,
      });
    });

  } catch (error) {
    console.error('Error generating dynamic sitemap:', error);
  }

  // Two exam sections can share a slug, which would list one URL twice
  const byUrl = new Map([...staticRoutes, ...dynamicRoutes].map((entry) => [entry.url, entry]));
  return [...byUrl.values()];
}
