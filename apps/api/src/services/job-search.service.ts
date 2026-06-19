import { eq, desc, and, isNull } from "drizzle-orm";
import { createAggregator } from "@jd/job-sources";
import type { SearchParams } from "@jd/shared";
import { recentSearches } from "@jd/db";
import { getDb } from "../lib/db";
import { createRedisAdapter } from "../lib/redis";

export class JobSearchService {
  private aggregator = createAggregator(createRedisAdapter());

  async search(params: SearchParams, userId?: string, sessionId?: string) {
    const result = await this.aggregator.search(params);

    if (userId || sessionId) {
      await this.recordRecentSearch(userId, sessionId, params);
    }

    return result;
  }

  async getJob(id: string) {
    return this.aggregator.getJobById(id);
  }

  private async recordRecentSearch(
    userId: string | undefined,
    sessionId: string | undefined,
    params: SearchParams
  ) {
    const db = getDb();
    await db.insert(recentSearches).values({
      userId: userId ?? null,
      sessionId: sessionId ?? null,
      params: params as unknown as Record<string, unknown>,
    });

    const conditions = userId
      ? eq(recentSearches.userId, userId)
      : sessionId
        ? eq(recentSearches.sessionId, sessionId)
        : undefined;

    if (!conditions) return;

    const all = await db.query.recentSearches.findMany({
      where: conditions,
      orderBy: [desc(recentSearches.createdAt)],
    });

    if (all.length > 10) {
      const toDelete = all.slice(10);
      for (const item of toDelete) {
        await db.delete(recentSearches).where(eq(recentSearches.id, item.id));
      }
    }
  }

  async getRecentSearches(userId?: string, sessionId?: string) {
    const db = getDb();
    if (userId) {
      return db.query.recentSearches.findMany({
        where: eq(recentSearches.userId, userId),
        orderBy: [desc(recentSearches.createdAt)],
        limit: 10,
      });
    }
    if (sessionId) {
      return db.query.recentSearches.findMany({
        where: eq(recentSearches.sessionId, sessionId),
        orderBy: [desc(recentSearches.createdAt)],
        limit: 10,
      });
    }
    return [];
  }
}

export const jobSearchService = new JobSearchService();
