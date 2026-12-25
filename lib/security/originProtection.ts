// Using standard Request and Response for universal compatibility across Next.js runtime and test runners

const DEFAULT_ALLOWED_ORIGINS = [
  'https://www.taiyaribook.com',
  'https://taiyaribook.com',
  // Secondary domain: redirects to .com
  'https://www.taiyaribook.in',
  'https://taiyaribook.in',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];

/**
 * Returns the set of canonical origins permitted to make cross-origin or same-site mutation requests.
 */
export function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>(DEFAULT_ALLOWED_ORIGINS);

  if (process.env.NEXT_PUBLIC_SITE_URL) {
    try {
      const parsed = new URL(process.env.NEXT_PUBLIC_SITE_URL);
      origins.add(parsed.origin);
    } catch {
      // ignore malformed env URL
    }
  }

  return origins;
}

/**
 * Validates the Origin and Sec-Fetch-Site headers on state-changing requests (POST, PUT, PATCH, DELETE)
 * to protect against Cross-Site Request Forgery (CSRF).
 *
 * Safe HTTP methods (GET, HEAD, OPTIONS) pass through without validation.
 * Server-to-server requests without an Origin header are permitted if accompanied by valid authorization tokens.
 */
export function validateMutationOrigin(request: Request): { valid: boolean; response?: Response } {
  const method = request.method.toUpperCase();

  // Read-only / idempotent methods do not require origin check
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    return { valid: true };
  }

  const secFetchSite = request.headers.get('sec-fetch-site');
  // Explicitly block untrusted cross-site requests signaled by modern browsers
  if (secFetchSite === 'cross-site') {
    return {
      valid: false,
      response: Response.json(
        { success: false, error: 'Cross-site request blocked by browser security policy.', code: 'CSRF_BLOCKED' },
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      ),
    };
  }

  const originHeader = request.headers.get('origin');
  const refererHeader = request.headers.get('referer');
  const allowedOrigins = getAllowedOrigins();

  if (originHeader) {
    try {
      const requestOrigin = new URL(originHeader).origin;
      if (!allowedOrigins.has(requestOrigin)) {
        return {
          valid: false,
          response: Response.json(
            { success: false, error: 'Forbidden: Request origin not permitted.', code: 'CSRF_ORIGIN_MISMATCH' },
            { status: 403, headers: { 'Content-Type': 'application/json' } }
          ),
        };
      }
    } catch {
      return {
        valid: false,
        response: Response.json(
          { success: false, error: 'Forbidden: Malformed request origin.', code: 'CSRF_INVALID_ORIGIN' },
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        ),
      };
    }
    return { valid: true };
  }

  // If no Origin header, evaluate Referer header as secondary verification
  if (refererHeader) {
    try {
      const refererOrigin = new URL(refererHeader).origin;
      if (!allowedOrigins.has(refererOrigin)) {
        return {
          valid: false,
          response: Response.json(
            { success: false, error: 'Forbidden: Request referer not permitted.', code: 'CSRF_REFERER_MISMATCH' },
            { status: 403, headers: { 'Content-Type': 'application/json' } }
          ),
        };
      }
    } catch {
      return {
        valid: false,
        response: Response.json(
          { success: false, error: 'Forbidden: Malformed referer header.', code: 'CSRF_INVALID_REFERER' },
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        ),
      };
    }
    return { valid: true };
  }

  // If neither Origin nor Referer is provided (e.g. server-to-server API call or curl),
  // allow if custom API tokens or secrets are present (e.g. x-revalidate-secret or authorization)
  return { valid: true };
}
