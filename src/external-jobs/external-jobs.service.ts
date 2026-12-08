import { Injectable, Logger } from '@nestjs/common';

export interface ExternalJob {
  id: string;
  title: string;
  companyName: string;
  companyLogo: string | null;
  publisher: string;
  location: string;
  isRemote: boolean;
  employmentType: string | null;
  salaryRange: string | null;
  postedAt: string | null;
  applyLink: string;
  description: string;
}

export interface ExternalJobsSearchResponse {
  provider: 'jsearch' | 'public';
  hasRapidApiKey: boolean;
  notice?: string;
  jobs: ExternalJob[];
}

interface CacheEntry {
  expiresAt: number;
  data: ExternalJobsSearchResponse;
}

@Injectable()
export class ExternalJobsService {
  private readonly logger = new Logger(ExternalJobsService.name);
  private readonly cache = new Map<string, CacheEntry>();
  private readonly cacheTtlMs = 5 * 60 * 1000;

  async searchJobs(params: {
    query?: string;
    location?: string;
    remoteOnly?: boolean;
    page?: number;
  }): Promise<ExternalJobsSearchResponse> {
    const query = (params.query ?? '').trim() || 'Software Developer';
    const location = (params.location ?? '').trim();
    const remoteOnly = Boolean(params.remoteOnly);
    const page = Math.max(1, params.page ?? 1);

    const apiKey =
      process.env.RAPIDAPI_KEY?.trim() ||
      process.env.JSEARCH_RAPIDAPI_KEY?.trim();

    const cacheKey = `${apiKey ? 'js' : 'pub'}:${query}:${location}:${remoteOnly}:${page}`;
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    let result: ExternalJobsSearchResponse;

    if (apiKey) {
      try {
        const jobs = await this.fetchFromJSearch(apiKey, {
          query,
          location,
          remoteOnly,
          page,
        });
        result = {
          provider: 'jsearch',
          hasRapidApiKey: true,
          jobs,
        };
      } catch (err) {
        this.logger.warn(
          `JSearch failed, falling back to public feeds: ${(err as Error).message}`,
        );
        const fallbackJobs = await this.fetchFromPublicFeeds({
          query,
          location,
          remoteOnly,
        });
        result = {
          provider: 'public',
          hasRapidApiKey: true,
          notice:
            'RapidAPI JSearch request failed or reached limit — showing live public jobs from Remotive & Arbeitnow.',
          jobs: fallbackJobs,
        };
      }
    } else {
      const publicJobs = await this.fetchFromPublicFeeds({
        query,
        location,
        remoteOnly,
      });
      result = {
        provider: 'public',
        hasRapidApiKey: false,
        notice:
          'Showing live public jobs (Remotive & Arbeitnow). Add RAPIDAPI_KEY in backend .env to fetch LinkedIn, Indeed & Glassdoor listings via JSearch.',
        jobs: publicJobs,
      };
    }

    this.cache.set(cacheKey, {
      expiresAt: Date.now() + this.cacheTtlMs,
      data: result,
    });

    return result;
  }

  private async fetchFromJSearch(
    apiKey: string,
    opts: {
      query: string;
      location: string;
      remoteOnly: boolean;
      page: number;
    },
  ): Promise<ExternalJob[]> {
    const searchQuery = opts.location
      ? `${opts.query} in ${opts.location}`
      : opts.query;

    const url = new URL('https://jsearch.p.rapidapi.com/search');
    url.searchParams.set('query', searchQuery);
    url.searchParams.set('page', String(opts.page));
    url.searchParams.set('num_pages', '1');
    if (opts.remoteOnly) {
      url.searchParams.set('remote_jobs_only', 'true');
    }

    const res = await this.fetchWithTimeout(url.toString(), {
      headers: {
        'x-rapidapi-key': apiKey,
        'x-rapidapi-host': 'jsearch.p.rapidapi.com',
      },
    });

    if (!res.ok) {
      throw new Error(`JSearch HTTP ${res.status}`);
    }

    const json = (await res.json()) as { data?: Record<string, unknown>[] };
    const rows = json.data ?? [];

    return rows.map((row) => {
      const city = (row.job_city as string) ?? '';
      const state = (row.job_state as string) ?? '';
      const country = (row.job_country as string) ?? '';
      const locParts = [city, state, country].filter(Boolean);
      const isRemote = Boolean(row.job_is_remote);

      const minSal = row.job_min_salary as number | null;
      const maxSal = row.job_max_salary as number | null;
      const currency = (row.job_salary_currency as string) ?? '';
      const period = (row.job_salary_period as string) ?? '';
      let salaryRange: string | null = null;
      if (minSal && maxSal) {
        salaryRange = `${currency} ${minSal.toLocaleString()} - ${maxSal.toLocaleString()} ${period}`.trim();
      } else if (minSal) {
        salaryRange = `${currency} ${minSal.toLocaleString()}+ ${period}`.trim();
      }

      return {
        id: String(row.job_id ?? Math.random()),
        title: String(row.job_title ?? 'Untitled Role'),
        companyName: String(row.employer_name ?? 'Company'),
        companyLogo: (row.employer_logo as string) ?? null,
        publisher: String(row.job_publisher ?? 'Job Board'),
        location:
          locParts.join(', ') || (isRemote ? 'Remote' : 'Location not listed'),
        isRemote,
        employmentType: row.job_employment_type
          ? String(row.job_employment_type).toLowerCase()
          : null,
        salaryRange,
        postedAt: (row.job_posted_at_datetime_utc as string) ?? null,
        applyLink: String(row.job_apply_link ?? '#'),
        description: this.cleanText(String(row.job_description ?? '')),
      };
    });
  }

