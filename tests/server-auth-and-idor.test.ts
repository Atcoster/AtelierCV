import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import { z } from 'zod';
import { callLocalLlm, discoverLocalLlmModels, generateStructuredJson } from '@/lib/ai';
import { createPrintToken, packSignedSessionCookie } from '@/lib/auth';
import { closeDb, getDb } from '@/lib/db/client';
import { coverLettersRepo, cvsRepo, settingsRepo } from '@/lib/db/repositories';
import { encryptSecret } from '@/lib/security/crypto';
import { validateLocalLlmBaseUrl } from '@/lib/security/local-llm-url';
import { logger } from '@/lib/security/logger';
import { clearRateLimitBuckets } from '@/lib/security/rate-limit';
import { assertProductionSecretsConfigured } from '@/lib/security/startup-check';
import { applyTemplateToDesign, SAMPLE_DEMO_PROFILE } from '@/lib/templates';
import { createApp } from '@/server/app';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-server-auth-idor-'));
const dbPath = path.join(tempDir, 'server-auth-idor.db');
const createdUploadDirs = new Set<string>();
let savedDbPath: string | undefined;

function extractCookiePair(res: Response): string {
  const setCookie = res.headers.get('Set-Cookie') ?? '';
  return setCookie.split(';')[0] ?? '';
}

