import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "npm run dev -w @jd/api",
      url: "http://localhost:4000/api/v1/health",
      reuseExistingServer: !process.env.CI,
      env: {
        DATABASE_URL: process.env.DATABASE_URL ?? "postgresql://jd:jd_dev_password@localhost:5432/jd",
        REDIS_URL: process.env.REDIS_URL ?? "redis://localhost:6379",
        JWT_SECRET: process.env.JWT_SECRET ?? "test-secret",
        CORS_ORIGIN: "http://localhost:3000",
        PORT: "4000",
      },
    },
    {
      command: "npm run dev -w @jd/web",
      url: "http://localhost:3000",
      reuseExistingServer: !process.env.CI,
    },
  ],
});
