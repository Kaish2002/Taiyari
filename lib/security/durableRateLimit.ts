import type { SupabaseClient } from '@supabase/supabase-js';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { checkRateLimit, recordFailedAttempt, resetRateLimit } from '@/lib/security/rateLimit';

/**
 * Database-backed rate limiter (public.security_rate_limits).
 *
 * The in-memory limiter in ./rateLimit resets on every cold start and is not
 * shared between serverless instances, so on Vercel an attacker could simply
 * keep hitting fresh instances. These helpers store the counter in Postgres
 * (service role only) and fall back to the in-memory limiter if the table or
 * RPCs are not available yet, so a missing migration never locks anyone out.
 */

export interface RateLimitStatus {
  allowed: boolean;
  remaining: number;
  resetTime: number;
}

function getClient(client?: SupabaseClient): SupabaseClient | null {
  if (client) return client;
  try {
    return getPyqServerSupabase();
  } catch {
    return null;
  }
}

export async function checkRateLimitDurable(
  key: string,
  maxAttempts = 5,
  windowMs = 15 * 60 * 1000,
  client?: SupabaseClient
): Promise<RateLimitStatus> {
  const memory = checkRateLimit(key, maxAttempts, windowMs);
  const supabase = getClient(client);
  if (!supabase) return memory;

  try {
    const { data, error } = await supabase
      .from('security_rate_limits')
      .select('attempts, reset_at')
      .eq('key', key)
      .maybeSingle();
    if (error) throw error;

    const now = Date.now();
    const resetAt = data?.reset_at ? new Date(data.reset_at).getTime() : 0;
    if (!data || now > resetAt) {
      return memory.allowed ? { allowed: true, remaining: maxAttempts, resetTime: now + windowMs } : memory;
    }
    const attempts = Number(data.attempts) || 0;
    if (attempts >= maxAttempts || !memory.allowed) {
      return { allowed: false, remaining: 0, resetTime: Math.max(resetAt, memory.resetTime) };
    }
    return { allowed: true, remaining: maxAttempts - attempts, resetTime: resetAt };
  } catch (err) {
    console.warn('[durableRateLimit] Falling back to in-memory limiter:', (err as any)?.message || err);
    return memory;
  }
}

export async function recordFailedAttemptDurable(
  key: string,
  windowMs = 15 * 60 * 1000,
  client?: SupabaseClient
): Promise<void> {
  recordFailedAttempt(key, windowMs);
  const supabase = getClient(client);
  if (!supabase) return;
  try {
    const { error } = await supabase.rpc('security_rate_limit_hit', {
      p_key: key,
      p_window_seconds: Math.max(1, Math.round(windowMs / 1000)),
    });
    if (error) throw error;
  } catch (err) {
    console.warn('[durableRateLimit] Could not persist failed attempt:', (err as any)?.message || err);
  }
}

export async function resetRateLimitDurable(key: string, client?: SupabaseClient): Promise<void> {
  resetRateLimit(key);
  const supabase = getClient(client);
  if (!supabase) return;
  try {
    const { error } = await supabase.from('security_rate_limits').delete().eq('key', key);
    if (error) throw error;
  } catch (err) {
    console.warn('[durableRateLimit] Could not reset limiter:', (err as any)?.message || err);
  }
}
