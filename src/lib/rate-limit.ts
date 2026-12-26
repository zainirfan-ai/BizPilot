import "server-only";
import { createHash } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const limiters = new Map<string, Ratelimit>();
let redis: Redis | undefined;

export async function checkRateLimit(
  key: string,
  limit = 20,
  windowMs = 60_000
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) {
    throw new Error("Upstash rate limiting is not configured");
  }

  if (!Number.isSafeInteger(limit) || limit < 1 || !Number.isSafeInteger(windowMs) || windowMs < 1) {
    throw new RangeError("Rate limit and window must be positive safe integers");
  }

  redis ??= new Redis({ url, token });
  const limiterKey = `${limit}:${windowMs}`;
  let limiter = limiters.get(limiterKey);
  if (!limiter) {
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(limit, `${windowMs} ms`),
      prefix: `bizpilot:${limiterKey}`,
      ephemeralCache: false,
      timeout: 0,
    });
    limiters.set(limiterKey, limiter);
  }

  const identifier = createHash("sha256").update(key).digest("hex");
  const result = await limiter.limit(identifier);
  return {
    allowed: result.success,
    retryAfterSeconds: result.success
      ? 0
      : Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
  };
}
