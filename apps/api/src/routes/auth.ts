import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "@jd/shared";
import { authService } from "../services/auth.service";

const REFRESH_COOKIE = "refresh_token";

export const authRoutes = new Hono()
  .post("/register", zValidator("json", registerSchema), async (c) => {
    try {
      const data = await authService.register(c.req.valid("json"));
      return c.json({ data });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Registration failed";
      const status = message === "EMAIL_EXISTS" ? 409 : 400;
      return c.json({ error: { code: message, message } }, status);
    }
  })
  .post("/login", zValidator("json", loginSchema), async (c) => {
    try {
      const result = await authService.login(c.req.valid("json"));
      setCookie(c, REFRESH_COOKIE, result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "Strict",
        path: "/api/v1/auth",
        maxAge: 7 * 24 * 60 * 60,
      });
      return c.json({
        data: { accessToken: result.accessToken, userId: result.userId, email: result.email },
      });
    } catch {
      return c.json(
        { error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" } },
        401
      );
    }
  })
  .post("/logout", async (c) => {
    const token = getCookie(c, REFRESH_COOKIE);
    if (token) await authService.logout(token);
    deleteCookie(c, REFRESH_COOKIE, { path: "/api/v1/auth" });
    return c.json({ data: { success: true } });
  })
  .post("/refresh", async (c) => {
    const token = getCookie(c, REFRESH_COOKIE);
    if (!token) {
      return c.json({ error: { code: "NO_REFRESH_TOKEN", message: "No refresh token" } }, 401);
    }
    try {
      const result = await authService.refresh(token);
      setCookie(c, REFRESH_COOKIE, result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "Strict",
        path: "/api/v1/auth",
        maxAge: 7 * 24 * 60 * 60,
      });
      return c.json({ data: { accessToken: result.accessToken } });
    } catch {
      deleteCookie(c, REFRESH_COOKIE, { path: "/api/v1/auth" });
      return c.json({ error: { code: "INVALID_REFRESH_TOKEN", message: "Invalid refresh token" } }, 401);
    }
  })
  .post("/verify-email", zValidator("json", verifyEmailSchema), async (c) => {
    try {
      await authService.verifyEmail(c.req.valid("json").token);
      return c.json({ data: { success: true } });
    } catch {
      return c.json({ error: { code: "INVALID_TOKEN", message: "Invalid or expired token" } }, 400);
    }
  })
  .post("/forgot-password", zValidator("json", forgotPasswordSchema), async (c) => {
    await authService.forgotPassword(c.req.valid("json").email);
    return c.json({ data: { success: true } });
  })
  .post("/reset-password", zValidator("json", resetPasswordSchema), async (c) => {
    try {
      const { token, password } = c.req.valid("json");
      await authService.resetPassword(token, password);
      return c.json({ data: { success: true } });
    } catch {
      return c.json({ error: { code: "INVALID_TOKEN", message: "Invalid or expired token" } }, 400);
    }
  });
