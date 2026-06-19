import type { NormalizedJob, SearchParams } from "@jd/shared";
import { JSEARCH_DATE_MAP, jobDedupKey } from "@jd/shared";
import type { JobSourceAdapter } from "../types";

interface JSearchJob {
  job_id?: string;
  job_title?: string;
  employer_name?: string;
  job_city?: string;
  job_state?: string;
  job_country?: string;
  job_required_experience?: { required_experience_in_months?: number };
  job_min_salary?: number;
  job_max_salary?: number;
  job_salary_currency?: string;
  job_posted_at_datetime_utc?: string;
  job_publisher?: string;
  job_apply_link?: string;
  job_google_link?: string;
  employer_logo?: string;
}

interface JSearchResponse {
  data?: JSearchJob[];
}

export class JSearchAdapter implements JobSourceAdapter {
  name = "jsearch";
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  isEnabled(): boolean {
    return Boolean(this.apiKey) && process.env.JSEARCH_ENABLED !== "false";
  }

  async search(params: SearchParams): Promise<NormalizedJob[]> {
    if (!this.isEnabled()) return [];

    const queryParts = [params.keyword, ...params.skills].filter(Boolean);
    const query = queryParts.join(" ") || "developer";
    const location = params.locations.join(", ") || "India";

    const url = new URL("https://jsearch.p.rapidapi.com/search");
    url.searchParams.set("query", `${query} jobs in ${location}`);
    url.searchParams.set("page", "1");
    url.searchParams.set("num_pages", "1");
    url.searchParams.set("country", "in");

    if (params.posted_within && JSEARCH_DATE_MAP[params.posted_within]) {
      url.searchParams.set("date_posted", JSEARCH_DATE_MAP[params.posted_within]);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(url.toString(), {
        headers: {
          "x-rapidapi-host": "jsearch.p.rapidapi.com",
          "x-rapidapi-key": this.apiKey,
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        console.error(`JSearch API error: ${response.status}`);
        return [];
      }

      const json = (await response.json()) as JSearchResponse;
      return this.normalizeJobs(json.data ?? []);
    } catch (error) {
      console.error("JSearch fetch failed:", error);
      return [];
    } finally {
      clearTimeout(timeout);
    }
  }

  private async normalizeJobs(jobs: JSearchJob[]): Promise<NormalizedJob[]> {
    const results: NormalizedJob[] = [];

    for (const job of jobs) {
      const title = job.job_title ?? "Unknown";
      const company = job.employer_name ?? "Unknown";
      const sourceUrl = job.job_apply_link ?? job.job_google_link ?? "";
      if (!sourceUrl) continue;

      const location = [job.job_city, job.job_state, job.job_country]
        .filter(Boolean)
        .join(", ");

      const expMonths = job.job_required_experience?.required_experience_in_months;
      const experience = expMonths
        ? `${Math.floor(expMonths / 12)} years`
        : "Not specified";

      let salary: string | null = null;
      if (job.job_min_salary && job.job_max_salary) {
        salary = `${job.job_salary_currency ?? ""} ${job.job_min_salary}-${job.job_max_salary}`.trim();
      }

      results.push({
        id: await jobDedupKey(title, company, sourceUrl),
        title,
        company,
        location: location || "Not specified",
        experience,
        salary,
        posted_date: job.job_posted_at_datetime_utc ?? new Date().toISOString(),
        source: (job.job_publisher ?? "jsearch").toLowerCase(),
        source_url: sourceUrl,
        logo: job.employer_logo ?? null,
      });
    }

    return results;
  }
}
