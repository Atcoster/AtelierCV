import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';
import { analyzeRgbaBuffer } from '@/components/templates/reference-image-pixels';
import { PROMPT_FONT_RULES } from '@/lib/ai/template-gen/prompt-directive-catalog';
import { parsePromptDirectives } from '@/lib/ai/template-gen/prompt-directives';
import { ALLOWED_CV_FONT_NAMES, generateAiCvTemplate } from '@/lib/ai/template-generator';
import { hashPassword } from '@/lib/auth';
import { closeDb, getDb } from '@/lib/db/client';
import { usersRepo } from '@/lib/db/repositories';
import { CV_FONT_MAP } from '@/lib/fonts';
import { CVDesignConfigSchema } from '@/types';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-prompt-fonts-'));
const dbPath = path.join(tempDir, 'prompt-fonts.db');
const originalEnv = { ...process.env };

let userId = '';

beforeAll(() => {
  process.env.ATELIER_DB_PATH = dbPath;
  delete process.env.OPENAI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.GEMINI_API_KEY;

  getDb();
  const user = usersRepo.create({
    email: 'prompt-fonts-qa@ateliercv.test',
    name: 'Prompt Fonts QA',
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

function buildMockUniversalCloneHints() {
  const w = 96;
  const h = 128;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      setPixel(rgba, w, x, y, 255, 255, 255);
      if (x < w * 0.36) {
        if (x + y < w * 0.32 && y < h * 0.2) {
          setPixel(rgba, w, x, y, 15, 183, 241);
        } else {
          setPixel(rgba, w, x, y, 11, 52, 71);
        }
      } else if (y >= h * 0.09 && y < h * 0.19 && x >= w * 0.4 && x < w * 0.96) {
        setPixel(rgba, w, x, y, 224, 226, 230);
      }
    }
  }
  return analyzeRgbaBuffer(rgba, w, h);
}

describe('32-Font Allowlist & CSS Parity', () => {
  it('keeps ALLOWED_CV_FONT_NAMES (32) strictly aligned with CV_FONT_MAP and globals.css variables', () => {
    const mapKeys = Object.keys(CV_FONT_MAP);
    expect(ALLOWED_CV_FONT_NAMES).toHaveLength(32);
    expect(mapKeys).toHaveLength(32);
    expect([...ALLOWED_CV_FONT_NAMES]).toEqual(mapKeys);

    const globalsCss = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/globals.css'), 'utf8');
    for (const fontName of ALLOWED_CV_FONT_NAMES) {
      const cssStack = CV_FONT_MAP[fontName];
      expect(cssStack).toBeDefined();
      const varMatch = cssStack!.match(/var\((--font-[a-z0-9-]+)\)/);
      expect(varMatch?.[1]).toBeTruthy();
      expect(globalsCss).toContain(`${varMatch![1]}:`);
    }

    const ruleFonts = new Set(PROMPT_FONT_RULES.map((rule) => rule.font));
    for (const fontName of ALLOWED_CV_FONT_NAMES) {
      expect(ruleFonts.has(fontName)).toBe(true);
    }
  });
});

describe('Prompt-to-Style Directives & Multilingual Parsing', () => {
  it('applies two-color combos, custom #HEX pairs, and dark mode directives', async () => {
    const emeraldGold = await generateAiCvTemplate({
      userId,
      prompt: 'deep emerald and gold',
    });
    expect(() => CVDesignConfigSchema.parse(emeraldGold.designConfig)).not.toThrow();
    expect(emeraldGold.designConfig.colors.primary).toBe('#1B4332');
    expect(emeraldGold.designConfig.colors.accent).toBe('#C58B2A');

    const hexColors = await generateAiCvTemplate({
      userId,
      prompt: '#0D9488 and #D97706 editorial template',
    });
    expect(hexColors.designConfig.colors.primary).toBe('#0D9488');
    expect(hexColors.designConfig.colors.accent).toBe('#D97706');

    const darkMode = await generateAiCvTemplate({
      userId,
      prompt: 'dark mode emerald and gold',
    });
    expect(darkMode.designConfig.colors.background).toBe('#0F172A');
    expect(darkMode.designConfig.colors.headings).toBe('#F8FAFC');
    expect(darkMode.designConfig.colors.body).toBe('#E2E8F0');
  });

  it('applies exact font pairs, single font auto-pairing, and font mood keywords', async () => {
    const dualFonts = await generateAiCvTemplate({
      userId,
      prompt: 'Fraunces + Manrope',
    });
    expect(dualFonts.designConfig.typography.headingFont).toBe('Fraunces');
    expect(dualFonts.designConfig.typography.bodyFont).toBe('Manrope');

    const singleSyne = await generateAiCvTemplate({
      userId,
      prompt: 'Syne',
    });
    expect(singleSyne.designConfig.typography.headingFont).toBe('Syne');
    expect(singleSyne.designConfig.typography.bodyFont).toBe('Outfit');

    const luxurySerif = await generateAiCvTemplate({
      userId,
      prompt: 'luxury serif',
    });
    expect(luxurySerif.designConfig.typography.headingFont).toBe('Bodoni Moda');
    expect(luxurySerif.designConfig.typography.bodyFont).toBe('Work Sans');
  });

  it('applies columns, skills, photo toggles, alignment, casing, and density directives', async () => {
    const oneCol = await generateAiCvTemplate({
      userId,
      prompt: '1 column, bars, no photo, centered, sentence case, compact',
    });
    expect(oneCol.designConfig.layout.columns).toBe(1);
    expect(oneCol.designConfig.layout.sidebarPosition).toBe('none');
    expect(oneCol.designConfig.icons.skillStyle).toBe('competence-bars');
    expect(oneCol.designConfig.photoSettings.enabled).toBe(false);
    expect(oneCol.designConfig.typography.alignment).toBe('center');
    expect(oneCol.designConfig.typography.sectionHeadingTransform).toBe('none');
    expect(oneCol.designConfig.layout.marginsMm.top).toBeLessThanOrEqual(11);
    expect(oneCol.designConfig.layout.sectionSpacingPx).toBeLessThanOrEqual(11);
    expect(oneCol.designConfig.typography.fontSizePt).toBeLessThanOrEqual(9.3);

    const twoColRight = await generateAiCvTemplate({
      userId,
      prompt: '2 columns right sidebar, pills, circle photo, airy',
    });
    expect(twoColRight.designConfig.layout.columns).toBe(2);
    expect(twoColRight.designConfig.layout.sidebarPosition).toBe('right');
    expect(twoColRight.designConfig.atsFriendlyMode).toBe(false);
    expect(twoColRight.designConfig.icons.skillStyle).toBe('subtle-pills');
    expect(twoColRight.designConfig.photoSettings.enabled).toBe(true);
    expect(twoColRight.designConfig.photoSettings.frame).toBe('circle');
    expect(twoColRight.designConfig.layout.marginsMm.top).toBeGreaterThanOrEqual(16);
    expect(twoColRight.designConfig.layout.sectionSpacingPx).toBeGreaterThanOrEqual(18);
    expect(twoColRight.designConfig.typography.fontSizePt).toBeGreaterThanOrEqual(10.1);

    const compactTwoColPills = await generateAiCvTemplate({
      userId,
      prompt: 'deep emerald and gold, Fraunces font, 2 columns, compact, pills',
    });
    expect(compactTwoColPills.designConfig.layout.columns).toBe(2);
    expect(compactTwoColPills.designConfig.atsFriendlyMode).toBe(false);
    expect(compactTwoColPills.designConfig.icons.skillStyle).toBe('subtle-pills');
    expect(compactTwoColPills.designConfig.typography.headingFont).toBe('Fraunces');
    expect(compactTwoColPills.designConfig.layout.marginsMm.top).toBeLessThanOrEqual(11);
  });

  it('parses multilingual directives across EN, ES, NL, DE, and FR', () => {
    const es = parsePromptDirectives('verde y dorado, modo oscuro, una columna, compacto, pastillas, sin foto, centrado');
    expect(es.colorLabel).toBe('Emerald & Gold');
    expect(es.darkCanvas).toBe(true);
    expect(es.columns).toBe(1);
    expect(es.density).toBe('compact');
    expect(es.skillStyle).toBe('subtle-pills');
    expect(es.photoEnabled).toBe(false);
    expect(es.alignment).toBe('center');

    const nl = parsePromptDirectives('donkerblauw en goud, donkere achtergrond, rechter zijbalk, luchtig, zonder foto');
    expect(nl.colorLabel).toBe('Navy & Gold');
    expect(nl.darkCanvas).toBe(true);
    expect(nl.columns).toBe(2);
    expect(nl.sidebarPosition).toBe('right');
    expect(nl.density).toBe('airy');
    expect(nl.photoEnabled).toBe(false);

    const de = parsePromptDirectives('weinrot und gold, dunkler hintergrund, zweispaltig, linke spalte, ohne foto');
    expect(de.colorLabel).toBe('Burgundy & Gold');
    expect(de.darkCanvas).toBe(true);
    expect(de.columns).toBe(2);
    expect(de.sidebarPosition).toBe('left');
    expect(de.photoEnabled).toBe(false);

    const fr = parsePromptDirectives("bleu marine et d'or, fond sombre, barre latérale droite, sans photo");
    expect(fr.colorLabel).toBe('Navy & Gold');
    expect(fr.darkCanvas).toBe(true);
    expect(fr.columns).toBe(2);
    expect(fr.sidebarPosition).toBe('right');
    expect(fr.photoEnabled).toBe(false);
  });

  it('persists explicit prompt directives across variationSeed > 0 regenerations', async () => {
    const prompt = 'deep emerald and gold, Fraunces + Manrope, 2 columns right sidebar, pills, circle photo, compact';
    const v0 = await generateAiCvTemplate({ userId, prompt, variationSeed: 0 });
    const v1 = await generateAiCvTemplate({
      userId,
      prompt,
      variationSeed: 1,
      excludeBaseTemplateIds: [v0.baseTemplateId],
    });
    const v2 = await generateAiCvTemplate({
      userId,
      prompt,
      variationSeed: 2,
      excludeBaseTemplateIds: [v0.baseTemplateId, v1.baseTemplateId],
    });

    for (const variant of [v0, v1, v2]) {
      expect(variant.designConfig.colors.primary).toBe('#1B4332');
      expect(variant.designConfig.colors.accent).toBe('#C58B2A');
      expect(variant.designConfig.typography.headingFont).toBe('Fraunces');
      expect(variant.designConfig.typography.bodyFont).toBe('Manrope');
      expect(variant.designConfig.layout.columns).toBe(2);
      expect(variant.designConfig.layout.sidebarPosition).toBe('right');
      expect(variant.designConfig.icons.skillStyle).toBe('subtle-pills');
      expect(variant.designConfig.photoSettings.enabled).toBe(true);
      expect(variant.designConfig.photoSettings.frame).toBe('circle');
      expect(variant.designConfig.layout.marginsMm.top).toBeLessThanOrEqual(11);
    }
    expect(v1.baseTemplateId).not.toBe(v0.baseTemplateId);
  });

  it('preserves exact universalClone shapes on empty prompt and applies directives cleanly on cloned images', async () => {
    const hints = buildMockUniversalCloneHints();
    expect(hints.universalClone).toBeDefined();

    const v1 = await generateAiCvTemplate({
      userId,
      prompt: '',
      variationSeed: 0,
      visualHints: hints,
    });
    expect(v1.designConfig.layout.premiumVariant).toBe('universal-clone');
    expect(v1.designConfig.universalClone?.shapes).toEqual(hints.universalClone!.shapes);
    expect(v1.designConfig.colors.primary).toBe(hints.universalClone!.palette.primary);

    const v2Prompted = await generateAiCvTemplate({
      userId,
      prompt: 'deep emerald and gold, Fraunces font, compact',
      variationSeed: 1,
      visualHints: hints,
    });
    expect(v2Prompted.designConfig.layout.premiumVariant).toBe('universal-clone');
    expect(v2Prompted.designConfig.universalClone?.shapes).toEqual(v1.designConfig.universalClone?.shapes);
    expect(v2Prompted.designConfig.colors.primary).toBe('#1B4332');
    expect(v2Prompted.designConfig.colors.accent).toBe('#C58B2A');
    expect(v2Prompted.designConfig.typography.headingFont).toBe('Fraunces');
    expect(v2Prompted.designConfig.layout.marginsMm.top).toBe(11);
  });
});
