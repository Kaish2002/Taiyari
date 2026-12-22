import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { isIncomingPath, type UploadPurpose } from './incoming';

/**
 * The file of an upload form: sent with the form, or, when too large for that, waiting in storage.
 * Call only after checking the admin. A file read from storage is removed there.
 */
export async function readUploadedFile(form: FormData, purpose: UploadPurpose): Promise<File | null> {
  const sent = form.get('file') as File | null;
  if (sent) return sent;

  const path = form.get('uploaded_path');
  if (!isIncomingPath(path, purpose)) return null;

  const storage = getPyqServerSupabase().storage.from('documents');
  const { data, error } = await storage.download(path);
  if (error || !data) return null;
  const { error: removeErr } = await storage.remove([path]);
  if (removeErr) console.warn('[uploads] temporary file not removed:', removeErr.message);

  return new File([data], String(form.get('uploaded_name') || 'upload'), {
    type: String(form.get('uploaded_type') || data.type),
  });
}
