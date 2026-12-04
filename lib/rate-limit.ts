// ─────────────────────────────────────────────────────────────────────────────
// Fixed-window rate limiter.
//
// Uses Upstash Redis (REST API) when configured, so the limit is shared across
// all serverless instances and survives cold starts. Set either:
//   UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN   (Upstash console)
//   KV_REST_API_URL        + KV_REST_API_TOKEN          (Vercel marketplace)
//
// Without those variables (e.g. local dev) it falls back to an in-memory map,
// which only limits within a single running instance.
// ─────────────────────────────────────────────────────────────────────────────

const memoryStore = new Map<string, { count: number; resetTime: number }>();

function memoryLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const current = memoryStore.get(key);

  if (!current || now > current.resetTime) {
    memoryStore.set(key, { count: 1, resetTime: now + windowMs });
    return true;
  }
  if (current.count >= max) return false;

  current.count++;
  return true;
}

function redisConfig() {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

/** Returns true if the request is allowed, false if the limit is exceeded. */
export async function rateLimit(
  key: string,
  { max, windowSeconds }: { max: number; windowSeconds: number },
): Promise<boolean> {
  const redis = redisConfig();
  if (!redis) return memoryLimit(key, max, windowSeconds * 1000);

  try {
    const res = await fetch(`${redis.url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redis.token}`,
        "Content-Type": "application/json",
      },
      // INCR the counter; set the expiry only when the window starts.
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, String(windowSeconds), "NX"],
      ]),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Redis responded ${res.status}`);

    const [incr] = (await res.json()) as { result?: number; error?: string }[];
    if (typeof incr?.result !== "number") throw new Error(incr?.error);
    return incr.result <= max;
  } catch (error) {
    console.error("Rate limiter unavailable, using in-memory fallback:", error);
    return memoryLimit(key, max, windowSeconds * 1000);
  }
}
