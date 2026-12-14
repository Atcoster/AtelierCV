import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { hashPassword } from '@/lib/auth/password';
import { closeDb } from '@/lib/db/client';
import { settingsRepo, usersRepo } from '@/lib/db/repositories';
import { generateAiCvTemplate, type ReferenceVisualHints } from '@/lib/ai/template-generator';
import { resolveFusionHintsForAiChoice } from '@/lib/ai/template-gen/ai-fusion-prompt';
import { relativeLuminance } from '@/lib/ai/template-gen/sanitize';
import { fuseReferenceVisualHints } from '@/lib/visual-clone/multi-image-fusion';
import { scoreMultiImageFusionHarmony } from '@/lib/visual-clone/visual-polish-fusion';
import type { UniversalCloneSpec } from '@/types';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-multi-fusion-'));
const originalEnv = { ...process.env };
let userId = '';

function makeUniversalSpec(overrides: Partial<UniversalCloneSpec>): UniversalCloneSpec {
  return {
    version: 1,
    viewBoxW: 1000,
    viewBoxH: 1414,
    shapes: [
      {
        d: 'M 0 0 L 340 0 L 340 1414 L 0 1414 Z',
        role: 'surface',
        extractedHex: '#1B4332',
        repeatOnContinuation: true,
        bounds: { x0: 0, y0: 0, x1: 340, y1: 1414 },
      },
    ],
    photoSlot: {
      x: 80,
      y: 60,
      w: 160,
      h: 160,
      frame: 'circle',
      borderWidthPx: 4,
      haloWidthPx: 0,
      ringStyle: 'none',
    },
    headerBox: {
      x0: 380,
      x1: 940,
      y0: 70,
      y1: 210,
      align: 'left',
      isDark: false,
      placement: 'main-top',
      twoToneName: false,
      nameStyle: 'solid',
    },
    columns: 2,
    leftCol: { x0: 0, x1: 340, yStart: 240, isDark: true, bgRole: 'surface' },
    rightCol: { x0: 360, x1: 960, yStart: 240, isDark: false, bgRole: 'background' },
    dividerX: 340,
    headingStyle: 'underline',
    headingColorRole: 'primary',
    contactLayout: 'standard',
    sidebarDividerStyle: 'solid',
    interlockingCards: false,
    languageStyle: 'bars',
    timelineStyle: 'dots',
    skillStyle: 'competence-bars',
    palette: { background: '#FFFFFF', surface: '#1E293B', primary: '#1E293B', accent: '#64748B' },
    ...overrides,
  };
}

function makeRichCurveRef(): ReferenceVisualHints {
  return {
    primaryHex: '#2B3040',
    accentHex: '#7A8194',
    sidebarPosition: 'left',
    hasDarkSidebar: true,
    hasPhoto: true,
    photoFrame: 'arch-bottom',
    universalClone: makeUniversalSpec({
      shapes: [
        {
          d: 'M 0 0 L 350 0 C 370 400 320 900 350 1414 L 0 1414 Z',
          role: 'surface',
          extractedHex: '#2B3040',
          repeatOnContinuation: true,
          bounds: { x0: 0, y0: 0, x1: 370, y1: 1414 },
        },
        {
          d: 'M 0 0 L 1000 0 L 1000 180 L 0 180 Z',
          role: 'accent',
          extractedHex: '#7A8194',
          repeatOnContinuation: false,
          bounds: { x0: 0, y0: 0, x1: 1000, y1: 180 },
        },
      ],
      headerBandHex: '#F3F4F6',
      photoSlot: {
        x: 90,
        y: 50,
        w: 160,
        h: 190,
        frame: 'arch-bottom',
        borderHex: '#FFFFFF',
        borderWidthPx: 4,
        haloWidthPx: 0,
        ringStyle: 'shadow',
      },
      palette: { background: '#FFFFFF', surface: '#2B3040', primary: '#2B3040', accent: '#7A8194' },
    }),
  };
}

function makeVividPaletteWidgetRef(): ReferenceVisualHints {
  return {
    primaryHex: '#0F2E4D',
    accentHex: '#EA580C',
    sidebarPosition: 'right',
    hasDarkSidebar: false,
    hasPhoto: true,
    photoFrame: 'circle',
    universalClone: makeUniversalSpec({
      shapes: [
        {
          d: 'M 680 0 L 1000 0 L 1000 1414 L 680 1414 Z',
          role: 'surface',
          extractedHex: '#FFF7ED',
          repeatOnContinuation: true,
          bounds: { x0: 680, y0: 0, x1: 1000, y1: 1414 },
        },
      ],
      headerBox: {
        x0: 40,
        x1: 640,
        y0: 50,
        y1: 190,
        align: 'left',
        isDark: false,
        placement: 'main-top',
        twoToneName: true,
        nameStyle: 'two-tone-accent',
      },
      leftCol: { x0: 40, x1: 660, yStart: 220, isDark: false, bgRole: 'background' },
      rightCol: { x0: 680, x1: 960, yStart: 220, isDark: false, bgRole: 'surface' },
      dividerX: 670,
      headingStyle: 'pill',
      mainHeadingStyle: 'pill',
      summaryHeadingStyle: 'pill',
      skillStyle: 'knob-slider',
      timelineStyle: 'capsule-bar',
      timelineBarWidthPx: 14,
      languageStyle: 'boxed-grid',
      photoSlot: {
        x: 740,
        y: 48,
        w: 150,
        h: 150,
        frame: 'circle',
        borderHex: '#FFFFFF',
        borderWidthPx: 4,
        haloWidthPx: 8,
        ringStyle: 'halo',
      },
      palette: { background: '#FFFFFF', surface: '#FFF7ED', primary: '#0F2E4D', accent: '#EA580C' },
    }),
  };
}

