import { getPyqServerSupabase } from '../../supabase/pyqServerClient';
import { PdfExamMeta } from '../types';

export const PDF_STORAGE_BUCKET = 'documents';

export interface StorageUploadResult {
  storagePath: string;
  storageBucket: string;
  fullPath: string;
  fileSize: number;
}

export interface AttachmentResult {
  attachedToTable: 'pyq_papers' | 'pyq_processing_jobs';
  recordId: string;
  storagePath: string;
  storageBucket: string;
  fileSize: number;
  updatedAt: string;
}

/**
 * Derives a clean, structured logical storage path for an examination solved paper PDF:
 * exam-pdfs/<exam-slug>/<year>/<tier>/<paper-id>/<filename>
 */
export function buildPdfStoragePath(
  meta: PdfExamMeta,
  paperId: string,
  filename: string
): string {
  const sanitize = (val: string = '') =>
    val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const examSlug = sanitize(meta.shortCode || meta.examName || 'exam');
  const yearStr = meta.year ? String(meta.year) : 'general';
  const tierSlug = sanitize(meta.tier || 'tier-1');
  const cleanPaperId = sanitize(paperId);

  // Strictly sanitize filename to prevent path traversal (strip any slashes, ../, etc.)
  const cleanFilename = filename
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '')
    .replace(/\.{2,}/g, '');

  return `exam-pdfs/${examSlug}/${yearStr}/${tierSlug}/${cleanPaperId}/${cleanFilename || 'solved-paper.pdf'}`;
}

/**
 * Uploads a compiled PDF buffer to the private Supabase Storage bucket.
 * Atomic verification: ensures buffer is valid and storage returns success before returning.
 */
export async function uploadPdfToStorage(
  pdfBuffer: Buffer,
  storagePath: string,
  bucket = PDF_STORAGE_BUCKET
): Promise<StorageUploadResult> {
  if (!pdfBuffer || pdfBuffer.length === 0) {
    throw new Error('Cannot upload empty PDF buffer to storage.');
  }

  const supabase = getPyqServerSupabase();

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(storagePath, pdfBuffer, {
      contentType: 'application/pdf',
      cacheControl: '3600',
      upsert: true,
    });

  if (error) {
    throw new Error(`Supabase Storage upload failed for path "${storagePath}": ${error.message}`);
  }

  return {
    storagePath,
    storageBucket: bucket,
    fullPath: data?.fullPath || `${bucket}/${storagePath}`,
    fileSize: pdfBuffer.length,
  };
}

/**
 * Generates a secure, temporary signed URL for public or admin download of a private PDF.
 */
export async function generateSignedPdfUrl(
  storagePath: string,
  expiresInSeconds = 3600,
  bucket = PDF_STORAGE_BUCKET
): Promise<string> {
  const supabase = getPyqServerSupabase();

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(`Failed to generate signed download URL for "${storagePath}": ${error?.message || 'Unknown error'}`);
  }

  return data.signedUrl;
}

/**
 * Attaches the generated PDF storage path to the database record.
 * Prioritizes published 'pyq_papers', falling back to 'pyq_processing_jobs'.
 *
 * Safe Regeneration Pattern:
 * Only updates DB after storage upload succeeded.
 * Cleans up old file only after DB reference has been safely updated.
 * Automatically cleans up the newly uploaded file if DB update fails to avoid orphan files.
 */
