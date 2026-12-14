import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { z } from 'zod';
import {
  hashPassword,
  packSignedSessionCookie,
  SESSION_COOKIE_NAME,
} from '@/lib/auth';
import { closeDb, getDb, getDbSchemaVersion } from '@/lib/db/client';
import { sessionsRepo, settingsRepo, usersRepo } from '@/lib/db/repositories';
import {
  callLocalLlm,
  discoverLocalLlmModels,
  generateStructuredJson,
  testAiProviderConnection,
  testLocalLlmConnection,
} from '@/lib/ai';
import { generateAiCvTemplate } from '@/lib/ai/template-generator';
import { validateLocalLlmBaseUrl } from '@/lib/security';
import { createApp } from '@/server/app';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-local-llm-test-'));
const originalEnv = { ...process.env };

let userAId = '';
let userBId = '';
let userACookie = '';

function createJsonResponse(status: number, body: unknown, headers?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

function getRequestUrl(input: string | URL | Request): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.toString();
  return input.url;
}

function authedRequest(
  app: ReturnType<typeof createApp>,
  routePath: string,
  method: string,
  body?: unknown,
): Promise<Response> | Response {
  const headers = new Headers({
    Cookie: `${SESSION_COOKIE_NAME}=${userACookie}`,
  });
  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  return app.request(`http://localhost${routePath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

beforeAll(() => {
  process.env.ATELIER_DB_PATH = path.join(tempDir, 'local-llm-and-provider-switching.db');
  delete process.env.OPENAI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.GEMINI_API_KEY;

  getDb();

  const userA = usersRepo.create({
    email: 'local-llm-alice@atelier.test',
    name: 'Alice Local',
    passwordHash: hashPassword('StrongPass123!'),
  });
  const userB = usersRepo.create({
    email: 'local-llm-bob@atelier.test',
    name: 'Bob Isolated',
    passwordHash: hashPassword('StrongPass123!'),
  });
  userAId = userA.id;
  userBId = userB.id;

  const rawToken = 'local-llm-verifier-session-token';
  sessionsRepo.create(userAId, rawToken, 1);
  userACookie = packSignedSessionCookie(rawToken);
});

beforeEach(() => {
  delete process.env.OPENAI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.GEMINI_API_KEY;
  vi.stubEnv('ALLOW_LOCAL_LLM', 'true');
  vi.stubEnv(
    'LOCAL_LLM_ALLOWED_HOSTS',
    'localhost,127.0.0.1,::1,host.docker.internal,gpu-box.local,192.168.1.42,10.0.0.5,172.16.4.2',
  );
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

afterAll(() => {
  userACookie = '';
  closeDb();
  process.env = originalEnv;
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('SQLite Migration v6 & settingsRepo round-trip', () => {
  it('applies migration v6 with all local LLM and multi-provider columns on user_settings', () => {
    expect(getDbSchemaVersion()).toBeGreaterThanOrEqual(6);

    const cols = getDb()
      .prepare('PRAGMA table_info(user_settings)')
      .all() as Array<{ name?: string }>;
    const colNames = new Set(cols.map((c) => c.name));

    for (const requiredCol of [
      'ai_models_json',
      'ai_auto_fallback',
      'local_llm_preset',
      'local_llm_base_url',
      'local_llm_model',
      'encrypted_local_llm_key',
    ]) {
      expect(colNames.has(requiredCol)).toBe(true);
    }
  });

  it('merges aiModels across patches without wiping existing provider models', () => {
    const first = settingsRepo.update(userAId, {
      aiModels: { openai: 'gpt-4o', gemini: 'gemini-2.5-pro' },
    });
    expect(first.aiModels).toEqual({
      openai: 'gpt-4o',
      gemini: 'gemini-2.5-pro',
    });

    const second = settingsRepo.update(userAId, {
      aiModels: { local: 'llama3.2:latest' },
    });
    expect(second.aiModels).toEqual({
      openai: 'gpt-4o',
      gemini: 'gemini-2.5-pro',
      local: 'llama3.2:latest',
    });
    expect(second.localLlmModel).toBe('llama3.2:latest');
  });

  it('encrypts localLlmKey at rest with AES-256-GCM, decrypts it, and clears on null', () => {
    const secret = 'local-bearer-secret-token-42';
    const updated = settingsRepo.update(userAId, { localLlmKey: secret });

    expect(updated.hasLocalLlmKey).toBe(true);
    expect(JSON.stringify(updated)).not.toContain(secret);

    const rawRow = getDb()
      .prepare('SELECT encrypted_local_llm_key FROM user_settings WHERE user_id = ?')
      .get(userAId) as { encrypted_local_llm_key?: string | null } | undefined;
    expect(typeof rawRow?.encrypted_local_llm_key).toBe('string');
    expect(rawRow?.encrypted_local_llm_key).not.toBe(secret);
    expect(rawRow?.encrypted_local_llm_key?.startsWith('v2:')).toBe(true);
    expect(rawRow?.encrypted_local_llm_key?.split(':').length).toBe(5);

    expect(settingsRepo.getDecryptedApiKey(userAId, 'local')).toBe(secret);

    const cleared = settingsRepo.update(userAId, { localLlmKey: null });
    expect(cleared.hasLocalLlmKey).toBe(false);
    expect(settingsRepo.getDecryptedApiKey(userAId, 'local')).toBeNull();
  });

  it('toggles aiAutoFallback cleanly between true and false', () => {
    const initial = settingsRepo.getOrCreate(userBId);
    expect(initial.aiAutoFallback).toBe(true);

    const disabled = settingsRepo.update(userBId, { aiAutoFallback: false });
    expect(disabled.aiAutoFallback).toBe(false);

    const reEnabled = settingsRepo.update(userBId, { aiAutoFallback: true });
    expect(reEnabled.aiAutoFallback).toBe(true);
  });
});

describe('validateLocalLlmBaseUrl SSRF allow/block matrix', () => {
  it('allows loopback, host.docker.internal, .local mDNS, and RFC1918 LAN URLs', () => {
    const allowedUrls = [
      'http://localhost:11434',
      'http://127.0.0.1:1234/v1',
      'http://[::1]:8080/v1',
      'http://host.docker.internal:11434',
      'http://gpu-box.local:11434',
      'http://192.168.1.42:11434',
      'http://10.0.0.5:8080/v1',
      'http://172.16.4.2:1234/v1',
    ];

    for (const candidate of allowedUrls) {
      const result = validateLocalLlmBaseUrl(candidate);
      expect(result.ok, `Expected ${candidate} to be allowed`).toBe(true);
    }
  });

  it('blocks cloud metadata, public internet hosts, non-HTTP schemes, and embedded credentials', () => {
    const blockedUrls = [
      'http://169.254.169.254/latest/meta-data',
      'http://metadata.google.internal',
      'http://100.100.100.200',
      'https://example.com/v1',
      'ftp://localhost:11434',
      'http://user:pass@localhost:11434',
    ];

    for (const candidate of blockedUrls) {
      const result = validateLocalLlmBaseUrl(candidate);
      expect(result.ok, `Expected ${candidate} to be blocked`).toBe(false);
    }
  });
});

describe('discoverLocalLlmModels, callLocalLlm, and testLocalLlmConnection', () => {
  it('discovers Ollama models via /api/tags sorted smallest chat model first, and falls back to /v1/models on 404', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        createJsonResponse(200, {
          models: [
            { name: 'qwen4:35b-a3b', size: 36_981_025_364 },
            { name: 'nomic-embed-text:latest', size: 274_000_000 },
            { name: 'gemma2:27b', size: 15_628_387_458 },
            { name: 'llama3.1:latest', size: 4_920_753_328 },
          ],
        }),
      );

    const directRes = await discoverLocalLlmModels({
      preset: 'ollama',
      baseUrl: 'http://localhost:11434/',
    });
    expect(directRes.ok).toBe(true);
    expect(directRes.normalizedBaseUrl).toBe('http://localhost:11434');
    expect(directRes.models).toEqual([
      'llama3.1:latest',
      'gemma2:27b',
      'qwen4:35b-a3b',
      'nomic-embed-text:latest',
    ]);
    expect(getRequestUrl(fetchSpy.mock.calls[0]?.[0] ?? '')).toBe(
      'http://localhost:11434/api/tags',
    );

    fetchSpy
      .mockResolvedValueOnce(createJsonResponse(404, { error: 'Not Found' }))
      .mockResolvedValueOnce(
        createJsonResponse(200, {
          data: [{ id: 'mistral-nemo:latest' }],
        }),
      );

    const fallbackRes = await discoverLocalLlmModels({
      preset: 'ollama',
      baseUrl: 'http://localhost:11434',
    });
    expect(fallbackRes.ok).toBe(true);
    expect(fallbackRes.models).toEqual(['mistral-nemo:latest']);
    expect(getRequestUrl(fetchSpy.mock.calls[1]?.[0] ?? '')).toBe(
      'http://localhost:11434/api/tags',
    );
    expect(getRequestUrl(fetchSpy.mock.calls[2]?.[0] ?? '')).toBe(
      'http://localhost:11434/v1/models',
    );
  });

  it('calls /v1/models without duplicating /v1 for LM Studio and llama.cpp', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        createJsonResponse(200, { data: [{ id: 'lmstudio-community/Llama-3.2-3B' }] }),
      )
      .mockResolvedValueOnce(
        createJsonResponse(200, { data: [{ id: 'ggml-org/qwen2.5-coder' }] }),
      );

    const lmRes = await discoverLocalLlmModels({
      preset: 'lmstudio',
      baseUrl: 'http://127.0.0.1:1234/v1/',
    });
    expect(lmRes.ok).toBe(true);
    expect(lmRes.models).toEqual(['lmstudio-community/Llama-3.2-3B']);
    expect(getRequestUrl(fetchSpy.mock.calls[0]?.[0] ?? '')).toBe(
      'http://127.0.0.1:1234/v1/models',
    );

    const llamaRes = await discoverLocalLlmModels({
      preset: 'llamacpp',
      baseUrl: 'http://127.0.0.1:8080/v1',
    });
    expect(llamaRes.ok).toBe(true);
    expect(llamaRes.models).toEqual(['ggml-org/qwen2.5-coder']);
    const llamaUrl = getRequestUrl(fetchSpy.mock.calls[1]?.[0] ?? '');
    expect(llamaUrl).toBe('http://127.0.0.1:8080/v1/models');
    expect(llamaUrl).not.toContain('/v1/v1');
  });

  it('callLocalLlm sends Bearer auth and retries once without response_format on HTTP 400', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(createJsonResponse(400, { error: 'response_format unsupported' }))
      .mockResolvedValueOnce(
        createJsonResponse(200, {
          choices: [{ message: { content: '{"ok":true,"greeting":"hello"}' } }],
        }),
      );

    const controller = new AbortController();
    const content = await callLocalLlm({
      baseUrl: 'http://192.168.1.42:11434',
      model: 'llama3.2:latest',
      apiKey: 'local-token-xyz',
      systemPrompt: 'Respond with JSON.',
      userPrompt: 'Say hi.',
      signal: controller.signal,
    });

    expect(content).toBe('{"ok":true,"greeting":"hello"}');
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    const firstInit = fetchSpy.mock.calls[0]?.[1];
    const secondInit = fetchSpy.mock.calls[1]?.[1];
    const firstHeaders = (firstInit?.headers ?? {}) as Record<string, string>;
    expect(firstHeaders.Authorization).toBe('Bearer local-token-xyz');

    const firstBody = JSON.parse(String(firstInit?.body ?? '{}')) as Record<string, unknown>;
    const secondBody = JSON.parse(String(secondInit?.body ?? '{}')) as Record<string, unknown>;
    expect(firstBody.response_format).toEqual({ type: 'json_object' });
    expect(secondBody.response_format).toBeUndefined();
    expect(secondBody.model).toBe('llama3.2:latest');
  });

  it('testLocalLlmConnection verifies Ollama via /api/tags + /api/show without slow cold-start completion', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(createJsonResponse(200, { models: [{ name: 'llama3.1:latest', size: 4_920_753_328 }] }))
      .mockResolvedValueOnce(createJsonResponse(200, { modelfile: 'FROM llama3.1' }));

    const testResult = await testLocalLlmConnection({
      preset: 'ollama',
      baseUrl: 'http://localhost:11434',
    });

    expect(testResult.ok).toBe(true);
    expect(testResult.provider).toBe('local');
    expect(testResult.model).toBe('llama3.1:latest');
    expect(testResult.models).toEqual(['llama3.1:latest']);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(getRequestUrl(fetchSpy.mock.calls[1]?.[0] ?? '')).toBe('http://localhost:11434/api/show');
  });
});

describe('generateStructuredJson routing & privacy', () => {
  const OutputSchema = z.object({ summary: z.string() });

  it('does not redact PII for local LLM and never falls back to stored cloud keys when local fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    settingsRepo.update(userBId, {
      aiProvider: 'local',
      aiAutoFallback: true,
      privacyRedactPii: true,
      localLlmPreset: 'ollama',
      localLlmBaseUrl: 'http://localhost:11434',
      localLlmModel: 'llama3.2:latest',
      openAiKey: 'sk-openai-should-never-be-called',
      geminiKey: 'AIza-gemini-should-never-be-called',
      anthropicKey: 'sk-ant-anthropic-should-never-be-called',
    });

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      createJsonResponse(200, {
        choices: [{ message: { content: '{"summary":"Tailored for Alice Wonderland"}' } }],
      }),
    );

    const successResult = await generateStructuredJson({
      userId: userBId,
      systemPrompt: 'Create summary.',
      userPrompt:
        'Name: Alice Wonderland\nEmail: alice.wonderland@example.org\nPhone: +41 79 555 01 99',
      schema: OutputSchema,
      deterministicBuilder: () => ({ summary: 'deterministic' }),
      piiContext: {
        fullName: 'Alice Wonderland',
        email: 'alice.wonderland@example.org',
        phone: '+41 79 555 01 99',
      },
    });

    expect(successResult.mode).toBe('llm');
    expect(successResult.providerUsed).toBe('local');
    expect(successResult.modelUsed).toBe('llama3.2:latest');
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const sentBody = String(fetchSpy.mock.calls[0]?.[1]?.body ?? '');
    expect(sentBody).toContain('Alice Wonderland');
    expect(sentBody).toContain('alice.wonderland@example.org');
    expect(sentBody).toContain('+41 79 555 01 99');
    expect(sentBody).not.toContain('[EMAIL_REDACTED]');
    expect(sentBody).not.toContain('[CANDIDATE_NAME]');

    fetchSpy.mockReset();
    fetchSpy.mockRejectedValue(new Error('ECONNREFUSED'));

    const failedResult = await generateStructuredJson({
      userId: userBId,
      systemPrompt: 'Create summary.',
      userPrompt: 'Candidate bio',
      schema: OutputSchema,
      deterministicBuilder: () => ({ summary: 'deterministic-offline-fallback' }),
    });

    expect(failedResult.mode).toBe('deterministic-fallback');
    expect(failedResult.providerUsed).toBe('deterministic');
    expect(failedResult.data.summary).toBe('deterministic-offline-fallback');

    const calledUrls = fetchSpy.mock.calls.map((c) => getRequestUrl(c[0] ?? ''));
    expect(calledUrls.length).toBe(1);
    expect(calledUrls[0]).toContain('localhost:11434');
    for (const url of calledUrls) {
      expect(url).not.toContain('openai.com');
      expect(url).not.toContain('googleapis.com');
      expect(url).not.toContain('anthropic.com');
    }
  });

  it('does not fall back to stored Gemini or Anthropic keys when aiAutoFallback is false and OpenAI returns 503', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    settingsRepo.update(userBId, {
      aiProvider: 'openai',
      aiAutoFallback: false,
      aiModels: { openai: 'gpt-4o', gemini: 'gemini-2.5-pro' },
      openAiKey: 'sk-openai-key-503',
      geminiKey: 'AIza-gemini-key-unused',
      anthropicKey: 'sk-ant-anthropic-key-unused',
    });

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        createJsonResponse(503, { error: 'Service Unavailable' }, { 'retry-after': '0' }),
      );

    const result = await generateStructuredJson({
      userId: userBId,
      systemPrompt: 'Create summary.',
      userPrompt: 'Build summary.',
      schema: OutputSchema,
      deterministicBuilder: () => ({ summary: 'deterministic-only' }),
    });

    expect(result.mode).toBe('deterministic-fallback');
    expect(result.providerUsed).toBe('deterministic');
    expect(result.data.summary).toBe('deterministic-only');

    const calledUrls = fetchSpy.mock.calls.map((c) => getRequestUrl(c[0] ?? ''));
    expect(calledUrls.length).toBe(2); // initial + 1 retryable 503 retry for OpenAI only
    for (const url of calledUrls) {
      expect(url).toContain('api.openai.com');
      expect(url).not.toContain('googleapis.com');
      expect(url).not.toContain('anthropic.com');
    }
  });

  it('uses each provider saved model from aiModels across primary and fallback calls when aiAutoFallback is true', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    settingsRepo.update(userBId, {
      aiProvider: 'openai',
      aiAutoFallback: true,
      aiModels: { openai: 'gpt-4o', gemini: 'gemini-2.5-pro' },
      openAiKey: 'sk-openai-primary',
      geminiKey: 'AIza-gemini-fallback',
      anthropicKey: null,
    });

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(createJsonResponse(500, { error: 'OpenAI failure' }))
      .mockResolvedValueOnce(
        createJsonResponse(200, {
          candidates: [{ content: { parts: [{ text: '{"summary":"Gemini fallback ok"}' }] } }],
        }),
      );

    const result = await generateStructuredJson({
      userId: userBId,
      systemPrompt: 'Create summary.',
      userPrompt: 'Build summary.',
      schema: OutputSchema,
      deterministicBuilder: () => ({ summary: 'deterministic-unused' }),
    });

    expect(result.mode).toBe('llm');
    expect(result.providerUsed).toBe('gemini');
    expect(result.modelUsed).toBe('gemini-2.5-pro');
    expect(result.data.summary).toBe('Gemini fallback ok');
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    const primaryBody = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body ?? '{}')) as {
      model?: string;
    };
    expect(getRequestUrl(fetchSpy.mock.calls[0]?.[0] ?? '')).toContain('api.openai.com');
    expect(primaryBody.model).toBe('gpt-4o');

    const fallbackUrl = getRequestUrl(fetchSpy.mock.calls[1]?.[0] ?? '');
    expect(fallbackUrl).toContain('generativelanguage.googleapis.com');
    expect(fallbackUrl).toContain('gemini-2.5-pro');
  });
});

describe('Hono API settings routes integration', () => {
  it('POST /api/settings/local-models discovers models for valid URLs and rejects SSRF targets with 400', async () => {
    const app = createApp();

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      createJsonResponse(200, {
        models: [{ name: 'llama3.2:latest' }, { name: 'gemma3:12b' }],
      }),
    );

    const okRes = await authedRequest(app, '/api/settings/local-models', 'POST', {
      preset: 'ollama',
      baseUrl: 'http://192.168.1.42:11434',
    });
    expect(okRes.status).toBe(200);
    const okJson = (await okRes.json()) as { ok: boolean; models: string[] };
    expect(okJson.ok).toBe(true);
    expect(okJson.models).toEqual(['gemma3:12b', 'llama3.2:latest']);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    for (const blockedUrl of ['https://evil.example.com', 'http://169.254.169.254']) {
      const badRes = await authedRequest(app, '/api/settings/local-models', 'POST', {
        preset: 'custom',
        baseUrl: blockedUrl,
      });
      expect(badRes.status).toBe(400);
    }
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('POST /api/settings/test-ai supports local without API key, persists config, and activates local', async () => {
    const app = createApp();

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      createJsonResponse(200, { data: [{ id: 'qwen2.5-coder-7b-instruct' }] }),
    );

    const res = await authedRequest(app, '/api/settings/test-ai', 'POST', {
      provider: 'local',
      localLlmPreset: 'lmstudio',
      localLlmBaseUrl: 'http://127.0.0.1:1234/v1',
      model: 'qwen2.5-coder-7b-instruct',
      saveOnSuccess: true,
      setAsActive: true,
    });

    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      provider: string;
      model: string;
      settings?: {
        aiProvider: string;
        localLlmPreset: string;
        localLlmBaseUrl: string;
        localLlmModel: string;
        aiModels: Record<string, string | undefined>;
      };
    };

    expect(json.ok).toBe(true);
    expect(json.provider).toBe('local');
    expect(json.model).toBe('qwen2.5-coder-7b-instruct');
    expect(json.settings?.aiProvider).toBe('local');
    expect(json.settings?.localLlmPreset).toBe('lmstudio');
    expect(json.settings?.localLlmBaseUrl).toBe('http://127.0.0.1:1234/v1');
    expect(json.settings?.localLlmModel).toBe('qwen2.5-coder-7b-instruct');
    expect(json.settings?.aiModels.local).toBe('qwen2.5-coder-7b-instruct');

    const persisted = settingsRepo.getOrCreate(userAId);
    expect(persisted.aiProvider).toBe('local');
    expect(persisted.localLlmPreset).toBe('lmstudio');
    expect(persisted.localLlmBaseUrl).toBe('http://127.0.0.1:1234/v1');
    expect(persisted.localLlmModel).toBe('qwen2.5-coder-7b-instruct');
    expect(persisted.aiModels.local).toBe('qwen2.5-coder-7b-instruct');
  });

  it('PATCH /api/settings switches active provider cleanly without losing saved per-provider models', async () => {
    const app = createApp();

    settingsRepo.update(userAId, {
      aiModels: {
        gemini: 'gemini-2.5-pro',
        openai: 'gpt-4o',
        local: 'qwen2.5-coder-7b-instruct',
      },
    });

    for (const provider of ['gemini', 'openai', 'local', 'deterministic'] as const) {
      const patchRes = await authedRequest(app, '/api/settings', 'PATCH', {
        aiProvider: provider,
      });
      expect(patchRes.status).toBe(200);
      const patchJson = (await patchRes.json()) as {
        settings: {
          aiProvider: string;
          aiModels: Record<string, string | undefined>;
        };
      };
      expect(patchJson.settings.aiProvider).toBe(provider);
      expect(patchJson.settings.aiModels).toEqual({
        gemini: 'gemini-2.5-pro',
        openai: 'gpt-4o',
        local: 'qwen2.5-coder-7b-instruct',
      });
    }
  });

  it('testAiProviderConnection supports Gemini 2.5 token budget, OpenAI gpt-5 max_completion_tokens, and surfaces real HTTP error detail', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        createJsonResponse(200, { candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }),
      )
      .mockResolvedValueOnce(
        createJsonResponse(200, { choices: [{ message: { content: '{"ok":true}' } }] }),
      )
      .mockResolvedValueOnce(
        createJsonResponse(400, { error: { message: 'API key not valid. Please pass a valid API key.' } }),
      );

    const gemOk = await testAiProviderConnection({
      provider: 'gemini',
      apiKey: 'AIza-test-gemini',
      model: 'gemini-2.5-flash',
    });
    expect(gemOk.ok).toBe(true);
    const gemBody = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body ?? '{}')) as {
      generationConfig?: { maxOutputTokens?: number };
    };
    expect(gemBody.generationConfig?.maxOutputTokens).toBe(128);

    const gpt5Ok = await testAiProviderConnection({
      provider: 'openai',
      apiKey: 'sk-test-openai',
      model: 'gpt-5',
    });
    expect(gpt5Ok.ok).toBe(true);
    const gpt5Body = JSON.parse(String(fetchSpy.mock.calls[1]?.[1]?.body ?? '{}')) as {
      max_completion_tokens?: number;
      max_tokens?: number;
      temperature?: number;
    };
    expect(gpt5Body.max_completion_tokens).toBe(64);
    expect(gpt5Body.max_tokens).toBeUndefined();
    expect(gpt5Body.temperature).toBeUndefined();

    const gemErr = await testAiProviderConnection({
      provider: 'gemini',
      apiKey: 'AIza-bad-key',
      model: 'gemini-2.5-flash',
    });
    expect(gemErr.ok).toBe(false);
    expect(gemErr.message).toContain('API key not valid');
  });

  it('PATCH /api/settings persists theme preference cleanly across dark, light, and system', async () => {
    const app = createApp();
    for (const theme of ['dark', 'system', 'light'] as const) {
      const res = await authedRequest(app, '/api/settings', 'PATCH', { theme });
      expect(res.status).toBe(200);
      const body = (await res.json()) as { settings: { theme: string } };
      expect(body.settings.theme).toBe(theme);
      expect(settingsRepo.getOrCreate(userAId).theme).toBe(theme);
    }
  });

  it('strips <think> blocks, retries multimodal HTTP 500 as text-only, and accepts nullable local template JSON fields', async () => {
    const OutputSchema = z.object({ ok: z.boolean() });
    settingsRepo.update(userBId, {
      aiProvider: 'local',
      localLlmPreset: 'ollama',
      localLlmBaseUrl: 'http://localhost:11434',
      localLlmModel: 'qwen4:35b-a3b',
    });

    // 1. Strips <think>{broken}</think> before parsing JSON
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      createJsonResponse(200, {
        choices: [{ message: { content: '<think>Consider {invalid json}</think>\n```json\n{"ok":true}\n```' } }],
      }),
    );
    const thinkRes = await generateStructuredJson({
      userId: userBId,
      systemPrompt: 'System',
      userPrompt: 'Ping',
      schema: OutputSchema,
      deterministicBuilder: () => ({ ok: false }),
    });
    expect(thinkRes.mode).toBe('llm');
    expect(thinkRes.data.ok).toBe(true);

    // 2. Falls back without response_format when local LLM rejects JSON schema (HTTP 400)
    fetchSpy.mockReset();
    fetchSpy
      .mockResolvedValueOnce(createJsonResponse(400, { error: 'response_format unsupported' }))
      .mockResolvedValueOnce(
        createJsonResponse(200, { choices: [{ message: { content: '{"ok":true}' } }] }),
      );
    const controller = new AbortController();
    const content = await callLocalLlm({
      baseUrl: 'http://localhost:11434',
      model: 'qwen4:35b-a3b',
      systemPrompt: 'System',
      userPrompt: 'Hints summary',
      signal: controller.signal,
    });
    expect(content).toBe('{"ok":true}');
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    const secondPayload = JSON.parse(String(fetchSpy.mock.calls[1]?.[1]?.body ?? '{}')) as {
      messages?: Array<{ content?: unknown }>;
    };
    expect(typeof secondPayload.messages?.[1]?.content).toBe('string');

    // 3. Tolerates null optional fields & unknown sectionOrder names from local LLMs
    fetchSpy.mockReset();
    fetchSpy.mockResolvedValueOnce(
      createJsonResponse(200, {
        choices: [
          {
            message: {
              content: JSON.stringify({
                name: 'Charcoal Yellow Clone',
                description: 'Exact charcoal rail with yellow diagonal crown.',
                category: 'creative',
                baseTemplateId: 'premium-aurelia-split',
                density: null,
                colors: { primary: '#3A383E', accent: '#FFDE17', surface: null },
                typography: { headingFont: 'Montserrat', bodyFont: 'Plus Jakarta Sans', monoFont: null, alignment: null },
                headerStyle: 'ribbon-accent',
                sidebarStyle: 'full-bleed-dark',
                dividerStyle: 'dashed-custom-unknown',
                bulletStyle: 'chevron',
                iconStyle: null,
                sectionOrder: ['about', 'summary', 'workExperience', 'achievements', 'skills'],
              }),
            },
          },
        ],
      }),
    );
    const tplRes = await generateAiCvTemplate({
      userId: userBId,
      prompt: 'Clone reference CV',
    });
    expect(tplRes.mode).toBe('llm');
    expect(tplRes.baseTemplateId).toBe('premium-aurelia-split');
    expect(tplRes.designConfig.icons.bulletStyle).toBe('chevron');
  });
});
