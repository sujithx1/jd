import { createMiddleware } from "hono/factory";
import { Ratelimit } from "@upstash/ratelimit";
import { getUpstashRedis, getIoRedis } from "../lib/redis";

const inMemoryCounts = new Map<string, { count: number; resetAt: number }>();

function createRateLimiter(max: number, windowMs: number) {
  const upstash = getUpstashRedis();
  if (upstash) {
    const limiter = new Ratelimit({
      redis: upstash,
      limiter: Ratelimit.slidingWindow(max, `${windowMs} ms`),
    });
    return async (key: string) => {
      const result = await limiter.limit(key);
      return result.success;
    };
  }

  return async (key: string) => {
    const now = Date.now();
    const entry = inMemoryCounts.get(key);
    if (!entry || now > entry.resetAt) {
      inMemoryCounts.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    if (entry.count >= max) return false;
    entry.count++;
    return true;
  };
}

const searchLimiter = createRateLimiter(30, 60_000);

export const searchRateLimit = createMiddleware(async (c, next) => {
  const ip = c.req.header("x-forwarded-for") ?? "unknown";
  const userId = c.get("userId" as never) as string | undefined;
  const key = userId ? `user:${userId}` : `ip:${ip}`;

  const allowed = await searchLimiter(key);
  if (!allowed) {
    return c.json(
      { error: { code: "RATE_LIMITED", message: "Too many requests" } },
      429
    );
  }
  await next();
});
