import { SupabaseClient } from '@supabase/supabase-js';

export interface TaxonomyImportTopicNode {
  name: string;
  slug: string;
  display_order?: number;
  is_high_yield?: boolean;
  is_active?: boolean;
  subtopics?: TaxonomyImportTopicNode[];
}

export interface TaxonomyImportSectionNode {
  name: string;
  slug: string;
  short_code?: string;
  display_order?: number;
  is_active?: boolean;
  topics?: TaxonomyImportTopicNode[];
}

export interface TaxonomyImportStageNode {
  name: string;
  code?: string;
  description?: string;
  display_order?: number;
  is_active?: boolean;
  sections?: TaxonomyImportSectionNode[];
}

export interface TaxonomyImportPayload {
  exam_id?: string;
  exam_slug?: string;
  stages?: TaxonomyImportStageNode[];
  sections?: TaxonomyImportSectionNode[]; // For single-tier exams (no stages)
}

export interface TaxonomyValidationError {
  path: string;
  message: string;
}

export interface TaxonomyValidationResult {
  isValid: boolean;
  errors: TaxonomyValidationError[];
  warnings: string[];
  summary: {
    stagesCount: number;
    sectionsCount: number;
    topicsCount: number;
    subtopicsCount: number;
  };
}

export interface TaxonomyImportPreview {
  exam: { id?: string; name?: string; slug?: string };
  toInsert: {
    stages: Array<{ name: string; code?: string }>;
    sections: Array<{ stageName?: string; name: string; slug: string }>;
    topics: Array<{ sectionName: string; name: string; slug: string; parentName?: string }>;
  };
  duplicates: string[];
}

/**
 * Validates a taxonomy payload strictly checking for uniqueness, valid slugs, and hierarchy sanity
 */
export function validateTaxonomyPayload(payload: any): TaxonomyValidationResult {
  const errors: TaxonomyValidationError[] = [];
  const warnings: string[] = [];

  if (!payload || typeof payload !== 'object') {
    return {
      isValid: false,
      errors: [{ path: 'root', message: 'Payload must be a non-null JSON object.' }],
      warnings: [],
      summary: { stagesCount: 0, sectionsCount: 0, topicsCount: 0, subtopicsCount: 0 },
    };
  }

  if (!payload.exam_id && !payload.exam_slug) {
    errors.push({ path: 'exam', message: 'Either exam_id or exam_slug is required.' });
  }

  let stagesCount = 0;
  let sectionsCount = 0;
  let topicsCount = 0;
  let subtopicsCount = 0;

  const validateTopics = (topics: any[], sectionPath: string, parentTopicName?: string) => {
    if (!Array.isArray(topics)) {
      errors.push({ path: sectionPath, message: 'topics must be an array.' });
      return;
    }

    const topicSlugs = new Set<string>();
    topics.forEach((top, tIdx) => {
      const topPath = `${sectionPath}.topics[${tIdx}]`;
      if (!top.name || typeof top.name !== 'string') {
        errors.push({ path: topPath, message: 'Topic name is required and must be a string.' });
      }
      if (!top.slug || typeof top.slug !== 'string') {
        errors.push({ path: topPath, message: 'Topic slug is required and must be a string.' });
      } else {
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(top.slug)) {
          errors.push({ path: `${topPath}.slug`, message: `Invalid slug format '${top.slug}'. Use lowercase alphanumeric and hyphens.` });
        }
        if (topicSlugs.has(top.slug)) {
          errors.push({ path: `${topPath}.slug`, message: `Duplicate topic slug '${top.slug}' in same scope.` });
        }
        topicSlugs.add(top.slug);
      }

      if (parentTopicName) {
        subtopicsCount++;
      } else {
        topicsCount++;
      }

      if (top.subtopics) {
        if (parentTopicName) {
          errors.push({ path: `${topPath}.subtopics`, message: 'Nesting subtopics deeper than 1 level is not supported.' });
        } else {
          validateTopics(top.subtopics, topPath, top.name);
        }
      }
    });
  };

  const validateSections = (sections: any[], stagePath: string) => {
    if (!Array.isArray(sections)) {
      errors.push({ path: stagePath, message: 'sections must be an array.' });
      return;
    }

    const sectionSlugs = new Set<string>();
    sections.forEach((sec, sIdx) => {
      const secPath = `${stagePath}.sections[${sIdx}]`;
      if (!sec.name || typeof sec.name !== 'string') {
        errors.push({ path: secPath, message: 'Section name is required and must be a string.' });
      }
      if (!sec.slug || typeof sec.slug !== 'string') {
        errors.push({ path: secPath, message: 'Section slug is required and must be a string.' });
      } else {
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(sec.slug)) {
          errors.push({ path: `${secPath}.slug`, message: `Invalid slug format '${sec.slug}'. Use lowercase alphanumeric and hyphens.` });
        }
        if (sectionSlugs.has(sec.slug)) {
          errors.push({ path: `${secPath}.slug`, message: `Duplicate section slug '${sec.slug}' in same stage.` });
        }
        sectionSlugs.add(sec.slug);
      }

      sectionsCount++;

      if (sec.topics) {
        validateTopics(sec.topics, secPath);
      }
    });
  };

  if (payload.stages && Array.isArray(payload.stages)) {
    const stageNames = new Set<string>();
    payload.stages.forEach((stg: any, stgIdx: number) => {
      const stgPath = `stages[${stgIdx}]`;
      if (!stg.name || typeof stg.name !== 'string') {
        errors.push({ path: stgPath, message: 'Stage name is required and must be a string.' });
      } else {
        if (stageNames.has(stg.name)) {
          errors.push({ path: `${stgPath}.name`, message: `Duplicate stage name '${stg.name}' in exam.` });
        }
        stageNames.add(stg.name);
      }
      stagesCount++;

      if (stg.sections) {
        validateSections(stg.sections, stgPath);
      }
    });
  }

  if (payload.sections && Array.isArray(payload.sections)) {
    validateSections(payload.sections, 'direct_sections');
  }

  if (stagesCount === 0 && sectionsCount === 0) {
    errors.push({ path: 'root', message: 'Payload must contain at least one stage or section.' });
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    summary: {
      stagesCount,
      sectionsCount,
      topicsCount,
      subtopicsCount,
    },
  };
}

