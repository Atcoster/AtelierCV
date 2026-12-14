import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';
import { CoverLetterContentSchema } from '@/types';
import { runEditorAssistant } from '@/lib/ai';
import { hashPassword } from '@/lib/auth/password';
import { closeDb, getDb } from '@/lib/db/client';
import { coverLettersRepo, cvsRepo, usersRepo } from '@/lib/db/repositories';
import { applyTemplateToDesign, SAMPLE_DEMO_PROFILE } from '@/lib/templates';
import { createApp } from '@/server/app';

describe('Wave B proactive AI co-pilot endpoints & locale context', () => {
  let tmpDir: string;
  let ownerCookie = '';
  let otherCookie = '';
  let ownerId = '';
  let cvId = '';
  let letterId = '';

  const suffix = Date.now();
  const ownerEmail = `wave-b-owner-${suffix}@example.com`;
  const otherEmail = `wave-b-other-${suffix}@example.com`;

  beforeAll(async () => {
    closeDb();
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ateliercv-wave-b-'));
    process.env.DATABASE_PATH = path.join(tmpDir, 'test.db');
    process.env.STORAGE_DIR = path.join(tmpDir, 'storage');
    process.env.AUTH_MODE = 'accounts';
    process.env.SESSION_SECRET = 'wave-b-secret-material-at-least-32-chars-long';
    process.env.APP_ENCRYPTION_KEY = 'wave-b-encrypt-material-at-least-32-chars-long';

    getDb();
    const owner = usersRepo.create({
      email: ownerEmail,
      name: 'Wave B Owner',
      passwordHash: hashPassword('StrongPass!23'),
    });
    ownerId = owner.id;
    usersRepo.create({
      email: otherEmail,
      name: 'Wave B Other',
      passwordHash: hashPassword('StrongPass!23'),
    });

    const cv = cvsRepo.create(owner.id, {
      title: 'Staff CV',
      targetRole: 'Staff Design Engineer',
      targetCompany: 'Linearis',
      templateId: 'editorial-classic',
      profileSnapshot: SAMPLE_DEMO_PROFILE,
      designConfig: {
        ...applyTemplateToDesign('editorial-classic'),
        documentLocale: 'es',
      },
    });
    cvId = cv.id;

    const letter = coverLettersRepo.create(owner.id, {
      cvId: cv.id,
      title: 'Linearis Cover Letter',
      companyName: 'Linearis',
      roleTitle: 'Staff Design Engineer',
      content: CoverLetterContentSchema.parse({
        documentLocale: 'es',
        openingParagraph: 'I worked on frontend platforms and design systems for enterprise web applications.',
        bodyParagraphs: ['Helped teams migrate React components to TypeScript.'],
        closingParagraph: 'Thank you for reviewing my application.',
      }),
    });
    letterId = letter.id;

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

  it('assists individual cover-letter paragraphs cleanly and isolates tenants', async () => {
    const app = createApp();
    const res = await app.request(`http://localhost/api/cover-letters/${letterId}/assist`, {
      method: 'POST',
      headers: {
        Cookie: ownerCookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'make_impactful',
        paragraphText: 'I helped teams migrate React components and dashboards in production.',
      }),
    });
    expect(res.status).toBe(200);
    const data = (await res.json()) as { suggestions: Array<{ text: string }> };
    expect(data.suggestions.length).toBeGreaterThan(0);

    const tooShort = await app.request(`http://localhost/api/cover-letters/${letterId}/assist`, {
      method: 'POST',
      headers: {
        Cookie: ownerCookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'make_shorter', paragraphText: 'Hi' }),
    });
    expect(tooShort.status).toBe(400);

    const forbidden = await app.request(`http://localhost/api/cover-letters/${letterId}/assist`, {
      method: 'POST',
      headers: {
        Cookie: otherCookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'make_shorter',
        paragraphText: 'Long enough paragraph text to attempt unauthorized access.',
      }),
    });
    expect(forbidden.status).toBe(404);
  });

  it('runs POST /api/cvs/:id/ats cleanly and supports documentLocale inside runEditorAssistant', async () => {
    const app = createApp();
    const atsRes = await app.request(`http://localhost/api/cvs/${cvId}/ats`, {
      method: 'POST',
      headers: {
        Cookie: ownerCookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    expect(atsRes.status).toBe(200);
    const atsBody = (await atsRes.json()) as { report: { score: number } };
    expect(atsBody.report.score).toBeGreaterThan(20);

    const assist = await runEditorAssistant({
      action: 'improve_summary',
      profile: SAMPLE_DEMO_PROFILE,
      userId: ownerId,
      section: 'summary',
      inputText: SAMPLE_DEMO_PROFILE.summary,
      documentLocale: 'es',
    });
    expect(assist.suggestions.length).toBeGreaterThan(0);
  });
});
