import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { closeDb } from '@/lib/db/client';
import { settingsRepo, usersRepo } from '@/lib/db/repositories';
import { hashPassword } from '@/lib/auth/password';
import { generateAiCvTemplate } from '@/lib/ai/template-generator';
import { analyzeRgbaBuffer } from '@/components/templates/reference-image-pixels';
import { CustomTemplatePostSchema } from '@/server/api/templates/custom/schema';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-ai-clone-provider-'));
const originalEnv = { ...process.env };
let userId = '';

function setPixel(rgba: Uint8ClampedArray, w: number, x: number, y: number, r: number, g: number, b: number) {
  const idx = (y * w + x) * 4;
  rgba[idx] = r;
  rgba[idx + 1] = g;
  rgba[idx + 2] = b;
  rgba[idx + 3] = 255;
}

function buildSampleVisualHints() {
  const w = 96;
  const h = 128;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      setPixel(rgba, w, x, y, 255, 255, 255);
      if (y < 42) {
        setPixel(rgba, w, x, y, 168, 121, 76);
        if (x >= 60 && x < 90 && y >= 6 && y < 38) setPixel(rgba, w, x, y, 236, 233, 230);
      } else if (x >= 58) {
        setPixel(rgba, w, x, y, 12, 51, 84);
      }
    }
  }
  return analyzeRgbaBuffer(rgba, w, h);
}

beforeAll(() => {
  process.env.ATELIER_DB_PATH = path.join(tempDir, 'ai-clone-active.db');
  delete process.env.OPENAI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.GEMINI_API_KEY;

  const user = usersRepo.create({
    email: 'clone-ai@atelier.test',
    name: 'Clone Active AI User',
    passwordHash: hashPassword('StrongPass123!'),
  });
  userId = user.id;
});

