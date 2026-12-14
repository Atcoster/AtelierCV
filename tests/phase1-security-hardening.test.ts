import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import JSZip from 'jszip';
import { getAuthMode, getOrCreateLocalStudioUser, LOCAL_STUDIO_EMAIL } from '@/lib/auth/mode';
import { hashPassword } from '@/lib/auth/password';
import { closeDb, getDb } from '@/lib/db/client';
import { cvsRepo, usersRepo } from '@/lib/db/repositories';
import { readZipEntryWithLimit, assertSafeZipArchiveSize } from '@/lib/parsers/zip-stream-guard';
import { validateLocalLlmBaseUrl } from '@/lib/security/local-llm-url';
import { applyTemplateToDesign, SAMPLE_DEMO_PROFILE } from '@/lib/templates';
import { createApp } from '@/server/app';
import { resolveInternalPrintOrigins } from '@/server/route-helpers';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-phase1-sec-'));
const originalEnv = { ...process.env };

beforeAll(() => {
  process.env.ATELIER_DB_PATH = path.join(tempDir, 'phase1-security.db');
  getDb();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

afterAll(() => {
  closeDb();
  process.env = originalEnv;
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('Phase 1 Security Hardening', () => {
  it('[H-01] defaults getAuthMode() to accounts in production and avoids adopting multi-user accounts in local mode', () => {
    vi.stubEnv('AUTH_MODE', '');
    vi.stubEnv('VITEST', '');
    vi.stubEnv('NODE_ENV', 'production');
    expect(getAuthMode()).toBe('accounts');

    vi.stubEnv('AUTH_MODE', 'local');
    expect(getAuthMode()).toBe('local');

    usersRepo.create({
      email: 'alice-multi@atelier.test',
      name: 'Alice',
      passwordHash: hashPassword('StrongPass123!'),
    });
    usersRepo.create({
      email: 'bob-multi@atelier.test',
      name: 'Bob',
      passwordHash: hashPassword('StrongPass123!'),
    });

    const localUser = getOrCreateLocalStudioUser();
    expect(localUser.email).toBe(LOCAL_STUDIO_EMAIL);
  });

  it('[H-02] blocks cross-site Sec-Fetch-Site/Origin CSRF, rejects non-JSON Content-Type, and disables GET export routes', async () => {
    const app = createApp();

    const crossSiteRes = await app.request('http://localhost:3000/api/locale', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Sec-Fetch-Site': 'cross-site',
        Origin: 'http://localhost:3000',
      },
      body: JSON.stringify({ locale: 'en' }),
    });
    expect(crossSiteRes.status).toBe(403);
    expect(((await crossSiteRes.json()) as { code: string }).code).toBe('CSRF_REJECTED');

    const badOriginRes = await app.request('http://localhost:3000/api/locale', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil.example',
      },
      body: JSON.stringify({ locale: 'en' }),
    });
    expect(badOriginRes.status).toBe(403);

    const textPlainRes = await app.request('http://localhost:3000/api/locale', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ locale: 'en' }),
    });
    expect(textPlainRes.status).toBe(415);
    expect(((await textPlainRes.json()) as { code: string }).code).toBe('UNSUPPORTED_MEDIA_TYPE');

    const demoRes = await app.request('http://localhost/api/auth/demo', { method: 'POST' });
    expect(demoRes.status).toBe(200);
    const cookie = (demoRes.headers.get('Set-Cookie') ?? '').split(';')[0] ?? '';
    const demoJson = (await demoRes.json()) as { user: { id: string } };

    const cv = cvsRepo.create(demoJson.user.id, {
      title: 'Export Guard CV',
      templateId: 'editorial-classic',
      profileSnapshot: SAMPLE_DEMO_PROFILE,
      designConfig: applyTemplateToDesign('editorial-classic'),
    });

    const getExportRes = await app.request(`http://localhost/api/cvs/${cv.id}/export?format=txt`, {
      method: 'GET',
      headers: { Cookie: cookie },
    });
    expect(getExportRes.status).toBe(404);

    const postExportRes = await app.request(`http://localhost/api/cvs/${cv.id}/export?format=txt`, {
      method: 'POST',
      headers: { Cookie: cookie },
    });
    expect(postExportRes.status).toBe(200);
    expect(postExportRes.headers.get('Cache-Control')).toBe('private, no-store');
  });

  it('[H-03] disables Local LLM by default in accounts mode and blocks ephemeral demo users', async () => {
    vi.stubEnv('AUTH_MODE', 'accounts');
    vi.stubEnv('ALLOW_LOCAL_LLM', '');
    vi.stubEnv('LOCAL_LLM_ALLOWED_HOSTS', '');

    const blockedByDefault = validateLocalLlmBaseUrl('http://localhost:11434');
    expect(blockedByDefault.ok).toBe(false);

    vi.stubEnv('ALLOW_LOCAL_LLM', 'true');
    const missingAllowlist = validateLocalLlmBaseUrl('http://localhost:11434');
    expect(missingAllowlist.ok).toBe(false);

    vi.stubEnv('LOCAL_LLM_ALLOWED_HOSTS', 'localhost');
    expect(validateLocalLlmBaseUrl('http://localhost:11434').ok).toBe(true);

    const app = createApp();
    const demoRes = await app.request('http://localhost/api/auth/demo', { method: 'POST' });
    const cookie = (demoRes.headers.get('Set-Cookie') ?? '').split(';')[0] ?? '';

    const localModelsRes = await app.request('http://localhost/api/settings/local-models', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ preset: 'ollama', baseUrl: 'http://localhost:11434' }),
    });
    expect(localModelsRes.status).toBe(403);
    expect(((await localModelsRes.json()) as { code: string }).code).toBe('DEMO_LOCAL_LLM_BLOCKED');

    const testAiRes = await app.request('http://localhost/api/settings/test-ai', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: 'local', localLlmBaseUrl: 'http://localhost:11434' }),
    });
    expect(testAiRes.status).toBe(403);
    expect(((await testAiRes.json()) as { code: string }).code).toBe('DEMO_LOCAL_LLM_BLOCKED');
  });

  it('[M-01] aborts oversized ZIP entries via bounded streaming before buffering', async () => {
    const zip = new JSZip();
    zip.file('word/document.xml', 'A'.repeat(25_000));
    const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });

    const loaded = await JSZip.loadAsync(buf);
    const entry = loaded.file('word/document.xml')!;
    await expect(readZipEntryWithLimit(entry, 1024, 'Too large')).rejects.toThrow('Too large');
    await expect(assertSafeZipArchiveSize(buf, 100, 1024)).rejects.toThrow(/safety limit/i);
  });

  it('[M-02] resolveInternalPrintOrigins ignores spoofed Origin, Referer, and X-Forwarded-Host headers', () => {
    vi.stubEnv('PORT', '3000');
    const req = new Request('http://127.0.0.1:3001/api/cvs/cv-1/export?format=pdf', {
      headers: {
        origin: 'http://localhost:9999',
        referer: 'http://127.0.0.1:8888/evil',
        'x-forwarded-host': 'localhost:7777',
      },
    });
    const origins = resolveInternalPrintOrigins(req);
    expect(origins.some((o) => o.includes('9999') || o.includes('8888') || o.includes('7777'))).toBe(
      false,
    );
    expect(origins).toContain('http://localhost:3000');
    expect(origins).toContain('http://127.0.0.1:3000');
  });
});
