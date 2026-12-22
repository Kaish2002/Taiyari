import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase, isServiceRoleConfigured } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { parseZipArchive } from '@/lib/pyq/zipUtils';
import { importQuestionChunk } from '@/lib/questions/importQuestionChunk';
import { readUploadedFile } from '@/lib/uploads/readUploadedFile';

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
      const file = await readUploadedFile(formData, 'question-zip');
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
      try {
        const result = await importQuestionChunk(getPyqServerSupabase(), {
          chunk: body.chunk,
          target: body.target,
          targetId: body.target_id,
          targetIsNew: body.target_is_new === true,
          targetConfig: body.target_config,
          duplicateStrategy: body.duplicate_strategy,
          // Anything but an explicit "published" waits as a draft.
          status: body.status === 'published' ? 'published' : 'draft',
        });
        return NextResponse.json({ success: true, ...result });
      } catch (err: any) {
        // Admins need the reason (no exam chosen, set not found...) to fix the upload
        console.error('[QuestionImport] Chunk failed:', err);
        return NextResponse.json({ success: false, error: err?.message || 'Import failed.' }, { status: 400 });
      }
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
