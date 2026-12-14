import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vite-plus/test';
import { getPhotoFrameDimensions } from '@/components/cv-renderer/core/format-and-photo';
import { cropDocumentBox } from '@/components/templates/reference-image-geometry';
import { analyzeRgbaBuffer } from '@/components/templates/reference-image-pixels';
import { generateAiCvTemplate, type ReferenceVisualHints } from '@/lib/ai/template-generator';
import { hashPassword } from '@/lib/auth/password';
import { closeDb, getDb } from '@/lib/db/client';
import { usersRepo } from '@/lib/db/repositories';
import { getTemplateById } from '@/lib/templates';
import { createApp } from '@/server/app';
import { CVDesignConfigSchema } from '@/types';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-maritime-arch-test-'));
const originalEnv = { ...process.env };
let offlineUserId = '';

function parseRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

function maxRgbChannelDiff(hexA: string, hexB: string): number {
  const [r1, g1, b1] = parseRgb(hexA);
  const [r2, g2, b2] = parseRgb(hexB);
  return Math.max(Math.abs(r1 - r2), Math.abs(g1 - g2), Math.abs(b1 - b2));
}

function fillRect(
  data: Uint8ClampedArray,
  width: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  hex: string,
): void {
  const [r, g, b] = parseRgb(hex);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const idx = (y * width + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }
}

/**
 * Paints the core interlocking maritime-arch CV sheet (white header with navy/bronze text,
 * #0C3354 summary stadium, top-right portrait, #B57C4E skills block, and lower-left #0C3354 rail)
 * inside the given sheet bounding box.
 */
function paintInterlockingArchSheet(
  data: Uint8ClampedArray,
  w: number,
  sx: number,
  sy: number,
  cw: number,
  ch: number,
): void {
  fillRect(data, w, sx, sy, sx + cw, sy + ch, '#FFFFFF');

  // Top-left masthead text bar + subtitle pill (light region overall: avgLum > 0.70, accentRatio < 0.20)
  fillRect(data, w, sx + 4, sy + 6, sx + 34, sy + 7, '#0C3354');
  fillRect(data, w, sx + 4, sy + 14, sx + 24, sy + 16, '#B57C4E');

  // Upper-mid-left navy #0C3354 summary stadium (ry 0.19..0.30)
  fillRect(
    data,
    w,
    sx + Math.floor(cw * 0.04),
    sy + Math.floor(ch * 0.19),
    sx + Math.floor(cw * 0.58),
    sy + Math.floor(ch * 0.30),
    '#0C3354',
  );

  // Top-right portrait block (rx 0.64..0.94, ry 0.03..0.29)
  const px0 = sx + Math.floor(cw * 0.64);
  const px1 = sx + Math.floor(cw * 0.94);
  const py0 = sy + Math.floor(ch * 0.03);
  const py1 = sy + Math.floor(ch * 0.29);
  fillRect(data, w, px0, py0, px1, py1, '#D8CFC6');
  fillRect(data, w, px0 + 5, py0 + 4, px1 - 5, py0 + 14, '#C88E6E');
  fillRect(data, w, px0 + 3, py0 + 14, px1 - 3, py1 - 2, '#1E3A5F');

  // Mid-left contact bars on white (rx 0.02..0.38, ry 0.32..0.42)
  fillRect(data, w, sx + 2, sy + Math.floor(ch * 0.33), sx + 26, sy + Math.floor(ch * 0.35), '#0C3354');
  fillRect(data, w, sx + 2, sy + Math.floor(ch * 0.37), sx + 26, sy + Math.floor(ch * 0.39), '#0C3354');

  // Mid-right warm bronze #B57C4E skills block (rx 0.45..0.95, ry 0.31..0.42)
  fillRect(
    data,
    w,
    sx + Math.floor(cw * 0.45),
    sy + Math.floor(ch * 0.31),
    sx + Math.floor(cw * 0.95),
    sy + Math.floor(ch * 0.42),
    '#B57C4E',
  );

  // Lower-left navy #0C3354 rail starting mid-page (rx 0.00..0.40, ry 0.48..0.96)
  fillRect(
    data,
    w,
    sx,
    sy + Math.floor(ch * 0.48),
    sx + Math.floor(cw * 0.40),
    sy + Math.floor(ch * 0.96),
    '#0C3354',
  );

  // Lower-right white column with subtle dark experience text lines
  fillRect(data, w, sx + Math.floor(cw * 0.47), sy + Math.floor(ch * 0.54), sx + Math.floor(cw * 0.89), sy + Math.floor(ch * 0.56), '#334155');
  fillRect(data, w, sx + Math.floor(cw * 0.47), sy + Math.floor(ch * 0.64), sx + Math.floor(cw * 0.86), sy + Math.floor(ch * 0.66), '#334155');
  fillRect(data, w, sx + Math.floor(cw * 0.47), sy + Math.floor(ch * 0.76), sx + Math.floor(cw * 0.89), sy + Math.floor(ch * 0.78), '#334155');
}