function makeThirdRef(): ReferenceVisualHints {
  return {
    primaryHex: '#14532D',
    accentHex: '#CA8A04',
    sidebarPosition: 'left',
    hasDarkSidebar: true,
    hasPhoto: true,
    photoFrame: 'rounded',
    universalClone: makeUniversalSpec({
      sidebarDividerStyle: 'dashed',
      skillStyle: 'subtle-pills',
      palette: { background: '#FFFFFF', surface: '#14532D', primary: '#14532D', accent: '#CA8A04' },
    }),
  };
}

function makeSolidBuffer(w: number, h: number, r: number, g: number, b: number): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    buf[o] = r;
    buf[o + 1] = g;
    buf[o + 2] = b;
    buf[o + 3] = 255;
  }
  return buf;
}

beforeAll(() => {
  process.env.ATELIER_DB_PATH = path.join(tempDir, 'multi-fusion.db');
  delete process.env.OPENAI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.GEMINI_API_KEY;

  const user = usersRepo.create({
    email: 'fusion@atelier.test',
    name: 'Fusion Tester',
    passwordHash: hashPassword('StrongPass123!'),
  });
  userId = user.id;
});

beforeEach(() => {
  settingsRepo.update(userId, { aiProvider: 'deterministic' });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

afterAll(() => {
  closeDb();
  process.env = originalEnv;
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('Multi-Image Fusion Cloning Engine', () => {
  it('keeps single-image cloning 100% untouched without fusion flags', () => {
    const single = makeRichCurveRef();
    const res = fuseReferenceVisualHints([single], 0);
    expect(res.sources.sourceCount).toBe(1);
    expect(res.hints.fusionSourceCount).toBeUndefined();
    expect(res.hints.universalClone).toEqual(single.universalClone);
  });

  it('combines layout curves from Image A with vivid palette and richest widgets from Image B while preserving rail polarity', () => {
    const refA = makeRichCurveRef();
    const refB = makeVividPaletteWidgetRef();
    const res = fuseReferenceVisualHints([refA, refB], 0);

    expect(res.sources.sourceCount).toBe(2);
    expect(res.sources.layoutIdx).toBe(0);
    expect(res.sources.paletteIdx).toBe(1);
    expect(res.hints.fusionSourceCount).toBe(2);

    const u = res.hints.universalClone!;
    // Retains Image A's curved SVG vector geometry + photo slot frame
    expect(u.shapes[0]!.d).toContain('C 370 400');
    expect(u.photoSlot?.frame).toBe('arch-bottom');
    // Adopts Image B's vivid colors + preserves dark rail contrast polarity (< 0.35 luminance)
    expect(u.palette.accent).toBe('#EA580C');
    expect(u.palette.primary).toBe('#0F2E4D');
    expect(relativeLuminance(u.palette.surface)).toBeLessThan(0.35);
    // Cherry-picks Image B's best micro-widgets + halo ring
    expect(u.skillStyle).toBe('knob-slider');
    expect(u.timelineStyle).toBe('capsule-bar');
    expect(u.languageStyle).toBe('boxed-grid');
    expect(u.headingStyle).toBe('pill');
    expect(u.headerBox.nameStyle).toBe('two-tone-accent');
    expect(u.photoSlot?.ringStyle).toBe('halo');
  });

  it('rotates layout and palette sources across regenerations (v2) and stays coherent across 3 images', () => {
    const refA = makeRichCurveRef();
    const refB = makeVividPaletteWidgetRef();
    const refC = makeThirdRef();

    const v1 = fuseReferenceVisualHints([refA, refB], 0);
    const v2 = fuseReferenceVisualHints([refA, refB], 1);
    expect(v2.sources.layoutIdx).not.toBe(v1.sources.layoutIdx);
    expect(v2.hints.universalClone?.shapes[0]?.d).not.toBe(v1.hints.universalClone?.shapes[0]?.d);
    expect(v2.hints.universalClone?.palette.accent).toBe('#7A8194');

    const three = fuseReferenceVisualHints([refA, refB, refC], 0);
    expect(three.hints.fusionSourceCount).toBe(3);
    expect(three.hints.universalClone?.sidebarDividerStyle).toBe('dashed');
  });

  it('honors Active Vision AI layoutSourceIndex choice and passes all uploaded images to Ollama', async () => {
    vi.stubEnv('ALLOW_LOCAL_LLM', 'true');
    vi.stubEnv('LOCAL_LLM_ALLOWED_HOSTS', 'localhost,127.0.0.1');
    settingsRepo.update(userId, {
      aiProvider: 'local',
      localLlmPreset: 'ollama',
      localLlmBaseUrl: 'http://localhost:11434',
      localLlmModel: 'qwen4:35b-a3b',
    });

    const refA = makeRichCurveRef();
    const refB = makeVividPaletteWidgetRef();
    const fusion = fuseReferenceVisualHints([refA, refB], 0);
    const aiPickB = resolveFusionHintsForAiChoice([refA, refB], fusion.hints, { layoutSourceIndex: 1 }, 0);
    expect(aiPickB.universalClone?.shapes[0]?.bounds.x0).toBe(680);

    let capturedImageCount = 0;
    let capturedPrompt = '';
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        if (url.endsWith('/api/tags')) {
          return new Response(JSON.stringify({ models: [{ name: 'qwen4:35b-a3b' }] }), { status: 200 });
        }
        const body = JSON.parse(String(init?.body ?? '{}')) as {
          messages?: Array<{ role: string; content?: Array<{ type: string }> | string }>;
        };
        const userMsg = body.messages?.find((m) => m.role === 'user');
        if (Array.isArray(userMsg?.content)) {
          capturedImageCount = userMsg.content.filter((c) => c.type === 'image_url').length;
          capturedPrompt = userMsg.content.map((c) => ('text' in c ? String((c as { text?: string }).text) : '')).join('\n');
        }
        return new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    layoutSourceIndex: 1,
                    name: 'Sunset Arch Synthesis',
                    description: 'Combined architectural rail with vibrant burnt-orange accents.',
                    typography: { headingFont: 'Fraunces', bodyFont: 'Manrope' },
                    palette: { background: '#FFFFFF', surface: '#FFF7ED', primary: '#0F2E4D', accent: '#EA580C' },
                    universal: { skillStyle: 'knob-slider', timelineStyle: 'capsule-bar', headingStyle: 'pill' },
                  }),
                },
              },
            ],
          }),
          { status: 200 },
        );
      }),
    );

    const result = await generateAiCvTemplate({
      userId,
      prompt: '',
      referenceVisualHintsList: [refA, refB],
      referenceImages: [
        { mimeType: 'image/jpeg', base64Data: 'QUJDREVGR0hJSktMTU5PUA==' },
        { mimeType: 'image/jpeg', base64Data: 'WVlZWlpaWlpaWlpaWlpaWA==' },
      ],
    });

    expect(result.mode).toBe('llm');
    expect(capturedImageCount).toBe(2);
    expect(capturedPrompt).toContain('Multi-Image Fusion (v1)');
    expect(result.name).toBe('Sunset Arch Synthesis');
    expect(result.designConfig.typography.headingFont).toBe('Fraunces');
    expect(result.designConfig.universalClone?.shapes[0]?.bounds.x0).toBe(680);
    vi.unstubAllEnvs();
  });

  it('produces distinct multi-image fusion results in deterministic No-AI fallback across v1 and v2', async () => {
    const refA = makeRichCurveRef();
    const refB = makeVividPaletteWidgetRef();

    const v1 = await generateAiCvTemplate({
      userId,
      prompt: '',
      variationSeed: 0,
      referenceVisualHintsList: [refA, refB],
    });
    const v2 = await generateAiCvTemplate({
      userId,
      prompt: '',
      variationSeed: 1,
      referenceVisualHintsList: [refA, refB],
    });

    expect(v1.mode).toBe('deterministic-fallback');
    expect(v1.name).toBe('Multi-Image Fusion');
    expect(v1.designConfig.colors.accent).toBe('#EA580C');
    expect(v1.designConfig.universalClone?.shapes[0]?.d).toContain('C 370 400');

    expect(v2.name).toBe('Fusion Blend v2');
    expect(v2.designConfig.colors.accent).toBe('#7A8194');
    expect(v2.designConfig.universalClone?.shapes[0]?.bounds.x0).toBe(680);
  });

  it('scores multi-image harmony higher when rendered colors match a contributing uploaded image', () => {
    const w = 16;
    const h = 22;
    const refA = makeSolidBuffer(w, h, 43, 48, 64);
    const refB = makeSolidBuffer(w, h, 234, 88, 12);
    const fusedRender = makeSolidBuffer(w, h, 234, 88, 12);
    const unrelatedRender = makeSolidBuffer(w, h, 18, 180, 120);

    const matchReport = scoreMultiImageFusionHarmony([refA, refB], fusedRender, w, h);
    const missReport = scoreMultiImageFusionHarmony([refA, refB], unrelatedRender, w, h);
    expect(matchReport.overallScore).toBeGreaterThan(missReport.overallScore);
    expect(matchReport.backdropScore).toBeGreaterThan(90);
  });
});
