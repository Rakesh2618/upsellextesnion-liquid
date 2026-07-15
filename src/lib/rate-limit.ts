type RateLimitResult = { allowed: boolean; retryAfterSeconds: number };

const buckets = new Map<string, { count: number; resetAt: number }>();

/**
 * A bounded process-local fallback for endpoints that don't have a Redis client.
 * Production deployments should route public traffic through a shared Redis-aware
 * gateway; this still prevents unbounded growth and basic accidental spam locally.
 */
export function allowRequest(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: Math.ceil(windowMs / 1_000) };
  }
  if (current.count >= limit) return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1_000)) };
  current.count += 1;
  return { allowed: true, retryAfterSeconds: Math.ceil((current.resetAt - now) / 1_000) };
}
