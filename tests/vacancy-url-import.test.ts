import dns from 'node:dns/promises';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import { closeDb, getDb } from '@/lib/db/client';
import { analyzeVacancy } from '@/lib/intelligence';
import { extractFromHtml } from '@/lib/intelligence/vacancy-parser';
import { SsrfBlockedError } from '@/lib/security';
import { clearRateLimitBuckets } from '@/lib/security/rate-limit';
import { createApp } from '@/server/app';
import { mockPinnedHttp } from './helpers/mock-http';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-vacancy-url-import-'));
const dbPath = path.join(tempDir, 'vacancy-url-import.db');
let savedDbPath: string | undefined;

async function createAuthedCookie(app: ReturnType<typeof createApp>): Promise<string> {
  const res = await app.request('http://localhost/api/auth/demo', { method: 'POST' });
  expect(res.status).toBe(200);
  const cookie = (res.headers.get('Set-Cookie') ?? '').split(';')[0] ?? '';
  expect(cookie).toContain('atelier_session=');
  return cookie;
}

beforeAll(() => {
  savedDbPath = process.env.ATELIER_DB_PATH;
  process.env.ATELIER_DB_PATH = dbPath;
  getDb();
});

afterEach(() => {
  clearRateLimitBuckets();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

afterAll(() => {
  closeDb();
  if (savedDbPath === undefined) delete process.env.ATELIER_DB_PATH;
  else process.env.ATELIER_DB_PATH = savedDbPath;
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('extractFromHtml', () => {
  it('extracts @graph JSON-LD JobPosting with decoded entities and structured location', () => {
    const html = `<!doctype html>
      <html>
        <head>
          <title>Fallback Title</title>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@graph": [
                { "@type": "WebPage", "name": "Careers Page" },
                {
                  "@type": "JobPosting",
                  "title": "Staff Frontend Engineer &amp; Design Systems Lead",
                  "hiringOrganization": { "@type": "Organization", "name": "Northstar &amp; Co" },
                  "jobLocation": {
                    "@type": "Place",
                    "address": {
                      "@type": "PostalAddress",
                      "addressLocality": "Amsterdam",
                      "addressCountry": "NL"
                    }
                  },
                  "description": "&lt;p&gt;Lead TypeScript, React &amp;amp; WCAG accessibility architecture across flagship editorial products. Collaborate closely with design &amp;mdash; mentor senior engineers across distributed squads.&lt;/p&gt;"
                }
              ]
            }
          </script>
        </head>
        <body><div>Careers</div></body>
      </html>`;

    const result = extractFromHtml(html);
    expect(result.titleHint).toBe('Staff Frontend Engineer & Design Systems Lead');
    expect(result.companyHint).toBe('Northstar & Co');
    expect(result.locationHint).toBe('Amsterdam, NL');
    expect(result.text).toContain('TypeScript, React & WCAG accessibility architecture');
    expect(result.text).toContain('design — mentor senior engineers');
    expect(result.text).not.toContain('&amp;');
    expect(result.text).not.toContain('&lt;p&gt;');
  });

  it('supports array @type: ["JobPosting"] nodes', () => {
    const html = `<!doctype html>
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": ["JobPosting", "Thing"],
              "title": "Principal Platform Engineer",
              "hiringOrganization": { "@type": "Organization", "name": "Cobalt Systems" },
              "description": "Architect resilient Node.js, PostgreSQL, and Kubernetes services powering global real-time document pipelines with strict observability and zero-downtime deployments."
            }
          </script>
        </head>
        <body></body>
      </html>`;

    const result = extractFromHtml(html);
    expect(result.titleHint).toBe('Principal Platform Engineer');
    expect(result.companyHint).toBe('Cobalt Systems');
    expect(result.text).toContain('Node.js, PostgreSQL, and Kubernetes');
  });

  it('decodes <title> entities and strips <script>, <style>, and <noscript> noise on non-JSON-LD HTML', () => {
    const html = `<!doctype html>
      <html>
        <head>
          <title>Senior Product Engineer &amp; Architect &#39;26</title>
          <style>.hero { color: #111827; content: "INLINE_STYLE_NOISE"; }</style>
          <script>window.__BOOTSTRAP_STATE__ = { token: "INLINE_SCRIPT_NOISE" };</script>
        </head>
        <body>
          <noscript>INLINE_NOSCRIPT_NOISE Please enable JavaScript</noscript>
          <main>
            <h1>Senior Product Engineer &amp; Architect</h1>
            <p>Build reliable TypeScript &amp; React web applications with clean APIs, automated testing, and high-contrast editorial typography.</p>
          </main>
        </body>
      </html>`;

    const result = extractFromHtml(html);
    expect(result.titleHint).toBe("Senior Product Engineer & Architect '26");
    expect(result.text).toContain('Build reliable TypeScript & React web applications');
    expect(result.text).not.toContain('INLINE_SCRIPT_NOISE');
    expect(result.text).not.toContain('INLINE_STYLE_NOISE');
    expect(result.text).not.toContain('INLINE_NOSCRIPT_NOISE');
    expect(result.text).not.toContain('__BOOTSTRAP_STATE__');
  });
});

describe('analyzeVacancy', () => {
  it('extracts clean jobTitle, companyName, rawDescription, and undefined fetchWarning for valid JobPosting HTML', async () => {
    const validHtml = `<!doctype html>
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "JobPosting",
              "title": "Staff Frontend Engineer",
              "hiringOrganization": { "@type": "Organization", "name": "Meridian Labs" },
              "jobLocation": {
                "@type": "Place",
                "address": { "@type": "PostalAddress", "addressLocality": "Berlin", "addressCountry": "DE" }
              },
              "description": "We are hiring a Staff Frontend Engineer to lead our TypeScript, React, Tailwind CSS, and GraphQL platform. You will architect accessible design systems and mentor engineers."
            }
          </script>
        </head>
        <body><h1>Staff Frontend Engineer</h1></body>
      </html>`;

    const { calls } = mockPinnedHttp(() => ({
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
      body: validHtml,
    }));

    const result = await analyzeVacancy({
      jobUrl: 'https://93.184.216.34/jobs/staff-frontend-engineer',
    });

    expect(calls).toHaveLength(1);
    expect(result.fetchWarning).toBeUndefined();
    expect(result.jobTitle).toBe('Staff Frontend Engineer');
    expect(result.companyName).toBe('Meridian Labs');
    expect(result.location).toBe('Berlin, DE');
    expect(result.rawDescription).toContain('TypeScript, React, Tailwind CSS, and GraphQL');
    expect(result.requiredSkills).toContain('TypeScript');
    expect(result.requiredSkills).toContain('React');
  });

  it('handles Cloudflare / bot-blocked / login-wall HTML with fetchWarning, URL clues, and no blocked HTML dump', async () => {
    vi.spyOn(dns, 'lookup').mockImplementation(
      (async () => [{ address: '93.184.216.34', family: 4 }]) as unknown as typeof dns.lookup,
    );

    const blockedPages = [
      '<html><head><title>Just a moment...</title></head><body><div id="cf-browser-verification">Checking your browser</div></body></html>',
      '<html><head><title>Sign In | LinkedIn</title></head><body><div class="authwall">Join to view this job</div></body></html>',
    ];

    for (const html of blockedPages) {
      vi.restoreAllMocks();
      vi.spyOn(dns, 'lookup').mockImplementation(
        (async () => [{ address: '93.184.216.34', family: 4 }]) as unknown as typeof dns.lookup,
      );
      mockPinnedHttp(() => ({
        status: 200,
        headers: { 'Content-Type': 'text/html' },
        body: html,
      }));

      const result = await analyzeVacancy({
        jobUrl: 'https://boards.greenhouse.io/stripe/jobs/staff-frontend-engineer',
      });

      expect(result.fetchWarning).toBeTruthy();
      expect(result.jobTitle).toBe('Staff Frontend Engineer');
      expect(result.companyName).toBe('Stripe');
      expect(result.rawDescription).not.toContain('cf-browser-verification');
      expect(result.rawDescription).not.toContain('Just a moment');
      expect(result.rawDescription).not.toContain('authwall');
      expect(result.rawDescription).not.toContain('Join to view this job');
    }
  });

  it('rejects internal and metadata SSRF URLs with SsrfBlockedError', async () => {
    await expect(
      analyzeVacancy({ jobUrl: 'http://127.0.0.1/admin' }),
    ).rejects.toBeInstanceOf(SsrfBlockedError);

    await expect(
      analyzeVacancy({ jobUrl: 'http://169.254.169.254/latest/meta-data/' }),
    ).rejects.toBeInstanceOf(SsrfBlockedError);
  });
});

describe('Opportunity URL & Skills Gap Hono API integration', () => {
  it('rejects private IP SSRF jobUrl on POST /api/analyze/opportunity with 400 SSRF_BLOCKED', async () => {
    const app = createApp();
    const cookie = await createAuthedCookie(app);

    const res = await app.request('http://localhost/api/analyze/opportunity', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobUrl: 'http://127.0.0.1/admin' }),
    });

    expect(res.status).toBe(400);
    const body = (await res.json()) as { code?: string };
    expect(body.code).toBe('SSRF_BLOCKED');
  });

  it('creates a JobAnalysis via POST /api/analyze/opportunity and chains into POST /api/tools/skills-gap', async () => {
    const app = createApp();
    const cookie = await createAuthedCookie(app);

    const analyzeRes = await app.request('http://localhost/api/analyze/opportunity', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobTitle: 'Staff Frontend Engineer',
        companyName: 'Atelier Cloud',
        jobDescription: [
          'We are seeking a Staff Frontend Engineer to lead our TypeScript, React, Node.js, and PostgreSQL web platform.',
          'Responsibilities:',
          '- Architect accessible design systems with Tailwind CSS and Vitest coverage.',
          '- Collaborate with product and engineering leads on system reliability.',
          'Requirements:',
          '- 5+ years of experience building production TypeScript and React applications.',
          '- Strong background in Docker, REST APIs, and automated testing.',
        ].join('\n'),
      }),
    });

    expect(analyzeRes.status).toBe(201);
    const analyzeBody = (await analyzeRes.json()) as {
      jobAnalysis: { id: string; jobTitle: string; companyName: string };
    };
    expect(analyzeBody.jobAnalysis.id).toBeTruthy();

    const gapRes = await app.request('http://localhost/api/tools/skills-gap', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobAnalysisId: analyzeBody.jobAnalysis.id,
        locale: 'en',
      }),
    });

    expect(gapRes.status).toBe(200);
    const gapBody = (await gapRes.json()) as {
      weightedScore: number;
      evidenceItems: Array<{ skill: string; tier: string; status: string }>;
    };
    expect(typeof gapBody.weightedScore).toBe('number');
    expect(gapBody.weightedScore).toBeGreaterThanOrEqual(0);
    expect(gapBody.weightedScore).toBeLessThanOrEqual(100);
    expect(Array.isArray(gapBody.evidenceItems)).toBe(true);
    expect(gapBody.evidenceItems.length).toBeGreaterThan(0);
  });
});
