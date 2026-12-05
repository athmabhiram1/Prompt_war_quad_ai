/**
 * In-memory per-IP sliding-window rate limiter.
 *
 * Single-instance only (each serverless instance keeps its own counters),
 * which is fine for the demo. The caller passes the per-minute limit so the
 * env var stays the handler's concern.
 */

const WINDOW_MS = 60_000;
const MAX_TRACKED_IPS = 2000;

const hits = new Map<string, number[]>();

function sweep(): void {
  const cutoff = Date.now() - WINDOW_MS;
  for (const [ip, times] of hits) {
    if (times.length === 0 || times[times.length - 1]! <= cutoff) hits.delete(ip);
  }
}

/**
 * Record a hit for `ip`. Returns true when the caller is over
 * `limitPerMin` requests in the trailing 60 seconds.
 */
export function rateLimited(ip: string, limitPerMin: number): boolean {
  if (hits.size > MAX_TRACKED_IPS) sweep();
  const now = Date.now();
  const cutoff = now - WINDOW_MS;
  const recent = (hits.get(ip) ?? []).filter((t) => t > cutoff);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > limitPerMin;
}

/** Test hook: drop all counters. */
export function resetRateLimits(): void {
  hits.clear();
}
