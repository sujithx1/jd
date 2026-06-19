import { Redis } from "@upstash/redis";
import RedisIO from "ioredis";
import type { RedisLike } from "@jd/job-sources";

let upstashRedis: Redis | null = null;
let ioredisClient: RedisIO | null = null;

export function getUpstashRedis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.REDIS_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url?.startsWith("https://") && token) {
    if (!upstashRedis) {
      upstashRedis = new Redis({ url, token });
    }
    return upstashRedis;
  }
  return null;
}

export function getIoRedis(): RedisIO | null {
  const url = process.env.REDIS_URL;
  if (!url || url.startsWith("https://")) return null;
  if (!ioredisClient) {
    ioredisClient = new RedisIO(url);
  }
  return ioredisClient;
}

export function createRedisAdapter(): RedisLike | null {
  const upstash = getUpstashRedis();
  if (upstash) {
    return {
      get: (key) => upstash.get<string>(key),
      set: (key, value, options) =>
        options?.ex
          ? upstash.set(key, value, { ex: options.ex })
          : upstash.set(key, value),
    };
  }

  const io = getIoRedis();
  if (io) {
    return {
      get: async (key) => io.get(key),
      set: async (key, value, options) => {
        if (options?.ex) {
          return io.set(key, value, "EX", options.ex);
        }
        return io.set(key, value);
      },
    };
  }

  return null;
}

export function getBullMQConnection() {
  const url = process.env.REDIS_URL;
  if (!url || url.startsWith("https://")) return null;

  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: Number(parsed.port) || 6379,
    password: parsed.password || undefined,
    maxRetriesPerRequest: null as null,
  };
}