async function registerUser(
  app: ReturnType<typeof createApp>,
  input: { name: string; email: string; password: string },
): Promise<{ userId: string; cookie: string }> {
  const res = await app.request('http://localhost/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  expect(res.status).toBe(201);
  const body = (await res.json()) as { user: { id: string; email: string } };
  const cookie = extractCookiePair(res);
  expect(cookie).toContain('atelier_session=');
  return { userId: body.user.id, cookie };
}

beforeAll(() => {
  savedDbPath = process.env.ATELIER_DB_PATH;
  process.env.ATELIER_DB_PATH = dbPath;
  getDb();
});

afterEach(() => {
  clearRateLimitBuckets();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

afterAll(() => {
  closeDb();
  for (const dir of createdUploadDirs) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  if (savedDbPath === undefined) {
    delete process.env.ATELIER_DB_PATH;
  } else {
    process.env.ATELIER_DB_PATH = savedDbPath;
  }
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('Hono Auth Lifecycle, Account, Locale, Export-All & Print Cover Letter', () => {
  it('supports register, duplicate rejection, /me, login, logout, and session revocation', async () => {
    const app = createApp();

    const unauthMe = await app.request('http://localhost/api/auth/me');
    expect(unauthMe.status).toBe(401);

    const badReg = await app.request('http://localhost/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'not-an-email', password: 'short' }),
    });
    expect(badReg.status).toBe(400);

    const { userId, cookie: regCookie } = await registerUser(app, {
      name: 'Clara Mercer',
      email: 'clara.mercer@atelier.test',
      password: 'StrongPassword123!',
    });

    const dupReg = await app.request('http://localhost/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Clara Duplicate',
        email: 'clara.mercer@atelier.test',
        password: 'StrongPassword123!',
      }),
    });
    expect(dupReg.status).toBe(409);

    const authedMe = await app.request('http://localhost/api/auth/me', {
      headers: { Cookie: regCookie },
    });
    expect(authedMe.status).toBe(200);
    const meBody = (await authedMe.json()) as { user: { id: string; email: string } };
    expect(meBody.user.id).toBe(userId);
    expect(meBody.user.email).toBe('clara.mercer@atelier.test');

    const badLogin = await app.request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'clara.mercer@atelier.test',
        password: 'WrongPassword999!',
      }),
    });
    expect(badLogin.status).toBe(401);

    const goodLogin = await app.request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'clara.mercer@atelier.test',
        password: 'StrongPassword123!',
      }),
    });
    expect(goodLogin.status).toBe(200);
    const loginCookie = extractCookiePair(goodLogin);
    expect(loginCookie).toContain('atelier_session=');

    const logoutRes = await app.request('http://localhost/api/auth/logout', {
      method: 'POST',
      headers: { Cookie: loginCookie },
    });
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers.get('Set-Cookie') ?? '').toContain('Max-Age=0');

    const afterLogoutMe = await app.request('http://localhost/api/auth/me', {
      headers: { Cookie: loginCookie },
    });
    expect(afterLogoutMe.status).toBe(401);
  });

  it('persists POST /api/locale cookie + user settings and serves redacted GET /api/settings/export-all', async () => {
    const app = createApp();
    const { userId, cookie } = await registerUser(app, {
      name: 'David Novak',
      email: 'david.novak@atelier.test',
      password: 'StrongPassword123!',
    });

    const invalidLocale = await app.request('http://localhost/api/locale', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ locale: 'xx' }),
    });
    expect(invalidLocale.status).toBe(400);

    const validLocale = await app.request('http://localhost/api/locale', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ locale: 'de' }),
    });
    expect(validLocale.status).toBe(200);
    expect(validLocale.headers.get('Set-Cookie') ?? '').toContain('atelier_locale=de');
    expect(settingsRepo.getOrCreate(userId).locale).toBe('de');

    const secretApiKey = 'sk-proj-export-must-not-leak-999';
    settingsRepo.update(userId, { openAiKey: secretApiKey });

    const unauthExport = await app.request('http://localhost/api/settings/export-all');
    expect(unauthExport.status).toBe(401);

    const exportRes = await app.request('http://localhost/api/settings/export-all', {
      headers: { Cookie: cookie },
    });
    expect(exportRes.status).toBe(200);
    expect(exportRes.headers.get('Content-Disposition') ?? '').toContain('.json');
    const rawJson = await exportRes.text();
    expect(rawJson).not.toContain(secretApiKey);
    const parsed = JSON.parse(rawJson) as {
      user: { id: string };
      settings: { locale: string; hasOpenAiKey: boolean };
      cvs: unknown[];
    };
    expect(parsed.user.id).toBe(userId);
    expect(parsed.settings.locale).toBe('de');
    expect(parsed.settings.hasOpenAiKey).toBe(true);
    expect(Array.isArray(parsed.cvs)).toBe(true);
  });

  it('uploads, fetches, and deletes profile avatars via /api/assets/avatar while rejecting spoofed files', async () => {
    const app = createApp();
    const { userId, cookie } = await registerUser(app, {
      name: 'Nora Lind',
      email: 'nora.lind@atelier.test',
      password: 'StrongPassword123!',
    });

    const userUploadDir = path.resolve(process.cwd(), 'data', 'uploads', userId);
    createdUploadDirs.add(userUploadDir);

    try {
      const unauthUpload = await app.request('http://localhost/api/assets/avatar', {
        method: 'POST',
      });
      expect(unauthUpload.status).toBe(401);

      const badForm = new FormData();
      badForm.append(
        'file',
        new File([new Uint8Array([0x4d, 0x5a, 0x90, 0x00])], 'spoof.png', { type: 'image/png' }),
      );
      const spoofRes = await app.request('http://localhost/api/assets/avatar', {
        method: 'POST',
        headers: { Cookie: cookie },
        body: badForm,
      });
      expect(spoofRes.status).toBe(400);

      const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
      const goodForm = new FormData();
      goodForm.append('file', new File([pngBytes], 'portrait.png', { type: 'image/png' }));
      const uploadRes = await app.request('http://localhost/api/assets/avatar', {
        method: 'POST',
        headers: { Cookie: cookie },
        body: goodForm,
      });
      expect(uploadRes.status).toBe(201);
      const uploaded = (await uploadRes.json()) as { asset: { id: string }; url: string };
      expect(uploaded.url).toContain(uploaded.asset.id);

      const fetchRes = await app.request(
        `http://localhost/api/assets/avatar?id=${encodeURIComponent(uploaded.asset.id)}`,
        { headers: { Cookie: cookie } },
      );
      expect(fetchRes.status).toBe(200);
      expect(fetchRes.headers.get('Content-Type')).toBe('image/png');

      const delRes = await app.request(
        `http://localhost/api/assets/avatar?assetId=${encodeURIComponent(uploaded.asset.id)}`,
        { method: 'DELETE', headers: { Cookie: cookie } },
      );
      expect(delRes.status).toBe(200);

      const afterDelete = await app.request(
        `http://localhost/api/assets/avatar?id=${encodeURIComponent(uploaded.asset.id)}`,
        { headers: { Cookie: cookie } },
      );
      expect(afterDelete.status).toBe(404);
    } finally {
      fs.rmSync(userUploadDir, { recursive: true, force: true });
    }
  });

  it('enforces auth and tenant isolation on GET /api/print/cover-letter/:id and /api/cvs/:id + /api/cover-letters/:id', async () => {
    const app = createApp();
    const owner = await registerUser(app, {
      name: 'Owner Alice',
      email: 'owner.alice@atelier.test',
      password: 'StrongPassword123!',
    });
    const intruder = await registerUser(app, {
      name: 'Intruder Bob',
      email: 'intruder.bob@atelier.test',
      password: 'StrongPassword123!',
    });

    const cv = cvsRepo.create(owner.userId, {
      title: 'Alice Private CV',
      templateId: 'editorial-classic',
      profileSnapshot: SAMPLE_DEMO_PROFILE,
      designConfig: applyTemplateToDesign('editorial-classic'),
    });

    const letter = coverLettersRepo.create(owner.userId, {
      cvId: cv.id,
      title: 'Alice Private Cover Letter',
      companyName: 'Helvetia Labs',
      roleTitle: 'Staff Engineer',
      recipientName: 'Hiring Committee',
      tone: 'editorial',
      content: {
        documentLocale: 'en',
        senderName: 'Owner Alice',
        senderEmail: 'owner.alice@atelier.test',
        senderPhone: '+41 44 000 00 00',
        senderLocation: 'Zurich',
        dateLine: '2026-12-08',
        recipientTitle: 'Hiring Team',
        salutation: 'Dear Hiring Committee,',
        openingParagraph: 'Opening paragraph for Helvetia Labs.',
        bodyParagraphs: ['Body paragraph with verified achievements.'],
        closingParagraph: 'Closing paragraph.',
        signOff: 'Sincerely,',
        signatureName: 'Owner Alice',
      },
    });

    // Cover letter print endpoint: unauth 401, mismatched token 401, valid token 200, cross-tenant session 404
    const unauthPrint = await app.request(`http://localhost/api/print/cover-letter/${letter.id}`);
    expect(unauthPrint.status).toBe(401);

    const wrongTypeToken = createPrintToken({
      resourceType: 'cv',
      resourceId: letter.id,
      userId: owner.userId,
    });
    const wrongPrint = await app.request(
      `http://localhost/api/print/cover-letter/${letter.id}?token=${encodeURIComponent(wrongTypeToken)}`,
    );
    expect(wrongPrint.status).toBe(401);

    const validToken = createPrintToken({
      resourceType: 'cover-letter',
      resourceId: letter.id,
      userId: owner.userId,
    });
    const okPrint = await app.request(
      `http://localhost/api/print/cover-letter/${letter.id}?token=${encodeURIComponent(validToken)}`,
    );
    expect(okPrint.status).toBe(200);
    const okPrintJson = (await okPrint.json()) as { coverLetter: { id: string } };
    expect(okPrintJson.coverLetter.id).toBe(letter.id);

    const intruderPrint = await app.request(
      `http://localhost/api/print/cover-letter/${letter.id}`,
      { headers: { Cookie: intruder.cookie } },
    );
    expect(intruderPrint.status).toBe(404);

    // Cross-tenant IDOR checks on /api/cvs/:id
    for (const [method, body] of [
      ['GET', undefined],
      ['PATCH', JSON.stringify({ title: 'Hijacked Title' })],
      ['DELETE', undefined],
    ] as const) {
      const res = await app.request(`http://localhost/api/cvs/${cv.id}`, {
        method,
        headers: {
          Cookie: intruder.cookie,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body,
      });
      expect(res.status, `Intruder ${method} /api/cvs/:id must return 404`).toBe(404);
    }
    expect(cvsRepo.getById(cv.id, owner.userId)?.title).toBe('Alice Private CV');

    // Cross-tenant IDOR checks on /api/cover-letters/:id
    for (const [method, body] of [
      ['GET', undefined],
      ['PATCH', JSON.stringify({ title: 'Hijacked Letter' })],
      ['DELETE', undefined],
    ] as const) {
      const res = await app.request(`http://localhost/api/cover-letters/${letter.id}`, {
        method,
        headers: {
          Cookie: intruder.cookie,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body,
      });
      expect(res.status, `Intruder ${method} /api/cover-letters/:id must return 404`).toBe(404);
    }
    expect(coverLettersRepo.getById(letter.id, owner.userId)?.title).toBe(
      'Alice Private Cover Letter',
    );
  });

  it('requires explicit confirmation on DELETE /api/account and deletes user + session cleanly', async () => {
    const app = createApp();
    const { cookie } = await registerUser(app, {
      name: 'Delete Me',
      email: 'delete.me@atelier.test',
      password: 'StrongPassword123!',
    });

    const unauthDel = await app.request('http://localhost/api/account', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmation: 'DELETE' }),
    });
    expect(unauthDel.status).toBe(401);

    const missingConfirm = await app.request('http://localhost/api/account', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ confirmation: 'NOPE' }),
    });
    expect(missingConfirm.status).toBe(400);

    const okDel = await app.request('http://localhost/api/account', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ confirmation: 'DELETE' }),
    });
    expect(okDel.status).toBe(200);

    const postDeleteMe = await app.request('http://localhost/api/auth/me', {
      headers: { Cookie: cookie },
    });
    expect(postDeleteMe.status).toBe(401);
  });
});

