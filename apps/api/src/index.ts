import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger as honoLogger } from "hono/logger";
import {
  authRoutes,
} from "./routes/auth";
import {
  jobRoutes,
  profileRoutes,
  resumeRoutes,
  alertRoutes,
  savedSearchRoutes,
  notificationRoutes,
  healthRoutes,
} from "./routes";
import { logger } from "./lib/logger";
import { initSentry } from "./lib/sentry";

initSentry();

const app = new Hono();

app.use("*", honoLogger());
app.use(
  "*",
  cors({
    origin: process.env.CORS_ORIGIN ?? "http://localhost:3000",
    credentials: true,
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization", "X-Session-Id"],
  })
);

app.route("/api/v1/auth", authRoutes);
app.route("/api/v1/jobs", jobRoutes);
app.route("/api/v1/profile", profileRoutes);
app.route("/api/v1/resume", resumeRoutes);
app.route("/api/v1/alerts", alertRoutes);
app.route("/api/v1/saved-searches", savedSearchRoutes);
app.route("/api/v1/notifications", notificationRoutes);
app.route("/api/v1/health", healthRoutes);

app.onError((err, c) => {
  logger.error({ err }, "Unhandled error");
  import("./lib/sentry").then(({ captureException }) => captureException(err));
  return c.json(
    { error: { code: "INTERNAL_ERROR", message: "Internal server error" } },
    500
  );
});

const port = Number(process.env.PORT ?? 4000);

export default {
  port,
  fetch: app.fetch,
};

logger.info(`API server starting on port ${port}`);