/**
 * Builds a 96x128 RGBA buffer reproducing a promotional outer mockup (#E2E2E2 backdrop,
 * dark top pill, 3 small footer icons) enclosing a white A4 sheet (x:12..84, y:14..114)
 * with interlocking maritime-arch geometry (#0C3354 navy + #B57C4E bronze + top-right portrait).
 */
function buildSyntheticMaritimeArchMockup(): Uint8ClampedArray {
  const w = 96;
  const h = 128;
  const data = new Uint8ClampedArray(w * h * 4);

  // Outer promotional mockup backdrop
  fillRect(data, w, 0, 0, w, h, '#E2E2E2');
  // Narrow top promotional pill ("IMAGES NOT INCLUDED")
  fillRect(data, w, 28, 3, 68, 8, '#1E293B');
  // 3 small footer badge icons
  fillRect(data, w, 30, 120, 35, 125, '#475569');
  fillRect(data, w, 46, 120, 51, 125, '#475569');
  fillRect(data, w, 62, 120, 67, 125, '#475569');

  paintInterlockingArchSheet(data, w, 12, 14, 72, 100);
  return data;
}

/**
 * Builds a 96x128 RGBA buffer simulating a tight, pure white-background screenshot
 * (#FFFFFF outer canvas with minimal side margins and full-height sheet content)
 * to ensure cropDocumentBox does not crop away the sparse white top CV header.
 */
function buildSyntheticWhiteTightArchMockup(): Uint8ClampedArray {
  const w = 96;
  const h = 128;
  const data = new Uint8ClampedArray(w * h * 4);
  fillRect(data, w, 0, 0, w, h, '#FFFFFF');
  paintInterlockingArchSheet(data, w, 4, 2, 88, 124);
  return data;
}

beforeAll(() => {
  process.env.ATELIER_DB_PATH = path.join(tempDir, 'maritime-arch-clone.db');
  delete process.env.OPENAI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.GEMINI_API_KEY;
  getDb();

  const user = usersRepo.create({
    email: 'arch-offline@atelier.test',
    name: 'Offline Cloner',
    passwordHash: hashPassword('StrongPass123!'),
  });
  offlineUserId = user.id;
});

beforeEach(() => {
  delete process.env.OPENAI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.GEMINI_API_KEY;
});

