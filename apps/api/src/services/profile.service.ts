import { eq } from "drizzle-orm";
import { profiles, experiences } from "@jd/db";
import type { UpdateProfileInput, ExperienceInput } from "@jd/shared";
import { getDb } from "../lib/db";

export class ProfileService {
  async getProfile(userId: string) {
    const db = getDb();
    const profile = await db.query.profiles.findFirst({
      where: eq(profiles.userId, userId),
    });
    const userExperiences = await db.query.experiences.findMany({
      where: eq(experiences.userId, userId),
    });

    return {
      ...profile,
      experiences: userExperiences,
    };
  }

  async updateProfile(userId: string, input: UpdateProfileInput) {
    const db = getDb();
    const [updated] = await db
      .update(profiles)
      .set({
        ...(input.name !== undefined && { name: input.name }),
        ...(input.phone !== undefined && { phone: input.phone }),
        ...(input.total_experience !== undefined && {
          totalExperience: String(input.total_experience),
        }),
        ...(input.avatar_url !== undefined && { avatarUrl: input.avatar_url }),
        updatedAt: new Date(),
      })
      .where(eq(profiles.userId, userId))
      .returning();
    return updated;
  }

  async createExperience(userId: string, input: ExperienceInput) {
    const db = getDb();
    const [exp] = await db
      .insert(experiences)
      .values({
        userId,
        companyName: input.company_name,
        designation: input.designation,
        startMonth: input.start_month,
        startYear: String(input.start_year),
        endMonth: input.currently_working ? null : (input.end_month ?? null),
        endYear: input.currently_working ? null : String(input.end_year ?? ""),
        currentlyWorking: input.currently_working,
      })
      .returning();
    return exp;
  }

  async updateExperience(userId: string, id: string, input: ExperienceInput) {
    const db = getDb();
    const [updated] = await db
      .update(experiences)
      .set({
        companyName: input.company_name,
        designation: input.designation,
        startMonth: input.start_month,
        startYear: String(input.start_year),
        endMonth: input.currently_working ? null : (input.end_month ?? null),
        endYear: input.currently_working ? null : String(input.end_year ?? ""),
        currentlyWorking: input.currently_working,
        updatedAt: new Date(),
      })
      .where(eq(experiences.id, id))
      .returning();
    return updated;
  }

  async deleteExperience(userId: string, id: string) {
    const db = getDb();
    await db
      .delete(experiences)
      .where(eq(experiences.id, id));
  }
}

export const profileService = new ProfileService();
