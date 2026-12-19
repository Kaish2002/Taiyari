import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';
import { createClient } from '@/lib/supabase/server';
import { getLatestDeclaredResults } from '@/lib/data/resultsData';

export const revalidate = 3600; // Revalidate sitemap hourly

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient();
  const currentDate = new Date().toISOString();

  // 1. Static Core Landing Pages
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/exams`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/exams/neet`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/exams/cuet`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/exams/upsc`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/exams/ssc`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/pyqs`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/current-affairs`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/current-affairs/quiz`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/live-forms`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/mock-tests`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/results`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/study-material`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.75,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/support`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/privacy-policy`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/disclaimer`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];

  const dynamicRoutes: MetadataRoute.Sitemap = [];

  try {
    const [
      examsRes,
      liveFormsRes,
      currentAffairsRes,
      mockTestsRes,
      pyqPapersRes,
      pyqQuestionsRes,
      examSubjectsRes,
      topicsRes,
      topicQuestionsRes,
      examSectionsRes,
      examTopicsRes,
      examGuidesRes,
      practiceSetsRes,
    ] = await Promise.all([
      supabase.from('exams').select('id, slug, updated_at, status').eq('active', true).neq('status', 'inactive'),
      supabase.from('live_forms').select('slug, updated_at').not('status', 'in', '("draft","archived")').not('publication_status', 'eq', 'draft'),
      supabase.from('current_affairs').select('slug, published_date, created_at').eq('status', 'published').limit(100),
      supabase.from('mock_tests').select('id, slug, published_at').eq('status', 'published').limit(100),
      supabase.from('pyq_papers').select('id, exam_id, year, updated_at').eq('status', 'published').eq('is_archived', false).limit(150),
      supabase.from('questions').select('exam_id, year').eq('is_pyq', true).eq('status', 'published').limit(5000),
      supabase.from('exam_subjects').select('exam_id, subject:subjects(id, slug, name)'),
      supabase.from('topics').select('id, subject_id, slug, name'),
      supabase.from('questions').select('exam_id, section_id, exam_topic_id, subject_id, topic_id').eq('status', 'published').limit(5000),
      supabase.from('exam_sections').select('id, exam_id, slug, is_active').eq('is_active', true),
      supabase.from('exam_topics').select('id, section_id, slug, is_active').eq('is_active', true).is('parent_topic_id', null),
      supabase.from('exam_guides').select('slug, exam_slug, is_current_published, updated_at').eq('status', 'published').limit(100),
      supabase.from('practice_sets').select('id, slug, updated_at, published_at').eq('status', 'published').limit(150),
    ]);

    const exams = examsRes.data || [];
    const liveForms = liveFormsRes.data || [];
    const currentAffairs = currentAffairsRes.data || [];
    const mockTests = mockTestsRes.data || [];
    const practiceSets = practiceSetsRes.data || [];
    const pyqPapers = pyqPapersRes.data || [];
    const pyqQuestions = pyqQuestionsRes.data || [];
    const examSubjects = examSubjectsRes.data || [];
    const topics = topicsRes.data || [];
    const topicQuestions = topicQuestionsRes.data || [];
    const examSections = examSectionsRes.data || [];
    const examTopics = examTopicsRes.data || [];

    const dedicatedSlugs = new Set(['neet', 'cuet', 'upsc', 'ssc']);

    // 2. Process Exams
    exams.forEach((exam: any) => {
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
      const examQuestions = pyqQuestions.filter((q: any) => q.exam_id === exam.id);
      const examYears = Array.from(
        new Set([
          ...examPapers.map((p: any) => p.year),
          ...examQuestions.map((q: any) => q.year).filter((y: any) => typeof y === 'number'),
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
          const secTopics = examTopics.filter((t: any) => t.section_id === sec.id && t.slug);
          const hasAnyQuestions = topicQuestions.some(
            (q: any) => q.exam_id === exam.id && q.section_id === sec.id
          );
          const hasSectionContent = secTopics.length > 0 || hasAnyQuestions;

          // Only include section hub if it has substantive content (topics or questions)
          if (hasSectionContent) {
            dynamicRoutes.push({
              url: `${SITE_URL}/exams/${examSlug}/${sec.slug}`,
              lastModified: lastMod,
              changeFrequency: 'weekly',
              priority: 0.8,
            });

            // Exam Section Topic Banks: Only include if the topic has verified questions
            secTopics.forEach((topic: any) => {
              const hasQuestions = topicQuestions.some(
                (q: any) => q.exam_id === exam.id && (q.exam_topic_id === topic.id || q.topic_id === topic.id)
              );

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
          const hasAnyLegacyQuestions = topicQuestions.some(
            (tq: any) => tq.exam_id === exam.id && tq.subject_id === subj.id
          );
          const hasSubjectContent = subjTopics.length > 0 || hasAnyLegacyQuestions;

          if (hasSubjectContent) {
            dynamicRoutes.push({
              url: `${SITE_URL}/exams/${examSlug}/${subj.slug}`,
              lastModified: lastMod,
              changeFrequency: 'weekly',
              priority: 0.8,
            });

            subjTopics.forEach((topic: any) => {
              const hasQuestions = topicQuestions.some(
                (tq: any) => tq.exam_id === exam.id && (tq.topic_id === topic.id || tq.exam_topic_id === topic.id)
              );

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

    // 8. Practice Sets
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
    declaredResults.forEach((result) => {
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
      dynamicRoutes.push({
        url: `${SITE_URL}/exam-guides/${guide.slug}`,
        lastModified: guide.updated_at || currentDate,
        changeFrequency: 'weekly',
        priority: 0.85,
      });
      if (guide.is_current_published) {
        dynamicRoutes.push({
          url: `${SITE_URL}/exam-guides/${guide.exam_slug}`,
          lastModified: guide.updated_at || currentDate,
          changeFrequency: 'weekly',
          priority: 0.85,
        });
      }
    });

  } catch (error) {
    console.error('Error generating dynamic sitemap:', error);
  }

  return [...staticRoutes, ...dynamicRoutes];
}
