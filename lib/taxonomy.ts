import { supabase } from '@/lib/supabase/client';
import { ExamStage, ExamSection, ExamTopic } from '@/lib/types';

/**
 * Fetch all active stages for a given examination, ordered by display_order.
 */
export async function getExamStages(examId: string): Promise<ExamStage[]> {
  if (!examId) return [];

  const { data, error } = await supabase
    .from('exam_stages')
    .select('*')
    .eq('exam_id', examId)
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  if (error) {
    console.error('Error fetching exam stages:', error);
    return [];
  }

  return (data as ExamStage[]) || [];
}

/**
 * Fetch all active sections for a given examination.
 * - If stageId is provided (string), filters by stage_id = stageId.
 * - If stageId is explicitly null, filters by stage_id IS NULL (single-tier exams like NEET).
 * - If stageId is undefined, returns all sections for the exam.
 */
export async function getExamSections(examId: string, stageId?: string | null): Promise<ExamSection[]> {
  if (!examId) return [];

  let query = supabase
    .from('exam_sections')
    .select('*, stage:exam_stages(*)')
    .eq('exam_id', examId)
    .eq('is_active', true);

  if (stageId !== undefined) {
    if (stageId === null) {
      query = query.is('stage_id', null);
    } else {
      query = query.eq('stage_id', stageId);
    }
  }

  const { data, error } = await query.order('display_order', { ascending: true });

  if (error) {
    console.error('Error fetching exam sections:', error);
    return [];
  }

  return (data as ExamSection[]) || [];
}

/**
 * Fetch active topics for a section.
 * - If parentTopicId is explicitly null, returns only root topics (parent_topic_id IS NULL).
 * - If parentTopicId is provided (string), returns direct children/subtopics.
 * - If parentTopicId is undefined, returns all topics for the section.
 */
export async function getExamTopics(sectionId: string, parentTopicId?: string | null): Promise<ExamTopic[]> {
  if (!sectionId) return [];

  let query = supabase
    .from('exam_topics')
    .select('*')
    .eq('section_id', sectionId)
    .eq('is_active', true);

  if (parentTopicId !== undefined) {
    if (parentTopicId === null) {
      query = query.is('parent_topic_id', null);
    } else {
      query = query.eq('parent_topic_id', parentTopicId);
    }
  }

  const { data, error } = await query.order('display_order', { ascending: true });

  if (error) {
    console.error('Error fetching exam topics:', error);
    return [];
  }

  return (data as ExamTopic[]) || [];
}

/**
 * Fetch child subtopics for a specific topic.
 */
export async function getExamTopicChildren(topicId: string): Promise<ExamTopic[]> {
  if (!topicId) return [];

  const { data, error } = await supabase
    .from('exam_topics')
    .select('*')
    .eq('parent_topic_id', topicId)
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  if (error) {
    console.error('Error fetching topic children:', error);
    return [];
  }

  return (data as ExamTopic[]) || [];
}

export interface TaxonomyLineage {
  examId: string;
  stageId: string | null;
  sectionId: string | null;
  topicId: string | null;
  subtopicId: string | null;
}

/**
 * Resolve full taxonomy hierarchy for pre-filling edit forms given a sectionId and/or examTopicId.
 */
export async function getTaxonomyLineage(
  sectionId?: string | null,
  examTopicId?: string | null
): Promise<TaxonomyLineage | null> {
  if (!sectionId && !examTopicId) return null;

  let resolvedSectionId = sectionId || null;
  let topicId: string | null = null;
  let subtopicId: string | null = null;

  if (examTopicId) {
    const { data: topicData, error: topicErr } = await supabase
      .from('exam_topics')
      .select('id, section_id, parent_topic_id')
      .eq('id', examTopicId)
      .maybeSingle();

    if (!topicErr && topicData) {
      resolvedSectionId = topicData.section_id;
      if (topicData.parent_topic_id) {
        // examTopicId is a subtopic
        subtopicId = topicData.id;
        topicId = topicData.parent_topic_id;
      } else {
        // examTopicId is a root topic
        topicId = topicData.id;
        subtopicId = null;
      }
    }
  }

  if (!resolvedSectionId) return null;

  const { data: sectionData, error: secErr } = await supabase
    .from('exam_sections')
    .select('id, exam_id, stage_id')
    .eq('id', resolvedSectionId)
    .maybeSingle();

  if (secErr || !sectionData) return null;

  return {
    examId: sectionData.exam_id,
    stageId: sectionData.stage_id || null,
    sectionId: sectionData.id,
    topicId,
    subtopicId,
  };
}

