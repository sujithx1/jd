import { Worker, Queue, type ConnectionOptions } from "bullmq";
import Redis from "ioredis";
import { eq } from "drizzle-orm";
import { createDb, jobAlerts, notifications, users } from "@jd/db";
import { createAggregator } from "@jd/job-sources";
import { sendJobAlertDigest } from "@jd/email";
import { ALERT_SEEN_TTL } from "@jd/shared";
import type { SearchParams } from "@jd/shared";
import pino from "pino";

const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  transport:
    process.env.NODE_ENV !== "production"
      ? { target: "pino-pretty", options: { colorize: true } }
      : undefined,
});

function getConnection(): ConnectionOptions | null {
  const url = process.env.REDIS_URL;
  if (!url || url.startsWith("https://")) return null;

  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: Number(parsed.port) || 6379,
    password: parsed.password || undefined,
    maxRetriesPerRequest: null,
  };
}

function createRedisAdapter() {
  const url = process.env.REDIS_URL;
  if (!url || url.startsWith("https://")) return null;

  const client = new Redis(url);
  return {
    get: async (key: string) => client.get(key),
    set: async (key: string, value: string, options?: { ex?: number }) => {
      if (options?.ex) return client.set(key, value, "EX", options.ex);
      return client.set(key, value);
    },
  };
}

async function processJobAlerts() {
  const db = createDb(process.env.DATABASE_URL!);
  const redis = createRedisAdapter();
  const aggregator = createAggregator(redis);
  const ioRedis = process.env.REDIS_URL ? new Redis(process.env.REDIS_URL) : null;

  const alerts = await db.query.jobAlerts.findMany({
    where: eq(jobAlerts.isActive, true),
  });

  logger.info({ count: alerts.length }, "Processing job alerts");

  for (const alert of alerts) {
    try {
      const params: SearchParams = {
        keyword: alert.keyword,
        skills: alert.skills ?? [],
        locations: alert.locations ?? [],
        experience: alert.experience ? Number(alert.experience) : undefined,
        posted_within: alert.postedWithin,
        sort: "newest",
        page: 1,
        limit: 50,
      };

      const result = await aggregator.search(params);
      const seenKey = `alert:${alert.id}:seen`;
      const newJobs = [];

      for (const job of result.jobs) {
        if (!ioRedis) {
          newJobs.push(job);
          continue;
        }
        const isSeen = await ioRedis.sismember(seenKey, job.id);
        if (!isSeen) {
          newJobs.push(job);
          await ioRedis.sadd(seenKey, job.id);
        }
      }

      if (ioRedis) {
        await ioRedis.expire(seenKey, ALERT_SEEN_TTL);
      }

      if (newJobs.length === 0) continue;

      const user = await db.query.users.findFirst({
        where: eq(users.id, alert.userId),
      });
      if (!user) continue;

      if (alert.inAppEnabled) {
        await db.insert(notifications).values({
          userId: alert.userId,
          type: "job_alert",
          title: `New jobs for "${alert.keyword}"`,
          body: `${newJobs.length} new job(s) match your alert.`,
          metadata: {
            jobIds: newJobs.map((j) => j.id),
            keyword: alert.keyword,
            matchedAt: new Date().toISOString(),
            jobs: newJobs.slice(0, 5).map((j) => ({
              title: j.title,
              company: j.company,
              source_url: j.source_url,
            })),
          },
        });
      }

      if (alert.emailEnabled) {
        await sendJobAlertDigest(user.email, alert.keyword, newJobs);
      }

      await db
        .update(jobAlerts)
        .set({ lastMatchedAt: new Date(), updatedAt: new Date() })
        .where(eq(jobAlerts.id, alert.id));

      logger.info({ alertId: alert.id, newJobs: newJobs.length }, "Alert processed");
    } catch (err) {
      logger.error({ err, alertId: alert.id }, "Failed to process alert");
    }
  }
}

const connection = getConnection();

if (!connection) {
  logger.warn("REDIS_URL not configured for BullMQ — running alert processor on interval");
  setInterval(() => {
    processJobAlerts().catch((err) => logger.error(err));
  }, 15 * 60 * 1000);
  processJobAlerts().catch((err) => logger.error(err));
} else {
  const queue = new Queue("notification-queue", { connection });
  const worker = new Worker(
    "notification-queue",
    async () => {
      await processJobAlerts();
    },
    { connection }
  );

  worker.on("completed", () => logger.info("Alert job completed"));
  worker.on("failed", (_, err) => logger.error({ err }, "Alert job failed"));

  queue.add(
    "process-job-alerts",
    {},
    {
      repeat: { every: 15 * 60 * 1000 },
      removeOnComplete: 10,
      removeOnFail: 5,
    }
  );

  logger.info("Worker started with BullMQ scheduler (every 15 min)");
}
