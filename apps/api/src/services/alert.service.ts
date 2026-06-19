import { eq, desc, and, isNull } from "drizzle-orm";
import { jobAlerts, savedSearches, notifications } from "@jd/db";
import type { JobAlertInput, SavedSearchInput } from "@jd/shared";
import { getDb } from "../lib/db";

export class AlertService {
  async list(userId: string) {
    const db = getDb();
    return db.query.jobAlerts.findMany({
      where: eq(jobAlerts.userId, userId),
      orderBy: [desc(jobAlerts.createdAt)],
    });
  }

  async create(userId: string, input: JobAlertInput) {
    const db = getDb();
    const [alert] = await db
      .insert(jobAlerts)
      .values({
        userId,
        keyword: input.keyword,
        locations: input.locations,
        skills: input.skills,
        experience: input.experience != null ? String(input.experience) : null,
        postedWithin: input.posted_within,
        emailEnabled: input.email_enabled,
        inAppEnabled: input.in_app_enabled,
        isActive: input.is_active,
      })
      .returning();
    return alert;
  }

  async update(userId: string, id: string, input: Partial<JobAlertInput>) {
    const db = getDb();
    const [updated] = await db
      .update(jobAlerts)
      .set({
        ...(input.keyword && { keyword: input.keyword }),
        ...(input.locations && { locations: input.locations }),
        ...(input.skills && { skills: input.skills }),
        ...(input.experience != null && { experience: String(input.experience) }),
        ...(input.posted_within && { postedWithin: input.posted_within }),
        ...(input.email_enabled != null && { emailEnabled: input.email_enabled }),
        ...(input.in_app_enabled != null && { inAppEnabled: input.in_app_enabled }),
        ...(input.is_active != null && { isActive: input.is_active }),
        updatedAt: new Date(),
      })
      .where(and(eq(jobAlerts.id, id), eq(jobAlerts.userId, userId)))
      .returning();
    return updated;
  }

  async delete(userId: string, id: string) {
    const db = getDb();
    await db
      .delete(jobAlerts)
      .where(and(eq(jobAlerts.id, id), eq(jobAlerts.userId, userId)));
  }
}

export class SavedSearchService {
  async list(userId: string) {
    const db = getDb();
    return db.query.savedSearches.findMany({
      where: eq(savedSearches.userId, userId),
      orderBy: [desc(savedSearches.createdAt)],
    });
  }

  async create(userId: string, input: SavedSearchInput) {
    const db = getDb();
    const [search] = await db
      .insert(savedSearches)
      .values({
        userId,
        name: input.name,
        params: input.params,
      })
      .returning();
    return search;
  }

  async delete(userId: string, id: string) {
    const db = getDb();
    await db
      .delete(savedSearches)
      .where(and(eq(savedSearches.id, id), eq(savedSearches.userId, userId)));
  }
}

export class NotificationService {
  async list(userId: string, page = 1, unreadOnly = false) {
    const db = getDb();
    const limit = 20;
    const offset = (page - 1) * limit;

    const items = await db.query.notifications.findMany({
      where: unreadOnly
        ? and(eq(notifications.userId, userId), isNull(notifications.readAt))
        : eq(notifications.userId, userId),
      orderBy: [desc(notifications.createdAt)],
      limit,
      offset,
    });

    return { items, page, limit };
  }

  async markRead(userId: string, id: string) {
    const db = getDb();
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(and(eq(notifications.id, id), eq(notifications.userId, userId)));
  }

  async markAllRead(userId: string) {
    const db = getDb();
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  }
}

export const alertService = new AlertService();
export const savedSearchService = new SavedSearchService();
export const notificationService = new NotificationService();
