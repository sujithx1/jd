import type { NormalizedJob, SearchParams } from "@jd/shared";
import { jobDedupKey } from "@jd/shared";
import type { JobSourceAdapter } from "../types";

interface RemoteOKJob {
  id?: string;
  position?: string;
  company?: string;
  location?: string;
  description?: string;
  tags?: string[];
  salary_min?: number;
  salary_max?: number;
  date?: string;
  url?: string;
  company_logo?: string;
}

export class RemoteOKAdapter implements JobSourceAdapter {
  name = "remoteok";

  isEnabled(): boolean {
    return process.env.REMOTEOK_ENABLED !== "false";
  }

  async search(params: SearchParams): Promise<NormalizedJob[]> {
    if (!this.isEnabled()) return [];

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch("https://remoteok.com/api", {
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });

      if (!response.ok) {
        console.error(`RemoteOK API error: ${response.status}`);
        return [];
      }

      const json = (await response.json()) as RemoteOKJob[];
      const jobs = json.filter((j) => j.id && j.position);
      return this.normalizeAndFilter(jobs, params);
    } catch (error) {
      console.error("RemoteOK fetch failed:", error);
      return [];
    } finally {
      clearTimeout(timeout);
    }
  }

  private async normalizeAndFilter(
    jobs: RemoteOKJob[],
    params: SearchParams
  ): Promise<NormalizedJob[]> {
    const keyword = (params.keyword ?? "").toLowerCase();
    const skills = params.skills.map((s) => s.toLowerCase());
    const locations = params.locations.map((l) => l.toLowerCase());
    const wantsRemote =
      locations.length === 0 || locations.some((l) => l.includes("remote"));

    let filtered = jobs;

    if (!wantsRemote && locations.length > 0) {
      filtered = filtered.filter((j) =>
        locations.some((l) => (j.location ?? "").toLowerCase().includes(l))
      );
    }

    if (keyword) {
      filtered = filtered.filter(
        (j) =>
          (j.position ?? "").toLowerCase().includes(keyword) ||
          (j.company ?? "").toLowerCase().includes(keyword) ||
          (j.description ?? "").toLowerCase().includes(keyword)
      );
    }

    if (skills.length > 0) {
      filtered = filtered.filter((j) => {
        const tags = (j.tags ?? []).map((t) => t.toLowerCase());
        return skills.some(
          (s) =>
            tags.includes(s) ||
            (j.position ?? "").toLowerCase().includes(s) ||
            (j.description ?? "").toLowerCase().includes(s)
        );
      });
    }

    const results: NormalizedJob[] = [];
    for (const job of filtered.slice(0, 30)) {
      const title = job.position ?? "Unknown";
      const company = job.company ?? "Unknown";
      const sourceUrl = job.url ?? `https://remoteok.com/remote-jobs/${job.id}`;

      let salary: string | null = null;
      if (job.salary_min || job.salary_max) {
        salary = `$${job.salary_min ?? 0}-${job.salary_max ?? 0}`;
      }

      results.push({
        id: await jobDedupKey(title, company, sourceUrl),
        title,
        company,
        location: job.location ?? "Remote",
        experience: "Not specified",
        salary,
        posted_date: job.date ?? new Date().toISOString(),
        source: "remoteok",
        source_url: sourceUrl,
        logo: job.company_logo ?? null,
      });
    }

    return results;
  }
}
