import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase, isServiceRoleConfigured } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { parseZipArchive } from '@/lib/pyq/zipUtils';
import { loadExamTaxonomyNodes, resolveQuestionTaxonomyFromNodes, ExamTaxonomyNodes } from '@/lib/pyq/taxonomyResolver';
import {
  ImportQuestionRow,
  ImportErrorDetail,
  ImportTarget,
  DuplicateStrategy,
  buildQuestionDbPayload,
  buildOptionsDbPayload,
  extractFieldFromDbError,
  isValidUuid,
} from '@/lib/utils/bulkImporter';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function getMimeType(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'png': return 'image/png';
    case 'jpg':
    case 'jpeg': return 'image/jpeg';
    case 'webp': return 'image/webp';
    case 'gif': return 'image/gif';
    default: return 'application/octet-stream';
  }
}

export async function GET(req: NextRequest) {
  const auth = await verifyAdminRequest({ permission: 'manage_questions', request: req });
  if (!auth.authorized) {
    return NextResponse.json({ error: 'Unauthorized. Admin session required.' }, { status: 401 });
  }

  return NextResponse.json({
    status: 'ok',
    serviceRoleConfigured: isServiceRoleConfigured(),
    endpoint: '/api/admin/questions/import',
  });
}

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyAdminRequest({ permission: 'manage_questions', request: req });
    if (!auth.authorized) {
      return NextResponse.json({ error: 'Unauthorized. Admin session required.' }, { status: 401 });
    }

    const contentType = req.headers.get('content-type') || '';

    // 1. Multipart Form Data Handling (e.g. ZIP file upload / validation)
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const action = (formData.get('action') as string) || 'validate-zip';
      const file = formData.get('file') as File | null;
      const examSlug = (formData.get('exam_slug') as string) || 'general';

      if (!file) {
        return NextResponse.json({ error: 'No file provided in form data.' }, { status: 400 });
      }

      if (action === 'validate-zip') {
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // Safely extract ZIP using zipUtils (with traversal guards, size bounds, and raster-only check)
        const zipMap = parseZipArchive(buffer, {
          maxArchiveSize: 25 * 1024 * 1024,
          maxUncompressedTotal: 50 * 1024 * 1024,
        });

        // Look for questions.json or questions.csv
        let questionsJsonBuf: Buffer | undefined;
        let questionsCsvBuf: Buffer | undefined;

        for (const [entryPath, dataBuf] of zipMap.entries()) {
          const lower = entryPath.toLowerCase();
          if (lower === 'questions.json' || lower.endsWith('/questions.json')) {
            questionsJsonBuf = dataBuf;
          } else if (lower === 'questions.csv' || lower.endsWith('/questions.csv')) {
            questionsCsvBuf = dataBuf;
          }
        }

        if (!questionsJsonBuf && !questionsCsvBuf) {
          return NextResponse.json(
            { error: 'ZIP archive must contain questions.json or questions.csv at the root level.' },
            { status: 400 }
          );
        }

        const supabase = getPyqServerSupabase();
        const storageBucket = 'documents';
        const imagePathMap = new Map<string, string>();
        let uploadedImagesCount = 0;

        // Upload images from the zip to Supabase Storage
        for (const [entryPath, dataBuf] of zipMap.entries()) {
          const lower = entryPath.toLowerCase();
          if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.webp') || lower.endsWith('.gif')) {
            const cleanName = entryPath.split('/').pop() || `img_${Date.now()}.png`;
            const sanitizedExt = cleanName.split('.').pop()?.toLowerCase() || 'png';
            const safeBaseName = cleanName.replace(/[^a-zA-Z0-9_-]/g, '_');
            const targetStoragePath = `question_images/${examSlug}/${Date.now()}_${safeBaseName}.${sanitizedExt}`;

            const { error: upErr } = await supabase.storage
              .from(storageBucket)
              .upload(targetStoragePath, dataBuf, {
                contentType: getMimeType(cleanName),
                upsert: true,
              });

            if (!upErr) {
              const { data: urlData } = supabase.storage.from(storageBucket).getPublicUrl(targetStoragePath);
              const publicUrl = urlData.publicUrl;
              imagePathMap.set(entryPath, publicUrl);
              imagePathMap.set(entryPath.replace(/^images\//i, ''), publicUrl);
              imagePathMap.set(`images/${cleanName}`, publicUrl);
              imagePathMap.set(cleanName, publicUrl);
              uploadedImagesCount++;
            }
          }
        }

        if (questionsJsonBuf) {
          const rawJsonStr = questionsJsonBuf.toString('utf-8');
          const parsed = JSON.parse(rawJsonStr);
          const rawQuestions = Array.isArray(parsed) ? parsed : (parsed.questions || [parsed]);

          // Rewrite image paths in questions to public storage URLs
          for (const q of rawQuestions) {
            if (q.question_image && imagePathMap.has(q.question_image)) {
              q.question_image = imagePathMap.get(q.question_image);
            }
            if (q.explanation_image && imagePathMap.has(q.explanation_image)) {
              q.explanation_image = imagePathMap.get(q.explanation_image);
            }
            if (Array.isArray(q.options)) {
              for (const opt of q.options) {
                if (opt && opt.option_image && imagePathMap.has(opt.option_image)) {
                  opt.option_image = imagePathMap.get(opt.option_image);
                }
              }
            }
          }

          return NextResponse.json({
            success: true,
            fileType: 'json',
            paper: parsed.paper || null,
            questions: rawQuestions,
            rawText: JSON.stringify(parsed, null, 2),
            uploadedImagesCount,
          });
        } else if (questionsCsvBuf) {
          const rawCsvStr = questionsCsvBuf.toString('utf-8');
          return NextResponse.json({
            success: true,
            fileType: 'csv',
            rawText: rawCsvStr,
            uploadedImagesCount,
          });
        }
      }

      return NextResponse.json({ error: `Unknown multipart action: ${action}` }, { status: 400 });
    }

    // 2. Application/JSON Handling (Chunked Ingestion)
    const body = await req.json();
    const action = body.action || 'import-chunk';

    if (action === 'import-chunk') {
      const chunk: ImportQuestionRow[] = body.chunk || [];
      const target: ImportTarget = body.target || 'bank';
      const duplicateStrategy: DuplicateStrategy = body.duplicate_strategy || 'skip';
      const targetConfig = body.target_config || {};
      let targetId = body.target_id as string | undefined;

      if (!Array.isArray(chunk) || chunk.length === 0) {
        return NextResponse.json({
          success: true,
          successful: 0,
          failed: 0,
          skipped: 0,
          replaced: 0,
          createdQuestionIds: [],
        });
      }

      const supabase = getPyqServerSupabase();
      let successfulCount = 0;
      let failedCount = 0;
      let skippedCount = 0;
      let replacedCount = 0;
      const createdQuestionIds: string[] = [];
      const errorLogs: string[] = [];
      const detailedErrors: ImportErrorDetail[] = [];

      const taxDefaults = {
        exam_id: isValidUuid(targetConfig.exam_id) ? targetConfig.exam_id : null,
        section_id: isValidUuid(targetConfig.section_id) ? targetConfig.section_id : null,
        exam_topic_id: isValidUuid(targetConfig.exam_topic_id) ? targetConfig.exam_topic_id : null,
        subject_id: isValidUuid(targetConfig.subject_id) ? targetConfig.subject_id : null,
        topic_id: isValidUuid(targetConfig.topic_id) ? targetConfig.topic_id : null,
      };

      // Pre-fetch active sections & 4-level taxonomy nodes for dynamic stage/section/topic/subtopic resolution
      const examSectionsMap = new Map<string, string>();
      const taxonomyCache = new Map<string, ExamTaxonomyNodes>();
      const getTaxonomyForExam = async (eId?: string | null): Promise<ExamTaxonomyNodes | null> => {
        if (!eId || !isValidUuid(eId)) return null;
        if (!taxonomyCache.has(eId)) {
          taxonomyCache.set(eId, await loadExamTaxonomyNodes(supabase, eId));
        }
        return taxonomyCache.get(eId)!;
      };

      if (taxDefaults.exam_id) {
        const nodes = await getTaxonomyForExam(taxDefaults.exam_id);
        (nodes?.sections || []).forEach((s) => {
          const norm = (str: string) => str.toLowerCase().replace(/[^a-z0-9]/g, '');
          examSectionsMap.set(norm(s.name), s.id);
          examSectionsMap.set(norm(s.slug), s.id);
          examSectionsMap.set(s.id, s.id);
        });
      }

      const resolveSectionId = (secName?: string): string | null => {
        if (!secName) return null;
        if (isValidUuid(secName)) return secName;
        const norm = secName.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (examSectionsMap.has(norm)) return examSectionsMap.get(norm)!;
        for (const [key, id] of examSectionsMap.entries()) {
          if (key.length > 3 && (norm.includes(key) || key.includes(norm))) {
            return id;
          }
        }
        return null;
      };

      // Create Practice Set, Mock Test, or PYQ Paper if needed on first chunk
      const psTitle = targetConfig.practice_set_title || targetConfig.container_title || targetConfig.title;
      const mtTitle = targetConfig.mock_test_title || targetConfig.container_title || targetConfig.title;
      const pyqTitle = targetConfig.pyq_paper_title || targetConfig.container_title || targetConfig.title;

      if (target === 'practice_set' && !targetId && psTitle) {
        const slug = `${psTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Date.now()}`;
        const { data: newSet, error: setErr } = await supabase
          .from('practice_sets')
          .insert({
            title: psTitle,
            slug,
            exam_id: taxDefaults.exam_id,
            section_id: taxDefaults.section_id,
            exam_topic_id: taxDefaults.exam_topic_id,
            subject_id: taxDefaults.subject_id,
            topic_id: taxDefaults.topic_id,
            difficulty: 'medium',
            total_questions: targetConfig.total_questions || chunk.length,
            duration_minutes: Math.max(10, Math.round(chunk.length * 1.5)),
            total_marks: chunk.length * 2.0,
            marks_per_question: 2.0,
            negative_marks: 0.5,
            status: 'published',
          })
          .select('id')
          .single();

        if (setErr) throw setErr;
        targetId = newSet.id;
      } else if (target === 'mock_test' && !targetId && mtTitle) {
        const slug = `${mtTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Date.now()}`;
        const { data: newTest, error: testErr } = await supabase
          .from('mock_tests')
          .insert({
            title: mtTitle,
            slug,
            exam_id: taxDefaults.exam_id,
            duration_minutes: Math.max(30, chunk.length * 1.2),
            total_marks: chunk.length * 2.0,
            default_positive_marks: 2.0,
            default_negative_marks: 0.5,
            test_type: 'sectional',
            difficulty: 'medium',
            status: 'published',
            sections_config: [{ name: 'General Section', questions_count: chunk.length, marks: chunk.length * 2.0 }],
          })
          .select('id')
          .single();

        if (testErr) throw testErr;
        targetId = newTest.id;
      } else if (target === 'pyq' && !targetId && pyqTitle) {
        const slug = `${pyqTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Date.now()}`;
        const { data: newPaper, error: paperErr } = await supabase
          .from('pyq_papers')
          .insert({
            title: pyqTitle,
            slug,
            exam_id: taxDefaults.exam_id,
            year: targetConfig.year || 2025,
            shift: targetConfig.shift || 'Shift 1',
            tier: targetConfig.tier || 'Tier 1',
            total_questions: targetConfig.total_questions || chunk.length,
            status: 'published',
            has_answer_key: true,
          })
          .select('id')
          .single();

        if (paperErr) throw paperErr;
        targetId = newPaper.id;
      }

      for (const row of chunk) {
        try {
          if (target === 'pyq' && targetId) {
            row.pyq_paper_id = targetId;
            row.is_pyq = true;
            row.origin_type = 'pyq';
          }

          const rowExamId = isValidUuid(row.exam_id) ? row.exam_id : taxDefaults.exam_id;
          const taxNodes = await getTaxonomyForExam(rowExamId);
          if (taxNodes && (!row.section_id || !row.exam_topic_id)) {
            const resolvedTax = resolveQuestionTaxonomyFromNodes(
              {
                tier: row.tier || targetConfig.tier,
                stage: row.stage,
                section: row.section_name,
                subject: row.subject_slug,
                topic: row.topic_slug,
                subtopic: row.subtopic,
                question_text: row.question_text,
                section_id: row.section_id || taxDefaults.section_id,
                exam_topic_id: row.exam_topic_id || taxDefaults.exam_topic_id,
              },
              taxNodes,
              targetConfig.tier
            );
            if (!row.section_id && resolvedTax.sectionId) row.section_id = resolvedTax.sectionId;
            if (!row.exam_topic_id && resolvedTax.examTopicId) row.exam_topic_id = resolvedTax.examTopicId;
          }

          const resolvedDefaults = {
            ...taxDefaults,
            origin_type: target === 'pyq' ? ('pyq' as const) : (targetConfig.origin_type || 'imported'),
            section_resolver: resolveSectionId,
          };

          // 1. Existing PYQ Reconciliation check
          if (row.pyq_paper_id && row.question_number) {
            const { data: pyqMatch } = await supabase
              .from('questions')
              .select('id, admin_code')
              .eq('pyq_paper_id', row.pyq_paper_id)
              .eq('question_number', row.question_number)
              .maybeSingle();

            if (pyqMatch) {
              // Update in place preserving UUID and admin_code
              const updatePayload: any = buildQuestionDbPayload(row, resolvedDefaults);
              delete updatePayload.created_at;
              delete updatePayload.admin_code;
              delete updatePayload.id;

              const { error: updErr } = await supabase
                .from('questions')
                .update(updatePayload)
                .eq('id', pyqMatch.id);

              if (updErr) throw updErr;

              await supabase.from('question_options').delete().eq('question_id', pyqMatch.id);
              const opts = buildOptionsDbPayload(pyqMatch.id, row);
              const { error: optErr } = await supabase.from('question_options').insert(opts);
              if (optErr) throw optErr;

              replacedCount++;
              createdQuestionIds.push(pyqMatch.id);
              continue;
            }
          }

          // 2. Duplicate Check Handling
          if (row.is_duplicate) {
            if (duplicateStrategy === 'skip') {
              skippedCount++;
              if (row.duplicate_existing_id) {
                if (target === 'practice_set' && targetId) {
                  await supabase.from('practice_set_questions').upsert([
                    {
                      practice_set_id: targetId,
                      question_id: row.duplicate_existing_id,
                      question_order: createdQuestionIds.length + 1,
                      marks: row.marks || 2.0,
                      negative_marks: row.negative_marks || 0.5,
                    },
                  ]);
                } else if (target === 'mock_test' && targetId) {
                  await supabase.from('mock_test_questions').upsert([
                    {
                      test_id: targetId,
                      question_id: row.duplicate_existing_id,
                      section_name: row.section_name || 'General Section',
                      question_order: createdQuestionIds.length + 1,
                      marks: row.marks || 2.0,
                      negative_marks: row.negative_marks || 0.5,
                    },
                  ]);
                }
                createdQuestionIds.push(row.duplicate_existing_id);
              }
              continue;
            } else if (duplicateStrategy === 'replace' && row.duplicate_existing_id) {
              const updatePayload: any = buildQuestionDbPayload(row, resolvedDefaults);
              delete updatePayload.created_at;
              delete updatePayload.admin_code;
              delete updatePayload.id;

              const { error: updErr } = await supabase
                .from('questions')
                .update(updatePayload)
                .eq('id', row.duplicate_existing_id);

              if (updErr) throw updErr;

              await supabase.from('question_options').delete().eq('question_id', row.duplicate_existing_id);
              const opts = buildOptionsDbPayload(row.duplicate_existing_id, row);
              const { error: optErr } = await supabase.from('question_options').insert(opts);
              if (optErr) throw optErr;

              replacedCount++;
              createdQuestionIds.push(row.duplicate_existing_id);
              continue;
            }
          }

          // 3. New Question Insert (Sequence generates admin_code, id is gen_random_uuid())
          const payload = buildQuestionDbPayload(row, resolvedDefaults);
          const { data: createdQ, error: qErr } = await supabase
            .from('questions')
            .insert([payload])
            .select('id, question_text, admin_code')
            .single();

          if (qErr) throw qErr;

          const optionsPayload = buildOptionsDbPayload(createdQ.id, row);
          const { error: optErr } = await supabase.from('question_options').insert(optionsPayload);
          if (optErr) {
            await supabase.from('questions').delete().eq('id', createdQ.id);
            throw optErr;
          }

          // Link to target container if practice set or mock test
          if (target === 'practice_set' && targetId) {
            await supabase.from('practice_set_questions').insert([
              {
                practice_set_id: targetId,
                question_id: createdQ.id,
                question_order: createdQuestionIds.length + 1,
                marks: row.marks || 2.0,
                negative_marks: row.negative_marks || 0.5,
              },
            ]);
          } else if (target === 'mock_test' && targetId) {
            await supabase.from('mock_test_questions').insert([
              {
                test_id: targetId,
                question_id: createdQ.id,
                section_name: row.section_name || 'General Section',
                question_order: createdQuestionIds.length + 1,
                marks: row.marks || 2.0,
                negative_marks: row.negative_marks || 0.5,
              },
            ]);
          }

          createdQuestionIds.push(createdQ.id);
          successfulCount++;
        } catch (rowErr: any) {
          failedCount++;
          const field = extractFieldFromDbError(rowErr);
          detailedErrors.push({
            row_number: row.row_number,
            question_text: row.question_text ? row.question_text.slice(0, 100) : '',
            error_message: rowErr.message || 'Database insert failed',
            error_code: rowErr.code,
            error_details: rowErr.details,
            field,
          });
          errorLogs.push(`Row #${row.row_number}: ${rowErr.message || 'Database error'}`);
        }
      }

      return NextResponse.json({
        success: true,
        successful: successfulCount,
        failed: failedCount,
        skipped: skippedCount,
        replaced: replacedCount,
        targetId,
        createdTargetId: targetId,
        createdQuestionIds,
        errors: errorLogs,
        detailedErrors,
      });
    }

    return NextResponse.json({ error: `Unsupported action: ${action}` }, { status: 400 });
  } catch (err: any) {
    console.error('Error in /api/admin/questions/import:', err);
    return NextResponse.json(
      { success: false, error: 'An unexpected internal error occurred during question import.', code: 'IMPORT_FAILED' },
      { status: 500 }
    );
  }
}
