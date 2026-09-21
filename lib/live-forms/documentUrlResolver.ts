import { getPyqServerSupabase, isServiceRoleConfigured } from '../supabase/pyqServerClient.ts';
import type { LiveFormDocument } from '../types.ts';
import { isSafeUrl } from './liveFormSchema.ts';

export type ResolvedDocumentFormat = 'pdf' | 'image' | 'external' | 'other';

export interface ResolvedOfficialDocument {
  id?: string;
  title: string;
  description?: string | null;
  type: string;
  previewUrl: string;
  downloadUrl: string;
  format: ResolvedDocumentFormat;
  fileSize?: string | null;
  updatedDate?: string | null;
  isVerified: boolean;
  storageBucket?: string | null;
  storagePath?: string | null;
  mimeType?: string | null;
  expiresInSeconds?: number;
}

export const ALLOWED_STORAGE_BUCKETS = ['documents', 'notification', 'public-assets', 'CA'] as const;

/**
 * Validates a storage path to prevent path traversal, control characters, or malicious sequences.
 */
export function isValidStoragePath(path?: string | null): boolean {
  if (!path || typeof path !== 'string') return false;
  const trimmed = path.trim();
  if (!trimmed) return false;
  // Reject path traversal and absolute unix paths
  if (trimmed.includes('..') || trimmed.startsWith('/') || trimmed.startsWith('\\')) {
    return false;
  }
  // Reject illegal characters
  if (/[\x00-\x1f\x7f<>"|?*]/.test(trimmed)) {
    return false;
  }
  return true;
}

/**
 * Detects the document visual presentation format: PDF, image, or external webpage.
 */
export function detectDocumentFormat(pathOrUrl?: string | null, mimeType?: string | null): ResolvedDocumentFormat {
  if (mimeType) {
    const mime = mimeType.toLowerCase();
    if (mime === 'application/pdf') return 'pdf';
    if (mime.startsWith('image/')) return 'image';
  }

  if (!pathOrUrl) return 'other';

  // Extract path without query parameters or hash
  const cleanPath = pathOrUrl.split('?')[0].split('#')[0].toLowerCase();

  if (cleanPath.endsWith('.pdf')) {
    return 'pdf';
  }
  if (
    cleanPath.endsWith('.webp') ||
    cleanPath.endsWith('.png') ||
    cleanPath.endsWith('.jpg') ||
    cleanPath.endsWith('.jpeg') ||
    cleanPath.endsWith('.gif') ||
    cleanPath.endsWith('.svg')
  ) {
    return 'image';
  }

  // Check if it is a general external HTTP/HTTPS website
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    // If it points to Supabase storage without clear extension, default to pdf for documents
    if (pathOrUrl.includes('/storage/v1/object/')) {
      return 'pdf';
    }
    return 'external';
  }

  return 'other';
}

/**
 * Extracts storage bucket and storage path from a Supabase storage URL (signed, public, or authenticated).
 * Handles malformed/corrupted trailing query strings (e.g. accidental `://rrb...` suffixes).
 */
