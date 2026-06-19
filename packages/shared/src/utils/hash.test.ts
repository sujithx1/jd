import { describe, it, expect } from "vitest";
import { jobDedupKey, normalizeString } from "@jd/shared";

describe("hash utils", () => {
  it("normalizes strings", () => {
    expect(normalizeString("  Hello   World  ")).toBe("hello world");
  });

  it("generates consistent dedup keys", async () => {
    const key1 = await jobDedupKey("Engineer", "Acme", "https://example.com/1");
    const key2 = await jobDedupKey("Engineer", "Acme", "https://example.com/1");
    expect(key1).toBe(key2);
    expect(key1).toHaveLength(64);
  });
});
