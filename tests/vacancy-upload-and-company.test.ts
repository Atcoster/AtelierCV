import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import { closeDb, getDb } from '@/lib/db/client';
import { analyzeCompanyWebsite } from '@/lib/intelligence';
import { clearRateLimitBuckets } from '@/lib/security/rate-limit';
import { createApp } from '@/server/app';
import { mockPinnedHttp } from './helpers/mock-http';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-vacancy-upload-'));
const dbPath = path.join(tempDir, 'vacancy-upload.db');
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

describe('Vacancy Upload, Company Style Extraction & Cover Letter Accent', () => {
  it('enforces auth (401) on POST /api/analyze/opportunity', async () => {
    const app = createApp();
    const res = await app.request('http://localhost/api/analyze/opportunity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobTitle: 'Staff Engineer' }),
    });
    expect(res.status).toBe(401);
  });

  it('accepts multipart .txt vacancy upload (201) and returns extracted skills, keywords, and palette', async () => {
    const app = createApp();
    const cookie = await createAuthedCookie(app);
    const vacancyText = [
      'Senior Frontend Engineer — Northstar Ledger',
      'Location: Amsterdam (Hybrid)',
      'Seeking a Senior Frontend Engineer with 5+ years of experience in TypeScript, React, Tailwind CSS, and WCAG accessibility.',
      'Responsibilities: Architect design systems, mentor engineers, and ship high-contrast editorial web applications.',
    ].join('\n');

    const form = new FormData();
    form.append('file', new File([vacancyText], 'senior-frontend-vacancy.txt', { type: 'text/plain' }));
    form.append('jobTitle', 'Senior Frontend Engineer');
    form.append('companyName', 'Northstar Ledger');

    const res = await app.request('http://localhost/api/analyze/opportunity', {
      method: 'POST',
      headers: { Cookie: cookie },
      body: form,
    });
    expect(res.status).toBe(201);

    const body = (await res.json()) as {
      uploadedFileName: string | null;
      jobAnalysis: { id: string; jobTitle: string; companyName: string };
      designRecommendation: { recommendedTemplateId: string; recommendedPalette: { accent: string } };
      vacancyDetails: { keywords: string[]; requiredSkills: string[] };
    };
    expect(body.uploadedFileName).toBe('senior-frontend-vacancy.txt');
    expect(body.jobAnalysis.id).toBeTruthy();
    expect(body.jobAnalysis.jobTitle).toContain('Senior Frontend Engineer');
    expect(body.jobAnalysis.companyName).toContain('Northstar Ledger');
    expect(body.vacancyDetails.keywords.length + body.vacancyDetails.requiredSkills.length).toBeGreaterThan(0);
    expect(body.designRecommendation.recommendedTemplateId).toBeTruthy();
    expect(body.designRecommendation.recommendedPalette.accent).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });

  it('rejects unsupported .exe and .html uploads with 400', async () => {
    const app = createApp();
    const cookie = await createAuthedCookie(app);
    for (const [name, content, type] of [
      ['installer.exe', 'MZ-binary-payload-not-allowed', 'application/octet-stream'],
      ['posting.html', '<html><body><h1>Senior Engineer</h1></body></html>', 'text/html'],
    ] as const) {
      const form = new FormData();
      form.append('file', new File([content], name, { type }));
      const res = await app.request('http://localhost/api/analyze/opportunity', {
        method: 'POST',
        headers: { Cookie: cookie },
        body: form,
      });
      expect(res.status).toBe(400);
      expect(((await res.json()) as { code?: string }).code).toBe('UNSUPPORTED_FILE');
    }
  });

  it('blocks SSRF private IP companyUrl (http://127.0.0.1/admin) with 400 SSRF_BLOCKED', async () => {
    const app = createApp();
    const cookie = await createAuthedCookie(app);
    const res = await app.request('http://localhost/api/analyze/opportunity', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobTitle: 'Security Engineer',
        companyName: 'Internal Corp',
        jobDescription: 'Design secure cloud APIs with TypeScript and Node.js.',
        companyUrl: 'http://127.0.0.1/admin',
      }),
    });
    expect(res.status).toBe(400);
    expect(((await res.json()) as { code?: string }).code).toBe('SSRF_BLOCKED');
  });

  it('extracts normalized RGB/RGBA CSS brand colors while skipping transparent rgba values', async () => {
    mockPinnedHttp(() => ({
      status: 200,
      headers: { 'Content-Type': 'text/html' },
      body: '<html><head><title>Brand Studio</title><style>:root{--brand-primary:rgb(30, 58, 138);--accent:rgba(15, 118, 110, 0.9);--ghost:rgba(220, 38, 38, 0);}</style></head><body>Enterprise software</body></html>',
    }));
    const result = await analyzeCompanyWebsite({
      companyName: 'Brand Studio',
      companyUrl: 'https://93.184.216.34/',
    });
    expect(result.visualHints.extractedHexTokens).toContain('#1E3A8A');
    expect(result.visualHints.extractedHexTokens).toContain('#0F766E');
    expect(result.visualHints.extractedHexTokens).not.toContain('#DC2626');
  });

  it('saves valid cover letter accentColor (#1E3A8A) with jobAnalysisId and rejects invalid hex (red -> 400)', async () => {
    const app = createApp();
    const cookie = await createAuthedCookie(app);
    const analysisRes = await app.request('http://localhost/api/analyze/opportunity', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobTitle: 'Product Designer',
        companyName: 'Cobalt Press',
        jobDescription: 'Build editorial systems with Figma, typography, and accessible web standards.',
      }),
    });
    expect(analysisRes.status).toBe(201);
    const { jobAnalysis } = (await analysisRes.json()) as { jobAnalysis: { id: string } };

    const validRes = await app.request('http://localhost/api/cover-letters/generate', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobAnalysisId: jobAnalysis.id, accentColor: '#1E3A8A' }),
    });
    expect(validRes.status).toBe(201);
    const validBody = (await validRes.json()) as {
      coverLetter: { jobAnalysisId: string | null; content: { accentColor?: string } };
    };
    expect(validBody.coverLetter.jobAnalysisId).toBe(jobAnalysis.id);
    expect(validBody.coverLetter.content.accentColor).toBe('#1E3A8A');

    const invalidRes = await app.request('http://localhost/api/cover-letters/generate', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobAnalysisId: jobAnalysis.id, accentColor: 'red' }),
    });
    expect(invalidRes.status).toBe(400);
  });
});
