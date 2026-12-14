import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';
import { analyzeRgbaBuffer } from '@/components/templates/reference-image-pixels';
import { generateAiCvTemplate } from '@/lib/ai/template-generator';
import { hashPassword } from '@/lib/auth';
import { closeDb, getDb } from '@/lib/db/client';
import { usersRepo } from '@/lib/db/repositories';
import { createApp } from '@/server/app';
import { CVDesignConfigSchema } from '@/types';

void createApp;

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-bp-clone-'));
const dbPath = path.join(tempDir, 'bp-clone.db');
const originalEnv = { ...process.env };

let userId = '';

beforeAll(() => {
  process.env.ATELIER_DB_PATH = dbPath;
  delete process.env.OPENAI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.GEMINI_API_KEY;

  getDb();
  const user = usersRepo.create({
    email: 'clone-qa@ateliercv.test',
    name: 'Clone QA User',
    passwordHash: hashPassword('StrongPass123!'),
  });
  userId = user.id;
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

function setPixel(rgba: Uint8ClampedArray, w: number, x: number, y: number, r: number, g: number, b: number) {
  const idx = (y * w + x) * 4;
  rgba[idx] = r;
  rgba[idx + 1] = g;
  rgba[idx + 2] = b;
  rgba[idx + 3] = 255;
}

describe('Banner + Split Composable Cloner & Sandboxed Custom Blueprint Engine', () => {
  it('detects full-width bronze top banner + right dark navy sidebar (Banner Split) without triggering Aurelia diagonal crown', async () => {
    const w = 96;
    const h = 128;
    const rgba = new Uint8ClampedArray(w * h * 4);

    // Gray mockup backdrop (#E3E3E3) + centered CV sheet (x 12..84, y 14..114)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        setPixel(rgba, w, x, y, 227, 227, 227);
        const inPill = y >= 5 && y <= 9 && x >= 34 && x <= 62;
        if (inPill) setPixel(rgba, w, x, y, 45, 45, 45);
        const inSheet = x >= 12 && x < 84 && y >= 14 && y < 114;
        if (!inSheet) continue;

        const docY = y - 14;
        const docX = x - 12;
        const docH = 100;
        const docW = 72;

        if (docY < docH * 0.34) {
          // Warm bronze top banner (#B3774B) + navy top-right corner accent + white-framed portrait
          setPixel(rgba, w, x, y, 179, 119, 75);
          if (docX >= docW * 0.65 && docY < docH * 0.25 && docX + docY > docW * 0.72) {
            setPixel(rgba, w, x, y, 12, 51, 84);
          }
          if (docX >= docW * 0.64 && docX < docW * 0.94 && docY >= docH * 0.03 && docY < docH * 0.32) {
            setPixel(rgba, w, x, y, 240, 238, 235);
          }
        } else if (docY < docH * 0.39) {
          // Horizontal warm-sand contact strip directly below banner (#C7946C)
          setPixel(rgba, w, x, y, 199, 148, 108);
        } else if (docX < docW * 0.60) {
          // Lower-left crisp white main column
          setPixel(rgba, w, x, y, 255, 255, 255);
        } else {
          // Lower-right full-bleed dark navy sidebar (#0C3354)
          setPixel(rgba, w, x, y, 12, 51, 84);
        }
      }
    }

    const hints = analyzeRgbaBuffer(rgba, w, h);
    expect(hints.universalClone).toBeDefined();
    expect(hints.universalClone!.shapes.length).toBeGreaterThan(0);
    expect(hints.universalClone!.photoSlot).toBeDefined();
    expect(hints.sidebarPosition).toBe('right');
    expect(hints.hasDiagonalCrown).toBeFalsy();

    // v1 Exact Clone locks onto universal-clone with extracted vector shapes & palette
    const v1 = await generateAiCvTemplate({
      userId,
      prompt: '',
      variationSeed: 0,
      visualHints: hints,
    });
    expect(() => CVDesignConfigSchema.parse(v1.designConfig)).not.toThrow();
    expect(v1.designConfig.layout.premiumVariant).toBe('universal-clone');
    expect(v1.designConfig.universalClone?.shapes.length).toBeGreaterThan(0);
    expect(v1.designConfig.universalClone?.shapes).toEqual(hints.universalClone!.shapes);
    expect(v1.designConfig.colors.primary).toBe(hints.universalClone!.palette.primary);

    // v2 Regenerate preserves universal vector shapes with a fresh curated palette
    const v2 = await generateAiCvTemplate({
      userId,
      prompt: '',
      variationSeed: 1,
      excludeBaseTemplateIds: [v1.baseTemplateId],
      visualHints: hints,
    });
    expect(v2.designConfig.layout.premiumVariant).toBe('universal-clone');
    expect(v2.designConfig.universalClone?.shapes).toEqual(v1.designConfig.universalClone?.shapes);
    expect(v2.designConfig.colors.primary).not.toBe(v1.designConfig.colors.primary);

    // v3 Regenerate STILL keeps exact universal-clone vector shapes while rotating to another curated palette
    const v3 = await generateAiCvTemplate({
      userId,
      prompt: '',
      variationSeed: 2,
      excludeBaseTemplateIds: [v1.baseTemplateId, v2.baseTemplateId],
      visualHints: hints,
    });
    expect(v3.designConfig.layout.premiumVariant).toBe('universal-clone');
    expect(v3.designConfig.universalClone?.shapes).toEqual(v1.designConfig.universalClone?.shapes);
    expect(v3.designConfig.colors.primary).not.toBe(v1.designConfig.colors.primary);
    expect(v3.designConfig.colors.primary).not.toBe(v2.designConfig.colors.primary);

    // Prompt directive on a cloned draft transforms palette, typography, and density while keeping traced shapes
    const prompted = await generateAiCvTemplate({
      userId,
      prompt: 'deep emerald and gold, Fraunces font, compact',
      variationSeed: 1,
      visualHints: hints,
    });
    expect(prompted.designConfig.layout.premiumVariant).toBe('universal-clone');
    expect(prompted.designConfig.universalClone?.shapes).toEqual(v1.designConfig.universalClone?.shapes);
    expect(prompted.designConfig.colors.primary).toBe('#1B4332');
    expect(prompted.designConfig.colors.accent).toBe('#C58B2A');
    expect(prompted.designConfig.typography.headingFont).toBe('Fraunces');
    expect(prompted.designConfig.layout.marginsMm.top).toBe(11);
  });

  it('traces Maritime interlocking-arch geometry cleanly through the universal vector cloner', async () => {
    const w = 96;
    const h = 128;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        setPixel(rgba, w, x, y, 255, 255, 255);
        // Dark summary pill on upper-mid-left + terracotta skills block mid-right + lower-left dark navy sidebar
        if (x >= 8 && x < 54 && y >= 24 && y < 40) setPixel(rgba, w, x, y, 12, 51, 84);
        if (x >= 44 && x < 88 && y >= 40 && y < 56) setPixel(rgba, w, x, y, 181, 124, 78);
        if (x < 36 && y >= 60) setPixel(rgba, w, x, y, 12, 51, 84);
        if (x >= 62 && x < 90 && y >= 6 && y < 34) setPixel(rgba, w, x, y, 210, 175, 155);
      }
    }
    const hints = analyzeRgbaBuffer(rgba, w, h);
    expect(hints.universalClone?.shapes.length).toBeGreaterThan(0);
    expect(hints.universalClone?.photoSlot).toBeDefined();
    const v1 = await generateAiCvTemplate({ userId, prompt: '', variationSeed: 0, visualHints: hints });
    expect(v1.designConfig.layout.premiumVariant).toBe('universal-clone');
    expect(v1.designConfig.universalClone?.shapes.length).toBeGreaterThan(0);
  });

  it('traces full-height dark left rail + cyan corner wedge + light header band (Baxter) universally', async () => {
    const w = 120;
    const h = 160;
    const rgba = new Uint8ClampedArray(w * h * 4);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        // Dark teal left rail (#0B3447) full height (0..36% width)
        if (x < w * 0.36) {
          // Cyan diagonal corner wedge top-left (#0FB7F1)
          if (x + y < w * 0.32 && y < h * 0.20) {
            setPixel(rgba, w, x, y, 15, 183, 241);
          } else {
            setPixel(rgba, w, x, y, 11, 52, 71);
          }
          continue;
        }
        // Soft light-gray right header band (9%..19% height) vs pure white paper above and below
        if (y >= h * 0.09 && y < h * 0.19 && x >= w * 0.40 && x < w * 0.96) {
          setPixel(rgba, w, x, y, 224, 226, 230);
        } else {
          setPixel(rgba, w, x, y, 255, 255, 255);
        }
      }
    }

    const hints = analyzeRgbaBuffer(rgba, w, h);
    expect(hints.hasTopBanner).toBe(false);
    expect(hints.sidebarPosition).toBe('left');
    expect(hints.hasDarkSidebar).toBe(true);
    expect(hints.universalClone?.shapes.some((s) => s.repeatOnContinuation)).toBe(true);

    const v1 = await generateAiCvTemplate({
      userId,
      prompt: 'Clone layout',
      visualHints: hints,
      variationSeed: 0,
    });
    expect(v1.designConfig.layout.premiumVariant).toBe('universal-clone');
    expect(v1.designConfig.icons.showSectionIcons).toBe(true);

    const v2 = await generateAiCvTemplate({
      userId,
      prompt: 'Clone layout',
      visualHints: hints,
      variationSeed: 1,
      excludeBaseTemplateIds: ['premium-baxter-rail'],
    });
    expect(v2.designConfig.layout.premiumVariant).toBe('universal-clone');
    expect(v2.designConfig.universalClone?.shapes).toEqual(v1.designConfig.universalClone?.shapes);
    expect(v2.designConfig.colors.primary).not.toBe(v1.designConfig.colors.primary);
  });
});
