import type { NormalizedJob, SearchParams, SortOrder } from "@jd/shared";
import {
  SEARCH_CACHE_TTL,
  JOB_ITEM_CACHE_TTL,
  searchCacheKey,
} from "@jd/shared";
import { MockAdapter } from "./adapters/mock";
import { JSearchAdapter } from "./adapters/jsearch";
import { RemoteOKAdapter } from "./adapters/remoteok";
import type {
  CachedSearchResult,
  JobSourceAdapter,
  RedisLike,
  SearchResult,
} from "./types";

function sortJobs(jobs: NormalizedJob[], sort: SortOrder): NormalizedJob[] {
  return [...jobs].sort((a, b) => {
    const dateA = new Date(a.posted_date).getTime();
    const dateB = new Date(b.posted_date).getTime();
    return sort === "newest" ? dateB - dateA : dateA - dateB;
  });
}

function dedupeJobs(jobs: NormalizedJob[]): NormalizedJob[] {
  const seen = new Set<string>();
  return jobs.filter((job) => {
    if (seen.has(job.id)) return false;
    seen.add(job.id);
    return true;
  });
}

export class JobAggregator {
  private adapters: JobSourceAdapter[];
  private redis: RedisLike | null;

  constructor(redis: RedisLike | null, rapidApiKey?: string) {
    this.redis = redis;
    this.adapters = [
      new MockAdapter(),
      new JSearchAdapter(rapidApiKey ?? process.env.RAPIDAPI_KEY ?? ""),
      new RemoteOKAdapter(),
    ];
  }

  getEnabledAdapters(): JobSourceAdapter[] {
    return this.adapters.filter((a) => a.isEnabled());
  }

  async search(params: SearchParams): Promise<SearchResult> {
    const cacheKey = `jobs:search:${await searchCacheKey(params as Record<string, unknown>)}`;

    if (this.redis) {
      const cached = await this.redis.get(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as CachedSearchResult;
        return this.paginate(parsed.jobs, params, true, parsed.sources);
      }
    }

    const enabled = this.getEnabledAdapters();
    const results = await Promise.allSettled(
      enabled.map((adapter) => adapter.search(params))
    );

    const allJobs: NormalizedJob[] = [];
    const sources: string[] = [];

    for (let i = 0; i < results.length; i++) {
      const result = results[i];
      const adapter = enabled[i];
      if (result.status === "fulfilled") {
        allJobs.push(...result.value);
        if (result.value.length > 0) sources.push(adapter.name);
      }
    }

    const deduped = sortJobs(dedupeJobs(allJobs), params.sort);

    if (this.redis) {
      const cacheData: CachedSearchResult = {
        jobs: deduped,
        cachedAt: new Date().toISOString(),
        sources,
      };
      await this.redis.set(cacheKey, JSON.stringify(cacheData), {
        ex: SEARCH_CACHE_TTL,
      });

      for (const job of deduped) {
        await this.redis.set(`jobs:item:${job.id}`, JSON.stringify(job), {
          ex: JOB_ITEM_CACHE_TTL,
        });
      }
    }

    return this.paginate(deduped, params, false, sources);
  }

  async getJobById(id: string): Promise<NormalizedJob | null> {
    if (!this.redis) return null;
    const cached = await this.redis.get(`jobs:item:${id}`);
    if (!cached) return null;
    return JSON.parse(cached) as NormalizedJob;
  }

  private paginate(
    jobs: NormalizedJob[],
    params: SearchParams,
    cached: boolean,
    sources: string[]
  ): SearchResult {
    const { page, limit } = params;
    const total = jobs.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const start = (page - 1) * limit;
    const paginated = jobs.slice(start, start + limit);

    return {
      jobs: paginated,
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasMore: page < totalPages,
        cached,
        sources,
      },
    };
  }
}

export function createAggregator(redis: RedisLike | null): JobAggregator {
  return new JobAggregator(redis, process.env.RAPIDAPI_KEY);
}

export * from "./types";
export { MockAdapter } from "./adapters/mock";
export { JSearchAdapter } from "./adapters/jsearch";
export { RemoteOKAdapter } from "./adapters/remoteok";
