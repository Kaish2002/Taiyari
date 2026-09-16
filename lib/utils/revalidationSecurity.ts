import crypto from 'node:crypto';

/**
 * Security validators and constraints for Next.js cache revalidation routes.
 */

export const ALLOWED_PATH_PREFIXES = [
  '/',
  '/live-forms',
  '/exams',
  '/pyq',
  '/practice',
  '/current-affairs',
  '/study-material',
  '/syllabus',
  '/mock-tests',
  '/admin',
  '/feed',
];

export const ALLOWED_TAGS = new Set([
  'live-government-forms',
  'questions',
  'papers',
  'hero-slides',
  'current-affairs',
  'notifications',
  'taxonomy',
]);

/**
 * Validates whether the supplied target path is safe and belongs to the allowed route prefixes.
 * Rejects path traversal, protocol injections, control characters, query strings, and fragments.
 */
export function isValidRevalidationPath(path: unknown): boolean {
  if (typeof path !== 'string') return false;
  const trimmed = path.trim();

  // Basic length and starting character constraints
  if (trimmed.length === 0 || trimmed.length > 256 || !trimmed.startsWith('/')) {
    return false;
  }

  // Prevent path traversal, double slashes, control chars, query strings, and fragments
  if (
    trimmed.includes('..') ||
    trimmed.includes('//') ||
    trimmed.includes('\\') ||
    trimmed.includes('?') ||
    trimmed.includes('#') ||
    /[\x00-\x1F\x7F]/.test(trimmed)
  ) {
    return false;
  }

  // Root path '/' is explicitly allowed
  if (trimmed === '/') {
    return true;
  }

  // Check prefix matching against registered prefixes
  return ALLOWED_PATH_PREFIXES.some(
    (prefix) => prefix !== '/' && (trimmed === prefix || trimmed.startsWith(`${prefix}/`))
  );
}

/**
 * Validates whether the supplied cache tag is safe and matches registered platform tags.
 */
export function isValidRevalidationTag(tag: unknown): boolean {
  if (typeof tag !== 'string') return false;
  const trimmed = tag.trim();
  if (trimmed.length === 0 || trimmed.length > 64) return false;
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) return false;
  return ALLOWED_TAGS.has(trimmed);
}

/**
 * Safely verifies if a revalidation secret matches the configured secret using constant-time comparison.
 * Rejects empty, whitespace, short, or undefined secrets.
 */
export function isValidRevalidateSecret(configuredSecret?: string | null, providedSecret?: string | null): boolean {
  if (
    typeof configuredSecret !== 'string' ||
    configuredSecret.trim().length < 16 ||
    typeof providedSecret !== 'string' ||
    providedSecret.trim() === ''
  ) {
    return false;
  }

  const configuredBuf = Buffer.from(configuredSecret.trim(), 'utf-8');
  const providedBuf = Buffer.from(providedSecret.trim(), 'utf-8');

  if (configuredBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(configuredBuf, providedBuf);
}