afterAll(() => {
  closeDb();
  process.env = originalEnv;
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('Maritime Arch 1:1 Free Visual Clone Pipeline', () => {
  it('analyzes a synthetic promotional mockup RGBA buffer and traces universal vector shapes, portrait slot, and navy/bronze colors', () => {
    const buffer = buildSyntheticMaritimeArchMockup();
    const hints = analyzeRgbaBuffer(buffer, 96, 128);

    expect(hints.universalClone).toBeDefined();
    expect(hints.universalClone!.shapes.length).toBeGreaterThan(0);
    expect(hints.universalClone!.photoSlot).toBeDefined();
    expect(hints.hasPhoto).toBe(true);
    expect(hints.sidebarPosition).toBe('left');
    expect(hints.hasDarkSidebar).toBe(true);
    expect(hints.sidebarWidthPercent).toBeGreaterThanOrEqual(28);
    expect(hints.sidebarWidthPercent).toBeLessThanOrEqual(44);

    const paletteHexes = [
      hints.universalClone!.palette.primary,
      hints.universalClone!.palette.accent,
      hints.universalClone!.palette.surface,
    ];
    expect(paletteHexes.some((h) => maxRgbChannelDiff(h, '#0C3354') <= 18)).toBe(true);
    expect(paletteHexes.some((h) => maxRgbChannelDiff(h, '#B57C4E') <= 18)).toBe(true);
  });

  it('analyzes a pure white-background tight screenshot without cropping away the top white header', () => {
    const buffer = buildSyntheticWhiteTightArchMockup();
    const croppedBox = cropDocumentBox(buffer, 96, 128);
    expect(croppedBox.y0).toBe(0);
    expect(croppedBox.y1).toBe(128);

    const hints = analyzeRgbaBuffer(buffer, 96, 128);

    expect(hints.universalClone?.shapes.length).toBeGreaterThan(0);
    expect(hints.universalClone?.photoSlot).toBeDefined();
    expect(hints.hasPhoto).toBe(true);
    expect(hints.sidebarPosition).toBe('left');
    expect(hints.hasDarkSidebar).toBe(true);
  });

  it('generates v1 Exact Clone (variationSeed: 0) with deterministic universal-clone shapes, portrait slot, and extracted colors', async () => {
    const buffer = buildSyntheticMaritimeArchMockup();
    const visualHints = analyzeRgbaBuffer(buffer, 96, 128);

    const v1 = await generateAiCvTemplate({
      userId: offlineUserId,
      prompt: 'Clone attached CV template layout',
      visualHints,
      variationSeed: 0,
    });

    expect(v1.mode).toBe('deterministic-fallback');
    expect(v1.providerUsed).toBe('deterministic');
    expect(v1.name).toBe('Visual Shape Clone');
    expect(v1.designConfig.layout.premiumVariant).toBe('universal-clone');
    expect(v1.designConfig.universalClone?.shapes).toEqual(visualHints.universalClone?.shapes);
    expect(v1.designConfig.photoSettings.enabled).toBe(true);
    expect(v1.designConfig.colors.primary).toBe(visualHints.universalClone!.palette.primary);
    expect(v1.designConfig.colors.surface).toBe(visualHints.universalClone!.palette.surface);
    expect(v1.designConfig.colors.accent).toBe(visualHints.universalClone!.palette.accent);
    expect(v1.designConfig.colors.background).toBe('#FFFFFF');
    expect(v1.designConfig.typography.headingFont).toBe('Montserrat');
    expect(v1.designConfig.typography.bodyFont).toBe('Plus Jakarta Sans');
    expect(CVDesignConfigSchema.safeParse(v1.designConfig).success).toBe(true);
  });

  it('generates v2 (variationSeed: 1) keeping exact universal shapes and layout zones with a fresh curated palette and fonts', async () => {
    const buffer = buildSyntheticMaritimeArchMockup();
    const visualHints = analyzeRgbaBuffer(buffer, 96, 128);

    const v1 = await generateAiCvTemplate({
      userId: offlineUserId,
      prompt: 'Clone attached CV template layout',
      visualHints,
      variationSeed: 0,
    });

    const v2 = await generateAiCvTemplate({
      userId: offlineUserId,
      prompt: 'Clone attached CV template layout',
      visualHints,
      variationSeed: 1,
      excludeBaseTemplateIds: ['premium-maritime-arch'],
    });

    expect(v2.mode).toBe('deterministic-fallback');
    expect(v2.providerUsed).toBe('deterministic');
    expect(v2.designConfig.layout.premiumVariant).toBe('universal-clone');
    expect(v2.designConfig.universalClone?.shapes).toEqual(v1.designConfig.universalClone?.shapes);
    expect(v2.designConfig.photoSettings.enabled).toBe(true);
    expect(v2.designConfig.colors.primary).not.toBe(v1.designConfig.colors.primary);
    expect(v2.designConfig.colors.accent).not.toBe(v1.designConfig.colors.accent);
    expect(v2.designConfig.typography.headingFont).not.toBe('Montserrat');
    expect(CVDesignConfigSchema.safeParse(v2.designConfig).success).toBe(true);
  });

  it('generates v3 (variationSeed: 2) keeping exact universal shapes with a third distinct curated palette and fonts', async () => {
    const buffer = buildSyntheticMaritimeArchMockup();
    const visualHints = analyzeRgbaBuffer(buffer, 96, 128);

    const v1 = await generateAiCvTemplate({
      userId: offlineUserId,
      prompt: 'Clone attached CV template layout',
      visualHints,
      variationSeed: 0,
    });

    const v2 = await generateAiCvTemplate({
      userId: offlineUserId,
      prompt: 'Clone attached CV template layout',
      visualHints,
      variationSeed: 1,
      excludeBaseTemplateIds: [v1.baseTemplateId],
    });

    const v3 = await generateAiCvTemplate({
      userId: offlineUserId,
      prompt: 'Clone attached CV template layout',
      visualHints,
      variationSeed: 2,
      excludeBaseTemplateIds: [v1.baseTemplateId, v2.baseTemplateId],
    });

    expect(v3.mode).toBe('deterministic-fallback');
    expect(v3.providerUsed).toBe('deterministic');
    expect(v3.designConfig.layout.premiumVariant).toBe('universal-clone');
    expect(v3.designConfig.universalClone?.shapes).toEqual(v1.designConfig.universalClone?.shapes);
    expect(v3.designConfig.colors.primary).not.toBe(v1.designConfig.colors.primary);
    expect(v3.designConfig.colors.primary).not.toBe(v2.designConfig.colors.primary);
    expect(v3.designConfig.colors.accent).not.toBe(v2.designConfig.colors.accent);
    expect(CVDesignConfigSchema.safeParse(v3.designConfig).success).toBe(true);
  });

  it('registers premium-maritime-arch metadata and computes arch-bottom photo frame dimensions', () => {
    const template = getTemplateById('premium-maritime-arch');
    expect(template.id).toBe('premium-maritime-arch');
    expect(template.recommendedPhotoFrame).toBe('arch-bottom');
    expect(template.defaultDesign.layout.premiumVariant).toBe('maritime-arch');
    expect(template.defaultDesign.photoSettings.frame).toBe('arch-bottom');
    expect(template.defaultDesign.colors.primary).toBe('#0C3354');
    expect(template.defaultDesign.colors.accent).toBe('#B57C4E');

    const frameDims = getPhotoFrameDimensions('arch-bottom', 148);
    expect(frameDims).toEqual({
      width: Math.round(148 * 0.88),
      height: Math.round(148 * 1.16),
      borderRadius: '0 0 9999px 9999px',
    });
  });

  it('handles POST /api/templates/custom action generate (200) and action save (201) with visualHints', async () => {
    const app = createApp();

    const demoRes = await app.request('http://localhost/api/auth/demo', { method: 'POST' });
    expect(demoRes.status).toBe(200);
    const cookiePair = (demoRes.headers.get('Set-Cookie') ?? '').split(';')[0]!;

    const visualHints: ReferenceVisualHints = analyzeRgbaBuffer(
      buildSyntheticMaritimeArchMockup(),
      96,
      128,
    );

    const genRes = await app.request('http://localhost/api/templates/custom', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookiePair,
      },
      body: JSON.stringify({
        action: 'generate',
        save: false,
        prompt: 'Match attached interlocking arch CV layout',
        visualHints,
      }),
    });

    expect(genRes.status).toBe(200);
    const genBody = (await genRes.json()) as {
      mode: string;
      preview: {
        name: string;
        description: string;
        category: string;
        baseTemplateId: string;
        samplePrompt: string;
        designConfig: {
          layout: { premiumVariant: string };
          photoSettings: { enabled: boolean; frame: string };
          colors: { primary: string; accent: string };
        };
      };
    };

    expect(genBody.mode).toBe('deterministic-fallback');
    expect(genBody.preview.designConfig.layout.premiumVariant).toBe('universal-clone');
    expect(genBody.preview.designConfig.photoSettings.enabled).toBe(true);
    expect(genBody.preview.designConfig.colors.primary).toBe(visualHints.universalClone!.palette.primary);
    expect(genBody.preview.designConfig.colors.accent).toBe(visualHints.universalClone!.palette.accent);

    const saveRes = await app.request('http://localhost/api/templates/custom', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookiePair,
      },
      body: JSON.stringify({
        action: 'save',
        name: 'Visual Shape Studio Clone',
        description: genBody.preview.description,
        category: genBody.preview.category,
        baseTemplateId: genBody.preview.baseTemplateId,
        designConfig: genBody.preview.designConfig,
        samplePrompt: genBody.preview.samplePrompt,
      }),
    });

    expect(saveRes.status).toBe(201);
    const saveBody = (await saveRes.json()) as {
      template: {
        id: string;
        name: string;
        baseTemplateId: string;
        designConfig: {
          layout: { premiumVariant: string };
          photoSettings: { frame: string };
        };
      };
    };

    expect(saveBody.template.id).toBeTruthy();
    expect(saveBody.template.name).toBe('Visual Shape Studio Clone');
    expect(saveBody.template.designConfig.layout.premiumVariant).toBe('universal-clone');

    const listRes = await app.request('http://localhost/api/templates/custom', {
      headers: { Cookie: cookiePair },
    });
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as { templates: Array<{ id: string }> };
    expect(listBody.templates.some((tpl) => tpl.id === saveBody.template.id)).toBe(true);
  });
});
