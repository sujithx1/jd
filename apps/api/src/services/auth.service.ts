import { hash, verify } from "@node-rs/argon2";
import { eq, and, isNull, gt } from "drizzle-orm";
import {
  users,
  profiles,
  refreshTokens,
  emailVerificationTokens,
  passwordResetTokens,
} from "@jd/db";
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
} from "@jd/email";
import type { RegisterInput, LoginInput } from "@jd/shared";
import { getDb } from "../lib/db";
import {
  signAccessToken,
  generateRefreshToken,
  hashToken,
  getRefreshExpiryDate,
  generateSecureToken,
} from "../lib/jwt";

export class AuthService {
  async register(input: RegisterInput) {
    const db = getDb();

    const existing = await db.query.users.findFirst({
      where: eq(users.email, input.email),
    });
    if (existing) {
      throw new Error("EMAIL_EXISTS");
    }

    const passwordHash = await hash(input.password);
    const [user] = await db
      .insert(users)
      .values({ email: input.email, passwordHash })
      .returning();

    if (!user) throw new Error("REGISTER_FAILED");

    await db.insert(profiles).values({
      userId: user.id,
      name: input.name ?? null,
    });

    const token = generateSecureToken();
    await db.insert(emailVerificationTokens).values({
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    await sendVerificationEmail(input.email, token);

    return { userId: user.id, email: user.email };
  }

  async login(input: LoginInput) {
    const db = getDb();
    const user = await db.query.users.findFirst({
      where: eq(users.email, input.email),
    });

    if (!user) throw new Error("INVALID_CREDENTIALS");

    const valid = await verify(user.passwordHash, input.password);
    if (!valid) throw new Error("INVALID_CREDENTIALS");

    const accessToken = await signAccessToken(user.id, user.email);
    const refreshToken = generateRefreshToken();

    await db.insert(refreshTokens).values({
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: getRefreshExpiryDate(),
    });

    return { accessToken, refreshToken, userId: user.id, email: user.email };
  }

  async refresh(refreshToken: string) {
    const db = getDb();
    const tokenHash = hashToken(refreshToken);

    const stored = await db.query.refreshTokens.findFirst({
      where: and(
        eq(refreshTokens.tokenHash, tokenHash),
        isNull(refreshTokens.revokedAt),
        gt(refreshTokens.expiresAt, new Date())
      ),
    });

    if (!stored) throw new Error("INVALID_REFRESH_TOKEN");

    const user = await db.query.users.findFirst({
      where: eq(users.id, stored.userId),
    });
    if (!user) throw new Error("USER_NOT_FOUND");

    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.id, stored.id));

    const newRefreshToken = generateRefreshToken();
    await db.insert(refreshTokens).values({
      userId: user.id,
      tokenHash: hashToken(newRefreshToken),
      expiresAt: getRefreshExpiryDate(),
    });

    const accessToken = await signAccessToken(user.id, user.email);
    return { accessToken, refreshToken: newRefreshToken };
  }

  async logout(refreshToken: string) {
    const db = getDb();
    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.tokenHash, hashToken(refreshToken)));
  }

  async verifyEmail(token: string) {
    const db = getDb();
    const tokenHash = hashToken(token);

    const record = await db.query.emailVerificationTokens.findFirst({
      where: and(
        eq(emailVerificationTokens.tokenHash, tokenHash),
        gt(emailVerificationTokens.expiresAt, new Date())
      ),
    });

    if (!record) throw new Error("INVALID_TOKEN");

    await db
      .update(users)
      .set({ emailVerifiedAt: new Date(), updatedAt: new Date() })
      .where(eq(users.id, record.userId));

    await db
      .delete(emailVerificationTokens)
      .where(eq(emailVerificationTokens.id, record.id));
  }

  async forgotPassword(email: string) {
    const db = getDb();
    const user = await db.query.users.findFirst({ where: eq(users.email, email) });
    if (!user) return;

    const token = generateSecureToken();
    await db.insert(passwordResetTokens).values({
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    await sendPasswordResetEmail(email, token);
  }

  async resetPassword(token: string, password: string) {
    const db = getDb();
    const tokenHash = hashToken(token);

    const record = await db.query.passwordResetTokens.findFirst({
      where: and(
        eq(passwordResetTokens.tokenHash, tokenHash),
        gt(passwordResetTokens.expiresAt, new Date())
      ),
    });

    if (!record) throw new Error("INVALID_TOKEN");

    const passwordHash = await hash(password);
    await db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, record.userId));

    await db
      .delete(passwordResetTokens)
      .where(eq(passwordResetTokens.id, record.id));
  }
}

export const authService = new AuthService();
