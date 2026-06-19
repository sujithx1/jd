import type { NormalizedJob, SearchParams } from "@jd/shared";

export interface JobSourceAdapter {
  name: string;
  search(params: SearchParams): Promise<NormalizedJob[]>;
  isEnabled(): boolean;
}

export interface CachedSearchResult {
  jobs: NormalizedJob[];
  cachedAt: string;
  sources: string[];
}

export interface SearchResult {
  jobs: NormalizedJob[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
    cached: boolean;
    sources: string[];
  };
}

export interface RedisLike {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, options?: { ex?: number }): Promise<unknown>;
}
