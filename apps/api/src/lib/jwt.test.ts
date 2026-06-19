import { describe, it, expect } from "vitest";
import { hashToken, generateRefreshToken } from "./jwt";

describe("JWT utilities", () => {
  it("hashes tokens consistently", () => {
    const token = "test-token";
    expect(hashToken(token)).toBe(hashToken(token));
  });

  it("generates unique refresh tokens", () => {
    const t1 = generateRefreshToken();
    const t2 = generateRefreshToken();
    expect(t1).not.toBe(t2);
    expect(t1.length).toBeGreaterThan(32);
  });
});