  private async fetchFromPublicFeeds(opts: {
    query: string;
    location: string;
    remoteOnly: boolean;
  }): Promise<ExternalJob[]> {
    const qLower = opts.query.toLowerCase();
    const locLower = opts.location.toLowerCase();

    const [remotiveJobs, arbeitnowJobs] = await Promise.all([
      this.fetchRemotive(opts.query),
      this.fetchArbeitnow(),
    ]);

    const combined = [...remotiveJobs, ...arbeitnowJobs].filter((job) => {
      if (opts.remoteOnly && !job.isRemote) return false;
      if (
        locLower &&
        !job.location.toLowerCase().includes(locLower) &&
        !(locLower === 'remote' && job.isRemote)
      ) {
        return false;
      }
      if (!qLower) return true;
      const haystack = `${job.title} ${job.companyName} ${job.description}`.toLowerCase();
      return qLower
        .split(/\s+/)
        .filter((w) => w.length > 1)
        .some((word) => haystack.includes(word));
    });

    return combined.slice(0, 24);
  }

  private async fetchRemotive(query: string): Promise<ExternalJob[]> {
    try {
      const url = `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(query)}&limit=15`;
      const res = await this.fetchWithTimeout(url);
      if (!res.ok) return [];
      const json = (await res.json()) as { jobs?: Record<string, unknown>[] };
      return (json.jobs ?? []).map((j) => ({
        id: `remotive-${String(j.id)}`,
        title: String(j.title ?? ''),
        companyName: String(j.company_name ?? 'Company'),
        companyLogo: (j.company_logo as string) ?? null,
        publisher: 'Remotive',
        location: String(j.candidate_required_location ?? 'Remote'),
        isRemote: true,
        employmentType: j.job_type ? String(j.job_type) : null,
        salaryRange: j.salary ? String(j.salary) : null,
        postedAt: (j.publication_date as string) ?? null,
        applyLink: String(j.url ?? '#'),
        description: this.cleanText(String(j.description ?? '')),
      }));
    } catch {
      return [];
    }
  }

  private async fetchArbeitnow(): Promise<ExternalJob[]> {
    try {
      const res = await this.fetchWithTimeout(
        'https://www.arbeitnow.com/api/job-board-api',
      );
      if (!res.ok) return [];
      const json = (await res.json()) as { data?: Record<string, unknown>[] };
      return (json.data ?? []).slice(0, 20).map((j) => ({
        id: `arbeitnow-${String(j.slug)}`,
        title: String(j.title ?? ''),
        companyName: String(j.company_name ?? 'Company'),
        companyLogo: null,
        publisher: 'Arbeitnow',
        location: String(j.location ?? (j.remote ? 'Remote' : 'Europe')),
        isRemote: Boolean(j.remote),
        employmentType: Array.isArray(j.job_types)
          ? String(j.job_types[0] ?? '')
          : null,
        salaryRange: null,
        postedAt: j.created_at
          ? new Date(Number(j.created_at) * 1000).toISOString()
          : null,
        applyLink: String(j.url ?? '#'),
        description: this.cleanText(String(j.description ?? '')),
      }));
    } catch {
      return [];
    }
  }

  private async fetchWithTimeout(
    url: string,
    init?: RequestInit,
  ): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  private cleanText(html: string): string {
    return html
      .replace(/<\/(p|div|li|h[1-6]|br)\s*>/gi, '\n')
      .replace(/<li[^>]*>/gi, '• ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
}
