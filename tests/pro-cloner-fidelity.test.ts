import { describe, expect, it } from 'vite-plus/test';
import { fitPolygonToSvgPath } from '@/lib/visual-clone/bezier-fit';
import {
  detectEntryBodyStyle,
  detectHeaderNameStyle,
  detectLightSidebarDividers,
  detectMainTextUnderline,
  detectPillInteriorInk,
  detectSidebarHeadingAlign,
  measureCapsuleBarWidthPx,
} from '@/lib/visual-clone/micro-probes';
import { detectPhotoHalo } from '@/lib/visual-clone/photo-halo';
import { healPhotoInterior } from '@/lib/visual-clone/photo-heal';
import { scoreStructuralChrome } from '@/lib/visual-clone/structural-fidelity';
import {
  CVDesignConfigSchema,
  SAFE_SVG_PATH_RE,
  UniversalCloneSpecSchema,
  type ContentColumnBox,
  type TracedVectorShape,
  type UniversalCloneSpec,
} from '@/types';

function makeRgba(w: number, h: number, r = 255, g = 255, b = 255): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    rgba[p] = r;
    rgba[p + 1] = g;
    rgba[p + 2] = b;
    rgba[p + 3] = 255;
  }
  return rgba;
}

function fillRect(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  r: number,
  g: number,
  b: number,
): void {
  const rx0 = Math.max(0, Math.floor(x0));
  const ry0 = Math.max(0, Math.floor(y0));
  const rx1 = Math.min(w, Math.ceil(x1));
  const ry1 = Math.min(h, Math.ceil(y1));
  for (let y = ry0; y < ry1; y++) {
    for (let x = rx0; x < rx1; x++) {
      const idx = (y * w + x) * 4;
      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = 255;
    }
  }
}

function setPx(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  x: number,
  y: number,
  r: number,
  g: number,
  b: number,
): void {
  if (x < 0 || y < 0 || x >= w || y >= h) return;
  const idx = (y * w + x) * 4;
  rgba[idx] = r;
  rgba[idx + 1] = g;
  rgba[idx + 2] = b;
  rgba[idx + 3] = 255;
}

function drawTexturedPortrait(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  cx: number,
  cy: number,
  r: number,
): void {
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      const nx = (x - cx) / r;
      const ny = (y - cy) / r;
      if (nx * nx + ny * ny > 1) continue;
      if (ny < -0.42 && Math.abs(nx) < 0.65) {
        const wave = ((x * 3 + y * 5) % 18) - 9;
        setPx(rgba, w, h, x, y, 52 + wave, 38 + wave, 32 + wave);
      } else if (ny < 0.36 && Math.abs(nx) < 0.56) {
        const shade = Math.round(222 - Math.abs(nx) * 34 - Math.max(0, ny) * 28 + ((x + y) % 7));
        setPx(rgba, w, h, x, y, shade, Math.round(shade * 0.76), Math.round(shade * 0.61));
      } else if (ny >= 0.36) {
        const lapel = Math.abs(nx) < 0.16 ? 215 : 34 + ((x * 2 + y) % 14);
        setPx(rgba, w, h, x, y, lapel, lapel + 6, lapel + 18);
      } else {
        const bg = Math.round(165 + ny * 35 + nx * 15);
        setPx(rgba, w, h, x, y, bg - 8, bg, bg + 10);
      }
    }
  }
}

