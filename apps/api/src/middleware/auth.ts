import { createMiddleware } from "hono/factory";
import { verifyAccessToken } from "../lib/jwt";

export type AuthVariables = {
  userId: string;
  email: string;
};

export const authMiddleware = createMiddleware<{ Variables: AuthVariables }>(
  async (c, next) => {
    const header = c.req.header("Authorization");
    if (!header?.startsWith("Bearer ")) {
      return c.json({ error: { code: "UNAUTHORIZED", message: "Missing token" } }, 401);
    }

    const token = header.slice(7);
    const payload = await verifyAccessToken(token);
    if (!payload) {
      return c.json({ error: { code: "UNAUTHORIZED", message: "Invalid token" } }, 401);
    }

    c.set("userId", payload.sub);
    c.set("email", payload.email);
    await next();
  }
);

export const optionalAuthMiddleware = createMiddleware<{ Variables: Partial<AuthVariables> }>(
  async (c, next) => {
    const header = c.req.header("Authorization");
    if (header?.startsWith("Bearer ")) {
      const payload = await verifyAccessToken(header.slice(7));
      if (payload) {
        c.set("userId", payload.sub);
        c.set("email", payload.email);
      }
    }
    await next();
  }
);
