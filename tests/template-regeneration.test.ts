import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { z } from 'zod';
import { hashPassword, packSignedSessionCookie, SESSION_COOKIE_NAME } from '@/lib/auth';
import { generateStructuredJson } from '@/lib/ai/provider';
import { generateAiCvTemplate } from '@/lib/ai/template-generator';
import { closeDb, getDb } from '@/lib/db/client';
import { sessionsRepo, usersRepo } from '@/lib/db/repositories';
import { getTemplateById, isDarkBackgroundColor } from '@/lib/templates';
import { analyzeRgbaBuffer } from '@/components/templates/reference-image-pixels';
import { createApp } from '@/server/app';
import { CVDesignConfigSchema } from '@/types';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-tpl-regen-'));
const dbPath = path.join(tempDir, 'tpl-regen.db');
const originalEnv = { ...process.env };

let userId = '';
let signedCookie = '';

function createMockJsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

beforeAll(() => {
  process.env.ATELIER_DB_PATH = dbPath;
  delete process.env.OPENAI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.GEMINI_API_KEY;

  getDb();
  const user = usersRepo.create({
    email: 'regen-studio@ateliercv.test',
    name: 'Regen Studio User',
    passwordHash: hashPassword('StrongPass123!'),
  });
  userId = user.id;

  const rawSession = 'regen-session-token-1';
  sessionsRepo.create(userId, rawSession, 1);
  signedCookie = packSignedSessionCookie(rawSession);
});

beforeEach(() => {
  delete process.env.OPENAI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.GEMINI_API_KEY;
});

afterEach(() => {
  vi.restoreAllMocks();
  process.env = { ...originalEnv, ATELIER_DB_PATH: dbPath };
});

