// Using standard Response for universal compatibility across Next.js runtime and test runners

export interface SafeErrorOptions {
  status?: number;
  code?: string;
  userMessage?: string;
  context?: string;
}

/**
 * Creates a sanitized JSON error response that prevents leaking sensitive server-side
 * details, database tables, column names, SQL errors, or stack traces to clients.
 *
 * Full error context is preserved in server logs only.
 */
export function createSafeErrorResponse(
  err: unknown,
  options?: SafeErrorOptions
): Response {
  const status = options?.status || 500;
  const code = options?.code || (status === 400 ? 'BAD_REQUEST' : status === 403 ? 'FORBIDDEN' : status === 401 ? 'UNAUTHORIZED' : 'INTERNAL_ERROR');
  const userMessage = options?.userMessage || 'An unexpected error occurred while processing your request.';
  const context = options?.context ? `[${options.context}]` : '[API_ERROR]';

  // Log full error details strictly on the server
  if (err instanceof Error) {
    console.error(`${context} Exception:`, {
      name: err.name,
      message: err.message,
      stack: err.stack,
    });
  } else {
    console.error(`${context} Unknown exception:`, err);
  }

  // Sanitize message: never return raw database error messages or internal strings
  return Response.json(
    {
      success: false,
      error: userMessage,
      code,
    },
    { status, headers: { 'Content-Type': 'application/json' } }
  );
}
