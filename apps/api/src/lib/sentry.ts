export function initSentry() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;

  // Sentry SDK can be enabled by installing @sentry/bun and uncommenting:
  // import * as Sentry from "@sentry/bun";
  // Sentry.init({ dsn, environment: process.env.NODE_ENV ?? "development" });
  console.info("[sentry] DSN configured — install @sentry/bun to enable");
}

export function captureException(error: unknown) {
  if (process.env.SENTRY_DSN) {
    console.error("[sentry]", error);
  }
}
