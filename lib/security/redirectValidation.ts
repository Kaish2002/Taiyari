/**
 * Centralized, authoritative redirect URL validation to prevent Open Redirect vulnerabilities.
 *
 * Requirements:
 * - Must be an internal path starting with a single '/'
 * - Must NOT start with '//' (protocol-relative URLs)
 * - Must NOT contain backslashes '\' (which browsers normalize to '/' in protocol-relative contexts)
 * - Must NOT contain control characters or newlines (HTTP response splitting prevention)
 * - Must NOT use disallowed protocols (javascript:, data:, vbscript:, file:)
 * - Must preserve same-origin destination when resolved against an application base URL
 */

export function isSafeInternalRedirect(raw?: string | null): boolean {
  if (!raw || typeof raw !== 'string') {
    return false;
  }

  const trimmed = raw.trim();

  // Must begin with a single slash and not a protocol-relative '//'
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return false;
  }

  // Reject backslashes (e.g. '/\evil.com' which browsers normalize to '//evil.com')
  if (trimmed.includes('\\')) {
    return false;
  }

  // Reject ASCII control characters and DEL
  if (/[\x00-\x1f\x7f]/.test(trimmed)) {
    return false;
  }

  // Check URL-decoded representation to reject double or hidden encodings (%5c = '\', %2f = '/')
  try {
    const decoded = decodeURIComponent(trimmed);
    if (decoded.startsWith('//') || decoded.includes('\\') || /[\x00-\x1f\x7f]/.test(decoded)) {
      return false;
    }
  } catch {
    // Malformed percent-encoding is rejected
    return false;
  }

  // Parse against dummy origin to ensure pathname resolution doesn't escape origin
  try {
    const dummyOrigin = 'https://taiyaribook.internal';
    const parsed = new URL(trimmed, dummyOrigin);

    if (parsed.origin !== dummyOrigin) {
      return false;
    }

    if (parsed.protocol !== 'https:') {
      return false;
    }

    // Disallow dangerous URI schemes inside path
    const lowerHref = parsed.href.toLowerCase();
    if (
      lowerHref.includes('javascript:') ||
      lowerHref.includes('data:') ||
      lowerHref.includes('vbscript:')
    ) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Returns the sanitized internal redirect target, or a fallback URL if the target is unsafe.
 */
export function getSafeRedirect(raw?: string | null, fallback = '/dashboard'): string {
  if (isSafeInternalRedirect(raw)) {
    return (raw as string).trim();
  }
  return fallback;
}