export interface PublicExamTaxonomy {
  stages: (ExamStage & { sections: (ExamSection & { topics: ExamTopic[] })[] })[];
  directSections: (ExamSection & { topics: ExamTopic[] })[];
}

/**
 * Public Data Access: Fetch complete active taxonomy tree for an exam.
 * Returns stages with nested sections and root topics, plus any direct sections (e.g. NEET UG).
 */
export async function getPublicExamTaxonomy(examId: string): Promise<PublicExamTaxonomy> {
  if (!examId) return { stages: [], directSections: [] };

  try {
    const [stagesRes, sectionsRes] = await Promise.all([
      supabase
        .from('exam_stages')
        .select('*')
        .eq('exam_id', examId)
        .eq('is_active', true)
        .order('display_order', { ascending: true }),
      supabase
        .from('exam_sections')
        .select('*, stage:exam_stages(*)')
        .eq('exam_id', examId)
        .eq('is_active', true)
        .order('display_order', { ascending: true }),
    ]);

    const stages = (stagesRes.data as ExamStage[]) || [];
    const allSections = (sectionsRes.data as (ExamSection & { stage?: ExamStage | null })[]) || [];
    const sectionIds = allSections.map((s) => s.id);

    let allTopics: ExamTopic[] = [];
    if (sectionIds.length > 0) {
      const topicsRes = await supabase
        .from('exam_topics')
        .select('*')
        .in('section_id', sectionIds)
        .is('parent_topic_id', null)
        .eq('is_active', true)
        .order('display_order', { ascending: true });
      allTopics = (topicsRes.data as ExamTopic[]) || [];
    }

    // Filter root topics for each section
    const sectionTopicMap = new Map<string, ExamTopic[]>();
    allTopics.forEach((top) => {
      if (!top.parent_topic_id) {
        const list = sectionTopicMap.get(top.section_id) || [];
        list.push(top);
        sectionTopicMap.set(top.section_id, list);
      }
    });

    // Nest topics into sections
    const enrichedSections = allSections.map((sec) => ({
      ...sec,
      topics: sectionTopicMap.get(sec.id) || [],
    }));

    // Group sections by stage
    const enrichedStages = stages.map((stg) => ({
      ...stg,
      sections: enrichedSections.filter((sec) => sec.stage_id === stg.id),
    }));

    // Direct sections without a stage (e.g., NEET UG)
    const directSections = enrichedSections.filter((sec) => !sec.stage_id);

    return {
      stages: enrichedStages,
      directSections,
    };
  } catch (err) {
    console.error('Error fetching public exam taxonomy:', err);
    return { stages: [], directSections: [] };
  }
}

/**
 * Public Resolution: Resolve an exam section by examId and sectionSlug.
 * If stageSlug is provided, disambiguates sections across stages.
 */
export async function resolveExamSectionBySlug(
  examId: string,
  sectionSlug: string,
  stageSlug?: string | null
): Promise<(ExamSection & { stage?: ExamStage | null }) | null> {
  if (!examId || !sectionSlug) return null;

  try {
    let query = supabase
      .from('exam_sections')
      .select('*, stage:exam_stages(*)')
      .eq('exam_id', examId)
      .eq('slug', sectionSlug)
      .eq('is_active', true);

    const { data, error } = await query.order('display_order', { ascending: true });

    if (error || !data || data.length === 0) return null;

    if (data.length === 1) return data[0] as ExamSection & { stage?: ExamStage | null };

    // Ambiguity resolution: match stage if requested
    if (stageSlug) {
      const match = data.find((s: any) => s.stage?.code?.toLowerCase() === stageSlug.toLowerCase());
      if (match) return match as ExamSection & { stage?: ExamStage | null };
    }

    // Default: Return primary stage section by display order
    return data[0] as ExamSection & { stage?: ExamStage | null };
  } catch (err) {
    console.error('Error resolving exam section by slug:', err);
    return null;
  }
}

/**
 * Public Resolution: Resolve a topic by sectionId and topicSlug.
 * Returns the topic along with its active subtopics.
 */