beforeEach(() => {
  delete process.env.OPENAI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.GEMINI_API_KEY;
  vi.stubEnv('ALLOW_LOCAL_LLM', 'true');
  vi.stubEnv('LOCAL_LLM_ALLOWED_HOSTS', 'localhost,127.0.0.1');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

afterAll(() => {
  closeDb();
  process.env = originalEnv;
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('Active-AI-First Hybrid Cloning with Automatic No-AI Fallback', () => {
  const sampleImage = [{ mimeType: 'image/jpeg' as const, base64Data: 'QUJDREVGR0hJSktMTU5PUA==' }];

  it('uses active Ollama model (qwen4:35b-a3b) with multimodal image_url while keeping traced vector shapes intact', async () => {
    settingsRepo.update(userId, {
      aiProvider: 'local',
      localLlmPreset: 'ollama',
      localLlmBaseUrl: 'http://localhost:11434',
      localLlmModel: 'qwen4:35b-a3b',
    });

    const capturedRequests: Array<{ url: string; body: Record<string, unknown> }> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
        capturedRequests.push({ url, body });
        return new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    name: 'Qwen Editorial Rail',
                    description: 'Matched editorial serif headers and capsule timeline via Ollama Qwen 4.',
                    typography: { headingFont: 'Cormorant Garamond', bodyFont: 'Manrope' },
                    universal: { timelineStyle: 'capsule-bar', skillStyle: 'knob-slider', headerAlign: 'center' },
                  }),
                },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }),
    );

    const hints = buildSampleVisualHints();
    const res = await generateAiCvTemplate({
      userId,
      prompt: '',
      variationSeed: 0,
      visualHints: hints,
      referenceImages: sampleImage,
    });

    expect(capturedRequests.length).toBe(1);
    expect(capturedRequests[0]!.url).toBe('http://localhost:11434/v1/chat/completions');
    expect(capturedRequests[0]!.body.model).toBe('qwen4:35b-a3b');
    const messages = capturedRequests[0]!.body.messages as Array<{ role: string; content: unknown }>;
    const userContent = messages.find((m) => m.role === 'user')?.content as Array<{ type: string; image_url?: { url: string } }>;
    expect(Array.isArray(userContent)).toBe(true);
    expect(userContent.some((part) => part.type === 'image_url' && part.image_url?.url.startsWith('data:image/jpeg;base64,'))).toBe(true);

    expect(res.mode).toBe('llm');
    expect(res.providerUsed).toBe('local');
    expect(res.modelUsed).toBe('qwen4:35b-a3b');
    expect(res.name).toBe('Qwen Editorial Rail');
    expect(res.designConfig.typography.headingFont).toBe('Cormorant Garamond');
    expect(res.designConfig.typography.bodyFont).toBe('Manrope');
    expect(res.designConfig.layout.premiumVariant).toBe('universal-clone');
    expect(res.designConfig.universalClone?.shapes).toEqual(hints.universalClone?.shapes);
    expect(res.designConfig.universalClone?.timelineStyle).toBe('capsule-bar');
    expect(res.designConfig.universalClone?.skillStyle).toBe('knob-slider');
    expect(res.designConfig.universalClone?.headerBox.align).toBe('center');
  });

  it('auto-retries text-only when an active local model rejects multimodal image_url', async () => {
    settingsRepo.update(userId, {
      aiProvider: 'local',
      localLlmPreset: 'ollama',
      localLlmBaseUrl: 'http://localhost:11434',
      localLlmModel: 'llama3.1:8b',
    });

    const fetchMock = vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
      const body = init?.body ? (JSON.parse(String(init.body)) as { messages?: Array<{ content: unknown }> }) : {};
      const userContent = body.messages?.[1]?.content;
      if (Array.isArray(userContent)) {
        return new Response(JSON.stringify({ error: 'model does not support images' }), { status: 400 });
      }
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: JSON.stringify({ typography: { headingFont: 'Fraunces', bodyFont: 'Inter' } }) } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const hints = buildSampleVisualHints();
    const res = await generateAiCvTemplate({
      userId,
      prompt: '',
      variationSeed: 0,
      visualHints: hints,
      referenceImages: sampleImage,
    });

    expect(fetchMock.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(res.mode).toBe('llm');
    expect(res.providerUsed).toBe('local');
    expect(res.modelUsed).toBe('llama3.1:8b');
    expect(res.designConfig.typography.headingFont).toBe('Fraunces');
    expect(res.designConfig.universalClone?.shapes).toEqual(hints.universalClone?.shapes);
  });

  it('uses the No-AI deterministic version with zero network calls when Offline Rules Engine is active', async () => {
    settingsRepo.update(userId, {
      aiProvider: 'deterministic',
      localLlmModel: 'qwen4:35b-a3b',
    });

    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const hints = buildSampleVisualHints();
    const res = await generateAiCvTemplate({
      userId,
      prompt: '',
      variationSeed: 0,
      visualHints: hints,
      referenceImages: sampleImage,
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(res.mode).toBe('deterministic-fallback');
    expect(res.providerUsed).toBe('deterministic');
    expect(res.designConfig.layout.premiumVariant).toBe('universal-clone');
    expect(res.designConfig.universalClone?.shapes).toEqual(hints.universalClone?.shapes);
  });

  it('falls back cleanly to No-AI clone when active Ollama server is unreachable', async () => {
    settingsRepo.update(userId, {
      aiProvider: 'local',
      localLlmPreset: 'ollama',
      localLlmBaseUrl: 'http://localhost:11434',
      localLlmModel: 'qwen4:35b-a3b',
    });

    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new Error('connect ECONNREFUSED 127.0.0.1:11434');
    }));

    const hints = buildSampleVisualHints();
    const res = await generateAiCvTemplate({
      userId,
      prompt: '',
      variationSeed: 0,
      visualHints: hints,
      referenceImages: sampleImage,
    });

    expect(res.mode).toBe('deterministic-fallback');
    expect(res.providerUsed).toBe('deterministic');
    expect(res.warnings.length).toBeGreaterThan(0);
    expect(res.designConfig.layout.premiumVariant).toBe('universal-clone');
    expect(res.designConfig.universalClone?.shapes).toEqual(hints.universalClone?.shapes);
  });

  it('keeps explicit user prompt directives in command even when active Ollama responds', async () => {
    settingsRepo.update(userId, {
      aiProvider: 'local',
      localLlmPreset: 'ollama',
      localLlmBaseUrl: 'http://localhost:11434',
      localLlmModel: 'qwen4:35b-a3b',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    name: 'AI Suggested Style',
                    typography: { headingFont: 'Cormorant Garamond', bodyFont: 'Work Sans' },
                    palette: { primary: '#0F2744', accent: '#1D4ED8' },
                  }),
                },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    const hints = buildSampleVisualHints();
    const res = await generateAiCvTemplate({
      userId,
      prompt: 'deep emerald and gold, Fraunces font, compact',
      variationSeed: 1,
      visualHints: hints,
      referenceImages: sampleImage,
    });

    expect(res.mode).toBe('llm');
    expect(res.designConfig.typography.headingFont).toBe('Fraunces');
    expect(res.designConfig.colors.primary).toBe('#1B4332');
    expect(res.designConfig.colors.accent).toBe('#C58B2A');
    expect(res.designConfig.layout.marginsMm.top).toBe(11);
    expect(res.designConfig.universalClone?.shapes).toEqual(hints.universalClone?.shapes);
  });

  it('validates referenceImages MIME types and base64 payloads strictly in CustomTemplatePostSchema', () => {
    const valid = CustomTemplatePostSchema.safeParse({
      action: 'generate',
      referenceImages: sampleImage,
    });
    expect(valid.success).toBe(true);

    const badMime = CustomTemplatePostSchema.safeParse({
      action: 'generate',
      referenceImages: [{ mimeType: 'image/svg+xml', base64Data: 'QUJDREVGR0hJSktMTU5PUA==' }],
    });
    expect(badMime.success).toBe(false);

    const badBase64 = CustomTemplatePostSchema.safeParse({
      action: 'generate',
      referenceImages: [{ mimeType: 'image/png', base64Data: '<script>alert(1)</script>' }],
    });
    expect(badBase64.success).toBe(false);
  });
});