export async function attachPdfToPaperRecord(
  paperId: string,
  storagePath: string,
  fileSize: number,
  bucket = PDF_STORAGE_BUCKET
): Promise<AttachmentResult> {
  const supabase = getPyqServerSupabase();
  const nowIso = new Date().toISOString();

  // 1. Check if record exists in pyq_papers
  const { data: publishedPaper, error: paperErr } = await supabase
    .from('pyq_papers')
    .select('id, pdf_storage_path')
    .eq('id', paperId)
    .maybeSingle();

  if (publishedPaper) {
    const oldPath = publishedPaper.pdf_storage_path;

    const { error: updateErr } = await supabase
      .from('pyq_papers')
      .update({
        pdf_storage_path: storagePath,
        storage_bucket: bucket,
        file_size_bytes: fileSize,
        updated_at: nowIso,
      })
      .eq('id', paperId);

    if (updateErr) {
      // Rollback newly uploaded PDF to prevent orphaned files
      try {
        await supabase.storage.from(bucket).remove([storagePath]);
      } catch (rollbackErr) {
        console.warn(`[SafeRegeneration] Could not rollback orphaned PDF "${storagePath}":`, rollbackErr);
      }
      throw new Error(`Database update failed for pyq_papers ID "${paperId}": ${updateErr.message}`);
    }

    // Safely remove previous PDF if path changed and it lives in exam-pdfs/
    if (oldPath && oldPath !== storagePath && oldPath.startsWith('exam-pdfs/')) {
      try {
        await supabase.storage.from(bucket).remove([oldPath]);
      } catch (cleanupErr) {
        console.warn(`[SafeRegeneration] Could not delete old PDF "${oldPath}":`, cleanupErr);
      }
    }

    return {
      attachedToTable: 'pyq_papers',
      recordId: paperId,
      storagePath,
      storageBucket: bucket,
      fileSize,
      updatedAt: nowIso,
    };
  }

  // 2. If not found in pyq_papers, check in pyq_processing_jobs
  const { data: job, error: jobErr } = await supabase
    .from('pyq_processing_jobs')
    .select('id, pdf_storage_path, exam_id, year, tier, shift')
    .eq('id', paperId)
    .maybeSingle();

  if (job) {
    const oldPath = job.pdf_storage_path;

    const { error: updateJobErr } = await supabase
      .from('pyq_processing_jobs')
      .update({
        pdf_storage_path: storagePath,
        storage_bucket: bucket,
        updated_at: nowIso,
      })
      .eq('id', paperId);

    if (updateJobErr) {
      // Rollback newly uploaded PDF to prevent orphaned files
      try {
        await supabase.storage.from(bucket).remove([storagePath]);
      } catch (rollbackErr) {
        console.warn(`[SafeRegeneration] Could not rollback orphaned PDF "${storagePath}":`, rollbackErr);
      }
      throw new Error(`Database update failed for pyq_processing_jobs ID "${paperId}": ${updateJobErr.message}`);
    }

    // If there is an associated pyq_papers record, also update its pdf_storage_path
    try {
      const { data: linkedPaper } = await supabase
        .from('pyq_papers')
        .select('id')
        .or(`id.eq.${paperId},pdf_storage_path.eq.${oldPath || ''}`)
        .maybeSingle();

      if (linkedPaper) {
        await supabase
          .from('pyq_papers')
          .update({
            pdf_storage_path: storagePath,
            storage_bucket: bucket,
            file_size_bytes: fileSize,
            updated_at: nowIso,
          })
          .eq('id', linkedPaper.id);
      }
    } catch (linkErr) {
      console.warn(`[SafeRegeneration] Non-blocking: Could not link PDF to paper:`, linkErr);
    }

    // Safely remove previous PDF if path changed and it lives in exam-pdfs/
    if (oldPath && oldPath !== storagePath && oldPath.startsWith('exam-pdfs/')) {
      try {
        await supabase.storage.from(bucket).remove([oldPath]);
      } catch (cleanupErr) {
        console.warn(`[SafeRegeneration] Could not delete old job PDF "${oldPath}":`, cleanupErr);
      }
    }

    return {
      attachedToTable: 'pyq_processing_jobs',
      recordId: paperId,
      storagePath,
      storageBucket: bucket,
      fileSize,
      updatedAt: nowIso,
    };
  }

  throw new Error(`Target record not found in pyq_papers or pyq_processing_jobs for ID: "${paperId}"`);
}
