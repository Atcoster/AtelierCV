import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import { hashPassword } from '@/lib/auth/password';
import { closeDb, getDb } from '@/lib/db/client';
import { settingsRepo, usersRepo } from '@/lib/db/repositories';
import { callLocalLlm, computeDynamicOllamaNumCtx } from '@/lib/ai/local-llm';
import { createApp } from '@/server/app';

describe('Optional Local LLM Fast Mode (Ollama + OpenAI-compatible servers)', () => {
  let tmpDir = '';
  let cookie = '';
  let userId = '';
  const prevAuthMode = process.env.AUTH_MODE;
  const prevAllowLocalLlm = process.env.ALLOW_LOCAL_LLM;
  const prevAllowedHosts = process.env.LOCAL_LLM_ALLOWED_HOSTS;

  beforeAll(async () => {
    closeDb();
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ateliercv-fast-mode-'));
    process.env.DATABASE_PATH = path.join(tmpDir, 'test.db');
    process.env.STORAGE_DIR = path.join(tmpDir, 'storage');
    process.env.AUTH_MODE = 'accounts';
    process.env.ALLOW_LOCAL_LLM = 'true';
    process.env.LOCAL_LLM_ALLOWED_HOSTS = 'localhost,127.0.0.1';
    process.env.SESSION_SECRET = 'fast-mode-secret-material-at-least-32-chars';
    process.env.APP_ENCRYPTION_KEY = 'fast-mode-encrypt-material-at-least-32-chars';

    getDb();
    const email = `fast-${Date.now()}@example.com`;
    const user = usersRepo.create({
      email,
      name: 'Fast Mode Tester',
      passwordHash: hashPassword('StrongPass!23'),
    });
    userId = user.id;

    const app = createApp();
    const loginRes = await app.request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'StrongPass!23' }),
    });
    cookie = (loginRes.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  afterAll(() => {
    closeDb();
    if (prevAuthMode === undefined) delete process.env.AUTH_MODE;
    else process.env.AUTH_MODE = prevAuthMode;
    if (prevAllowLocalLlm === undefined) delete process.env.ALLOW_LOCAL_LLM;
    else process.env.ALLOW_LOCAL_LLM = prevAllowLocalLlm;
    if (prevAllowedHosts === undefined) delete process.env.LOCAL_LLM_ALLOWED_HOSTS;
    else process.env.LOCAL_LLM_ALLOWED_HOSTS = prevAllowedHosts;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('defaults localLlmFastMode to false and persists PATCH updates via /api/settings', async () => {
    expect(settingsRepo.getOrCreate(userId).localLlmFastMode).toBe(false);

    const app = createApp();
    const enableRes = await app.request('http://localhost/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ localLlmFastMode: true }),
    });
    expect(enableRes.status).toBe(200);
    const enabledBody = (await enableRes.json()) as { settings: { localLlmFastMode: boolean } };
    expect(enabledBody.settings.localLlmFastMode).toBe(true);
    expect(settingsRepo.getOrCreate(userId).localLlmFastMode).toBe(true);

    const disableRes = await app.request('http://localhost/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ localLlmFastMode: false }),
    });
    expect(disableRes.status).toBe(200);
    expect(settingsRepo.getOrCreate(userId).localLlmFastMode).toBe(false);
  });

  it('clamps dynamic Ollama num_ctx cleanly between 4096 and 16384', () => {
    expect(computeDynamicOllamaNumCtx('sys', 'user', 1000)).toBe(4096);
    expect(computeDynamicOllamaNumCtx('x'.repeat(30_000), 'y'.repeat(30_000), 1200)).toBe(16384);
  });

  it('uses native Ollama /api/chat with think: false, keep_alive, format json, and falls back on 404', async () => {
    const calls: Array<{ url: string; body: Record<string, unknown> }> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL, init?: RequestInit) => {
        const url = String(input);
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        calls.push({ url, body });
        return new Response(JSON.stringify({ message: { content: '{"ok":true}' } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }),
    );

    const resText = await callLocalLlm({
      baseUrl: 'http://localhost:11434',
      model: 'qwen4:35b-a3b',
      preset: 'ollama',
      fastMode: true,
      systemPrompt: 'sys',
      userPrompt: 'usr',
      maxTokens: 1200,
      signal: new AbortController().signal,
    });
    expect(resText).toBe('{"ok":true}');
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe('http://localhost:11434/api/chat');
    expect(calls[0]!.body.think).toBe(false);
    expect(calls[0]!.body.keep_alive).toBe('30m');
    expect(calls[0]!.body.format).toBe('json');
    expect((calls[0]!.body.options as Record<string, unknown>).num_ctx).toBe(4096);

    calls.length = 0;
    let first = true;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL, init?: RequestInit) => {
        const url = String(input);
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        calls.push({ url, body });
        if (first) {
          first = false;
          return new Response('Not Found', { status: 404 });
        }
        return new Response(
          JSON.stringify({ choices: [{ message: { content: '{"fallback":true}' } }] }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }),
    );

    const fallbackText = await callLocalLlm({
      baseUrl: 'http://localhost:11434',
      model: 'qwen4:35b-a3b',
      preset: 'ollama',
      fastMode: true,
      systemPrompt: 'sys',
      userPrompt: 'usr',
      signal: new AbortController().signal,
    });
    expect(fallbackText).toBe('{"fallback":true}');
    expect(calls.map((c) => c.url)).toEqual([
      'http://localhost:11434/api/chat',
      'http://localhost:11434/v1/chat/completions',
    ]);
    expect(calls[1]!.body.reasoning_effort).toBe('none');
  });

  it('sends reasoning_effort: none on LM Studio / OpenAI-compatible servers in fastMode and preserves standard payload when disabled', async () => {
    const calls: Array<{ url: string; body: Record<string, unknown> }> = [];
    let attempt = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL, init?: RequestInit) => {
        attempt += 1;
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        calls.push({ url: String(input), body });
        if (attempt === 1) {
          return new Response(JSON.stringify({ error: { message: 'unknown field reasoning_effort' } }), {
            status: 400,
          });
        }
        return new Response(JSON.stringify({ choices: [{ message: { content: '{"lm":true}' } }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }),
    );

    const lmResult = await callLocalLlm({
      baseUrl: 'http://localhost:1234/v1',
      model: 'qwen-local',
      preset: 'lmstudio',
      fastMode: true,
      systemPrompt: 'sys',
      userPrompt: 'usr',
      signal: new AbortController().signal,
    });
    expect(lmResult).toBe('{"lm":true}');
    expect(calls).toHaveLength(2);
    expect(calls[0]!.url).toBe('http://localhost:1234/v1/chat/completions');
    expect(calls[0]!.body.reasoning_effort).toBe('none');
    expect(calls[1]!.body.reasoning_effort).toBeUndefined();

    calls.length = 0;
    const standardResult = await callLocalLlm({
      baseUrl: 'http://localhost:11434',
      model: 'qwen4:35b-a3b',
      preset: 'ollama',
      fastMode: false,
      systemPrompt: 'sys',
      userPrompt: 'usr',
      signal: new AbortController().signal,
    });
    expect(standardResult).toBe('{"lm":true}');
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe('http://localhost:11434/v1/chat/completions');
    expect(calls[0]!.body.reasoning_effort).toBeUndefined();
    expect(calls[0]!.body.max_tokens).toBe(4096);
  });
});
