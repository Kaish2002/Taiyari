/** Vercel refuses a request over 4.5 MB, so anything near that goes to storage first. */
export const DIRECT_UPLOAD_OVER_BYTES = 4 * 1024 * 1024;

const MB = 1024 * 1024;

/** The admin screens that may send a large file, what each needs, and how large it may be. */
export const UPLOAD_PURPOSES = {
  'live-form-document': { permission: 'manage_recruitments', maxBytes: 35 * MB },
  'question-zip': { permission: 'manage_questions', maxBytes: 25 * MB },
  // Free storage takes files up to 50 MB
  'structured-import': { permission: 'manage_content', maxBytes: 50 * MB },
  ocr: { permission: undefined, maxBytes: 20 * MB },
} as const;

export type UploadPurpose = keyof typeof UPLOAD_PURPOSES;

export const isUploadPurpose = (v: unknown): v is UploadPurpose =>
  typeof v === 'string' && Object.prototype.hasOwnProperty.call(UPLOAD_PURPOSES, v);

/** Where a large file waits until its route has read it. The name the admin chose is not used. */
export const newIncomingPath = (purpose: UploadPurpose, unique: string) => `admin-incoming/${purpose}/${unique}`;

/** A route may only read, and then delete, a file that was uploaded for it. */
export const isIncomingPath = (path: unknown, purpose: UploadPurpose): path is string =>
  typeof path === 'string' && new RegExp(`^admin-incoming/${purpose}/[a-z0-9-]+$`).test(path);
