import type { SupabaseClient } from '@supabase/supabase-js';
import {
  loadExamTaxonomyNodes,
  resolveQuestionTaxonomyFromNodes,
  type ExamTaxonomyNodes,
} from '../pyq/taxonomyResolver';
import {
  buildOptionsDbPayload,
  buildQuestionDbPayload,
  buildQuestionUpdatePayload,
  extractFieldFromDbError,
  isValidUuid,
  type DuplicateStrategy,
  type ImportErrorDetail,
  type ImportQuestionRow,
  type ImportTarget,
} from '../utils/bulkImporter';
import { getNextQuestionOrder, linkQuestions, type QuestionContainer } from './questionContainers';

export interface ImportChunkInput {
  chunk?: ImportQuestionRow[];
  target?: ImportTarget;
  /** Existing set / test / paper, or the one an earlier chunk of this upload created. */
  targetId?: string;
  /** True when `targetId` was created by an earlier chunk of this same upload. */
  targetIsNew?: boolean;
  targetConfig?: Record<string, any>;
  duplicateStrategy?: DuplicateStrategy;
  status: 'draft' | 'published';
}

export interface ImportChunkResult {
  successful: number;
  failed: number;
  skipped: number;
  replaced: number;
  targetId?: string;
  createdTargetId?: string;
  createdQuestionIds: string[];
  errors: string[];
  detailedErrors: ImportErrorDetail[];
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const makeSlug = (title: string) =>
  `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'untitled'}-${Date.now()}`;

/** Creates the set, test or paper named in the upload form. Returns undefined for plain bank imports. */
async function createTarget(
  supabase: SupabaseClient,
  target: ImportTarget,
  config: Record<string, any>,
  tax: Record<string, string | null>,
  total: number,
  status: 'draft' | 'published'
): Promise<string | undefined> {
  const title: string | undefined =
    { bank: undefined, practice_set: config.practice_set_title, mock_test: config.mock_test_title, pyq: config.pyq_paper_title }[target] ||
    config.container_title ||
    config.title;
  if (target === 'bank') return undefined;
  if (!title) throw new Error('Give the new set, test or paper a name.');
  if (!tax.exam_id) throw new Error('Choose the exam first: every set, test and paper belongs to one exam.');

  let table: string;
  let record: Record<string, unknown>;
  if (target === 'practice_set') {
    table = 'practice_sets';
    record = {
      ...tax,
      difficulty: 'medium',
      total_questions: total,
      duration_minutes: Math.max(10, Math.round(total * 1.5)),
      total_marks: total * 2,
      marks_per_question: 2.0,
      negative_marks: 0.5,
    };
  } else if (target === 'mock_test') {
    table = 'mock_tests';
    record = {
      exam_id: tax.exam_id,
      duration_minutes: Math.max(30, Math.round(total * 1.2)),
      total_marks: total * 2,
      default_positive_marks: 2.0,
      default_negative_marks: 0.5,
      test_type: 'sectional',
      difficulty: 'moderate',
      sections_config: [],
    };
  } else {
    if (!config.year) throw new Error('Enter the exam year of the PYQ paper.');
    table = 'pyq_papers';
    record = {
      exam_id: tax.exam_id,
      year: config.year,
      shift: config.shift || 'Shift 1',
      tier: config.tier || 'Tier 1',
      total_questions: total,
      has_answer_key: true,
      // Required by the table; empty until a PDF is attached
      pdf_storage_path: '',
    };
  }

  const { data, error } = await supabase
    .from(table)
    .insert({ title, slug: makeSlug(title), status, ...record })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

/** Sets counts, marks and sections of a newly created set or test from what it really holds. */
async function syncNewContainer(supabase: SupabaseClient, container: QuestionContainer, id: string) {
  if (container === 'practice_set') {
    const { data, error } = await supabase.from('practice_set_questions').select('marks').eq('practice_set_id', id);
    if (error) throw error;
    const total = (data || []).length;
    const { error: updErr } = await supabase
      .from('practice_sets')
      .update({
        total_questions: total,
        total_marks: (data || []).reduce((sum, q: any) => sum + Number(q.marks || 0), 0),
        duration_minutes: Math.max(10, Math.round(total * 1.5)),
      })
      .eq('id', id);
    if (updErr) throw updErr;
    return;
  }

  const { data, error } = await supabase
    .from('mock_test_questions')
    .select('section_name, marks')
    .eq('test_id', id)
    .order('question_order', { ascending: true });
  if (error) throw error;
  const sections = new Map<string, { name: string; questions_count: number; marks: number }>();
  for (const q of (data || []) as { section_name: string; marks: number }[]) {
    const section = sections.get(q.section_name) || { name: q.section_name, questions_count: 0, marks: 0 };
    section.questions_count += 1;
    section.marks += Number(q.marks || 0);
    sections.set(q.section_name, section);
  }
  const list = Array.from(sections.values());
  const { error: updErr } = await supabase
    .from('mock_tests')
    .update({
      sections_config: list,
      total_marks: list.reduce((sum, s) => sum + s.marks, 0),
      test_type: list.length > 1 ? 'full_length' : 'sectional',
      duration_minutes: Math.max(30, Math.round((data || []).length * 1.2)),
    })
    .eq('id', id);
  if (updErr) throw updErr;
}

/** Rewrites an existing question and its options, leaving the old options in place on failure. */
async function updateExistingQuestion(
  supabase: SupabaseClient,
  id: string,
  row: ImportQuestionRow,
  defaults: Parameters<typeof buildQuestionDbPayload>[1],
  extra: Record<string, unknown> = {}
) {
  const options = buildOptionsDbPayload(id, row);
  const { error: optErr } = await supabase
    .from('question_options')
    .upsert(options, { onConflict: 'question_id,option_key' });
  if (optErr) throw optErr;
  const { error: staleErr } = await supabase
    .from('question_options')
    .delete()
    .eq('question_id', id)
    .not('option_key', 'in', `(${options.map((o: any) => o.option_key).join(',')})`);
  if (staleErr) throw staleErr;
  const { error } = await supabase
    .from('questions')
    .update({ ...buildQuestionUpdatePayload(row, defaults), ...extra })
    .eq('id', id);
  if (error) throw error;
}

/** Saves one batch of an upload into the bank and, when asked, into a set, test or paper. */
export async function importQuestionChunk(
  supabase: SupabaseClient,
  input: ImportChunkInput
): Promise<ImportChunkResult> {
  const chunk = Array.isArray(input.chunk) ? input.chunk : [];
  const target = input.target || 'bank';
  const strategy = input.duplicateStrategy || 'skip';
  const config = input.targetConfig || {};
  const result: ImportChunkResult = {
    successful: 0,
    failed: 0,
    skipped: 0,
    replaced: 0,
    targetId: input.targetId,
    createdTargetId: input.targetId,
    createdQuestionIds: [],
    errors: [],
    detailedErrors: [],
  };
  if (chunk.length === 0) return result;

  const uuidOrNull = (v: unknown) => (isValidUuid(v as string) ? (v as string) : null);
  // Sets and mocks only accept questions of their own exam.
  let containerExamId: string | null = null;
  if (input.targetId && (target === 'practice_set' || target === 'mock_test')) {
    const { data, error } = await supabase
      .from(target === 'practice_set' ? 'practice_sets' : 'mock_tests')
      .select('exam_id')
      .eq('id', input.targetId)
      .single();
    if (error) throw error;
    containerExamId = data.exam_id;
    if (!containerExamId) throw new Error('This set or test has no exam yet. Set its exam, then upload again.');
  }
  const tax = {
    exam_id: containerExamId || uuidOrNull(config.exam_id),
    section_id: uuidOrNull(config.section_id),
    exam_topic_id: uuidOrNull(config.exam_topic_id),
    subject_id: uuidOrNull(config.subject_id),
    topic_id: uuidOrNull(config.topic_id),
  };

  const taxonomyCache = new Map<string, ExamTaxonomyNodes>();
  const getTaxonomy = async (examId?: string | null) => {
    if (!examId || !isValidUuid(examId)) return null;
    if (!taxonomyCache.has(examId)) taxonomyCache.set(examId, await loadExamTaxonomyNodes(supabase, examId));
    return taxonomyCache.get(examId)!;
  };

  const sectionIds = new Map<string, string>();
  for (const s of (await getTaxonomy(tax.exam_id))?.sections || []) {
    sectionIds.set(norm(s.name), s.id);
    sectionIds.set(norm(s.slug), s.id);
  }
  const resolveSectionId = (name?: string): string | null => {
    if (!name) return null;
    if (isValidUuid(name)) return name;
    const wanted = norm(name);
    if (!wanted) return null;
    if (sectionIds.has(wanted)) return sectionIds.get(wanted)!;
    for (const [key, id] of sectionIds) {
      if (key.length > 3 && (wanted.includes(key) || key.includes(wanted))) return id;
    }
    return null;
  };

  const defaults = {
    ...(tax as Record<keyof typeof tax, any>),
    origin_type: ({ bank: 'imported', practice_set: 'practice_set', mock_test: 'mock', pyq: 'pyq' } as const)[target],
    status: input.status,
    section_resolver: resolveSectionId,
  };

  let targetId = input.targetId;
  let targetIsNew = Boolean(input.targetIsNew);
  if (!targetId) {
    targetId = await createTarget(supabase, target, config, tax, config.total_questions || chunk.length, input.status);
    targetIsNew = Boolean(targetId);
  }
  result.targetId = targetId;
  result.createdTargetId = targetId;

  const container: QuestionContainer | null =
    targetId && (target === 'practice_set' || target === 'mock_test') ? target : null;
  // Continue after what is already there: numbering must not restart with every chunk.
  let nextOrder = container ? await getNextQuestionOrder(supabase, container, targetId!) : 0;
  if (container) containerExamId = tax.exam_id;
  const addToTarget = async (questionId: string, row: ImportQuestionRow) => {
    if (!container) return;
    nextOrder += await linkQuestions(
      supabase,
      container,
      targetId!,
      [
        {
          question_id: questionId,
          marks: row.marks ?? 2.0,
          negative_marks: row.negative_marks ?? 0.5,
          section_name: row.section_name,
        },
      ],
      nextOrder
    );
  };

  for (const row of chunk) {
    let savedQuestionId: string | null = null;
    try {
      if (target === 'pyq' && targetId) {
        row.pyq_paper_id = targetId;
        row.is_pyq = true;
        row.origin_type = 'pyq';
        row.year = row.year ?? config.year ?? null;
        row.shift = row.shift || config.shift || null;
      }

      const taxNodes = await getTaxonomy(uuidOrNull(row.exam_id) || tax.exam_id);
      if (taxNodes && (!row.section_id || !row.exam_topic_id)) {
        const resolved = resolveQuestionTaxonomyFromNodes(
          {
            tier: row.tier || config.tier,
            stage: row.stage,
            section: row.section_name,
            subject: row.subject_slug,
            topic: row.topic_slug,
            subtopic: row.subtopic,
            question_text: row.question_text,
            section_id: row.section_id || tax.section_id,
            exam_topic_id: row.exam_topic_id || tax.exam_topic_id,
          },
          taxNodes,
          config.tier
        );
        if (!row.section_id && resolved.sectionId) row.section_id = resolved.sectionId;
        if (!row.exam_topic_id && resolved.examTopicId) row.exam_topic_id = resolved.examTopicId;
      }

      // 1. Same number in the same paper: correct that question in place.
      if (row.pyq_paper_id && row.question_number) {
        const { data: existing, error } = await supabase
          .from('questions')
          .select('id')
          .eq('pyq_paper_id', row.pyq_paper_id)
          .eq('question_number', row.question_number)
          .neq('status', 'archived')
          .maybeSingle();
        if (error) throw error;
        if (existing) {
          await updateExistingQuestion(
            supabase,
            existing.id,
            row,
            defaults,
            input.status === 'published' ? { status: 'published' } : {}
          );
          result.replaced++;
          result.createdQuestionIds.push(existing.id);
          continue;
        }
      }

      if (container && uuidOrNull(row.exam_id) && row.exam_id !== containerExamId) {
        throw new Error('This question is marked for a different exam than the set or test. It was not saved.');
      }

      // 2. Already in the bank.
      if (container && row.is_duplicate && strategy !== 'import_anyway' && row.duplicate_existing_id) {
        const { error } = await supabase
          .from('questions')
          .update({ exam_id: containerExamId })
          .eq('id', row.duplicate_existing_id)
          .is('exam_id', null);
        if (error) throw error;
      }
      if (row.is_duplicate && strategy === 'skip') {
        if (row.duplicate_existing_id) {
          savedQuestionId = row.duplicate_existing_id;
          await addToTarget(row.duplicate_existing_id, row);
          result.createdQuestionIds.push(row.duplicate_existing_id);
        }
        result.skipped++;
        continue;
      }
      if (row.is_duplicate && strategy === 'replace' && row.duplicate_existing_id) {
        await updateExistingQuestion(supabase, row.duplicate_existing_id, row, defaults);
        savedQuestionId = row.duplicate_existing_id;
        await addToTarget(row.duplicate_existing_id, row);
        result.replaced++;
        result.createdQuestionIds.push(row.duplicate_existing_id);
        continue;
      }

      // 3. New question.
      const { data: created, error: qErr } = await supabase
        .from('questions')
        .insert([buildQuestionDbPayload(row, defaults)])
        .select('id')
        .single();
      if (qErr) throw qErr;
      const { error: optErr } = await supabase.from('question_options').insert(buildOptionsDbPayload(created.id, row));
      if (optErr) {
        await supabase.from('questions').delete().eq('id', created.id);
        throw optErr;
      }
      savedQuestionId = created.id;
      await addToTarget(created.id, row);
      result.createdQuestionIds.push(created.id);
      result.successful++;
    } catch (err: any) {
      const reason = err?.message || 'Database error';
      const message = savedQuestionId
        ? `The question is in the bank, but could not be added to this ${target === 'mock_test' ? 'mock test' : 'practice set'}: ${reason}`
        : reason;
      result.failed++;
      result.detailedErrors.push({
        row_number: row.row_number,
        question_text: (row.question_text || '').slice(0, 100),
        error_message: message,
        error_code: err?.code,
        error_details: err?.details,
        field: savedQuestionId ? undefined : extractFieldFromDbError(err),
      });
      result.errors.push(`Row #${row.row_number}: ${message}`);
    }
  }

  if (container && targetIsNew) await syncNewContainer(supabase, container, targetId!);
  return result;
}
