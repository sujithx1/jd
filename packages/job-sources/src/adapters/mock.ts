import type { NormalizedJob, SearchParams } from "@jd/shared";
import { jobDedupKey } from "@jd/shared";
import type { JobSourceAdapter } from "../types";

const MOCK_JOBS: Omit<NormalizedJob, "id">[] = [
  {
    title: "Senior Node.js Developer",
    company: "TechCorp India",
    location: "Bangalore, Karnataka",
    experience: "3-5 years",
    salary: "₹15-25 LPA",
    posted_date: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    source: "mock",
    source_url: "https://example.com/jobs/1",
    logo: null,
  },
  {
    title: "Full Stack React Developer",
    company: "StartupXYZ",
    location: "Remote",
    experience: "2-4 years",
    salary: "₹12-18 LPA",
    posted_date: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    source: "mock",
    source_url: "https://example.com/jobs/2",
    logo: null,
  },
  {
    title: "Python Backend Engineer",
    company: "DataFlow Systems",
    location: "Hyderabad, Telangana",
    experience: "1-3 years",
    salary: "₹10-16 LPA",
    posted_date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    source: "mock",
    source_url: "https://example.com/jobs/3",
    logo: null,
  },
  {
    title: "DevOps Engineer",
    company: "CloudNine Tech",
    location: "Chennai, Tamil Nadu",
    experience: "2-5 years",
    salary: "₹14-22 LPA",
    posted_date: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
    source: "mock",
    source_url: "https://example.com/jobs/4",
    logo: null,
  },
  {
    title: "Java Spring Boot Developer",
    company: "Enterprise Solutions",
    location: "Kerala, India",
    experience: "3-6 years",
    salary: "₹16-24 LPA",
    posted_date: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString(),
    source: "mock",
    source_url: "https://example.com/jobs/5",
    logo: null,
  },
];

export class MockAdapter implements JobSourceAdapter {
  name = "mock";

  isEnabled(): boolean {
    return true;
  }

  async search(params: SearchParams): Promise<NormalizedJob[]> {
    const keyword = (params.keyword ?? "").toLowerCase();
    const skills = params.skills.map((s) => s.toLowerCase());
    const locations = params.locations.map((l) => l.toLowerCase());

    let filtered = MOCK_JOBS;

    if (keyword) {
      filtered = filtered.filter(
        (j) =>
          j.title.toLowerCase().includes(keyword) ||
          j.company.toLowerCase().includes(keyword)
      );
    }

    if (skills.length > 0) {
      filtered = filtered.filter((j) =>
        skills.some(
          (s) =>
            j.title.toLowerCase().includes(s) ||
            j.company.toLowerCase().includes(s)
        )
      );
    }

    if (locations.length > 0) {
      filtered = filtered.filter((j) =>
        locations.some((l) => j.location.toLowerCase().includes(l))
      );
    }

    return Promise.all(
      filtered.map(async (job) => ({
        ...job,
        id: await jobDedupKey(job.title, job.company, job.source_url),
      }))
    );
  }
}