afterAll(() => {
  closeDb();
  if (originalEnv.ATELIER_DB_PATH === undefined) {
    delete process.env.ATELIER_DB_PATH;
  } else {
    process.env.ATELIER_DB_PATH = originalEnv.ATELIER_DB_PATH;
  }
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('AI CV Template Regeneration & Reference Images', () => {
  it('generates 4 distinct baseTemplateIds across consecutive regenerate clicks', async () => {
    const seen: string[] = [];

    for (let seed = 0; seed < 4; seed++) {
      const result = await generateAiCvTemplate({
        userId,
        prompt: 'Academic CV focused on education and scientific publications',
        variationSeed: seed,
        excludeBaseTemplateIds: [...seen],
      });

      expect(() => CVDesignConfigSchema.parse(result.designConfig)).not.toThrow();
      expect(seen).not.toContain(result.baseTemplateId);
      seen.push(result.baseTemplateId);
    }

    expect(new Set(seen).size).toBe(4);
  });

  it('honors visualHints for left sidebar, custom extracted colors, dark canvas, and top banner', async () => {
    const leftResult = await generateAiCvTemplate({
      userId,
      prompt: 'Match uploaded reference CV style',
      variationSeed: 1,
      visualHints: {
        sidebarPosition: 'left',
        primaryHex: '#1E40AF',
        accentHex: '#0D9488',
        isDarkCanvas: false,
      },
    });
    const leftTpl = getTemplateById(leftResult.baseTemplateId);
    expect(leftTpl.defaultDesign.layout.columns).toBe(2);
    expect(leftTpl.defaultDesign.layout.sidebarPosition).toBe('left');
    expect(() => CVDesignConfigSchema.parse(leftResult.designConfig)).not.toThrow();

    const darkResult = await generateAiCvTemplate({
      userId,
      prompt: 'Match dark cyber reference',
      variationSeed: 1,
      visualHints: {
        isDarkCanvas: true,
      },
    });
    expect(isDarkBackgroundColor(darkResult.designConfig.colors.background)).toBe(true);

    const bannerResult = await generateAiCvTemplate({
      userId,
      prompt: 'Match banner CV layout',
      variationSeed: 1,
      visualHints: {
        hasTopBanner: true,
        sidebarPosition: 'none',
      },
    });
    expect(bannerResult.designConfig.layout.headerStyle).toBe('full-bleed-banner');
  });

  it('forwards custom temperature to OpenAI, Anthropic, and Gemini and supports visualHints-only generation on POST /api/templates/custom', async () => {
    const TestSchema = z.object({ ok: z.boolean() });

    // 1. OpenAI
    process.env.OPENAI_API_KEY = 'sk-test-openai-key';
    let capturedBody: Record<string, unknown> = {};
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      capturedBody = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      return createMockJsonResponse(200, {
        choices: [{ message: { content: JSON.stringify({ ok: true }) } }],
      });
    });

    const openaiRes = await generateStructuredJson({
      userId,
      systemPrompt: 'System',
      userPrompt: 'Match CV layout',
      schema: TestSchema,
      deterministicBuilder: () => ({ ok: false }),
      temperature: 0.72,
    });
    expect(openaiRes.mode).toBe('llm');
    expect(capturedBody.temperature).toBe(0.72);

    // 2. Anthropic
    delete process.env.OPENAI_API_KEY;
    process.env.ANTHROPIC_API_KEY = 'sk-ant-test-key';
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      capturedBody = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      return createMockJsonResponse(200, {
        content: [{ type: 'text', text: JSON.stringify({ ok: true }) }],
      });
    });

    const anthropicRes = await generateStructuredJson({
      userId,
      systemPrompt: 'System',
      userPrompt: 'Match CV layout',
      schema: TestSchema,
      deterministicBuilder: () => ({ ok: false }),
      temperature: 0.65,
    });
    expect(anthropicRes.mode).toBe('llm');
    expect(capturedBody.temperature).toBe(0.65);

    // 3. Gemini
    delete process.env.ANTHROPIC_API_KEY;
    process.env.GEMINI_API_KEY = 'AIzaSyTestKey123';
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      capturedBody = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      return createMockJsonResponse(200, {
        candidates: [{ content: { parts: [{ text: JSON.stringify({ ok: true }) }] } }],
      });
    });

    const geminiRes = await generateStructuredJson({
      userId,
      systemPrompt: 'System',
      userPrompt: 'Match CV layout',
      schema: TestSchema,
      deterministicBuilder: () => ({ ok: false }),
      temperature: 0.8,
    });
    expect(geminiRes.mode).toBe('llm');
    const gemConfig = capturedBody.generationConfig as { temperature?: number };
    expect(gemConfig.temperature).toBe(0.8);

    // 4. VisualHints-only clone uses active AI (Gemini) when configured, then falls back cleanly when AI is off
    const app = createApp();
    const imgWithAiRes = await app.request('http://localhost/api/templates/custom', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `${SESSION_COOKIE_NAME}=${signedCookie}`,
      },
      body: JSON.stringify({
        action: 'generate',
        save: false,
        visualHints: {
          sidebarPosition: 'left',
          primaryHex: '#1B4332',
          accentHex: '#B45309',
        },
      }),
    });
    expect(imgWithAiRes.status).toBe(200);
    const withAiJson = (await imgWithAiRes.json()) as {
      preview: { designConfig: unknown };
      providerUsed: string;
    };
    expect(withAiJson.providerUsed).toBe('gemini');
    expect(() => CVDesignConfigSchema.parse(withAiJson.preview.designConfig)).not.toThrow();

    delete process.env.GEMINI_API_KEY;
    const imgOnlyRes = await app.request('http://localhost/api/templates/custom', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `${SESSION_COOKIE_NAME}=${signedCookie}`,
      },
      body: JSON.stringify({
        action: 'generate',
        save: false,
        visualHints: {
          sidebarPosition: 'left',
          primaryHex: '#1B4332',
          accentHex: '#B45309',
        },
      }),
    });
    expect(imgOnlyRes.status).toBe(200);
    const firstJson = (await imgOnlyRes.json()) as {
      preview: { designConfig: unknown };
      providerUsed: string;
    };
    expect(firstJson.providerUsed).toBe('deterministic');
    expect(() => CVDesignConfigSchema.parse(firstJson.preview.designConfig)).not.toThrow();
  });

  it('auto-crops white thumbnail padding, detects diagonal yellow crown + rounded portrait, and locks onto premium-aurelia-split on generate and regenerate', async () => {
    const w = 96;
    const h = 128;
    const rgba = new Uint8ClampedArray(w * h * 4);

    // Fill outer 14% left/right white padding and white document main column
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        rgba[idx] = 255;
        rgba[idx + 1] = 255;
        rgba[idx + 2] = 255;
        rgba[idx + 3] = 255;

        const inDoc = x >= 14 && x < 82;
        const inLeftSidebar = x >= 14 && x < 36;
        if (!inDoc || !inLeftSidebar) continue;

        const inPortraitBox = x >= 19 && x < 31 && y >= 14 && y < 30;
        const isPortraitCorner = (x === 19 || x === 30) && (y === 14 || y === 29);
        const inPortrait = inPortraitBox && !isPortraitCorner;
        const crownLimitY = 20 - ((x - 14) / 22) * 10;

        if (y >= 118) {
          // Bright yellow bottom strip (#FFDE17)
          rgba[idx] = 255;
          rgba[idx + 1] = 222;
          rgba[idx + 2] = 23;
        } else if (inPortrait) {
          // Rounded-square warm skin/portrait photo patch
          rgba[idx] = 198;
          rgba[idx + 1] = 148;
          rgba[idx + 2] = 122;
        } else if (y < 10 || y < crownLimitY) {
          // Bright yellow diagonal top crown (#FFDE17): full width for y < 10, tapering slant across y: 10..20
          rgba[idx] = 255;
          rgba[idx + 1] = 222;
          rgba[idx + 2] = 23;
        } else {
          // Dark charcoal rail (#3A383E)
          rgba[idx] = 58;
          rgba[idx + 1] = 56;
          rgba[idx + 2] = 62;
        }
      }
    }

    const hints = analyzeRgbaBuffer(rgba, w, h);
    expect(hints.isDarkCanvas).toBe(false);
    expect(hints.sidebarPosition).toBe('left');
    expect(hints.hasDarkSidebar).toBe(true);
    expect(hints.hasPhoto).toBe(true);
    expect(hints.universalClone).toBeDefined();
    expect(hints.universalClone!.shapes.length).toBeGreaterThan(0);
    expect(hints.universalClone!.shapes.some((s) => s.repeatOnContinuation)).toBe(true);
    expect(hints.universalClone!.photoSlot).toBeDefined();
    expect(isDarkBackgroundColor(hints.universalClone!.palette.primary)).toBe(true);
    expect(isDarkBackgroundColor(hints.universalClone!.palette.accent)).toBe(false);

    // Generate (seed=0) and Regenerate (seed=1, 2) preserve universal vector shapes and update palette
    const serifHeadingFonts = ['Libre Baskerville', 'Newsreader', 'Merriweather'];
    for (let seed = 0; seed < 3; seed++) {
      const res = await generateAiCvTemplate({
        userId,
        prompt: '',
        variationSeed: seed,
        visualHints: hints,
      });

      expect(() => CVDesignConfigSchema.parse(res.designConfig)).not.toThrow();
      expect(res.designConfig.layout.premiumVariant).toBe('universal-clone');
      expect(res.designConfig.universalClone?.shapes).toEqual(hints.universalClone!.shapes);
      expect(isDarkBackgroundColor(res.designConfig.colors.surface)).toBe(true);
      expect(isDarkBackgroundColor(res.designConfig.colors.accent)).toBe(false);
      expect(res.designConfig.photoSettings.enabled).toBe(true);
      expect(serifHeadingFonts.includes(res.designConfig.typography.headingFont)).toBe(false);
    }
  });

  it('preserves exact vivid yellow #FACC15 and dark charcoal #333336 clone colors and locks diagonal-crown structure across seeds', async () => {
    const exactHints = {
      sidebarPosition: 'left' as const,
      sidebarWidthPercent: 34,
      hasDarkSidebar: true,
      sidebarBgHex: '#333336',
      primaryHex: '#FACC15',
      accentHex: '#FACC15',
      hasSidebarAccentCrown: true,
      hasDiagonalCrown: true,
      hasSidebarBottomBand: true,
      hasPhoto: true,
      photoFrame: 'rounded' as const,
      density: 'compact' as const,
    };

    for (let seed = 0; seed < 3; seed++) {
      const result = await generateAiCvTemplate({
        userId,
        prompt: 'Exact visual clone of uploaded yellow and charcoal CV',
        variationSeed: seed,
        excludeBaseTemplateIds: seed > 0 ? ['premium-aurelia-split'] : [],
        visualHints: exactHints,
      });

      expect(() => CVDesignConfigSchema.parse(result.designConfig)).not.toThrow();
      expect(result.baseTemplateId).toBe('premium-aurelia-split');
      expect(result.designConfig.colors.primary).toBe('#333336');
      expect(result.designConfig.colors.surface).toBe('#333336');
      expect(result.designConfig.colors.accent).toBe('#FACC15');
      expect(result.designConfig.layout.headerStyle).toBe('ribbon-accent');
      expect(result.designConfig.layout.sidebarStyle).toBe('full-bleed-dark');
      expect(result.designConfig.layout.columnWidth).toEqual({ mainPercent: 66, sidebarPercent: 34 });
      expect(result.designConfig.layout.marginsMm).toEqual({ top: 12, right: 12, bottom: 12, left: 12 });
      expect(result.designConfig.icons.showSectionIcons).toBe(false);
      expect(result.designConfig.icons.showContactIcons).toBe(true);
      expect(result.designConfig.icons.bulletStyle).toBe('chevron');
      expect(result.designConfig.icons.dividerStyle).toBe('hairline');
      expect(result.designConfig.typography.sectionHeadingTransform).toBe('uppercase');
      expect(result.designConfig.typography.headingFont).toBe('Montserrat');
      expect(result.designConfig.typography.bodyFont).toBe('Plus Jakarta Sans');
      expect(result.designConfig.photoSettings.enabled).toBe(true);
      expect(result.designConfig.photoSettings.frame).toBe('rounded');
    }

    // Bottom-band-only visual hint without explicit sidebarWidthPercent still locks diagonal clone with 36% rail & 12mm margins
    const bottomBandOnly = await generateAiCvTemplate({
      userId,
      prompt: '',
      variationSeed: 2,
      visualHints: {
        sidebarPosition: 'left',
        hasDarkSidebar: true,
        sidebarBgHex: '#333336',
        primaryHex: '#FACC15',
        hasSidebarBottomBand: true,
        photoFrame: 'circle',
      },
    });
    expect(bottomBandOnly.baseTemplateId).toBe('premium-aurelia-split');
    expect(bottomBandOnly.designConfig.colors.primary).toBe('#333336');
    expect(bottomBandOnly.designConfig.colors.accent).toBe('#FACC15');
    expect(bottomBandOnly.designConfig.layout.headerStyle).toBe('ribbon-accent');
    expect(bottomBandOnly.designConfig.layout.columnWidth).toEqual({ mainPercent: 64, sidebarPercent: 36 });
    expect(bottomBandOnly.designConfig.layout.marginsMm).toEqual({ top: 12, right: 12, bottom: 12, left: 12 });
    expect(bottomBandOnly.designConfig.icons.showSectionIcons).toBe(false);
    expect(bottomBandOnly.designConfig.photoSettings.enabled).toBe(true);
    expect(bottomBandOnly.designConfig.photoSettings.frame).toBe('circle');
  });
});
