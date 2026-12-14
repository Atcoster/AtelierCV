import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vite-plus/test';
import { runCvQualityFix } from '@/lib/ai';
import { closeDb, getDb } from '@/lib/db/client';
import { cvsRepo, profilesRepo } from '@/lib/db/repositories';
import { clearRateLimitBuckets } from '@/lib/security/rate-limit';
import { applyTemplateToDesign, SAMPLE_DEMO_PROFILE } from '@/lib/templates';
import { createApp } from '@/server/app';
import { CareerProfileSchema, CVDesignConfigSchema } from '@/types';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-quality-fix-'));
const dbPath = path.join(tempDir, 'quality-auto-fix.db');
let savedDbPath: string | undefined;

beforeAll(() => {
  savedDbPath = process.env.ATELIER_DB_PATH;
  process.env.ATELIER_DB_PATH = dbPath;
  getDb();
});

afterEach(() => clearRateLimitBuckets());

afterAll(() => {
  closeDb();
  if (savedDbPath === undefined) delete process.env.ATELIER_DB_PATH;
  else process.env.ATELIER_DB_PATH = savedDbPath;
  fs.rmSync(tempDir, { recursive: true, force: true });
});

function jsonInit(method: string, body: unknown, cookie?: string): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body) };
}

async function createAuthSession(app: ReturnType<typeof createApp>, endpoint: string, status: number, payload?: Record<string, string>) {
  const res = await app.request(`http://localhost${endpoint}`, payload ? jsonInit('POST', payload) : { method: 'POST' });
  expect(res.status).toBe(status);
  const cookie = (res.headers.get('Set-Cookie') ?? '').split(';')[0] ?? '';
  expect(cookie).toContain('atelier_session=');
  const body = (await res.json()) as { user: { id: string } };
  return { userId: body.user.id, cookie };
}

function buildMessyProfile() {
  return CareerProfileSchema.parse({
    ...SAMPLE_DEMO_PROFILE,
    headline: '',
    summary:
      'I am a passionate and dynamic engineer recieve feedback on enterprise applications, web applications, cloud applications, and internal applications. I worked on platform tooling.',
    workExperience: [
      {
        id: 'work-old',
        company: 'EarlyCorp',
        role: 'Junior Developer',
        startDate: 'Jan 2018',
        endDate: '2020',
        isCurrent: false,
        summary: 'During my work at EarlyCorp I was responsible for building web applications and experiance dashboards.',
        highlights: [],
        technologies: ['TypeScript', 'React'],
        metrics: [],
        sourceRefs: [],
      },
      {
        id: 'work-new',
        company: 'NowCorp',
        role: 'Senior Frontend Engineer',
        startDate: '2021-03',
        endDate: 'Present',
        isCurrent: true,
        summary: '',
        highlights: [
          'I worked on React applications and TypeScript tooling across enterprise applications.',
          'I worked on React applications and TypeScript tooling across enterprise applications.',
          'I was responsible for accessibility audits in React applications.',
        ],
        technologies: ['TypeScript', 'React'],
        metrics: [],
        sourceRefs: [],
      },
    ],
  });
}

