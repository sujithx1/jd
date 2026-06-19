import { z } from "zod";

export const postedWithinSchema = z.enum([
  "24_hours",
  "3_days",
  "7_days",
  "2_weeks",
  "1_month",
]);

export const sortOrderSchema = z.enum(["newest", "oldest"]);

export const normalizedJobSchema = z.object({
  id: z.string(),
  title: z.string(),
  company: z.string(),
  location: z.string(),
  experience: z.string(),
  salary: z.string().nullable(),
  posted_date: z.string(),
  source: z.string(),
  source_url: z.string().url(),
  logo: z.string().nullable(),
});

export const searchParamsSchema = z.object({
  keyword: z.string().optional(),
  skills: z.array(z.string()).default([]),
  locations: z.array(z.string()).default([]),
  experience: z.coerce.number().min(0).max(50).optional(),
  posted_within: postedWithinSchema.optional(),
  sort: sortOrderSchema.default("newest"),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(50).default(20),
});

export const jobSearchQuerySchema = searchParamsSchema;

export type PostedWithin = z.infer<typeof postedWithinSchema>;
export type SortOrder = z.infer<typeof sortOrderSchema>;
export type NormalizedJob = z.infer<typeof normalizedJobSchema>;
export type SearchParams = z.infer<typeof searchParamsSchema>;