export async function resolveExamTopicBySlug(
  sectionId: string,
  topicSlug: string
): Promise<(ExamTopic & { subtopics?: ExamTopic[] }) | null> {
  if (!sectionId || !topicSlug) return null;

  try {
    const { data: topic, error } = await supabase
      .from('exam_topics')
      .select('*')
      .eq('section_id', sectionId)
      .eq('slug', topicSlug)
      .eq('is_active', true)
      .maybeSingle();

    if (error || !topic) return null;

    // Fetch child subtopics
    const { data: subtopics } = await supabase
      .from('exam_topics')
      .select('*')
      .eq('parent_topic_id', topic.id)
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    return {
      ...(topic as ExamTopic),
      subtopics: (subtopics as ExamTopic[]) || [],
    };
  } catch (err) {
    console.error('Error resolving exam topic by slug:', err);
    return null;
  }
}

export interface PracticeQuestionFilter {
  examId: string;
  stageId?: string | null;
  sectionId?: string | null;
  topicId?: string | null;       // exam_topic_id or 'all'
  subtopicId?: string | null;    // exam_topic_id or 'all'
  difficulty?: string;           // 'all' | 'easy' | 'medium' | 'hard'
  limit?: number;
  legacySubjectId?: string | null;
  legacyTopicId?: string | null;
}

const QUESTION_SELECT_FIELDS = `
  id, question_text, question_text_hi, question_image, explanation, explanation_hi, explanation_image_path,
  correct_option, difficulty, question_type, subject_id, topic_id, exam_id, 
  section_id, exam_topic_id, year, shift, marks, negative_marks, language, 
  source, is_pyq, status, created_at,
  options:question_options(id, option_key, option_text, option_text_hi, option_image),
  section:exam_sections(id, name, slug, stage:exam_stages(id, name)),
  exam_topic:exam_topics(id, name, slug),
  subject:subjects(id, name, slug),
  topic:topics(id, name, slug),
  exam:exams(id, name, slug)
`;

/**
 * Authoritative Practice Question Fetcher:
 * Fetches practice/PYQ questions with strict exam isolation (q.exam_id = examId)
 * and hierarchical taxonomy dual-read:
 * 1. Subtopic level (most specific)
 * 2. Topic level (includes topic and all child subtopics)
 * 3. Section level (section-wide practice)
 * 4. Exam level (all sections in exam)
 * 
 * Legacy fallback is consulted ONLY when 0 new taxonomy questions exist,
 * and is strictly scoped to the exact same examId.
 */