describe('Quality Auto-Fix Engine (Deterministic + Inline Mutations)', () => {
  it('fixes structure, voice, weak verbs, cliches, repetition, typos, and design without inventing numbers', async () => {
    const messy = buildMessyProfile();
    const baseDesign = applyTemplateToDesign('editorial-classic');
    const tightDesign = CVDesignConfigSchema.parse({
      ...baseDesign,
      atsFriendlyMode: false,
      typography: { ...baseDesign.typography, fontSizePt: 8.5, lineHeight: 1.1 },
      layout: { ...baseDesign.layout, columns: 2, marginsMm: { top: 8, right: 8, bottom: 8, left: 8 } },
    });

    const beforeNumbers = new Set(JSON.stringify(messy).match(/\d+/g) ?? []);
    const res = await runCvQualityFix({ profile: messy, designConfig: tightDesign, checkIds: 'all-safe', locale: 'en' });

    expect(res.mode).toBe('deterministic');
    expect(res.changes.length).toBeGreaterThanOrEqual(5);
    expect(res.afterScore).toBeGreaterThan(res.beforeScore);
    expect(res.updatedProfile.workExperience[0]?.id).toBe('work-new');
    expect(res.updatedProfile.workExperience[1]?.highlights.length).toBeGreaterThan(0);
    expect(res.updatedDesignConfig.atsFriendlyMode).toBe(true);
    expect(res.updatedDesignConfig.typography.fontSizePt).toBeGreaterThanOrEqual(10);
    expect(res.updatedDesignConfig.layout.marginsMm.top).toBeGreaterThanOrEqual(14);
    expect(res.updatedProfile.summary).not.toMatch(/\b(?:I am|passionate|dynamic|recieve)\b/i);
    expect(res.updatedProfile.summary).toMatch(/\bEngineer\b/);
    expect(JSON.stringify(res.updatedProfile)).toContain('React');
    expect(JSON.stringify(res.updatedProfile)).toContain('TypeScript');

    const afterProse = [
      res.updatedProfile.headline,
      res.updatedProfile.summary,
      ...res.updatedProfile.workExperience.flatMap((w) => [w.summary, ...w.highlights]),
    ].join(' ');
    for (const num of afterProse.match(/\d+/g) ?? []) {
      expect(beforeNumbers.has(num)).toBe(true);
    }
  });

  it('supports inline contact, update-bullet, add-achievement, add-skills, and exact restore', async () => {
    const base = buildMessyProfile();
    const design = applyTemplateToDesign('editorial-classic');

    const c = await runCvQualityFix({ profile: base, designConfig: design, inlineFix: { kind: 'contact', phone: '+31 6 12345678', linkedin: 'https://linkedin.com/in/test-dev' } });
    expect(c.updatedProfile.personalDetails.phone).toBe('+31 6 12345678');
    expect(c.updatedProfile.personalDetails.linkedinUrl).toBe('https://linkedin.com/in/test-dev');

    const b = await runCvQualityFix({ profile: c.updatedProfile, designConfig: design, inlineFix: { kind: 'update-bullet', workId: 'work-new', bulletIndex: 0, text: 'Reduced LCP latency by 42% across React dashboard' } });
    expect(b.updatedProfile.workExperience.find((w) => w.id === 'work-new')?.metrics).toContain('42%');

    const a1 = await runCvQualityFix({ profile: b.updatedProfile, designConfig: design, inlineFix: { kind: 'add-achievement', title: 'LCP Cutover', description: 'Improved page speed by 42%' } });
    expect(a1.updatedProfile.keyAchievements?.[0]?.icon).toBe('trophy');
    const a2 = await runCvQualityFix({ profile: a1.updatedProfile, designConfig: design, inlineFix: { kind: 'add-achievement', title: 'lcp cutover', description: 'Duplicate ignored' } });
    expect(a2.updatedProfile.keyAchievements).toHaveLength(1);

    const sk = await runCvQualityFix({ profile: a2.updatedProfile, designConfig: design, inlineFix: { kind: 'add-skills', skills: ['Playwright', 'TypeScript'] } });
    expect(sk.updatedProfile.skills.some((s) => s.name === 'Playwright')).toBe(true);

    const restored = await runCvQualityFix({ profile: sk.updatedProfile, designConfig: design, inlineFix: { kind: 'restore', previousProfile: base, previousDesignConfig: design } });
    expect(restored.mode).toBe('restored');
    expect(restored.updatedProfile.personalDetails.phone).toBe(base.personalDetails.phone);
    expect(restored.updatedProfile.workExperience).toEqual(base.workExperience);
  });
});

describe('POST /api/tools/quality-fix API, Persistence & Cross-Tenant Isolation', () => {
  it('enforces 401, 400, 404 IDOR, 200 CV + syncProfile persistence, and restore undo', async () => {
    const app = createApp();
    const call = (p: string, b: unknown, c?: string) => app.request(`http://localhost${p}`, jsonInit('POST', b, c));

    expect((await call('/api/tools/quality-fix', { checkIds: 'all-safe' })).status).toBe(401);

    const userA = await createAuthSession(app, '/api/auth/demo', 200);
    expect((await call('/api/tools/quality-fix', { inlineFix: { kind: 'contact', phone: 123 } }, userA.cookie)).status).toBe(400);

    const messy = buildMessyProfile();
    const profileA = profilesRepo.getByUserId(userA.userId)!;
    const cvA = cvsRepo.create(userA.userId, { title: 'Fix Target CV', templateId: 'editorial-classic', profileSnapshot: messy, designConfig: applyTemplateToDesign('editorial-classic') });

    const userB = await createAuthSession(app, '/api/auth/register', 201, { name: 'Tenant B Fix', email: 'tenant-b-fix@atelier.test', password: 'StrongPassword123!' });
    expect((await call('/api/tools/quality-fix', { cvId: cvA.id, checkIds: 'all-safe' }, userB.cookie)).status).toBe(404);
    expect((await call('/api/tools/quality-fix', { profileId: profileA.id, checkIds: 'all-safe' }, userB.cookie)).status).toBe(404);

    const fixRes = await call('/api/tools/quality-fix', { cvId: cvA.id, profileId: profileA.id, checkIds: 'all-safe', syncProfile: true }, userA.cookie);
    expect(fixRes.status).toBe(200);
    const fixBody = (await fixRes.json()) as {
      afterScore: number; beforeScore: number; syncedProfile: boolean; atsScore: number;
      previousProfile: unknown; previousDesignConfig: unknown; updatedProfile: { summary: string };
    };
    expect(fixBody.syncedProfile).toBe(true);
    expect(fixBody.afterScore).toBeGreaterThan(fixBody.beforeScore);
    expect(typeof fixBody.atsScore).toBe('number');
    expect(cvsRepo.getById(cvA.id, userA.userId)?.profileSnapshot.summary).toBe(fixBody.updatedProfile.summary);
    expect(profilesRepo.getById(userA.userId, profileA.id)?.profile.summary).toBe(fixBody.updatedProfile.summary);

    const undoRes = await call('/api/tools/quality-fix', {
      cvId: cvA.id, profileId: profileA.id, syncProfile: true,
      inlineFix: { kind: 'restore', previousProfile: fixBody.previousProfile, previousDesignConfig: fixBody.previousDesignConfig },
    }, userA.cookie);
    expect(undoRes.status).toBe(200);
    expect(cvsRepo.getById(cvA.id, userA.userId)?.profileSnapshot.summary).toBe(messy.summary);
    expect(profilesRepo.getById(userA.userId, profileA.id)?.profile.summary).toBe(messy.summary);
  });
});
