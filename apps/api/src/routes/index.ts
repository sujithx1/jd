import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import {
  jobSearchQuerySchema,
  updateProfileSchema,
  experienceSchema,
  jobAlertSchema,
  savedSearchSchema,
} from "@jd/shared";
import { authMiddleware, optionalAuthMiddleware, type AuthVariables } from "../middleware/auth";
import { searchRateLimit } from "../middleware/rate-limit";
import { profileService } from "../services/profile.service";
import { resumeService } from "../services/resume.service";
import { jobSearchService } from "../services/job-search.service";
import {
  alertService,
  savedSearchService,
  notificationService,
} from "../services/alert.service";

export const jobRoutes = new Hono()
  .get(
    "/search",
    searchRateLimit,
    optionalAuthMiddleware,
    zValidator("query", jobSearchQuerySchema),
    async (c) => {
      const params = c.req.valid("query");
      const userId = c.get("userId" as never) as string | undefined;
      const sessionId = c.req.header("x-session-id");
      const result = await jobSearchService.search(params, userId, sessionId);
      return c.json({ data: result.jobs, meta: result.meta });
    }
  )
  .get("/recent", optionalAuthMiddleware, async (c) => {
    const userId = c.get("userId" as never) as string | undefined;
    const sessionId = c.req.header("x-session-id");
    const data = await jobSearchService.getRecentSearches(userId, sessionId);
    return c.json({ data });
  })
  .get("/:id", async (c) => {
    const job = await jobSearchService.getJob(c.req.param("id"));
    if (!job) {
      return c.json({ error: { code: "NOT_FOUND", message: "Job not found" } }, 404);
    }
    return c.json({ data: job });
  });

export const profileRoutes = new Hono<{ Variables: AuthVariables }>()
  .use("*", authMiddleware)
  .get("/", async (c) => {
    const data = await profileService.getProfile(c.get("userId"));
    return c.json({ data });
  })
  .patch("/", zValidator("json", updateProfileSchema), async (c) => {
    const data = await profileService.updateProfile(c.get("userId"), c.req.valid("json"));
    return c.json({ data });
  })
  .get("/experiences", async (c) => {
    const profile = await profileService.getProfile(c.get("userId"));
    return c.json({ data: profile.experiences ?? [] });
  })
  .post("/experiences", zValidator("json", experienceSchema), async (c) => {
    const data = await profileService.createExperience(c.get("userId"), c.req.valid("json"));
    return c.json({ data });
  })
  .patch("/experiences/:id", zValidator("json", experienceSchema), async (c) => {
    const data = await profileService.updateExperience(
      c.get("userId"),
      c.req.param("id"),
      c.req.valid("json")
    );
    return c.json({ data });
  })
  .delete("/experiences/:id", async (c) => {
    await profileService.deleteExperience(c.get("userId"), c.req.param("id"));
    return c.json({ data: { success: true } });
  });

export const resumeRoutes = new Hono<{ Variables: AuthVariables }>()
  .use("*", authMiddleware)
  .get("/", async (c) => {
    const data = await resumeService.list(c.get("userId"));
    return c.json({ data });
  })
  .post("/upload", async (c) => {
    const body = await c.req.parseBody();
    const file = body.file;
    if (!(file instanceof File)) {
      return c.json({ error: { code: "INVALID_FILE", message: "File required" } }, 400);
    }
    try {
      const data = await resumeService.upload(c.get("userId"), file);
      return c.json({ data });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Upload failed";
      return c.json({ error: { code: message, message } }, 400);
    }
  })
  .delete("/:id", async (c) => {
    try {
      await resumeService.delete(c.get("userId"), c.req.param("id"));
      return c.json({ data: { success: true } });
    } catch {
      return c.json({ error: { code: "NOT_FOUND", message: "Resume not found" } }, 404);
    }
  });

export const alertRoutes = new Hono<{ Variables: AuthVariables }>()
  .use("*", authMiddleware)
  .get("/", async (c) => {
    const data = await alertService.list(c.get("userId"));
    return c.json({ data });
  })
  .post("/", zValidator("json", jobAlertSchema), async (c) => {
    const data = await alertService.create(c.get("userId"), c.req.valid("json"));
    return c.json({ data });
  })
  .patch("/:id", zValidator("json", jobAlertSchema.partial()), async (c) => {
    const data = await alertService.update(c.get("userId"), c.req.param("id"), c.req.valid("json"));
    return c.json({ data });
  })
  .delete("/:id", async (c) => {
    await alertService.delete(c.get("userId"), c.req.param("id"));
    return c.json({ data: { success: true } });
  });

export const savedSearchRoutes = new Hono<{ Variables: AuthVariables }>()
  .use("*", authMiddleware)
  .get("/", async (c) => {
    const data = await savedSearchService.list(c.get("userId"));
    return c.json({ data });
  })
  .post("/", zValidator("json", savedSearchSchema), async (c) => {
    const data = await savedSearchService.create(c.get("userId"), c.req.valid("json"));
    return c.json({ data });
  })
  .delete("/:id", async (c) => {
    await savedSearchService.delete(c.get("userId"), c.req.param("id"));
    return c.json({ data: { success: true } });
  });

export const notificationRoutes = new Hono<{ Variables: AuthVariables }>()
  .use("*", authMiddleware)
  .get("/", async (c) => {
    const page = Number(c.req.query("page") ?? 1);
    const unreadOnly = c.req.query("unread_only") === "true";
    const result = await notificationService.list(c.get("userId"), page, unreadOnly);
    return c.json({ data: result.items, meta: { page: result.page, limit: result.limit } });
  })
  .patch("/:id/read", async (c) => {
    await notificationService.markRead(c.get("userId"), c.req.param("id"));
    return c.json({ data: { success: true } });
  })
  .post("/read-all", async (c) => {
    await notificationService.markAllRead(c.get("userId"));
    return c.json({ data: { success: true } });
  });

export const healthRoutes = new Hono().get("/", async (c) => {
  let dbOk = false;
  let redisOk = false;

  try {
    const { sql } = await import("drizzle-orm");
    const { getDb } = await import("../lib/db");
    const db = getDb();
    await db.execute(sql`SELECT 1`);
    dbOk = true;
  } catch {
    dbOk = false;
  }

  try {
    const { createRedisAdapter } = await import("../lib/redis");
    const redis = createRedisAdapter();
    if (redis) {
      await redis.set("health:check", "ok", { ex: 10 });
      redisOk = true;
    }
  } catch {
    redisOk = false;
  }

  const status = dbOk ? 200 : 503;
  return c.json({ data: { status: dbOk ? "ok" : "degraded", db: dbOk, redis: redisOk } }, status);
});
