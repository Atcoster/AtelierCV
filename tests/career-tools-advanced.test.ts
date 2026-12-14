import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vite-plus/test';
import { auditCvQuality, analyzeSkillsGap, generateOutreachKit, verifyFactualIntegrity } from '@/lib/ai';
import { matchesBoundaryTerm } from '@/lib/ats';
import { closeDb, getDb } from '@/lib/db/client';
import { applicationsRepo, cvsRepo, jobAnalysesRepo, profilesRepo } from '@/lib/db/repositories';
import { clearRateLimitBuckets } from '@/lib/security/rate-limit';
import { redactPiiText } from '@/lib/security/sanitize';
import { applyTemplateToDesign, SAMPLE_DEMO_PROFILE } from '@/lib/templates';
import { createApp } from '@/server/app';
import { ATS_DISCLAIMER, CareerProfileSchema, JobAnalysisSchema } from '@/types';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-career-tools-adv-'));
const dbPath = path.join(tempDir, 'career-tools-advanced.db');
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

describe('Career Tools Security, Factual Guard & Boundary Matching', () => {
  it('preserves European salary ranges in redactPiiText while redacting phone numbers', () => {
    const redacted = redactPiiText('Offer: €120.000 - 140.000 total comp. Call +31 6 12345678 for details.');
    expect(redacted).toContain('Offer: €120.000 - 140.000');
    expect(redacted).toContain('Call [PHONE_REDACTED]');
    expect(redacted).not.toContain('12345678');
  });

  it('allows extraAllowedTerms in verifyFactualIntegrity while catching unverified employers and metrics', () => {
    const clean = verifyFactualIntegrity({
      generatedText: 'Staff Design Engineer discussing Linearis GmbH offer of CHF 140,000 and 120k base.',
      profile: SAMPLE_DEMO_PROFILE, extraAllowedTerms: ['Linearis GmbH', 'CHF 140,000', '120k'],
    });
    expect(clean.isGrounded).toBe(true);
    expect(clean.factualWarnings).toHaveLength(0);

    const dirty = verifyFactualIntegrity({ generatedText: 'Led rollout at Acme FakeCorp improving latency by 99.7%.', profile: SAMPLE_DEMO_PROFILE });
    expect(dirty.isGrounded).toBe(false);
    expect(dirty.factualWarnings.some((w) => w.includes('Acme FakeCorp'))).toBe(true);
    expect(dirty.factualWarnings.some((w) => w.includes('99.7%'))).toBe(true);
  });

  it('enforces word-boundary matching in analyzeSkillsGap and returns weightedScore + mustHaveStats', async () => {
    expect(matchesBoundaryTerm('google cloud', 'Go')).toBe(false);
    expect(matchesBoundaryTerm('react', 'C')).toBe(false);

    const profile = CareerProfileSchema.parse({
      ...SAMPLE_DEMO_PROFILE,
      summary: 'Built Google Cloud pipelines and React interfaces with TypeScript.',
      skills: [
        { id: 'sk-gc', name: 'Google Cloud', category: 'Cloud', proficiency: 'expert', sourceRefs: [] },
        { id: 'sk-re', name: 'React', category: 'Frontend', proficiency: 'expert', sourceRefs: [] },
        { id: 'sk-ts', name: 'TypeScript', category: 'Language', proficiency: 'expert', sourceRefs: [] },
      ],
    });
    const gap = await analyzeSkillsGap({
      profile, targetRole: 'Platform Engineer',
      jobDescription: 'Requirements:\n- Go and TypeScript production services\nNice to have:\n- Kubernetes',
    });
    expect(gap.missingSkills).toContain('Go');
    expect(gap.verifiedMatches).toContain('TypeScript');
    expect(gap.weightedScore).toBeGreaterThanOrEqual(0);
    expect(gap.mustHaveStats.total).toBeGreaterThanOrEqual(2);
    expect(gap.mustHaveStats.missing).toBeGreaterThanOrEqual(1);
  });

  it('preserves 2-arg totalChecks === 27 and 3-arg jobAnalysis coverage + disclaimer in auditCvQuality', () => {
    const design = applyTemplateToDesign('editorial-classic');
    const twoArg = auditCvQuality(SAMPLE_DEMO_PROFILE, design);
    expect(twoArg.totalChecks).toBe(27);
    expect(twoArg.checks).toHaveLength(27);
    expect(twoArg.disclaimer).toBe(ATS_DISCLAIMER);

    const jobAnalysis = JobAnalysisSchema.parse({
      id: 'job-adv-1', userId: 'u-1', jobTitle: 'Staff Design Engineer', companyName: 'Linearis GmbH',
      sourceUrl: null, rawDescription: 'TypeScript, React, Next.js, Kubernetes',
      analysis: {
        mustHaveSkills: ['TypeScript', 'React'], niceToHaveSkills: ['Kubernetes'], keywords: ['Next.js', 'WCAG'],
        requirements: [{ label: 'TypeScript and React', importance: 'must-have', category: 'technical' }],
      },
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    });
    const threeArg = auditCvQuality(SAMPLE_DEMO_PROFILE, design, { jobAnalysis });
    expect(threeArg.totalChecks).toBe(27);
    expect(threeArg.matchedKeywords).toEqual(expect.arrayContaining(['TypeScript', 'React']));
    expect(threeArg.keywordCoveragePercent).toBeGreaterThan(0);
    expect(threeArg.disclaimer).toBe(ATS_DISCLAIMER);
  });

  it('respects locale: es in generateOutreachKit without inventing salary benchmarks', async () => {
    const kit = await generateOutreachKit({
      profile: SAMPLE_DEMO_PROFILE, scenario: 'offer-negotiation', companyName: 'Linearis GmbH', targetRole: 'Staff Design Engineer', locale: 'es',
    });
    expect(kit.mode).toBe('deterministic-fallback');
    expect(kit.disclaimer).toContain('perfil verificado');
    expect(kit.primaryMessage.text).toContain('[oferta actual]');
    expect(kit.primaryMessage.text).toContain('[compensación objetivo]');
    expect(kit.primaryMessage.text).not.toMatch(/(?:[$€£]|CHF|EUR|USD)\s*\d/i);
    expect(kit.negotiationLevers?.length).toBeGreaterThan(0);
    expect(kit.factualWarnings).toHaveLength(0);
  });
});

