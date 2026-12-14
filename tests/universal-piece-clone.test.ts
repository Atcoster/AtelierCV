import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';
import { analyzeRgbaBuffer } from '@/components/templates/reference-image-pixels';
import { generateAiCvTemplate } from '@/lib/ai/template-generator';
import { hashPassword } from '@/lib/auth';
import { closeDb, getDb } from '@/lib/db/client';
import { usersRepo } from '@/lib/db/repositories';
import { CVDesignConfigSchema, SAFE_SVG_PATH_RE, UniversalCloneSpecSchema } from '@/types';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-univ-piece-'));
const dbPath = path.join(tempDir, 'univ-piece.db');
const originalEnv = { ...process.env };

let userId = '';

beforeAll(() => {
  process.env.ATELIER_DB_PATH = dbPath;
  delete process.env.OPENAI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.GEMINI_API_KEY;

  getDb();
  const user = usersRepo.create({
    email: 'piece-clone-qa@ateliercv.test',
    name: 'Piece Clone QA',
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

function setPx(rgba: Uint8ClampedArray, w: number, x: number, y: number, r: number, g: number, b: number): void {
  if (x < 0 || y < 0 || x >= w) return;
  const idx = (y * w + x) * 4;
  if (idx + 3 >= rgba.length) return;
  rgba[idx] = r;
  rgba[idx + 1] = g;
  rgba[idx + 2] = b;
  rgba[idx + 3] = 255;
}

function fillRect(
  rgba: Uint8ClampedArray, w: number, h: number,
  x0: number, y0: number, x1: number, y1: number,
  r: number, g: number, b: number,
): void {
  const rx0 = Math.max(0, Math.floor(x0)), ry0 = Math.max(0, Math.floor(y0));
  const rx1 = Math.min(w, Math.ceil(x1)), ry1 = Math.min(h, Math.ceil(y1));
  for (let y = ry0; y < ry1; y++) {
    for (let x = rx0; x < rx1; x++) setPx(rgba, w, x, y, r, g, b);
  }
}

function drawTextLines(
  rgba: Uint8ClampedArray, w: number, h: number,
  x0: number, x1: number, yStart: number, count: number, stepY: number,
  r: number, g: number, b: number,
): void {
  for (let i = 0; i < count; i++) {
    const y = yStart + i * stepY;
    const lineW = (x1 - x0) * (i % 3 === 2 ? 0.65 : 0.92);
    fillRect(rgba, w, h, x0, y, x0 + lineW, y + 3, r, g, b);
  }
}

function drawTexturedPortrait(
  rgba: Uint8ClampedArray, w: number, h: number,
  cx: number, cy: number, rx: number, ry: number,
  shape: 'circle' | 'square' | 'arch-bottom',
): void {
  const x0 = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(w - 1, Math.ceil(cx + rx));
  const y0 = Math.max(0, Math.floor(cy - ry)), y1 = Math.min(h - 1, Math.ceil(cy + ry));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry;
      if (shape === 'circle' && nx * nx + ny * ny > 1) continue;
      if (shape === 'arch-bottom' && ny > 0 && nx * nx + ny * ny > 1) continue;
      if (ny < -0.42 && Math.abs(nx) < 0.65) {
        // Textured dark hair
        const wave = ((x * 3 + y * 5) % 18) - 9;
        setPx(rgba, w, x, y, 52 + wave, 38 + wave, 32 + wave);
      } else if (ny < 0.36 && Math.abs(nx) < 0.56) {
        // Warm skin-tone gradient with >12 distinct luminance levels
        const shade = Math.round(222 - Math.abs(nx) * 34 - Math.max(0, ny) * 28 + ((x + y) % 7));
        setPx(rgba, w, x, y, shade, Math.round(shade * 0.76), Math.round(shade * 0.61));
      } else if (ny >= 0.36) {
        // Dark suit collar/shoulders
        const lapel = Math.abs(nx) < 0.16 ? 215 : 34 + ((x * 2 + y) % 14);
        setPx(rgba, w, x, y, lapel, lapel + 6, lapel + 18);
      } else {
        // Studio backdrop gradient inside frame
        const bg = Math.round(165 + ny * 35 + nx * 15);
        setPx(rgba, w, x, y, bg - 8, bg, bg + 10);
      }
    }
  }
}

describe('Universal Piece-by-Piece CV Cloner', () => {
  it('traces Ribbon Sidebar curved purple ribbon, circle portrait, vertical orange contact pill, horizontal summary pill, capsule timeline bars, knob-sliders, and preserves shapes on v2', async () => {
    const w = 320, h = 452;
    const rgba = new Uint8ClampedArray(w * h * 4);
    fillRect(rgba, w, h, 0, 0, w, h, 255, 255, 255);

    // Smooth curved purple left ribbon (#4B365F) spanning full sheet height (x0 === 0, repeatOnContinuation === true)
    for (let y = 0; y < h; y++) {
      const ribW = Math.round(28 + 12 * Math.sin((y / h) * Math.PI * 1.4 + 0.4));
      for (let x = 0; x < ribW; x++) {
        setPx(rgba, w, x, y, 75, 54, 95);
      }
    }

    // Soft-gray halo ring (#DCDFE6) + top-left circular portrait overlapping the curved ribbon
    const pcx = 58, pcy = 68, pr = 34;
    for (let y = pcy - pr - 4; y <= pcy + pr + 4; y++) {
      for (let x = pcx - pr - 4; x <= pcx + pr + 4; x++) {
        const d = Math.hypot(x - pcx, y - pcy);
        if (d > pr && d <= pr + 4) setPx(rgba, w, x, y, 220, 223, 230);
      }
    }
    drawTexturedPortrait(rgba, w, h, pcx, pcy, pr, pr, 'circle');

    // Right-top header text
    fillRect(rgba, w, h, 146, 28, 284, 42, 34, 32, 42);
    fillRect(rgba, w, h, 146, 48, 240, 56, 234, 126, 30);

    // Left column contact ink + vertical orange contact pill (#EA7E1E) near inner left edge
    drawTextLines(rgba, w, h, 46, 100, 126, 4, 10, 48, 48, 54);
    fillRect(rgba, w, h, 106, 118, 116, 166, 234, 126, 30);
    fillRect(rgba, w, h, 46, 174, 118, 176, 75, 54, 95);

    // Left column skills with thin orange knob-sliders (1px track + 5px knob cluster)
    drawTextLines(rgba, w, h, 48, 116, 200, 3, 14, 48, 48, 54);
    for (let k = 0; k < 3; k++) {
      const ky = 262 + k * 24;
      fillRect(rgba, w, h, 48, ky - 8, 92, ky - 5, 42, 42, 48);
      fillRect(rgba, w, h, 48, ky, 106, ky + 1, 234, 126, 30);
      fillRect(rgba, w, h, 82 - k * 8, ky - 2, 86 - k * 8, ky + 3, 234, 126, 30);
    }
    drawTextLines(rgba, w, h, 48, 116, 344, 5, 14, 48, 48, 54);

    // Right main column: horizontal orange summary pill + text + vertical purple timeline capsule bars
    fillRect(rgba, w, h, 146, 78, 214, 92, 234, 126, 30);
    drawTextLines(rgba, w, h, 146, 294, 100, 3, 10, 48, 48, 54);

    // Accent-underline heading + vertical purple timeline capsule bars (5px x 78px)
    fillRect(rgba, w, h, 146, 144, 218, 150, 234, 126, 30);
    fillRect(rgba, w, h, 146, 154, 296, 155, 212, 216, 224);
    fillRect(rgba, w, h, 148, 168, 154, 246, 75, 54, 95);
    drawTextLines(rgba, w, h, 164, 294, 172, 5, 13, 48, 48, 54);

    fillRect(rgba, w, h, 146, 266, 214, 272, 234, 126, 30);
    fillRect(rgba, w, h, 146, 276, 296, 277, 212, 216, 224);
    fillRect(rgba, w, h, 148, 290, 154, 368, 75, 54, 95);
    drawTextLines(rgba, w, h, 164, 294, 294, 5, 13, 48, 48, 54);

    const hints = analyzeRgbaBuffer(rgba, w, h);
    expect(hints.universalClone).toBeDefined();
    const spec = UniversalCloneSpecSchema.parse(hints.universalClone);

    const leftRibbon = spec.shapes.find((s) => s.role === 'primary' && s.bounds.x0 === 0 && s.bounds.y1 >= 1400);
    expect(leftRibbon).toBeDefined();
    expect(leftRibbon?.bounds.x0).toBe(0);
    expect(leftRibbon?.bounds.y0).toBe(0);
    expect(leftRibbon?.bounds.y1).toBe(1414);
    expect(leftRibbon?.repeatOnContinuation).toBe(true);
    expect(leftRibbon?.d).toMatch(/[CQ]/);
    expect(leftRibbon?.d).toMatch(SAFE_SVG_PATH_RE);
    expect(leftRibbon?.d).not.toMatch(/(?:^|\s)[ML]0 (?:1[5-9]\d|[2-9]\d\d|1[0-2]\d\d)(?:\.\d+)?\b/);
    expect(spec.shapes.filter((s) => s.role === 'primary' && s.bounds.x0 === 0)).toHaveLength(1);

    expect(spec.photoSlot?.frame).toBe('circle');
    expect(spec.contactLayout).toBe('right-vertical-pill');
    expect(spec.summaryHeadingStyle).toBe('pill');
    expect(spec.mainHeadingStyle).toBe('accent-underline');
    expect(spec.headingColorRole).toBe('accent');
    expect(spec.timelineStyle).toBe('capsule-bar');
    expect(spec.skillStyle).toBe('knob-slider');

    const v1 = await generateAiCvTemplate({ userId, prompt: '', variationSeed: 0, visualHints: hints });
    expect(() => CVDesignConfigSchema.parse(v1.designConfig)).not.toThrow();
    expect(v1.designConfig.layout.premiumVariant).toBe('universal-clone');
    expect(v1.designConfig.universalClone?.shapes).toEqual(spec.shapes);

    // Regenerate Style (v2, variationSeed: 1) preserves 100% of shapes & piece styles while rotating colors & fonts
    const v2 = await generateAiCvTemplate({
      userId,
      prompt: '',
      variationSeed: 1,
      excludeBaseTemplateIds: [v1.baseTemplateId],
      visualHints: hints,
    });
    expect(() => CVDesignConfigSchema.parse(v2.designConfig)).not.toThrow();
    expect(v2.designConfig.layout.premiumVariant).toBe('universal-clone');
    expect(v2.designConfig.universalClone?.shapes).toEqual(v1.designConfig.universalClone?.shapes);
    expect(v2.designConfig.universalClone?.contactLayout).toBe('right-vertical-pill');
    expect(v2.designConfig.universalClone?.summaryHeadingStyle).toBe('pill');
    expect(v2.designConfig.universalClone?.mainHeadingStyle).toBe('accent-underline');
    expect(v2.designConfig.universalClone?.headingColorRole).toBe('accent');
    expect(v2.designConfig.universalClone?.timelineStyle).toBe('capsule-bar');
    expect(v2.designConfig.universalClone?.skillStyle).toBe('knob-slider');
    expect(v2.designConfig.universalClone?.photoSlot?.frame).toBe('circle');
    expect(v2.designConfig.colors.primary).not.toBe(v1.designConfig.colors.primary);
    expect(v2.designConfig.colors.accent).not.toBe(v1.designConfig.colors.accent);
    expect(
      v2.designConfig.typography.headingFont !== v1.designConfig.typography.headingFont ||
        v2.designConfig.typography.bodyFont !== v1.designConfig.typography.bodyFont,
    ).toBe(true);
  });

  it('traces Baxter dark left rail, cyan corner wedge + circular halo, centered header band, and dashed dividers', () => {
    const w = 320, h = 452;
    const rgba = new Uint8ClampedArray(w * h * 4);
    fillRect(rgba, w, h, 0, 0, w, h, 255, 255, 255);

    // Full-height dark teal-navy left rail (#0B3447) + cyan diagonal corner wedge (#0FB7F1)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < 114; x++) {
        if (x + y < 84 && y < 74) {
          setPx(rgba, w, x, y, 15, 183, 241);
        } else {
          setPx(rgba, w, x, y, 11, 52, 71);
        }
      }
    }

    // Circular portrait inside dark rail with vivid cyan halo ring (#0FB7F1)
    const pcx = 58, pcy = 68, pr = 27;
    for (let y = pcy - pr - 4; y <= pcy + pr + 4; y++) {
      for (let x = pcx - pr - 4; x <= pcx + pr + 4; x++) {
        const d = Math.hypot(x - pcx, y - pcy);
        if (d > pr && d <= pr + 4) setPx(rgba, w, x, y, 15, 183, 241);
      }
    }
    drawTexturedPortrait(rgba, w, h, pcx, pcy, pr, pr, 'circle');

    // Light ink inside left rail + horizontal dashed dividers (surrounded by dark rail rows)
    drawTextLines(rgba, w, h, 20, 96, 134, 4, 12, 232, 240, 246);
    for (const dashY of [204, 304]) {
      for (let x = 18; x < 96; x++) {
        if (Math.floor((x - 18) / 4) % 2 === 0) setPx(rgba, w, x, dashY, 210, 224, 235);
      }
    }
    drawTextLines(rgba, w, h, 20, 96, 224, 5, 12, 232, 240, 246);
    drawTextLines(rgba, w, h, 20, 96, 324, 5, 12, 232, 240, 246);

    // Centered soft light-gray header band (#E4E6EA) on upper-right main column
    fillRect(rgba, w, h, 124, 24, 306, 72, 228, 230, 234);
    fillRect(rgba, w, h, 166, 38, 264, 50, 24, 34, 46);
    fillRect(rgba, w, h, 182, 56, 248, 62, 72, 86, 102);

    // Main column text + thicker competence bars (4px tall)
    drawTextLines(rgba, w, h, 136, 298, 106, 12, 16, 40, 44, 52);
    for (let b = 0; b < 3; b++) {
      const by = 320 + b * 22;
      fillRect(rgba, w, h, 136, by, 248 - b * 24, by + 4, 15, 183, 241);
    }

    const hints = analyzeRgbaBuffer(rgba, w, h);
    expect(hints.universalClone).toBeDefined();
    const spec = UniversalCloneSpecSchema.parse(hints.universalClone);

    expect(hints.sidebarPosition).toBe('left');
    expect(spec.leftCol.isDark).toBe(true);
    expect(spec.headerBandHex).toBeDefined();
    expect(spec.headerBox.align).toBe('center');
    expect(spec.photoSlot?.frame).toBe('circle');
    expect(spec.photoSlot?.haloHex).toBeDefined();
    const haloHex = spec.photoSlot?.haloHex ?? '#000000';
    const haloNum = Number.parseInt(haloHex.slice(1), 16);
    expect((haloNum & 255) - ((haloNum >> 16) & 255)).toBeGreaterThan(40);
    expect(spec.photoSlot?.haloWidthPx).toBeGreaterThan(0);
    expect(spec.sidebarDividerStyle).toBe('dashed');
    expect(spec.sidebarHeadingStyle).toBe('dashed-dark');
    expect(spec.shapes.some((s) => s.role === 'primary' && s.bounds.x0 === 0 && s.repeatOnContinuation)).toBe(true);
    expect(spec.shapes.some((s) => s.role === 'accent' && s.bounds.x0 <= 20 && s.bounds.y0 <= 20)).toBe(true);
  });

  it('traces Banner Split full-width top banner, banner-strip contact bar, right dark rail, and solid-bar headings', () => {
    const w = 320, h = 452;
    const rgba = new Uint8ClampedArray(w * h * 4);
    fillRect(rgba, w, h, 0, 0, w, h, 255, 255, 255);

    // Full-width bronze top banner (#B3774B, y 0..144) + navy top-right corner + white-framed square portrait
    fillRect(rgba, w, h, 0, 0, w, 144, 179, 119, 75);
    for (let y = 0; y < 104; y++) {
      for (let x = 204; x < w; x++) {
        if (x + y > 246) setPx(rgba, w, x, y, 12, 51, 84);
      }
    }
    fillRect(rgba, w, h, 206, 12, 298, 104, 248, 248, 248);
    drawTexturedPortrait(rgba, w, h, 252, 58, 41, 41, 'square');
    drawTextLines(rgba, w, h, 22, 180, 32, 4, 18, 252, 250, 248);

    // Horizontal warm-sand contact strip directly below banner (#C7946C, y 144..166)
    fillRect(rgba, w, h, 0, 144, w, 166, 199, 148, 108);
    fillRect(rgba, w, h, 22, 153, 86, 157, 36, 30, 26);
    fillRect(rgba, w, h, 118, 153, 196, 157, 36, 30, 26);
    fillRect(rgba, w, h, 224, 153, 294, 157, 36, 30, 26);

    // Lower-left white main column with solid-bar section headings (#0C3354)
    fillRect(rgba, w, h, 18, 188, 170, 202, 12, 51, 84);
    drawTextLines(rgba, w, h, 18, 172, 212, 4, 14, 42, 46, 54);
    fillRect(rgba, w, h, 18, 286, 170, 300, 12, 51, 84);
    drawTextLines(rgba, w, h, 18, 172, 310, 6, 14, 42, 46, 54);

    // Lower-right dark navy rail (#0C3354)
    fillRect(rgba, w, h, 192, 166, w, h, 12, 51, 84);
    drawTextLines(rgba, w, h, 208, 298, 194, 9, 14, 240, 244, 248);

    const hints = analyzeRgbaBuffer(rgba, w, h);
    expect(hints.universalClone).toBeDefined();
    const spec = UniversalCloneSpecSchema.parse(hints.universalClone);

    expect(spec.headerBox.placement).toBe('top-full');
    expect(spec.contactLayout).toBe('banner-strip');
    expect(spec.contactStripHex).toBeDefined();
    expect(hints.sidebarPosition).toBe('right');
    expect(spec.rightCol?.isDark).toBe(true);
    expect(spec.summaryHeadingStyle).toBe('solid-bar');
    expect(spec.mainHeadingStyle).toBe('solid-bar');
    expect(spec.sidebarHeadingStyle).toBe('solid-bar');
    expect(spec.photoSlot?.frame).toBe('square');
    expect(spec.shapes.some((s) => s.bounds.y0 <= 20 && s.bounds.x1 >= 950)).toBe(true);
    expect(spec.shapes.some((s) => s.role === 'primary' && s.bounds.x1 >= 980 && s.repeatOnContinuation)).toBe(true);
  });

  it('traces Maritime Arch interlocking primary + accent cards, mid-page dark left rail, and top-right arch-bottom portrait', () => {
    const w = 320, h = 452;
    const rgba = new Uint8ClampedArray(w * h * 4);
    fillRect(rgba, w, h, 0, 0, w, h, 255, 255, 255);

    // Top-left header ink
    fillRect(rgba, w, h, 20, 20, 152, 34, 12, 51, 84);
    fillRect(rgba, w, h, 20, 42, 128, 50, 181, 124, 78);

    // Top-right arch-bottom portrait (flush at top, curved arch at bottom)
    drawTexturedPortrait(rgba, w, h, 252, 56, 44, 52, 'arch-bottom');

    // Interlocking upper-mid navy summary card (#0C3354) + terracotta skills card (#B57C4E)
    fillRect(rgba, w, h, 0, 82, 176, 138, 12, 51, 84);
    drawTextLines(rgba, w, h, 20, 156, 94, 3, 12, 244, 246, 250);

    fillRect(rgba, w, h, 144, 140, w, 192, 181, 124, 78);
    drawTextLines(rgba, w, h, 160, 294, 150, 3, 12, 250, 246, 242);

    // Mid-page lower-left dark navy rail (#0C3354) starting at y = 204
    fillRect(rgba, w, h, 0, 204, 124, h, 12, 51, 84);
    drawTextLines(rgba, w, h, 18, 108, 224, 11, 16, 240, 244, 248);

    // Right white main column body text below interlocking cards
    drawTextLines(rgba, w, h, 146, 298, 214, 12, 16, 40, 44, 52);

    const hints = analyzeRgbaBuffer(rgba, w, h);
    expect(hints.universalClone).toBeDefined();
    const spec = UniversalCloneSpecSchema.parse(hints.universalClone);

    expect(spec.interlockingCards).toBe(true);
    expect(spec.summaryHeadingStyle).toBe('interlocking-card');
    expect(hints.sidebarPosition).toBe('left');
    expect(spec.leftCol.isDark).toBe(true);
    expect(spec.rightCol?.isDark).toBe(false);
    expect(spec.leftCol.yStart).toBeGreaterThanOrEqual(500);
    expect(spec.photoSlot?.frame).toBe('arch-bottom');
    expect(hints.photoPosition).toBe('top-right');
    expect(
      spec.shapes.some((s) => s.role === 'primary' && s.bounds.x0 === 0 && s.bounds.y0 >= 400 && s.repeatOnContinuation),
    ).toBe(true);
  });
});