/**
 * Generates a preview diff before committing to Supabase
 */
export async function generateTaxonomyImportPreview(
  supabase: SupabaseClient,
  payload: TaxonomyImportPayload
): Promise<TaxonomyImportPreview> {
  const validation = validateTaxonomyPayload(payload);
  if (!validation.isValid) {
    throw new Error(`Invalid taxonomy payload: ${validation.errors.map(e => `${e.path}: ${e.message}`).join(', ')}`);
  }

  let examId = payload.exam_id;
  let examName = '';
  let examSlug = payload.exam_slug || '';

  if (payload.exam_slug) {
    const { data: ex } = await supabase.from('exams').select('id, name, slug').eq('slug', payload.exam_slug).single();
    if (ex) {
      examId = ex.id;
      examName = ex.name;
      examSlug = ex.slug;
    }
  } else if (examId) {
    const { data: ex } = await supabase.from('exams').select('id, name, slug').eq('id', examId).single();
    if (ex) {
      examName = ex.name;
      examSlug = ex.slug;
    }
  }

  const toInsert = {
    stages: [] as Array<{ name: string; code?: string }>,
    sections: [] as Array<{ stageName?: string; name: string; slug: string }>,
    topics: [] as Array<{ sectionName: string; name: string; slug: string; parentName?: string }>,
  };

  const duplicates: string[] = [];

  if (payload.stages) {
    for (const stg of payload.stages) {
      toInsert.stages.push({ name: stg.name, code: stg.code });
      if (stg.sections) {
        for (const sec of stg.sections) {
          toInsert.sections.push({ stageName: stg.name, name: sec.name, slug: sec.slug });
          if (sec.topics) {
            for (const top of sec.topics) {
              toInsert.topics.push({ sectionName: sec.name, name: top.name, slug: top.slug });
              if (top.subtopics) {
                for (const sub of top.subtopics) {
                  toInsert.topics.push({
                    sectionName: sec.name,
                    name: sub.name,
                    slug: sub.slug,
                    parentName: top.name,
                  });
                }
              }
            }
          }
        }
      }
    }
  }

  if (payload.sections) {
    for (const sec of payload.sections) {
      toInsert.sections.push({ name: sec.name, slug: sec.slug });
      if (sec.topics) {
        for (const top of sec.topics) {
          toInsert.topics.push({ sectionName: sec.name, name: top.name, slug: top.slug });
          if (top.subtopics) {
            for (const sub of top.subtopics) {
              toInsert.topics.push({
                sectionName: sec.name,
                name: sub.name,
                slug: sub.slug,
                parentName: top.name,
              });
            }
          }
        }
      }
    }
  }

  return {
    exam: { id: examId, name: examName, slug: examSlug },
    toInsert,
    duplicates,
  };
}

/**
 * Idempotently applies the taxonomy payload to the database
 */
