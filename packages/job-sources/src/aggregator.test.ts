import { describe, it, expect } from "vitest";
import type { NormalizedJob } from "@jd/shared";
import { MockAdapter } from "./adapters/mock";
import { JobAggregator } from "./aggregator";

describe("MockAdapter", () => {
  it("returns jobs matching keyword", async () => {
    const adapter = new MockAdapter();
    const jobs = await adapter.search({
      keyword: "Node.js",
      skills: [],
      locations: [],
      sort: "newest",
      page: 1,
      limit: 20,
    });
    expect(jobs.length).toBeGreaterThan(0);
    expect(jobs[0].title).toContain("Node.js");
  });

  it("filters by location", async () => {
    const adapter = new MockAdapter();
    const jobs = await adapter.search({
      keyword: "",
      skills: [],
      locations: ["Remote"],
      sort: "newest",
      page: 1,
      limit: 20,
    });
    expect(jobs.every((j: NormalizedJob) => j.location.toLowerCase().includes("remote"))).toBe(true);
  });
});

describe("JobAggregator", () => {
  it("dedupes jobs from multiple sources", async () => {
    const aggregator = new JobAggregator(null);
    const result = await aggregator.search({
      keyword: "developer",
      skills: [],
      locations: [],
      sort: "newest",
      page: 1,
      limit: 50,
    });

    const ids = result.jobs.map((j: NormalizedJob) => j.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(result.meta.total).toBeGreaterThan(0);
  });

  it("paginates results", async () => {
    const aggregator = new JobAggregator(null);
    const page1 = await aggregator.search({
      keyword: "",
      skills: [],
      locations: [],
      sort: "newest",
      page: 1,
      limit: 2,
    });
    expect(page1.jobs.length).toBeLessThanOrEqual(2);
    expect(page1.meta.hasMore).toBe(page1.meta.total > 2);
  });
});
