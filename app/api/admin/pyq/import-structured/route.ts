import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { parseZipArchive } from '@/lib/pyq/zipUtils';
import {
  validateStructuredPyqImport,
  parseCsvQuestions,
  isSafeExternalUrl,
  fetchAndValidateExternalImage,
  parseAndValidateBase64ImageDataUri,
  StructuredImportResult,
} from '@/lib/pyq/structuredImportValidator';
import { loadExamTaxonomyNodes, resolveQuestionTaxonomyFromNodes, resolveStageIdFromText } from '@/lib/pyq/taxonomyResolver';
import { ExtractedQuestionData } from '@/lib/pyq/types';

export const dynamic = 'force-dynamic';

const PUBLIC_ASSETS_MARKER = '/storage/v1/object/public/public-assets/';

function findZipEntryBuffer(zipFilesMap: Map<string, Buffer>, rawPath: string): { buf: Buffer; cleanPath: string } | null {
  const cleanPath = rawPath.replace(/\\/g, '/').replace(/^\.?\//, '').trim();
  const baseName = cleanPath.split('/').pop() || cleanPath;
  const altPath = cleanPath.startsWith('images/') ? cleanPath.slice(7) : `images/${cleanPath}`;
  const buf = zipFilesMap.get(cleanPath) || zipFilesMap.get(altPath) || zipFilesMap.get(`images/${baseName}`) || zipFilesMap.get(baseName);
  return buf ? { buf, cleanPath } : null;
}

async function uploadPyqImageBuffer(
  supabase: ReturnType<typeof getPyqServerSupabase>,
  storageBucket: string,
  targetPath: string,
  buffer: Buffer,
  contentType: string,
  uploadedStoragePaths: string[]
): Promise<string> {
  const { error: upErr } = await supabase.storage.from(storageBucket).upload(targetPath, buffer, {
    contentType,
    upsert: true,
  });
  if (upErr) {
    throw new Error(`Storage upload failed for "${targetPath}": ${upErr.message}`);
  }
  uploadedStoragePaths.push(targetPath);
  const { data: urlData } = supabase.storage.from(storageBucket).getPublicUrl(targetPath);
  return urlData.publicUrl;
}

async function resolveAndUploadPyqImage(
  supabase: ReturnType<typeof getPyqServerSupabase>,
  storageBucket: string,
  rawRef: string,
  paperSlug: string,
  qNumber: number,
  slotLabel: string,
  zipFilesMap: Map<string, Buffer> | undefined,
  uploadedStoragePaths: string[]
): Promise<string> {
  const trimmed = rawRef.trim();

  // 1. Already uploaded to our own public-assets storage bucket
  if (trimmed.includes(PUBLIC_ASSETS_MARKER) && (trimmed.startsWith('https://') || trimmed.startsWith('http://'))) {
    return trimmed;
  }

  // 2. Embedded Base64 raster Data URI in JSON
  if (trimmed.startsWith('data:')) {
    const { buffer, mimeType, extension } = parseAndValidateBase64ImageDataUri(trimmed);
    const targetPath = `pyq_images/${paperSlug}/q${qNumber}_${slotLabel}_${Date.now()}.${extension}`;
    return uploadPyqImageBuffer(supabase, storageBucket, targetPath, buffer, mimeType, uploadedStoragePaths);
  }

  // 3. External HTTP/HTTPS URL -> fetch with SSRF validation & mirror to public-assets
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    const { buffer, mimeType, extension } = await fetchAndValidateExternalImage(trimmed);
    const targetPath = `pyq_images/${paperSlug}/q${qNumber}_${slotLabel}_${Date.now()}.${extension}`;
    return uploadPyqImageBuffer(supabase, storageBucket, targetPath, buffer, mimeType, uploadedStoragePaths);
  }

  // 4. Relative file path inside uploaded ZIP package
  if (zipFilesMap) {
    const match = findZipEntryBuffer(zipFilesMap, trimmed);
    if (match) {
      const ext = match.cleanPath.split('.').pop()?.toLowerCase() || 'png';
      const targetPath = `pyq_images/${paperSlug}/q${qNumber}_${slotLabel}_${Date.now()}.${ext}`;
      return uploadPyqImageBuffer(
        supabase,
        storageBucket,
        targetPath,
        match.buf,
        getMimeType(match.cleanPath),
        uploadedStoragePaths
      );
    }
  }

  throw new Error(
    `Question #${qNumber} (${slotLabel}) references local path "${trimmed}", which has no image file attached. Upload the missing image in Preview or bundle it inside a .zip.`
  );
}