describe('OSS Security Hardening Guards (Env Flags, Body Limits, Redirects, Secrets & Redaction)', () => {
  it('blocks POST /api/auth/demo with 403 DEMO_DISABLED when ENABLE_DEMO_MODE=false', async () => {
    const app = createApp();
    vi.stubEnv('ENABLE_DEMO_MODE', 'false');

    const res = await app.request('http://localhost/api/auth/demo', { method: 'POST' });
    expect(res.status).toBe(403);
    const body = (await res.json()) as { code: string };
    expect(body.code).toBe('DEMO_DISABLED');
  });

  it('enforces ALLOW_LOCAL_LLM=false and LOCAL_LLM_ALLOWED_HOSTS in validator and POST /api/settings/local-models', async () => {
    const app = createApp();
    const { cookie } = await registerUser(app, {
      name: 'Local Guard Tester',
      email: 'local.guard@atelier.test',
      password: 'StrongPassword123!',
    });

    vi.stubEnv('ALLOW_LOCAL_LLM', 'false');
    const disabledCheck = validateLocalLlmBaseUrl('http://localhost:11434');
    expect(disabledCheck.ok).toBe(false);
    if (!disabledCheck.ok) {
      expect(disabledCheck.error).toContain('ALLOW_LOCAL_LLM=false');
    }

    const disabledRoute = await app.request('http://localhost/api/settings/local-models', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ preset: 'ollama', baseUrl: 'http://localhost:11434' }),
    });
    expect(disabledRoute.status).toBe(400);
    const disabledBody = (await disabledRoute.json()) as { code: string };
    expect(disabledBody.code).toBe('INVALID_LOCAL_URL');

    vi.stubEnv('ALLOW_LOCAL_LLM', 'true');
    vi.stubEnv('LOCAL_LLM_ALLOWED_HOSTS', 'localhost,127.0.0.1');
    expect(validateLocalLlmBaseUrl('http://localhost:11434').ok).toBe(true);
    const blockedLan = validateLocalLlmBaseUrl('http://192.168.1.50:11434');
    expect(blockedLan.ok).toBe(false);
    if (!blockedLan.ok) {
      expect(blockedLan.error).toContain('LOCAL_LLM_ALLOWED_HOSTS');
    }
  });

  it('rejects oversized /api/* payloads with HTTP 413 PAYLOAD_TOO_LARGE', async () => {
    const app = createApp();
    const oversizedPayload = JSON.stringify({ locale: 'en', padding: 'x'.repeat(2_200_000) });

    const res = await app.request('http://localhost/api/locale', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: oversizedPayload,
    });
    expect(res.status).toBe(413);
    const body = (await res.json()) as { code: string };
    expect(body.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('blocks Local LLM HTTP 3xx redirects and passes redirect: manual on fetch', async () => {
    vi.stubEnv('ALLOW_LOCAL_LLM', 'true');
    vi.stubEnv('LOCAL_LLM_ALLOWED_HOSTS', 'localhost,127.0.0.1');
    const capturedInits: Array<RequestInit | undefined> = [];
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      capturedInits.push(init);
      return new Response(null, {
        status: 302,
        headers: { Location: 'http://169.254.169.254/latest/meta-data/' },
      });
    });

    const discovery = await discoverLocalLlmModels({
      preset: 'ollama',
      baseUrl: 'http://localhost:11434',
    });
    expect(discovery.ok).toBe(false);
    expect(discovery.error ?? '').toMatch(/redirect/i);
    expect(capturedInits[0]?.redirect).toBe('manual');

    const controller = new AbortController();
    await expect(
      callLocalLlm({
        baseUrl: 'http://localhost:11434',
        model: 'llama3.2:latest',
        systemPrompt: 'System',
        userPrompt: 'User',
        signal: controller.signal,
      }),
    ).rejects.toThrow(/redirect/i);
    expect(fetchSpy.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it('rejects placeholder production secrets (>=32 chars), drops unsafe-inline from prod script-src, and gates HSTS on HTTPS', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('ALLOW_DEV_FALLBACK_SECRETS', '');
    vi.stubEnv('SESSION_SECRET', 'replace-with-a-long-placeholder-secret-value-0001');
    vi.stubEnv('APP_ENCRYPTION_KEY', 'change-me-long-placeholder-encryption-key-0002');
    vi.stubEnv('PRINT_TOKEN_SECRET', 'your-secret-long-placeholder-print-token-0003');

    expect(() => assertProductionSecretsConfigured()).toThrow(/placeholder/i);
    expect(() => packSignedSessionCookie('raw-token')).toThrow(/placeholder/i);
    expect(() => encryptSecret('sk-test')).toThrow(/placeholder/i);
    expect(() =>
      createPrintToken({ resourceType: 'cv', resourceId: 'cv-1', userId: 'u-1' }),
    ).toThrow(/placeholder/i);

    vi.stubEnv('SESSION_SECRET', 'a'.repeat(40));
    vi.stubEnv('APP_ENCRYPTION_KEY', 'b'.repeat(40));
    vi.stubEnv('PRINT_TOKEN_SECRET', 'c'.repeat(40));
    expect(() => assertProductionSecretsConfigured()).not.toThrow();

    const app = createApp();
    vi.stubEnv('APP_URL', 'http://localhost:3000');
    const httpRes = await app.request('http://localhost/api/health');
    const csp = httpRes.headers.get('Content-Security-Policy') ?? '';
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
    expect(httpRes.headers.get('Strict-Transport-Security')).toBeNull();

    const httpsResUnverified = await app.request('http://localhost/api/health', {
      headers: { 'x-forwarded-proto': 'https' },
    });
    expect(httpsResUnverified.headers.get('Strict-Transport-Security')).toBeNull();

    vi.stubEnv('TRUST_PROXY_HOPS', '1');
    const httpsRes = await app.request('http://localhost/api/health', {
      headers: { 'x-forwarded-proto': 'https' },
    });
    expect(httpsRes.headers.get('Strict-Transport-Security') ?? '').toContain('max-age=');
  });

  it('redacts Anthropic keys as [REDACTED_ANTHROPIC_KEY] in logger and skips server env AI keys for ephemeral demo users', async () => {
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
    const antKey = 'sk-ant-api03-secret-token-value-1234567890';
    const oaiKey = 'sk-proj-secret-openai-token-1234567890';

    logger.info(`Testing ${antKey} and ${oaiKey}`);
    const logged = String(infoSpy.mock.calls[0]?.[0] ?? '');
    expect(logged).toContain('[REDACTED_ANTHROPIC_KEY]');
    expect(logged).toContain('[REDACTED_OPENAI_KEY]');
    expect(logged).not.toContain(antKey);
    expect(logged).not.toContain(oaiKey);

    const app = createApp();
    const demoRes = await app.request('http://localhost/api/auth/demo', { method: 'POST' });
    expect(demoRes.status).toBe(200);
    const demoJson = (await demoRes.json()) as { user: { id: string } };

    vi.stubEnv('OPENAI_API_KEY', 'sk-server-env-key-for-demo-gate-test');
    vi.stubEnv('ALLOW_DEMO_SERVER_AI_KEYS', 'false');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const result = await generateStructuredJson({
      userId: demoJson.user.id,
      systemPrompt: 'Return JSON',
      userPrompt: 'Hello',
      schema: z.object({ ok: z.boolean() }),
      deterministicBuilder: () => ({ ok: true }),
    });
    expect(result.mode).toBe('deterministic-fallback');
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