export async function getPracticeQuestions(filter: PracticeQuestionFilter): Promise<any[]> {
  const {
    examId,
    stageId,
    sectionId,
    topicId,
    subtopicId,
    difficulty = 'all',
    limit = 25,
    legacySubjectId,
    legacyTopicId,
  } = filter;

  if (!examId) return [];

  try {
    // 1. SUBTOPIC LEVEL (Specific micro-concept)
    if (subtopicId && subtopicId !== 'all') {
      let q = supabase
        .from('questions')
        .select(QUESTION_SELECT_FIELDS)
        .eq('exam_id', examId)
        .eq('status', 'published')
        .eq('exam_topic_id', subtopicId);

      if (difficulty !== 'all') q = q.eq('difficulty', difficulty);
      const { data } = await q.order('created_at', { ascending: false }).limit(limit);

      if (data && data.length > 0) return data;

      // Legacy fallback for subtopic (if legacyTopicId is provided)
      if (legacyTopicId) {
        let lq = supabase
          .from('questions')
          .select(QUESTION_SELECT_FIELDS)
          .eq('exam_id', examId)
          .eq('status', 'published')
          .is('exam_topic_id', null)
          .eq('topic_id', legacyTopicId);

        if (difficulty !== 'all') lq = lq.eq('difficulty', difficulty);
        const { data: lData } = await lq.order('created_at', { ascending: false }).limit(limit);
        if (lData && lData.length > 0) return lData;
      }

      return [];
    }

    // 2. TOPIC LEVEL (Root topic + child subtopics)
    if (topicId && topicId !== 'all') {
      const subtopics = await getExamTopicChildren(topicId);
      const targetTopicIds = [topicId, ...subtopics.map((s) => s.id)];

      let q = supabase
        .from('questions')
        .select(QUESTION_SELECT_FIELDS)
        .eq('exam_id', examId)
        .eq('status', 'published')
        .in('exam_topic_id', targetTopicIds);

      if (difficulty !== 'all') q = q.eq('difficulty', difficulty);
      const { data } = await q.order('created_at', { ascending: false }).limit(limit);

      if (data && data.length > 0) return data;

      // Legacy fallback for topic (unmigrated questions on this exam)
      if (legacyTopicId) {
        let lq = supabase
          .from('questions')
          .select(QUESTION_SELECT_FIELDS)
          .eq('exam_id', examId)
          .eq('status', 'published')
          .is('exam_topic_id', null)
          .eq('topic_id', legacyTopicId);

        if (difficulty !== 'all') lq = lq.eq('difficulty', difficulty);
        const { data: lData } = await lq.order('created_at', { ascending: false }).limit(limit);
        if (lData && lData.length > 0) return lData;
      }

      return [];
    }

    // 3. SECTION LEVEL (Section-wide practice)
    if (sectionId) {
      let q = supabase
        .from('questions')
        .select(QUESTION_SELECT_FIELDS)
        .eq('exam_id', examId)
        .eq('status', 'published')
        .eq('section_id', sectionId);

      if (difficulty !== 'all') q = q.eq('difficulty', difficulty);
      const { data } = await q.order('created_at', { ascending: false }).limit(limit);

      if (data && data.length > 0) return data;

      // Legacy fallback for section
      if (legacySubjectId) {
        let lq = supabase
          .from('questions')
          .select(QUESTION_SELECT_FIELDS)
          .eq('exam_id', examId)
          .eq('status', 'published')
          .is('section_id', null)
          .eq('subject_id', legacySubjectId);

        if (difficulty !== 'all') lq = lq.eq('difficulty', difficulty);
        const { data: lData } = await lq.order('created_at', { ascending: false }).limit(limit);
        if (lData && lData.length > 0) return lData;
      }

      return [];
    }

    // 4. STAGE LEVEL (If stageId is provided and no specific section)
    if (stageId && stageId !== 'all') {
      const stageSections = await getExamSections(examId, stageId);
      const stageSecIds = stageSections.map((s) => s.id);
      if (stageSecIds.length > 0) {
        let sq = supabase
          .from('questions')
          .select(QUESTION_SELECT_FIELDS)
          .eq('exam_id', examId)
          .eq('status', 'published')
          .in('section_id', stageSecIds);

        if (difficulty !== 'all') sq = sq.eq('difficulty', difficulty);
        const { data: sData } = await sq.order('created_at', { ascending: false }).limit(limit);
        if (sData && sData.length > 0) return sData;
      }
    }

    // 5. EXAM LEVEL (All sections in exam)
    let eq = supabase
      .from('questions')
      .select(QUESTION_SELECT_FIELDS)
      .eq('exam_id', examId)
      .eq('status', 'published');

    if (difficulty !== 'all') eq = eq.eq('difficulty', difficulty);
    const { data: eData } = await eq.order('created_at', { ascending: false }).limit(limit);
    return eData || [];

  } catch (err) {
    console.error('Error in getPracticeQuestions:', err);
    return [];
  }
}

/**
 * Authoritative Practice Question Count Fetcher:
 * Uses the exact same hierarchy and filter rules as getPracticeQuestions,
 * querying only 'id' with head: true to guarantee safe anon-role execution.
 */
export async function getPracticeEligibleCount(filter: PracticeQuestionFilter): Promise<number> {
  const {
    examId,
    stageId,
    sectionId,
    topicId,
    subtopicId,
    difficulty = 'all',
  } = filter;

  if (!examId) return 0;

  try {
    // 1. SUBTOPIC LEVEL
    if (subtopicId && subtopicId !== 'all') {
      let q = supabase
        .from('questions')
        .select('id', { count: 'exact', head: true })
        .eq('exam_id', examId)
        .eq('status', 'published')
        .eq('exam_topic_id', subtopicId);

      if (difficulty !== 'all') q = q.eq('difficulty', difficulty);
      const { count } = await q;
      return count || 0;
    }

    // 2. TOPIC LEVEL
    if (topicId && topicId !== 'all') {
      const subtopics = await getExamTopicChildren(topicId);
      const targetTopicIds = [topicId, ...subtopics.map((s) => s.id)];

      let q = supabase
        .from('questions')
        .select('id', { count: 'exact', head: true })
        .eq('exam_id', examId)
        .eq('status', 'published')
        .in('exam_topic_id', targetTopicIds);

      if (difficulty !== 'all') q = q.eq('difficulty', difficulty);
      const { count } = await q;
      return count || 0;
    }

    // 3. SECTION LEVEL
    if (sectionId) {
      let q = supabase
        .from('questions')
        .select('id', { count: 'exact', head: true })
        .eq('exam_id', examId)
        .eq('status', 'published')
        .eq('section_id', sectionId);

      if (difficulty !== 'all') q = q.eq('difficulty', difficulty);
      const { count } = await q;
      return count || 0;
    }

    // 4. STAGE LEVEL
    if (stageId && stageId !== 'all') {
      const stageSections = await getExamSections(examId, stageId);
      const stageSecIds = stageSections.map((s) => s.id);
      if (stageSecIds.length > 0) {
        let sq = supabase
          .from('questions')
          .select('id', { count: 'exact', head: true })
          .eq('exam_id', examId)
          .eq('status', 'published')
          .in('section_id', stageSecIds);

        if (difficulty !== 'all') sq = sq.eq('difficulty', difficulty);
        const { count } = await sq;
        return count || 0;
      }
    }

    // 5. EXAM LEVEL
    let eq = supabase
      .from('questions')
      .select('id', { count: 'exact', head: true })
      .eq('exam_id', examId)
      .eq('status', 'published');

    if (difficulty !== 'all') eq = eq.eq('difficulty', difficulty);
    const { count } = await eq;
    return count || 0;
  } catch (err) {
    console.error('Error in getPracticeEligibleCount:', err);
    return 0;
  }
}