// Helper: Word overlap similarity for replacement detection (supporting signal only)
function computeWordOverlap(a: string, b: string): number {
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').trim();
  const wordsA = new Set(clean(a).split(/\s+/).filter(Boolean));
  const wordsB = new Set(clean(b).split(/\s+/).filter(Boolean));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  let matches = 0;
  for (const w of wordsA) if (wordsB.has(w)) matches++;
  const union = new Set([...wordsA, ...wordsB]).size;
  return union === 0 ? 0 : matches / union;
}

// Helper: Get MIME type from filename (safe raster only)
function getMimeType(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  return 'application/octet-stream';
}

export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate Admin
    const { authorized } = await verifyAdminRequest({ permission: 'manage_content', request: req });
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin privileges required.', code: 'UNAUTHORIZED' },
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const supabase = getPyqServerSupabase();

    const contentType = req.headers.get('content-type') || '';
    let examId = '';
    let year = 2024;
    let tier = 'Tier 1';
    let shift = 'Shift 1';
    let examDate = '';
    let action: 'validate' | 'publish' = 'validate';
    let confirmReplacements = false;
    let allowForcePublish = false;

    let rawQuestionsData: any = null;
    let zipFilesMap: Map<string, Buffer> | undefined;
    let originalFilename = 'structured-import.json';
    let providedPdfStoragePath = '';
    let providedStorageBucket = '';

    // 2. Parse Incoming Request (Multipart or JSON)
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File | null;
      examId = (formData.get('exam_id') as string) || '';
      year = parseInt((formData.get('year') as string) || '2024', 10);
      tier = (formData.get('tier') as string) || 'Tier 1';
      shift = (formData.get('shift') as string) || 'Shift 1';
      examDate = (formData.get('exam_date') as string) || '';
      action = ((formData.get('action') as string) || 'validate') as 'validate' | 'publish';
      confirmReplacements = formData.get('confirmReplacements') === 'true';
      allowForcePublish = formData.get('allowForcePublish') === 'true';
      providedPdfStoragePath = (formData.get('pdf_storage_path') as string) || '';
      providedStorageBucket = (formData.get('storage_bucket') as string) || '';
      const questionsOverrideRaw = formData.get('questions_json') as string | null;

      if (!file && !questionsOverrideRaw) {
        return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
      }

      if (file) {
        originalFilename = file.name;
        const fileBuffer = Buffer.from(await file.arrayBuffer());
        const lowerName = file.name.toLowerCase();

        if (lowerName.endsWith('.zip')) {
          try {
            zipFilesMap = parseZipArchive(fileBuffer);
          } catch (zipErr: any) {
            return NextResponse.json({ error: `ZIP extraction failed: ${zipErr.message}` }, { status: 400 });
          }

          if (!questionsOverrideRaw) {
            // Search for questions.json or pyq.json or questions.csv in ZIP root
            let mainFile = '';
            for (const candidate of ['questions.json', 'pyq.json', 'data.json', 'questions.csv', 'data.csv']) {
              if (zipFilesMap.has(candidate)) {
                mainFile = candidate;
                break;
              }
            }

            if (!mainFile) {
              return NextResponse.json(
                { error: 'questions.json (or questions.csv) was not found in the ZIP archive root.' },
                { status: 400 }
              );
            }

            const mainBuffer = zipFilesMap.get(mainFile)!;
            if (mainFile.endsWith('.json')) {
              try {
                rawQuestionsData = JSON.parse(mainBuffer.toString('utf-8'));
              } catch {
                return NextResponse.json({ error: 'Malformed JSON inside questions.json.' }, { status: 400 });
              }
            } else {
              rawQuestionsData = parseCsvQuestions(mainBuffer.toString('utf-8'));
            }
          }
        } else if (!questionsOverrideRaw && lowerName.endsWith('.json')) {
          try {
            rawQuestionsData = JSON.parse(fileBuffer.toString('utf-8'));
          } catch {
            return NextResponse.json({ error: 'Malformed JSON file uploaded.' }, { status: 400 });
          }
        } else if (!questionsOverrideRaw && lowerName.endsWith('.csv')) {
          rawQuestionsData = parseCsvQuestions(fileBuffer.toString('utf-8'));
        } else if (!questionsOverrideRaw) {
          return NextResponse.json(
            { error: 'Unsupported file format. Please upload .json, .zip, or .csv.' },
            { status: 400 }
          );
        }
      }

      if (questionsOverrideRaw) {
        try {
          rawQuestionsData = JSON.parse(questionsOverrideRaw);
        } catch {
          return NextResponse.json({ error: 'Malformed edited questions payload.' }, { status: 400 });
        }
      }
    } else {
      // Direct JSON Body
      const body = await req.json();
      examId = body.exam_id || '';
      year = parseInt(body.year || '2024', 10);
      tier = body.tier || 'Tier 1';
      shift = body.shift || 'Shift 1';
      examDate = body.exam_date || '';
      action = body.action || 'validate';
      confirmReplacements = Boolean(body.confirmReplacements);
      allowForcePublish = Boolean(body.allowForcePublish);
      providedPdfStoragePath = body.pdf_storage_path || '';
      providedStorageBucket = body.storage_bucket || '';

      if (body.questions && Array.isArray(body.questions)) {
        rawQuestionsData = body.questions;
      } else if (body.json_content) {
        if (typeof body.json_content === 'string') {
          try {
            rawQuestionsData = JSON.parse(body.json_content);
          } catch {
            return NextResponse.json({ error: 'Malformed JSON provided in paste area.' }, { status: 400 });
          }
        } else {
          rawQuestionsData = body.json_content;
        }
      } else {
        return NextResponse.json(
          { error: 'Missing questions or json_content in request body.' },
          { status: 400 }
        );
      }
    }

    if (!examId) {
      return NextResponse.json({ error: 'Target exam must be selected.' }, { status: 400 });
    }

    // 3. Fetch Exam record for naming and conflict checks
    const { data: exam, error: examErr } = await supabase
      .from('exams')
      .select('id, name, slug')
      .eq('id', examId)
      .single();

    if (examErr || !exam) {
      return NextResponse.json({ error: 'Selected target exam not found.' }, { status: 404 });
    }

    const formMeta = {
      examName: exam.name,
      year,
      tier,
      shift,
      examDate,
    };

    // 4. Validate, Normalize Questions, and Preview Resolved Taxonomy
    const validationResult: StructuredImportResult = validateStructuredPyqImport(
      rawQuestionsData,
      zipFilesMap,
      formMeta
    );

    const examTaxonomyNodes = await loadExamTaxonomyNodes(supabase, examId);
    const resolvedPaperStageId =
      resolveStageIdFromText(examTaxonomyNodes.stages, tier) ||
      resolveStageIdFromText(examTaxonomyNodes.stages, validationResult.paperMetadata?.stage || validationResult.paperMetadata?.tier);

    // Annotate normalized questions with resolved canonical taxonomy labels (preserving custom edits if any)
    for (const q of validationResult.questions) {
      const resolvedTax = resolveQuestionTaxonomyFromNodes(
        {
          tier: q.tier,
          stage: q.stage,
          section: q.section,
          subject: q.subject,
          topic: q.topic,
          subtopic: q.subtopic,
          question_text: q.question_text,
        },
        examTaxonomyNodes,
        tier
      );
      if (resolvedTax.stageName && (!q.stage || q.stage === tier)) {
        q.stage = resolvedTax.stageName;
      }
      if (resolvedTax.sectionName && (!q.section || q.section === 'Default Section')) {
        q.section = resolvedTax.sectionName;
      }
      if (resolvedTax.sectionName && (!q.subject || q.subject === 'General')) {
        q.subject = resolvedTax.sectionName;
      }
    }

    // If ZIP contains images and action is 'validate', enrich preview with data URLs so admin can preview thumbnails
    const zipPreviewSourceMap: Record<number, { question?: string; explanation?: string; options?: Record<string, string> }> = {};
    if (action === 'validate') {
      if (zipFilesMap && zipFilesMap.size > 0) {
        for (const q of validationResult.questions) {
          const entrySources: { question?: string; explanation?: string; options?: Record<string, string> } = {};
          if (q.question_image && !q.question_image.startsWith('http') && !q.question_image.startsWith('data:')) {
            const match = findZipEntryBuffer(zipFilesMap, q.question_image);
            if (match) {
              entrySources.question = q.question_image;
              q.question_image = `data:${getMimeType(match.cleanPath)};base64,${match.buf.toString('base64')}`;
            }
          }

          if (q.explanation_image && !q.explanation_image.startsWith('http') && !q.explanation_image.startsWith('data:')) {
            const match = findZipEntryBuffer(zipFilesMap, q.explanation_image);
            if (match) {
              entrySources.explanation = q.explanation_image;
              q.explanation_image = `data:${getMimeType(match.cleanPath)};base64,${match.buf.toString('base64')}`;
            }
          }

          if (q.option_images) {
            for (const [k, optImg] of Object.entries(q.option_images)) {
              if (optImg && !optImg.startsWith('http') && !optImg.startsWith('data:')) {
                const match = findZipEntryBuffer(zipFilesMap, optImg);
                if (match) {
                  if (!entrySources.options) entrySources.options = {};
                  entrySources.options[k] = optImg;
                  q.option_images[k] = `data:${getMimeType(match.cleanPath)};base64,${match.buf.toString('base64')}`;
                }
              }
            }
          }

          if (entrySources.question || entrySources.explanation || entrySources.options) {
            zipPreviewSourceMap[q.question_number] = entrySources;
          }
        }
      }

      return NextResponse.json({
        success: true,
        validation: validationResult.summary,
        paperMetadata: validationResult.paperMetadata,
        metadataConflict: validationResult.metadataConflict,
        questions: validationResult.questions,
        zipPreviewSourceMap,
      });
    }

    // ==========================================
    // ACTION: PUBLISH & RECONCILE
    // ==========================================
    if (!validationResult.summary.isValid && !allowForcePublish) {
      return NextResponse.json(
        {
          error: `Publishing blocked: ${validationResult.summary.errors.length} critical errors found.`,
          validation: validationResult.summary,
        },
        { status: 422 }
      );
    }

    const reviewedQuestions = validationResult.questions;
    if (reviewedQuestions.length === 0) {
      return NextResponse.json({ error: 'No valid questions to publish.' }, { status: 400 });
    }

    const examSlug = exam.slug || 'exam';
    const examName = exam.name || 'Competitive Exam';
    const shiftSlug = (shift || 'shift-1').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const tierSlug = (tier || 'tier-1').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const dateSlug = (examDate || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const paperSlug = `${examSlug}-pyq-${year}-${tierSlug}-${shiftSlug}${dateSlug ? `-${dateSlug}` : ''}`;
    const paperTitle = `${examName} ${year} ${tier} (${shift}) Solved Paper`;

    // 5. Upload and Normalize Images to Public Storage ('public-assets' bucket)
    const uploadedStoragePaths: string[] = [];
    const storageBucket = 'public-assets';
    const docBucket = 'documents';

    try {
      for (const q of reviewedQuestions) {
        if (q.question_image) {
          const uploadedUrl = await resolveAndUploadPyqImage(
            supabase,
            storageBucket,
            q.question_image,
            paperSlug,
            q.question_number,
            'q',
            zipFilesMap,
            uploadedStoragePaths
          );
          q.question_image = uploadedUrl;
        }

        if (q.explanation_image) {
          const uploadedExpUrl = await resolveAndUploadPyqImage(
            supabase,
            storageBucket,
            q.explanation_image,
            paperSlug,
            q.question_number,
            'exp',
            zipFilesMap,
            uploadedStoragePaths
          );
          q.explanation_image = uploadedExpUrl;
          q.explanation_image_path = uploadedExpUrl;
        }

        if (q.option_images) {
          for (const [optKey, optImg] of Object.entries(q.option_images)) {
            if (optImg) {
              const uploadedOptUrl = await resolveAndUploadPyqImage(
                supabase,
                storageBucket,
                optImg,
                paperSlug,
                q.question_number,
                `opt_${optKey}`,
                zipFilesMap,
                uploadedStoragePaths
              );
              q.option_images[optKey] = uploadedOptUrl;
            }
          }
        }
      }
    } catch (imgUploadErr: any) {
      // Rollback newly uploaded storage files on error
      if (uploadedStoragePaths.length > 0) {
        await supabase.storage.from(storageBucket).remove(uploadedStoragePaths);
      }
      const isMissingLocal = String(imgUploadErr.message || '').includes('has no image file attached');
      return NextResponse.json(
        { error: imgUploadErr.message || 'Image upload processing failed.' },
        { status: isMissingLocal ? 422 : 500 }
      );
    }

    // Query existing paper to preserve existing PDF storage path and bucket if paper already exists
    const { data: existingPaper } = await supabase
      .from('pyq_papers')
      .select('id, pdf_storage_path, storage_bucket')
      .eq('slug', paperSlug)
      .maybeSingle();

    // If an existing valid PDF path is already attached (e.g. from earlier PDF compilation), preserve it.
    // Otherwise use any valid provided PDF path, or default to '' (since structured imports have no compiled PDF initially).
    const resolvedPdfStoragePath =
      existingPaper?.pdf_storage_path ||
      providedPdfStoragePath ||
      '';
    const resolvedStorageBucket =
      providedStorageBucket ||
      existingPaper?.storage_bucket ||
      docBucket;

    // 6. Upsert PYQ Paper into pyq_papers table
    const { data: pyqPaper, error: paperErr } = await supabase
      .from('pyq_papers')
      .upsert(
        {
          exam_id: examId,
          exam_stage_id: resolvedPaperStageId,
          title: paperTitle,
          slug: paperSlug,
          year: Number(year),
          shift: shift || 'Shift 1',
          tier: tier || 'Tier 1',
          exam_date: examDate || '',
          pdf_storage_path: resolvedPdfStoragePath,
          storage_bucket: resolvedStorageBucket,
          total_questions: reviewedQuestions.length,
          has_answer_key: true,
          status: 'published',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'slug' }
      )
      .select('id, title, slug, admin_code, status')
      .single();

    if (paperErr) {
      if (uploadedStoragePaths.length > 0) {
        await supabase.storage.from(storageBucket).remove(uploadedStoragePaths);
      }
      return NextResponse.json({ error: `Paper Upsert Failed: ${paperErr.message}` }, { status: 500 });
    }

    // 7. Track / Create Job in pyq_processing_jobs so it reflects in Admin Extraction Studio
    const { data: jobRecord } = await supabase
      .from('pyq_processing_jobs')
      .insert({
        exam_id: examId,
        year,
        tier,
        exam_date: examDate,
        shift,
        pdf_filename: originalFilename,
        pdf_storage_path: resolvedPdfStoragePath || `pyq_imports/${originalFilename}`,
        storage_bucket: resolvedStorageBucket,
        raw_extracted_text: `Structured import of ${reviewedQuestions.length} questions.`,
        structured_questions: reviewedQuestions,
        validation_report: {
          totalQuestions: reviewedQuestions.length,
          validQuestions: reviewedQuestions.length,
          reviewRequiredCount: 0,
          issues: [],
          passed: true,
        },
        status: 'publishing',
      })
      .select('id')
      .single();

    const currentJobId = jobRecord?.id;

    // 8. Positional Reconciliation Engine (Phase 1 Compliant)
    const { data: existingQuestions, error: fetchErr } = await supabase
      .from('questions')
      .select('id, question_number, admin_code, question_text, explanation')
      .eq('pyq_paper_id', pyqPaper.id);

    if (fetchErr) {
      if (uploadedStoragePaths.length > 0) {
        await supabase.storage.from(storageBucket).remove(uploadedStoragePaths);
      }
      return NextResponse.json(
        { error: `Failed to fetch existing questions: ${fetchErr.message}` },
        { status: 500 }
      );
    }

    const existingMap = new Map<number, any>();
    existingQuestions?.forEach((eq) => {
      if (typeof eq.question_number === 'number') {
        existingMap.set(eq.question_number, eq);
      }
    });

    // Check for replacement flags
    const flaggedReplacements: any[] = [];
    for (const q of reviewedQuestions) {
      const qNum = q.question_number;
      const existing = existingMap.get(qNum);
      if (existing) {
        const sim = computeWordOverlap(existing.question_text || '', q.question_text || '');
        if (sim < 0.60) {
          flaggedReplacements.push({
            question_number: qNum,
            existing_text: existing.question_text,
            incoming_text: q.question_text,
            similarity_score: Math.round(sim * 100),
          });
        }
      }
    }

    if (flaggedReplacements.length > 0 && !confirmReplacements && !allowForcePublish) {
      if (currentJobId) {
        await supabase
          .from('pyq_processing_jobs')
          .update({ status: 'in_review', updated_at: new Date().toISOString() })
          .eq('id', currentJobId);
      }
      return NextResponse.json(
        {
          requiresConfirmation: true,
          error: `Re-publish review required: ${flaggedReplacements.length} question(s) appear to be completely replaced. Confirming will archive the old question(s) with their historical student attempts and assign new A-codes.`,
          flaggedReplacements,
        },
        { status: 409 }
      );
    }

    let updatedCount = 0;
    let insertedCount = 0;
    let replacedCount = 0;
    const incomingNumbers = new Set<number>();

    // Execute Reconciliation Updates and Inserts
    for (const q of reviewedQuestions) {
      const qNum = q.question_number;
      incomingNumbers.add(qNum);
      const existing = existingMap.get(qNum);
      const isFlagged = flaggedReplacements.some((f) => f.question_number === qNum);

      const resolvedTax = resolveQuestionTaxonomyFromNodes(
        {
          tier: q.tier,
          stage: q.stage,
          section: q.section,
          subject: q.subject,
          topic: q.topic,
          subtopic: q.subtopic,
          question_text: q.question_text,
        },
        examTaxonomyNodes,
        tier
      );

      if (existing && (!isFlagged || (!confirmReplacements && !allowForcePublish))) {
        // CASE A: Same Question / Minor Correction -> Preserve UUID & A-Code
        await supabase
          .from('questions')
          .update({
            question_text: q.question_text,
            question_text_hi: q.question_text_hi || null,
            explanation: q.explanation || 'Official verified solution.',
            explanation_hi: q.explanation_hi || null,
            correct_option: q.correct_option || 'A',
            difficulty: q.difficulty || 'medium',
            exam_id: examId,
            section_id: resolvedTax.sectionId,
            exam_topic_id: resolvedTax.examTopicId,
            year,
            shift,
            is_pyq: true,
            origin_type: 'pyq',
            source_page: q.source_page || 1,
            ai_confidence: 1.0,
            question_image: q.question_image || null,
            explanation_image_path: q.explanation_image || null,
            status: 'published',
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id);

        if (q.options) {
          for (const [optKey, optVal] of Object.entries(q.options)) {
            const optValHi = q.options_hi ? q.options_hi[optKey] : null;
            const optImg = q.option_images ? q.option_images[optKey] || null : null;
            await supabase.from('question_options').upsert(
              {
                question_id: existing.id,
                option_key: optKey,
                option_text: optVal,
                option_text_hi: optValHi || null,
                option_image: optImg,
              },
              { onConflict: 'question_id, option_key' }
            );
          }
        }
        updatedCount++;
      } else if (existing && isFlagged && (confirmReplacements || allowForcePublish)) {
        // CASE B: Explicitly Approved Replacement -> Archive old question, generate brand new question with new A-code
        await supabase
          .from('questions')
          .update({
            status: 'archived',
            pyq_paper_id: null,
            source: `Replaced in ${pyqPaper.slug} Q#${qNum} during structured import`,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id);

        const { data: newQ } = await supabase
          .from('questions')
          .insert({
            pyq_paper_id: pyqPaper.id,
            question_number: qNum,
            question_text: q.question_text,
            question_text_hi: q.question_text_hi || null,
            explanation: q.explanation || 'Official verified solution.',
            explanation_hi: q.explanation_hi || null,
            correct_option: q.correct_option || 'A',
            difficulty: q.difficulty || 'medium',
            exam_id: examId,
            section_id: resolvedTax.sectionId,
            exam_topic_id: resolvedTax.examTopicId,
            year,
            shift,
            is_pyq: true,
            origin_type: 'pyq',
            source_page: q.source_page || 1,
            ai_confidence: 1.0,
            question_image: q.question_image || null,
            explanation_image_path: q.explanation_image || null,
            status: 'published',
          })
          .select('id, admin_code')
          .single();

        if (newQ && q.options) {
          const optionRows = Object.entries(q.options).map(([optKey, optVal]) => ({
            question_id: newQ.id,
            option_key: optKey,
            option_text: optVal,
            option_text_hi: q.options_hi ? q.options_hi[optKey] || null : null,
            option_image: q.option_images ? q.option_images[optKey] || null : null,
          }));
          await supabase.from('question_options').insert(optionRows);
        }
        replacedCount++;
      } else {
        // CASE C: Fresh Insert -> Insert new question (DB generates sequence A-code)
        const { data: newQ } = await supabase
          .from('questions')
          .insert({
            pyq_paper_id: pyqPaper.id,
            question_number: qNum,
            question_text: q.question_text,
            question_text_hi: q.question_text_hi || null,
            explanation: q.explanation || 'Official verified solution.',
            explanation_hi: q.explanation_hi || null,
            correct_option: q.correct_option || 'A',
            difficulty: q.difficulty || 'medium',
            exam_id: examId,
            section_id: resolvedTax.sectionId,
            exam_topic_id: resolvedTax.examTopicId,
            year,
            shift,
            is_pyq: true,
            origin_type: 'pyq',
            source_page: q.source_page || 1,
            ai_confidence: 1.0,
            question_image: q.question_image || null,
            explanation_image_path: q.explanation_image || null,
            status: 'published',
          })
          .select('id, admin_code')
          .single();

        if (newQ && q.options) {
          const optionRows = Object.entries(q.options).map(([optKey, optVal]) => ({
            question_id: newQ.id,
            option_key: optKey,
            option_text: optVal,
            option_text_hi: q.options_hi ? q.options_hi[optKey] || null : null,
            option_image: q.option_images ? q.option_images[optKey] || null : null,
          }));
          await supabase.from('question_options').insert(optionRows);
        }
        insertedCount++;
      }
    }

    // 9. Soft-Archive Questions that disappeared from the paper
    let archivedCount = 0;
    for (const [qNum, eq] of existingMap.entries()) {
      if (!incomingNumbers.has(qNum)) {
        await supabase
          .from('questions')
          .update({
            status: 'archived',
            pyq_paper_id: null,
            source: `Detached from paper ${pyqPaper.slug} during structured import`,
            updated_at: new Date().toISOString(),
          })
          .eq('id', eq.id);
        archivedCount++;
      }
    }

    // 10. Finalize Job Status & Revalidate Public Pages
    if (currentJobId) {
      await supabase
        .from('pyq_processing_jobs')
        .update({
          status: 'published',
          pyq_paper_id: pyqPaper.id,
          structured_questions: reviewedQuestions,
          updated_at: new Date().toISOString(),
        })
        .eq('id', currentJobId);
    }

    revalidatePath('/');
    revalidatePath('/pyqs');
    revalidatePath('/pyqs/practice');
    revalidatePath(`/pyqs/${paperSlug}`);
    revalidatePath(`/exams/${examSlug}`);
    revalidatePath(`/exams/${examSlug}/pyq`);

    // Return Admin Success Summary
    return NextResponse.json({
      success: true,
      paperId: pyqPaper.id,
      paperSlug,
      paperTitle,
      jobId: currentJobId,
      totalProcessed: reviewedQuestions.length,
      updatedQuestions: updatedCount,
      insertedQuestions: insertedCount,
      replacedQuestions: replacedCount,
      archivedQuestions: archivedCount,
      uploadedImagesCount: uploadedStoragePaths.length,
      message: `Successfully imported ${reviewedQuestions.length} questions for ${paperTitle}: ${insertedCount} new, ${updatedCount} updated, ${replacedCount} replaced, ${archivedCount} archived.`,
    });
  } catch (err: any) {
    const isMissingKey = err.message?.includes('SUPABASE_SERVICE_ROLE_KEY');
    return NextResponse.json(
      {
        success: false,
        error: isMissingKey
          ? 'Server configuration error: SUPABASE_SERVICE_ROLE_KEY is required for structured PYQ import.'
          : (err.message || 'An unexpected error occurred during structured import.'),
        code: isMissingKey ? 'MISSING_SERVICE_ROLE_KEY' : 'IMPORT_FAILED',
      },
      {
        status: isMissingKey ? 503 : 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