describe('Hono Career Tools, Atomic Profile PATCH & Cross-Tenant 404 Isolation', () => {
  it('enforces 401 auth, 400 Zod validation, 200 outreach/PATCH semantics, and 404 cross-tenant isolation', async () => {
    const app = createApp();
    const call = (p: string, m: string, b: unknown, c?: string) => app.request(`http://localhost${p}`, jsonInit(m, b, c));
    expect((await call('/api/tools/outreach', 'POST', { scenario: 'recruiter-outreach' })).status).toBe(401);
    expect((await call('/api/profile', 'PATCH', { headline: 'New Headline' })).status).toBe(401);

    const userA = await createAuthSession(app, '/api/auth/demo', 200);
    expect((await call('/api/tools/outreach', 'POST', { scenario: 'invalid-mode' }, userA.cookie)).status).toBe(400);
    expect((await call('/api/profile', 'PATCH', { headline: 'Valid', unknownField: true }, userA.cookie)).status).toBe(400);

    const outreachRes = await call('/api/tools/outreach', 'POST', {
      scenario: 'offer-negotiation', locale: 'es', companyName: 'Linearis GmbH', targetRole: 'Staff Design Engineer',
    }, userA.cookie);
    expect(outreachRes.status).toBe(200);
    const outreachBody = (await outreachRes.json()) as { scenario: string; disclaimer: string; primaryMessage: { text: string } };
    expect(outreachBody.scenario).toBe('offer-negotiation');
    expect(outreachBody.disclaimer).toContain('perfil verificado');
    expect(outreachBody.primaryMessage.text).toContain('[oferta actual]');

    const beforeProfile = profilesRepo.getByUserId(userA.userId);
    const patchRes = await call('/api/profile', 'PATCH', { headline: 'Principal Design Systems Architect', addSkills: ['Rust', 'GraphQL'] }, userA.cookie);
    expect(patchRes.status).toBe(200);
    const patchBody = (await patchRes.json()) as {
      profile: { headline: string; workExperience: unknown[]; skills: Array<{ name: string }> };
      previous: { headline: string; summary: string }; completenessScore: number;
    };
    expect(patchBody.profile.headline).toBe('Principal Design Systems Architect');
    expect(patchBody.profile.workExperience).toHaveLength(beforeProfile?.profile.workExperience.length ?? -1);
    expect(patchBody.profile.skills.map((s) => s.name)).toEqual(expect.arrayContaining(['Rust', 'GraphQL']));
    expect(patchBody.previous.headline).toBe(beforeProfile?.profile.headline);
    expect(patchBody.completenessScore).toBeGreaterThan(0);

    const userB = await createAuthSession(app, '/api/auth/register', 201, { name: 'Tenant B', email: 'tenant-b@atelier.test', password: 'StrongPassword123!' });
    const [aProfileId, aCvId] = [beforeProfile?.id ?? '', cvsRepo.listByUser(userA.userId)[0]?.id ?? ''];
    const [aJobId, aAppId] = [jobAnalysesRepo.listByUser(userA.userId)[0]?.id ?? '', applicationsRepo.listByUser(userA.userId)[0]?.id ?? ''];
    expect([aProfileId, aCvId, aJobId, aAppId].every(Boolean)).toBe(true);

    const idorProbes: Array<[string, string, Record<string, unknown>]> = [
      ['/api/tools/outreach', 'POST', { scenario: 'recruiter-outreach', profileId: aProfileId }],
      ['/api/tools/outreach', 'POST', { scenario: 'recruiter-outreach', jobAnalysisId: aJobId }],
      ['/api/tools/outreach', 'POST', { scenario: 'recruiter-outreach', applicationId: aAppId }],
      ['/api/tools/quality-check', 'POST', { profileId: aProfileId }],
      ['/api/tools/quality-check', 'POST', { cvId: aCvId }],
      ['/api/tools/quality-check', 'POST', { jobAnalysisId: aJobId }],
      ['/api/profile', 'PATCH', { profileId: aProfileId, headline: 'Cross-Tenant Hijack' }],
    ];
    for (const [endpoint, method, payload] of idorProbes) {
      expect((await call(endpoint, method, payload, userB.cookie)).status).toBe(404);
    }
  });
});
