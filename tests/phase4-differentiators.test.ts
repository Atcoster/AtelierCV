import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';
import { UserSettingsSchema } from '@/types';
import { buildQuickProfileFromText, evaluateAtsCompatibility, lintBulletText } from '@/lib/ats';
import { createApp } from '@/server/app';
import { hashPassword } from '@/lib/auth/password';
import { closeDb, getDb } from '@/lib/db/client';
import { cvsRepo, usersRepo } from '@/lib/db/repositories';
import { exportCvToHtml } from '@/lib/export';
import { applyTemplateToDesign, SAMPLE_DEMO_PROFILE } from '@/lib/templates';
import { resolvePrivacyReceiptMode } from '@/components/layout/privacy-receipt-banner';

describe('Phase 4 differentiators & privacy safeguards', () => {
  let tmpDir: string;
  let ownerCookie: string;
  let otherCookie: string;
  let ownerId: string;
  let ownerCvId: string;

  const uniqueSuffix = Date.now();
  const ownerEmail = `phase4-owner-${uniqueSuffix}@example.com`;
  const otherEmail = `phase4-other-${uniqueSuffix}@example.com`;

  beforeAll(async () => {
    closeDb();
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ateliercv-phase4-'));
    process.env.DATABASE_PATH = path.join(tmpDir, 'test.db');
    process.env.STORAGE_DIR = path.join(tmpDir, 'storage');
    process.env.AUTH_MODE = 'accounts';
    process.env.SESSION_SECRET = 'phase4-secret-material-at-least-32-chars-long';
    process.env.APP_ENCRYPTION_KEY = 'phase4-encrypt-material-at-least-32-chars-long';

    getDb();
    const owner = usersRepo.create({
      email: ownerEmail,
      name: 'Owner User',
      passwordHash: hashPassword('StrongPass!23'),
    });
    ownerId = owner.id;
    usersRepo.create({
      email: otherEmail,
      name: 'Other User',
      passwordHash: hashPassword('StrongPass!23'),
    });

    const cv = cvsRepo.create(owner.id, {
      title: 'Staff Systems CV',
      targetRole: 'Staff Design Engineer',
      targetCompany: 'Linearis',
      templateId: 'editorial-classic',
      profileSnapshot: SAMPLE_DEMO_PROFILE,
      designConfig: applyTemplateToDesign('editorial-classic'),
    });
    ownerCvId = cv.id;

    const app = createApp();
    const loginOwner = await app.request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: ownerEmail, password: 'StrongPass!23' }),
    });
    ownerCookie = (loginOwner.headers.get('Set-Cookie') ?? '').split(';')[0] ?? '';

    const loginOther = await app.request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: otherEmail, password: 'StrongPass!23' }),
    });
    otherCookie = (loginOther.headers.get('Set-Cookie') ?? '').split(';')[0] ?? '';
  });

  afterAll(() => {
    closeDb();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('exports self-contained single-file HTML portfolio with strict escaping and zero external requests', () => {
    const baseCv = cvsRepo.getById(ownerCvId, ownerId)!;
    const mutated = {
      ...baseCv,
      profileSnapshot: {
        ...baseCv.profileSnapshot,
        headline: '<script>alert(1)</script> Architect',
        personalDetails: {
          ...baseCv.profileSnapshot.personalDetails,
          website: 'javascript:alert(2)',
        },
      },
      designConfig: {
        ...baseCv.designConfig,
        documentLocale: 'es' as const,
        colors: {
          ...baseCv.designConfig.colors,
          primary: 'red; }</style><script>alert(3)</script>',
        },
      },
    };

    const html = exportCvToHtml(mutated);
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('<html lang="es-ES">');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('javascript:alert(2)');
    expect(html).not.toContain('<script>alert(3)</script>');
    expect(html).not.toMatch(/fonts\.googleapis\.com|<script\b/i);
  });

  it('serves POST /api/cvs/:id/export?format=html with private CSP headers and blocks cross-tenant access', async () => {
    const app = createApp();

    const okRes = await app.request(`http://localhost/api/cvs/${ownerCvId}/export?format=html`, {
      method: 'POST',
      headers: { Cookie: ownerCookie },
    });
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get('content-type')).toContain('text/html');
    expect(okRes.headers.get('content-disposition')).toContain('.html');
    expect(okRes.headers.get('cache-control')).toBe('private, no-store');
    expect(await okRes.text()).toContain('<!DOCTYPE html>');

    const denied = await app.request(`http://localhost/api/cvs/${ownerCvId}/export?format=html`, {
      method: 'POST',
      headers: { Cookie: otherCookie },
    });
    expect(denied.status).toBe(404);
  });

  it('duplicates & translates a CV via POST /api/cvs/:id/translate while keeping the source intact', async () => {
    const app = createApp();

    const res = await app.request(`http://localhost/api/cvs/${ownerCvId}/translate`, {
      method: 'POST',
      headers: {
        Cookie: ownerCookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ targetLocale: 'fr', duplicate: true }),
    });
    expect(res.status).toBe(201);
    const body = (await res.json()) as {
      cv: { id: string; title: string; designConfig: { documentLocale: string } };
      mode: string;
    };
    expect(body.cv.id).not.toBe(ownerCvId);
    expect(body.cv.designConfig.documentLocale).toBe('fr');

    const forbidden = await app.request(`http://localhost/api/cvs/${ownerCvId}/translate`, {
      method: 'POST',
      headers: {
        Cookie: otherCookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ targetLocale: 'de', duplicate: true }),
    });
    expect(forbidden.status).toBe(404);
  });

  it('parses browser-local pasted resume text cleanly for instant ATS & bullet scoring', () => {
    const profile = buildQuickProfileFromText(
      `Jane Doe
jane@example.com | https://linkedin.com/in/janedoe
Skills: TypeScript, React, SQLite, PlayWright
- Architected caching engine cutting API latency by 48% across 12 services.
- Responsible for legacy queue migration.`,
      'Staff Engineer',
    );

    expect(profile.personalDetails.email).toBe('jane@example.com');
    expect(profile.skills.map((s) => s.name)).toContain('TypeScript');
    expect(profile.workExperience[0]?.highlights).toHaveLength(2);

    const ats = evaluateAtsCompatibility({
      profile,
      designConfig: applyTemplateToDesign('editorial-classic'),
      targetRole: 'Staff Engineer',
    });
    expect(ats.report.score).toBeGreaterThan(40);
    expect(lintBulletText(profile.workExperience[0]!.highlights[0]!).status).toBe('strong');
    expect(lintBulletText(profile.workExperience[0]!.highlights[1]!).flags).toContain('weakVerb');
  });

  it('accurately resolves privacy receipt posture across all 4 runtime modes', () => {
    const baseSettings = UserSettingsSchema.parse({
      userId: 'user-test-1',
      updatedAt: '2026-01-01T00:00:00.000Z',
      privacyRedactPii: true,
    });
    expect(resolvePrivacyReceiptMode(baseSettings, { provider: 'deterministic', isExternal: false })).toBe('offline-rules');
    expect(resolvePrivacyReceiptMode(baseSettings, { provider: 'local', isExternal: true })).toBe('local-llm');
    expect(resolvePrivacyReceiptMode(baseSettings, { provider: 'openai', isExternal: true })).toBe('cloud-redacted');
    expect(
      resolvePrivacyReceiptMode(
        { ...baseSettings, privacyRedactPii: false },
        { provider: 'gemini', isExternal: true },
      ),
    ).toBe('cloud-unredacted');
  });
});
