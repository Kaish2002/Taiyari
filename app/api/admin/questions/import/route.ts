import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase, isServiceRoleConfigured } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { parseZipArchive } from '@/lib/pyq/zipUtils';
import { importQuestionChunk } from '@/lib/questions/importQuestionChunk';
import { findPicture, swapCsvPictures, swapPictures, toCsv } from '@/lib/questions/zipPictures';
import { matchesRasterMagicBytes, rasterTypeOf } from '@/lib/uploads/rasterImages';
import { readUploadedFile } from '@/lib/uploads/readUploadedFile';
import { parseCSV } from '@/lib/utils/csvHelper';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Students load question pictures straight from storage, so they belong in the public bucket. */
const PICTURE_BUCKET = 'public-assets';
const PARALLEL_UPLOADS = 8;

/** Stores the pictures a question file names and returns their addresses. */
async function storePictures(zip: Map<string, Buffer>, names: string[], folder: string): Promise<Map<string, string>> {
  const paths = Array.from(zip.keys()).filter((path) => rasterTypeOf(path));
  const found = new Map(names.map((name) => [name, findPicture(paths, name)]));

  // Checked before anything is stored: a question without its picture cannot be answered
  const missing = names.filter((name) => !found.get(name));
  if (missing.length > 0) {
    throw new PictureError(`These pictures are named in the questions but are not in the ZIP: ${shorten(missing)}.`);
  }
  const used = Array.from(new Set(Array.from(found.values()) as string[]));
  const broken = used.filter((path) => !matchesRasterMagicBytes(zip.get(path)!, rasterTypeOf(path)!.mimeType));
  if (broken.length > 0) throw new PictureError(`These pictures are damaged or not really pictures: ${shorten(broken)}.`);

  const storage = getPyqServerSupabase().storage.from(PICTURE_BUCKET);
  const batch = Date.now();
  const addresses = new Map<string, string>();
  for (let i = 0; i < used.length; i += PARALLEL_UPLOADS) {
    await Promise.all(
      used.slice(i, i + PARALLEL_UPLOADS).map(async (path, j) => {
        const { extension, mimeType } = rasterTypeOf(path)!;
        const base = path.split('/').pop()!.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
        const target = `question_images/${folder}/${batch}_${i + j}_${base}.${extension}`;
        const { error } = await storage.upload(target, zip.get(path)!, { contentType: mimeType });
        if (error) throw new PictureError(`The picture ${path} could not be saved: ${error.message}`);
        addresses.set(path, storage.getPublicUrl(target).data.publicUrl);
      })
    );
  }
  return new Map(names.map((name) => [name, addresses.get(found.get(name)!)!]));
}

/** A problem with the pictures that the admin can put right. */
class PictureError extends Error {}

const shorten = (names: string[]) =>
  names.slice(0, 10).join(', ') + (names.length > 10 ? ` and ${names.length - 10} more` : '');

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
      const examSlug = String(formData.get('exam_slug') || '').replace(/[^a-z0-9-]/gi, '').toLowerCase() || 'general';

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

        try {
          const names = new Set<string>();
          const collect = (name: string) => {
            names.add(name);
            return name;
          };
          if (questionsJsonBuf) {
            const file = JSON.parse(questionsJsonBuf.toString('utf-8').replace(/^\ufeff/, ''));
            swapPictures(file, collect);
            const stored = await storePictures(zipMap, Array.from(names), examSlug);
            return NextResponse.json({
              success: true,
              fileType: 'json',
              rawText: JSON.stringify(swapPictures(file, (name) => stored.get(name)!), null, 2),
              uploadedImagesCount: stored.size,
            });
          }
          const table = parseCSV(questionsCsvBuf!.toString('utf-8').replace(/^\ufeff/, ''));
          swapCsvPictures(table, collect);
          const stored = await storePictures(zipMap, Array.from(names), examSlug);
          return NextResponse.json({
            success: true,
            fileType: 'csv',
            rawText: toCsv(swapCsvPictures(table, (name) => stored.get(name)!)),
            uploadedImagesCount: stored.size,
          });
        } catch (err) {
          if (err instanceof PictureError) return NextResponse.json({ error: err.message }, { status: 400 });
          if (err instanceof SyntaxError) {
            return NextResponse.json({ error: `questions.json is not valid JSON: ${err.message}` }, { status: 400 });
          }
          throw err;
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