export interface QuestionBankStats {
  totalQuestions: number;
  publishedQuestions: number;
  draftQuestions: number;
  practiceEligible: number;
  questionsWithImages: number;
  needsReview: number;
  pyqQuestions: number;
  questionsByDifficulty: {
    easy: number;
    medium: number;
    hard: number;
  };
  questionsByOrigin: {
    pyq: number;
    manual: number;
    mock: number;
    practice_set: number;
    imported: number;
  };
}

export async function getQuestionBankStats(
  examId?: string,
  filter?: { sectionId?: string; difficulty?: string }
): Promise<QuestionBankStats> {
  const emptyStats: QuestionBankStats = {
    totalQuestions: 0,
    publishedQuestions: 0,
    draftQuestions: 0,
    practiceEligible: 0,
    questionsWithImages: 0,
    needsReview: 0,
    pyqQuestions: 0,
    questionsByDifficulty: { easy: 0, medium: 0, hard: 0 },
    questionsByOrigin: { pyq: 0, manual: 0, mock: 0, practice_set: 0, imported: 0 },
  };

  try {
    const buildBase = () => {
      let q = supabase.from('questions').select('id', { count: 'exact', head: true });
      if (examId && examId !== 'all') {
        q = q.eq('exam_id', examId);
      }
      if (filter?.sectionId && filter.sectionId !== 'all') {
        q = q.eq('section_id', filter.sectionId);
      }
      return q;
    };

    const [
      allRes,
      publishedRes,
      draftRes,
      imagesRes,
      reviewRes,
      easyRes,
      medRes,
      hardRes,
      pyqRes,
      manualRes,
      mockRes,
      practiceSetRes,
      importedRes,
      eligibleCount,
    ] = await Promise.all([
      buildBase(),
      buildBase().eq('status', 'published'),
      buildBase().neq('status', 'published'),
      buildBase().not('question_image', 'is', null),
      buildBase().or('requires_review.eq.true,status.eq.in_review'),
      buildBase().eq('difficulty', 'easy'),
      buildBase().in('difficulty', ['medium', 'moderate']),
      buildBase().eq('difficulty', 'hard'),
      buildBase().or('origin_type.eq.pyq,is_pyq.eq.true'),
      buildBase().eq('origin_type', 'manual'),
      buildBase().eq('origin_type', 'mock'),
      buildBase().eq('origin_type', 'practice_set'),
      buildBase().eq('origin_type', 'imported'),
      getPracticeEligibleCount({
        examId: examId || '',
        sectionId: filter?.sectionId !== 'all' ? filter?.sectionId : null,
        difficulty: filter?.difficulty || 'all',
      }),
    ]);

    return {
      totalQuestions: allRes.count || 0,
      publishedQuestions: publishedRes.count || 0,
      draftQuestions: draftRes.count || 0,
      practiceEligible: eligibleCount,
      questionsWithImages: imagesRes.count || 0,
      needsReview: reviewRes.count || 0,
      pyqQuestions: pyqRes.count || 0,
      questionsByDifficulty: {
        easy: easyRes.count || 0,
        medium: medRes.count || 0,
        hard: hardRes.count || 0,
      },
      questionsByOrigin: {
        pyq: pyqRes.count || 0,
        manual: manualRes.count || 0,
        mock: mockRes.count || 0,
        practice_set: practiceSetRes.count || 0,
        imported: importedRes.count || 0,
      },
    };
  } catch (err) {
    console.error('Error fetching question bank stats:', err);
    return emptyStats;
  }
}

