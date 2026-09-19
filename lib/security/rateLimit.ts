interface RateLimitEntry {
  attempts: number;
  resetTime: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

// Periodic cleanup of expired entries every 10 minutes
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of rateLimitStore.entries()) {
      if (now > entry.resetTime) {
        rateLimitStore.delete(key);
      }
    }
  }, 10 * 60 * 1000).unref?.();
}

/**
 * Checks if an action key is within the rate limit.
 */
export function checkRateLimit(
  key: string,
  maxAttempts: number = 5,
  windowMs: number = 15 * 60 * 1000
): { allowed: boolean; remaining: number; resetTime: number } {
  const now = Date.now();
  const entry = rateLimitStore.get(key);

  if (!entry || now > entry.resetTime) {
    return {
      allowed: true,
      remaining: maxAttempts,
      resetTime: now + windowMs,
    };
  }

  if (entry.attempts >= maxAttempts) {
    return {
      allowed: false,
      remaining: 0,
      resetTime: entry.resetTime,
    };
  }

  return {
    allowed: true,
    remaining: maxAttempts - entry.attempts,
    resetTime: entry.resetTime,
  };
}

/**
 * Records a failed attempt for the specified key.
 */
export function recordFailedAttempt(key: string, windowMs: number = 15 * 60 * 1000): void {
  const now = Date.now();
  const entry = rateLimitStore.get(key);

  if (!entry || now > entry.resetTime) {
    rateLimitStore.set(key, {
      attempts: 1,
      resetTime: now + windowMs,
    });
  } else {
    entry.attempts += 1;
  }
}

/**
 * Resets the rate limit for the key upon a successful verification.
 */
export function resetRateLimit(key: string): void {
  rateLimitStore.delete(key);
}
