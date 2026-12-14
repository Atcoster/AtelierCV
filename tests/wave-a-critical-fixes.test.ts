import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';
import { CareerProfileSchema, type CareerProfile } from '@/types';
import { hashPassword } from '@/lib/auth/password';
import { closeDb, getDb } from '@/lib/db/client';
import { cvsRepo, usersRepo } from '@/lib/db/repositories';
import { applyTemplateToDesign, SAMPLE_DEMO_PROFILE } from '@/lib/templates';
import { EDITOR_AI_ACTIONS } from '@/lib/ai';
import {
  applyAiSuggestionPatch,
  READ_ONLY_AI_ACTIONS,
} from '@/components/editor/panels/ai-apply-helpers';
import { isTopModalLayer, registerModalLayer } from '@/components/ui/focus-trap';
import { createApp } from '@/server/app';

describe('Wave A critical AI, focus-trap, and endpoint fixes', () => {
  let tmpDir: string;
  let cookie = '';
  let cvId = '';
  const suffix = Date.now();
  const email = `wave-a-${suffix}@example.com`;

  beforeAll(async () => {
    closeDb();
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ateliercv-wave-a-'));
    process.env.DATABASE_PATH = path.join(tmpDir, 'test.db');
    process.env.STORAGE_DIR = path.join(tmpDir, 'storage');
    process.env.AUTH_MODE = 'accounts';
    process.env.SESSION_SECRET = 'wave-a-secret-material-at-least-32-chars-long';
    process.env.APP_ENCRYPTION_KEY = 'wave-a-encrypt-material-at-least-32-chars-long';

    getDb();
    const user = usersRepo.create({
      email,
      name: 'Wave A User',
      passwordHash: hashPassword('StrongPass!23'),
    });
    const cv = cvsRepo.create(user.id, {
      title: 'Wave A Test CV',
      templateId: 'editorial-classic',
      profileSnapshot: SAMPLE_DEMO_PROFILE,
      designConfig: applyTemplateToDesign('editorial-classic'),
    });
    cvId = cv.id;

    const app = createApp();
    const loginRes = await app.request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'StrongPass!23' }),
    });
    cookie = (loginRes.headers.get('Set-Cookie') ?? '').split(';')[0] ?? '';
  });

  afterAll(() => {
    closeDb();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('prevents read-only insight actions and find_relevant_skills from overwriting Summary', () => {
    let currentProfile: CareerProfile = CareerProfileSchema.parse({
      summary: 'Original executive summary that must never be lost.',
      skills: [{ id: 's-1', name: 'TypeScript', level: 'proficient' }],
    });
    const ref: { current: CareerProfile } = { current: currentProfile };
    const applyPatch = (next: CareerProfile) => {
      currentProfile = next;
      ref.current = next;
    };
    const t = (key: string) => key;

    for (const actionId of READ_ONLY_AI_ACTIONS) {
      const res = applyAiSuggestionPatch(
        'Advice output text',
        'summary',
        actionId,
        ref,
        applyPatch,
        t,
      );
      expect(res.applied).toBe(false);
      expect(currentProfile.summary).toBe('Original executive summary that must never be lost.');
    }

    const skillsRes = applyAiSuggestionPatch(
      'Playwright, SQLite, Accessibility',
      'summary',
      'find_relevant_skills',
      ref,
      applyPatch,
      t,
    );
    expect(skillsRes.applied).toBe(true);
    expect(currentProfile.summary).toBe('Original executive summary that must never be lost.');
    expect(currentProfile.skills.map((s) => s.name)).toContain('Playwright');
  });

  it('tracks stacked modal layers cleanly so nested ConfirmDialog unlocks keyboard nav', () => {
    const drawerId = Symbol('drawer');
    const confirmId = Symbol('confirm');

    const cleanupDrawer = registerModalLayer(drawerId);
    expect(isTopModalLayer(drawerId)).toBe(true);

    const cleanupConfirm = registerModalLayer(confirmId);
    expect(isTopModalLayer(drawerId)).toBe(false);
    expect(isTopModalLayer(confirmId)).toBe(true);

    cleanupConfirm();
    expect(isTopModalLayer(drawerId)).toBe(true);

    cleanupDrawer();
    expect(isTopModalLayer(drawerId)).toBe(false);
  });

  it('accepts make_impactful on POST /api/cvs/:id/ai-assist (no HTTP 400)', async () => {
    expect(EDITOR_AI_ACTIONS).toContain('make_impactful');
    const app = createApp();
    const res = await app.request(`http://localhost/api/cvs/${cvId}/ai-assist`, {
      method: 'POST',
      headers: {
        Cookie: cookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'make_impactful',
        section: 'workExperience',
        inputText: 'Helped build APIs and maintained dashboards for users.',
      }),
    });
    expect(res.status).toBe(200);
    const data = (await res.json()) as { suggestions?: unknown[] };
    expect(Array.isArray(data.suggestions)).toBe(true);
  });
});