export async function executeTaxonomyImport(
  supabase: SupabaseClient,
  payload: TaxonomyImportPayload
): Promise<{ success: boolean; insertedCounts: { stages: number; sections: number; topics: number } }> {
  const preview = await generateTaxonomyImportPreview(supabase, payload);
  const examId = preview.exam.id;

  if (!examId) {
    throw new Error(`Target exam '${payload.exam_slug || payload.exam_id}' not found in database.`);
  }

  let stagesInserted = 0;
  let sectionsInserted = 0;
  let topicsInserted = 0;

  // 1. Process stages
  if (payload.stages) {
    for (let stgIdx = 0; stgIdx < payload.stages.length; stgIdx++) {
      const stg = payload.stages[stgIdx];
      const { data: stgData, error: stgErr } = await supabase
        .from('exam_stages')
        .upsert(
          {
            exam_id: examId,
            name: stg.name,
            code: stg.code || null,
            description: stg.description || null,
            display_order: stg.display_order ?? (stgIdx + 1),
            is_active: stg.is_active ?? true,
          },
          { onConflict: 'exam_id,name' }
        )
        .select('id')
        .single();

      if (stgErr) throw stgErr;
      stagesInserted++;

      // Sections within stage
      if (stg.sections) {
        for (let secIdx = 0; secIdx < stg.sections.length; secIdx++) {
          const sec = stg.sections[secIdx];
          const { data: secData, error: secErr } = await supabase
            .from('exam_sections')
            .upsert(
              {
                exam_id: examId,
                stage_id: stgData.id,
                name: sec.name,
                slug: sec.slug,
                short_code: sec.short_code || null,
                display_order: sec.display_order ?? (secIdx + 1),
                is_active: sec.is_active ?? true,
              },
              { onConflict: 'exam_id,stage_id,slug' }
            )
            .select('id')
            .single();

          if (secErr) throw secErr;
          sectionsInserted++;

          // Topics within section
          if (sec.topics) {
            for (let topIdx = 0; topIdx < sec.topics.length; topIdx++) {
              const top = sec.topics[topIdx];
              const { data: topData, error: topErr } = await supabase
                .from('exam_topics')
                .upsert(
                  {
                    section_id: secData.id,
                    parent_topic_id: null,
                    name: top.name,
                    slug: top.slug,
                    display_order: top.display_order ?? (topIdx + 1),
                    is_high_yield: top.is_high_yield ?? false,
                    is_active: top.is_active ?? true,
                  },
                  { onConflict: 'section_id,parent_topic_id,slug' }
                )
                .select('id')
                .single();

              if (topErr) throw topErr;
              topicsInserted++;

              // Subtopics
              if (top.subtopics) {
                for (let subIdx = 0; subIdx < top.subtopics.length; subIdx++) {
                  const sub = top.subtopics[subIdx];
                  const { error: subErr } = await supabase
                    .from('exam_topics')
                    .upsert(
                      {
                        section_id: secData.id,
                        parent_topic_id: topData.id,
                        name: sub.name,
                        slug: sub.slug,
                        display_order: sub.display_order ?? (subIdx + 1),
                        is_high_yield: sub.is_high_yield ?? false,
                        is_active: sub.is_active ?? true,
                      },
                      { onConflict: 'section_id,parent_topic_id,slug' }
                    );

                  if (subErr) throw subErr;
                  topicsInserted++;
                }
              }
            }
          }
        }
      }
    }
  }

  // 2. Direct sections (no stages)
  if (payload.sections) {
    for (let secIdx = 0; secIdx < payload.sections.length; secIdx++) {
      const sec = payload.sections[secIdx];
      const { data: secData, error: secErr } = await supabase
        .from('exam_sections')
        .upsert(
          {
            exam_id: examId,
            stage_id: null,
            name: sec.name,
            slug: sec.slug,
            short_code: sec.short_code || null,
            display_order: sec.display_order ?? (secIdx + 1),
            is_active: sec.is_active ?? true,
          },
          { onConflict: 'exam_id,stage_id,slug' }
        )
        .select('id')
        .single();

      if (secErr) throw secErr;
      sectionsInserted++;

      if (sec.topics) {
        for (let topIdx = 0; topIdx < sec.topics.length; topIdx++) {
          const top = sec.topics[topIdx];
          const { data: topData, error: topErr } = await supabase
            .from('exam_topics')
            .upsert(
              {
                section_id: secData.id,
                parent_topic_id: null,
                name: top.name,
                slug: top.slug,
                display_order: top.display_order ?? (topIdx + 1),
                is_high_yield: top.is_high_yield ?? false,
                is_active: top.is_active ?? true,
              },
              { onConflict: 'section_id,parent_topic_id,slug' }
            )
            .select('id')
            .single();

          if (topErr) throw topErr;
          topicsInserted++;

          if (top.subtopics) {
            for (let subIdx = 0; subIdx < top.subtopics.length; subIdx++) {
              const sub = top.subtopics[subIdx];
              const { error: subErr } = await supabase
                .from('exam_topics')
                .upsert(
                  {
                    section_id: secData.id,
                    parent_topic_id: topData.id,
                    name: sub.name,
                    slug: sub.slug,
                    display_order: sub.display_order ?? (subIdx + 1),
                    is_high_yield: sub.is_high_yield ?? false,
                    is_active: sub.is_active ?? true,
                  },
                  { onConflict: 'section_id,parent_topic_id,slug' }
                );

              if (subErr) throw subErr;
              topicsInserted++;
            }
          }
        }
      }
    }
  }

  return {
    success: true,
    insertedCounts: {
      stages: stagesInserted,
      sections: sectionsInserted,
      topics: topicsInserted,
    },
  };
}
