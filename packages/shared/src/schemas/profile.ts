import { z } from "zod";
import { postedWithinSchema } from "./job";

export const updateProfileSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  phone: z.string().max(20).optional(),
  total_experience: z.coerce.number().min(0).max(50).optional(),
  avatar_url: z.string().url().optional().nullable(),
});

export const experienceSchema = z
  .object({
    company_name: z.string().min(1).max(255),
    designation: z.string().min(1).max(255),
    start_month: z.string().min(1).max(20),
    start_year: z.coerce.number().min(1950).max(2100),
    end_month: z.string().max(20).optional().nullable(),
    end_year: z.coerce.number().min(1950).max(2100).optional().nullable(),
    currently_working: z.boolean().default(false),
  })
  .refine(
    (data) => {
      if (data.currently_working) return true;
      return data.end_month != null && data.end_year != null;
    },
    { message: "End date required when not currently working" }
  );

export const jobAlertSchema = z.object({
  keyword: z.string().min(1).max(255),
  locations: z.array(z.string()).default([]),
  skills: z.array(z.string()).default([]),
  experience: z.coerce.number().min(0).max(50).optional(),
  posted_within: postedWithinSchema.default("7_days"),
  email_enabled: z.boolean().default(true),
  in_app_enabled: z.boolean().default(true),
  is_active: z.boolean().default(true),
});

export const savedSearchSchema = z.object({
  name: z.string().min(1).max(255),
  params: z.object({
    keyword: z.string().optional(),
    skills: z.array(z.string()).default([]),
    locations: z.array(z.string()).default([]),
    experience: z.coerce.number().optional(),
    posted_within: postedWithinSchema.optional(),
  }),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ExperienceInput = z.infer<typeof experienceSchema>;
export type JobAlertInput = z.infer<typeof jobAlertSchema>;
export type SavedSearchInput = z.infer<typeof savedSearchSchema>;