describe('Pro Cubic-Bezier Cloner & Visual Polish Fidelity', () => {
  it('fitPolygonToSvgPath emits smooth C curves on curved loops, snaps flat edges to L, preserves sharp corners, and stays safe/compact', () => {
    // Curved left ribbon with straight top/left/bottom edges and smooth sinusoidal right edge
    const srcW = 320;
    const srcH = 452;
    const vbW = 1000;
    const vbH = 1414;
    const ribbonPts: Array<readonly [number, number]> = [[0, 0]];
    for (let y = 0; y <= srcH; y += 6) {
      const x = 32 + 18 * Math.sin((y / srcH) * Math.PI * 1.5);
      ribbonPts.push([x, y]);
    }
    ribbonPts.push([0, srcH]);

    const curved = fitPolygonToSvgPath(ribbonPts, srcW, srcH, vbW, vbH);
    expect(curved.d).toMatch(/C/);
    expect(curved.d).toMatch(/L/);
    expect(curved.d).toMatch(SAFE_SVG_PATH_RE);
    expect(curved.d.length).toBeLessThan(4000);
    expect(curved.bounds.x0).toBe(0);
    expect(curved.bounds.y0).toBe(0);
    expect(curved.bounds.y1).toBe(vbH);

    // Axis-aligned rectangle with tiny sub-threshold jitter snaps cleanly to L segments and preserves all 4 sharp corners
    const rectPts: Array<readonly [number, number]> = [
      [20, 40],
      [110, 40.5],
      [199.6, 40],
      [200, 140],
      [199.7, 240],
      [110, 240.4],
      [20.2, 240],
      [20, 140],
    ];
    const rect = fitPolygonToSvgPath(rectPts, srcW, srcH, vbW, vbH);
    expect(rect.d).toMatch(/L/);
    expect(rect.d).not.toMatch(/C/);
    expect(rect.d).toMatch(SAFE_SVG_PATH_RE);
    expect(rect.d.length).toBeLessThan(4000);

    // High-density 240-point circular loop stays compact (< 4000 chars) and uses cubic Béziers
    const circlePts: Array<readonly [number, number]> = [];
    for (let i = 0; i < 240; i++) {
      const a = (i / 240) * Math.PI * 2;
      circlePts.push([160 + 70 * Math.cos(a), 220 + 70 * Math.sin(a)]);
    }
    const circle = fitPolygonToSvgPath(circlePts, srcW, srcH, vbW, vbH);
    expect(circle.d).toMatch(/C/);
    expect(circle.d).toMatch(SAFE_SVG_PATH_RE);
    expect(circle.d.length).toBeLessThan(4000);
  });

  it('healPhotoInterior uses monotonic PCHIP ribbon healing without outward overshoot behind circular portraits', () => {
    const w = 320;
    const h = 452;
    const rgba = makeRgba(w, h, 255, 255, 255);

    // Draw a strictly monotonically narrowing purple left ribbon: width = 46 at y=0 down to 22 at y=220
    const expectedWidthAt = (y: number) => Math.round(46 - (Math.min(y, 220) / 220) * 24);
    for (let y = 0; y < h; y++) {
      const ribW = expectedWidthAt(y);
      for (let x = 0; x < ribW; x++) {
        setPx(rgba, w, h, x, y, 75, 54, 95);
      }
    }

    // Stamp an occluding circular portrait centered on the ribbon boundary
    const cx = 42;
    const cy = 76;
    const r = 30;
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) {
          setPx(rgba, w, h, x, y, 210, 170, 145);
        }
      }
    }

    const px0 = cx - r;
    const py0 = cy - r;
    const px1 = cx + r;
    const py1 = cy + r;
    healPhotoInterior(rgba, w, h, px0, py0, px1, py1, 'circle');

    // Measure healed ribbon widths across the portrait band; width must remain monotonically bounded (no bulge!)
    const pad = Math.round(w * 0.012);
    const hy0 = py0 - pad;
    const hy1 = py1 + pad;
    const topWidth = expectedWidthAt(Math.max(0, hy0 - 2));
    const botWidth = expectedWidthAt(Math.min(h - 1, hy1 + 2));
    const minBound = Math.min(topWidth, botWidth);
    const maxBound = Math.max(topWidth, botWidth);

    let prevWidth = Number.POSITIVE_INFINITY;
    for (let y = hy0; y <= hy1; y++) {
      let ribWidth = 0;
      for (let x = 0; x < w * 0.25; x++) {
        const idx = (y * w + x) * 4;
        if (Math.hypot(rgba[idx]! - 75, rgba[idx + 1]! - 54, rgba[idx + 2]! - 95) <= 20) {
          ribWidth++;
        } else {
          break;
        }
      }
      expect(ribWidth).toBeGreaterThanOrEqual(minBound - 1);
      expect(ribWidth).toBeLessThanOrEqual(maxBound + 1);
      // Monotonically non-increasing (zero outward bulge)
      expect(ribWidth).toBeLessThanOrEqual(prevWidth + 1);
      prevWidth = ribWidth;
    }
  });

  it('detectPhotoHalo distinguishes soft low-chroma drop shadows from vivid saturated cyan halos', () => {
    const w = 240;
    const h = 240;

    // 1. Soft light low-chroma drop shadow on white canvas
    const shadowRgba = makeRgba(w, h, 255, 255, 255);
    const cx = 120;
    const cy = 120;
    const r = 40;
    for (let y = cy - r - 6; y <= cy + r + 6; y++) {
      for (let x = cx - r - 6; x <= cx + r + 6; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d > r && d <= r + 4) {
          const shade = Math.round(188 + (d - r) * 14);
          setPx(shadowRgba, w, h, x, y, shade, shade + 2, shade + 5);
        }
      }
    }
    drawTexturedPortrait(shadowRgba, w, h, cx, cy, r);
    const shadowRes = detectPhotoHalo(shadowRgba, w, h, cx - r, cy - r, cx + r, cy + r, 'circle');
    expect(shadowRes.ringStyle).toBe('shadow');
    expect(shadowRes.haloWidthPx).toBe(0);

    // 2. Vivid saturated cyan halo ring on dark navy background
    const haloRgba = makeRgba(w, h, 11, 52, 71);
    for (let y = cy - r - 6; y <= cy + r + 6; y++) {
      for (let x = cx - r - 6; x <= cx + r + 6; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d > r && d <= r + 4) {
          setPx(haloRgba, w, h, x, y, 15, 183, 241);
        }
      }
    }
    drawTexturedPortrait(haloRgba, w, h, cx, cy, r);
    const haloRes = detectPhotoHalo(haloRgba, w, h, cx - r, cy - r, cx + r, cy + r, 'circle');
    expect(haloRes.ringStyle).toBe('halo');
    expect(haloRes.haloWidthPx).toBeGreaterThan(0);
    expect(haloRes.haloHex).toBeDefined();
  });

  it('micro-probes detect weight-contrast names, white pill ink, primary sidebar dividers, text-width underlines, centered headings, capsule bars, and prose vs bullets', () => {
    const w = 320;
    const h = 452;
    const palette: UniversalCloneSpec['palette'] = {
      background: '#FFFFFF',
      surface: '#F4F3F8',
      primary: '#4B365F',
      accent: '#EA7E1E',
    };

    // Weight-contrast header name (heavy bold left half, lighter sparse right half in same purple ink)
    const nameRgba = makeRgba(w, h, 255, 255, 255);
    fillRect(nameRgba, w, h, 120, 24, 195, 42, 75, 54, 95);
    fillRect(nameRgba, w, h, 205, 29, 275, 32, 75, 54, 95);
    fillRect(nameRgba, w, h, 205, 35, 275, 37, 75, 54, 95);
    const nameStyle = detectHeaderNameStyle(
      nameRgba,
      w,
      h,
      {
        x0: 360,
        x1: 940,
        y0: 40,
        y1: 200,
        align: 'left',
        isDark: false,
        placement: 'main-top',
        twoToneName: true,
      },
      palette,
    );
    expect(nameStyle).toBe('weight-contrast');

    // White pill ink inside upper orange pill
    const pillRgba = makeRgba(w, h, 255, 255, 255);
    fillRect(pillRgba, w, h, 128, 70, 200, 84, 234, 126, 30);
    fillRect(pillRgba, w, h, 140, 75, 188, 79, 255, 255, 255);
    const pillShape: TracedVectorShape = {
      d: 'M400 218 L625 218 L625 262 L400 262 Z',
      role: 'accent',
      extractedHex: '#EA7E1E',
      repeatOnContinuation: false,
      bounds: { x0: 400, y0: 218, x1: 625, y1: 262 },
    };
    expect(detectPillInteriorInk(pillRgba, w, h, [pillShape])).toBe('white');

    // Light-sidebar primary-colored horizontal dividers
    const leftCol: ContentColumnBox = { x0: 40, x1: 350, yStart: 220, isDark: false, bgRole: 'background' };
    const rightCol: ContentColumnBox = { x0: 390, x1: 950, yStart: 220, isDark: false, bgRole: 'background' };
    const divRgba = makeRgba(w, h, 255, 255, 255);
    fillRect(divRgba, w, h, 16, 174, 108, 176, 75, 54, 95);
    expect(detectLightSidebarDividers(divRgba, w, h, leftCol, rightCol, palette)).toEqual({
      sidebarDividerStyle: 'solid',
      sidebarDividerColorRole: 'primary',
    });

    // Text-width accent underline under main column heading (< 65% of mainCol width)
    const underRgba = makeRgba(w, h, 255, 255, 255);
    fillRect(underRgba, w, h, 130, 126, 196, 134, 48, 48, 56);
    fillRect(underRgba, w, h, 130, 138, 198, 140, 234, 126, 30);
    expect(detectMainTextUnderline(underRgba, w, h, rightCol, palette)).toBe(true);

    // Centered clean sidebar headings (no underline)
    const centerRgba = makeRgba(w, h, 255, 255, 255);
    const inkMask = new Uint8Array(w * h);
    for (const yBand of [140, 230]) {
      for (let y = yBand; y < yBand + 6; y++) {
        for (let x = 44; x <= 80; x++) {
          setPx(centerRgba, w, h, x, y, 234, 126, 30);
          inkMask[y * w + x] = 1;
        }
      }
    }
    expect(detectSidebarHeadingAlign(centerRgba, w, h, inkMask, leftCol, rightCol)).toEqual({
      sidebarHeadingAlign: 'center',
      isCenteredClean: true,
    });

    // Capsule bar thickness >= 12px
    const capsuleShape: TracedVectorShape = {
      d: 'M420 480 L438 480 L438 680 L420 680 Z',
      role: 'primary',
      extractedHex: '#4B365F',
      repeatOnContinuation: false,
      bounds: { x0: 420, y0: 480, x1: 438, y1: 680 },
    };
    const capsuleW = measureCapsuleBarWidthPx([capsuleShape], makeRgba(w, h), w, h, '#4B365F', '#EA7E1E');
    expect(capsuleW).toBeGreaterThanOrEqual(12);
    expect(capsuleW).toBeLessThanOrEqual(16);

    // Entry body style: bullets vs prose
    const bulletsRgba = makeRgba(w, h, 255, 255, 255);
    for (let i = 0; i < 4; i++) {
      const y = 160 + i * 16;
      fillRect(bulletsRgba, w, h, 130, y, 133, y + 3, 45, 45, 50);
      fillRect(bulletsRgba, w, h, 139, y, 260, y + 3, 45, 45, 50);
    }
    expect(detectEntryBodyStyle(bulletsRgba, w, h, rightCol)).toBe('bullets');

    const proseRgba = makeRgba(w, h, 255, 255, 255);
    for (let i = 0; i < 4; i++) {
      const y = 160 + i * 14;
      fillRect(proseRgba, w, h, 130, y, 280, y + 3, 45, 45, 50);
    }
    expect(detectEntryBodyStyle(proseRgba, w, h, rightCol)).toBe('prose');
  });

  it('validates legacy UniversalCloneSpec JSON without any new optional fields via CVDesignConfigSchema.parse()', () => {
    const legacySpec = {
      version: 1 as const,
      viewBoxW: 1000,
      viewBoxH: 1414,
      shapes: [
        {
          d: 'M0 0 L120 0 L120 1414 L0 1414 Z',
          role: 'primary' as const,
          extractedHex: '#4B365F',
          repeatOnContinuation: true,
          bounds: { x0: 0, y0: 0, x1: 120, y1: 1414 },
        },
      ],
      photoSlot: {
        x: 70,
        y: 90,
        w: 180,
        h: 180,
        frame: 'circle' as const,
        borderWidthPx: 3,
        haloWidthPx: 0,
      },
      headerBox: {
        x0: 380,
        x1: 940,
        y0: 40,
        y1: 210,
        align: 'left' as const,
        isDark: false,
        placement: 'main-top' as const,
        twoToneName: true,
      },
      columns: 2 as const,
      leftCol: { x0: 40, x1: 350, yStart: 300, isDark: false, bgRole: 'background' as const },
      rightCol: { x0: 380, x1: 940, yStart: 240, isDark: false, bgRole: 'background' as const },
      headingStyle: 'pill' as const,
      headingColorRole: 'accent' as const,
      contactLayout: 'right-vertical-pill' as const,
      sidebarDividerStyle: 'solid' as const,
      interlockingCards: false,
      languageStyle: 'rings' as const,
      timelineStyle: 'capsule-bar' as const,
      skillStyle: 'knob-slider' as const,
      palette: {
        background: '#FFFFFF',
        surface: '#F6F5F8',
        primary: '#4B365F',
        accent: '#EA7E1E',
      },
    };

    expect(() => UniversalCloneSpecSchema.parse(legacySpec)).not.toThrow();
    const parsedConfig = CVDesignConfigSchema.parse({
      templateId: 'legacy-clone',
      layout: { mode: 'two-column', premiumVariant: 'universal-clone' },
      universalClone: legacySpec,
    });
    expect(parsedConfig.universalClone?.photoSlot?.ringStyle).toBeUndefined();
    expect(parsedConfig.universalClone?.headerBox.nameStyle).toBeUndefined();
    expect(parsedConfig.universalClone?.entryBodyStyle).toBeUndefined();
    expect(parsedConfig.universalClone?.timelineBarWidthPx).toBeUndefined();
  });

  it('scoreStructuralChrome scores high despite body text differences and drops cleanly on sidebar/accent chrome mismatches', () => {
    const w = 160;
    const h = 226;

    const buildChrome = (side: 'left' | 'right', railColor: [number, number, number], textOffset: number) => {
      const buf = makeRgba(w, h, 255, 255, 255);
      if (side === 'left') {
        fillRect(buf, w, h, 0, 0, 52, h, ...railColor);
        fillRect(buf, w, h, 64, 34, 108, 44, 234, 126, 30);
        for (let i = 0; i < 6; i++) {
          fillRect(buf, w, h, 64 + textOffset, 64 + i * 20, 146, 68 + i * 20, 46, 48, 54);
        }
      } else {
        fillRect(buf, w, h, 108, 0, w, h, ...railColor);
        fillRect(buf, w, h, 12, 34, 56, 44, 15, 183, 241);
        for (let i = 0; i < 6; i++) {
          fillRect(buf, w, h, 14, 64 + i * 20, 96, 68 + i * 20, 46, 48, 54);
        }
      }
      return buf;
    };

    const ref = buildChrome('left', [75, 54, 95], 0);
    const sameChromeDiffText = buildChrome('left', [75, 54, 95], 6);
    const mismatchedChrome = buildChrome('right', [215, 220, 228], 0);

    const highMatch = scoreStructuralChrome(ref, sameChromeDiffText, w, h);
    const lowMatch = scoreStructuralChrome(ref, mismatchedChrome, w, h);

    expect(highMatch.overallScore).toBeGreaterThanOrEqual(85);
    expect(lowMatch.overallScore).toBeLessThan(highMatch.overallScore - 20);
    expect(lowMatch.mismatchNotes.length).toBeGreaterThan(0);
  });
});
