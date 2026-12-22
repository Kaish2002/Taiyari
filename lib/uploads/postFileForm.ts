import { supabase } from '@/lib/supabase/client';
import { DIRECT_UPLOAD_OVER_BYTES, type UploadPurpose } from './incoming';

/** Posts an upload form. If it is too large for the site itself, its `file` goes straight to storage. */
export async function postFileForm(url: string, form: FormData, purpose: UploadPurpose): Promise<Response> {
  const file = form.get('file') as File | null;
  let total = 0;
  form.forEach((value) => {
    total += typeof value === 'string' ? new Blob([value]).size : value.size;
  });

  if (file && total > DIRECT_UPLOAD_OVER_BYTES) {
    const res = await fetch('/api/admin/uploads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ purpose, size: file.size }),
    });
    const data = await res.json().catch(() => null);
    if (!data?.success) throw new Error(data?.error || 'The upload could not be started. Please try again.');

    const type = file.type || 'application/octet-stream';
    const { error } = await supabase.storage.from('documents').uploadToSignedUrl(data.path, data.token, file, { contentType: type });
    if (error) throw new Error(`"${file.name}" could not be uploaded: ${error.message}`);

    form.delete('file');
    form.set('uploaded_path', data.path);
    form.set('uploaded_name', file.name);
    form.set('uploaded_type', file.type);
  }

  return fetch(url, { method: 'POST', body: form });
}