export function extractStorageReference(url?: string | null): { bucket: string; path: string } | null {
  if (!url || typeof url !== 'string') return null;

  // Clean trailing accidental protocol concatenations (e.g., token=...://domain.com)
  const accidentalMatch = url.match(/^(https?:\/\/[^?]+(?:\?[^:]+)?):\/+(?:[a-zA-Z0-9.-]+.*)$/);
  const cleanUrl = accidentalMatch ? accidentalMatch[1] : url.trim();

  // Pattern: /storage/v1/object/(sign|public|authenticated)/<bucket>/<path>
  const match = cleanUrl.match(/\/storage\/v1\/object\/(?:sign|public|authenticated)\/([^\/]+)\/([^?#]+)/);
  if (!match) return null;

  const bucket = match[1];
  const rawPath = match[2];

  try {
    const path = decodeURIComponent(rawPath);
    if (isValidStoragePath(path)) {
      return { bucket, path };
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Single authoritative server-side document URL resolver.
 *
 * Rules:
 * 1. Stable Supabase storage reference (storage_bucket + storage_path) -> generate fresh signed URL.
 * 2. Existing Supabase signed/public URL -> parse bucket + path, sanitize, generate fresh signed URL.
 * 3. External official URL -> preserve without fetching/proxying (prevents SSRF).
 * 4. Invalid URLs -> return safe fallback error state.
 */
export async function resolveOfficialDocumentUrl(
  document: LiveFormDocument,
  options: { expiresInSeconds?: number } = {}
): Promise<ResolvedOfficialDocument> {
  const expiresInSeconds = options.expiresInSeconds || 3600;

  let bucket: string | null = document.storage_bucket || null;
  let path: string | null = document.storage_path || null;

  // 1. If not directly defined, attempt to extract bucket and path from the URL
  if (!path && document.url) {
    const extracted = extractStorageReference(document.url);
    if (extracted) {
      bucket = bucket || extracted.bucket;
      path = extracted.path;
    }
  }

  // 2. Case A: Document resides in Supabase Storage
  if (path && isValidStoragePath(path)) {
    const safeBucket = (bucket || 'documents').trim();
    const isAllowedBucket = ALLOWED_STORAGE_BUCKETS.includes(safeBucket as any);

    if (isAllowedBucket) {
      const format = detectDocumentFormat(path, document.mime_type);
      const isPublicBucket = safeBucket === 'public-assets';

      let previewUrl = '';
      let downloadUrl = '';

      if (isPublicBucket) {
        const supabase = isServiceRoleConfigured() ? getPyqServerSupabase() : null;
        if (supabase) {
          const { data } = supabase.storage.from(safeBucket).getPublicUrl(path);
          previewUrl = data.publicUrl;
          downloadUrl = data.publicUrl;
        } else {
          const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://fgeynvegdligvuqwprks.supabase.co';
          previewUrl = `${supabaseUrl}/storage/v1/object/public/${safeBucket}/${path}`;
          downloadUrl = previewUrl;
        }
      } else if (isServiceRoleConfigured()) {
        // Private storage: Generate fresh signed URLs using privileged server client
        const supabase = getPyqServerSupabase();

        // Signed URL for inline preview
        const { data: previewData, error: previewErr } = await supabase.storage
          .from(safeBucket)
          .createSignedUrl(path, expiresInSeconds);

        if (previewErr || !previewData?.signedUrl) {
          console.error(`[DocumentResolver] Failed to create signed preview URL for ${safeBucket}/${path}:`, previewErr);
          previewUrl = document.url;
        } else {
          previewUrl = previewData.signedUrl;
        }

        // Signed URL for download with explicit Content-Disposition: attachment
        const cleanFilename = path.split('/').pop() || 'document.pdf';
        const { data: downloadData, error: downloadErr } = await supabase.storage
          .from(safeBucket)
          .createSignedUrl(path, expiresInSeconds, { download: cleanFilename });

        if (downloadErr || !downloadData?.signedUrl) {
          downloadUrl = previewUrl;
        } else {
          downloadUrl = downloadData.signedUrl;
        }
      } else {
        // Test / offline fallback when service-role key is not configured
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://fgeynvegdligvuqwprks.supabase.co';
        previewUrl = document.url || `${supabaseUrl}/storage/v1/object/sign/${safeBucket}/${path}`;
        downloadUrl = document.download_url || previewUrl;
      }

      // If document record specified an external official download link (e.g. official commission portal),
      // preserve that external download link if safe
      if (document.download_url && !document.download_url.includes('/storage/v1/object/')) {
        if (isSafeUrl(document.download_url)) {
          downloadUrl = document.download_url;
        }
      }

      return {
        id: document.id,
        title: document.title,
        description: document.description,
        type: document.type,
        previewUrl: previewUrl || document.url,
        downloadUrl: downloadUrl || previewUrl || document.url,
        format,
        fileSize: document.file_size,
        updatedDate: document.updated_date,
        isVerified: document.is_verified ?? true,
        storageBucket: safeBucket,
        storagePath: path,
        mimeType: document.mime_type,
        expiresInSeconds,
      };
    }
  }

  // 3. Case B: External Official Document or Web Portal Link
  const safeUrl = isSafeUrl(document.url) ? document.url.trim() : '#';
  const safeDownload = isSafeUrl(document.download_url) ? document.download_url!.trim() : safeUrl;
  const format = detectDocumentFormat(safeUrl, document.mime_type);

  return {
    id: document.id,
    title: document.title,
    description: document.description,
    type: document.type,
    previewUrl: safeUrl,
    downloadUrl: safeDownload,
    format,
    fileSize: document.file_size,
    updatedDate: document.updated_date,
    isVerified: document.is_verified ?? true,
    storageBucket: null,
    storagePath: null,
    mimeType: document.mime_type,
  };
}

/**
 * Resolves an array of official documents in parallel server-side.
 */
export async function resolveLiveFormDocuments(
  documents?: LiveFormDocument[] | null,
  options: { expiresInSeconds?: number } = {}
): Promise<ResolvedOfficialDocument[]> {
  if (!Array.isArray(documents) || documents.length === 0) {
    return [];
  }

  return Promise.all(
    documents.map((doc) => resolveOfficialDocumentUrl(doc, options))
  );
}
