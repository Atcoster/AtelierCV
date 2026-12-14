import { describe, expect, it } from 'vite-plus/test';
import { analyzeUniversalCloneFromRgba } from '@/lib/visual-clone';
import { fitPolygonToSvgPath } from '@/lib/visual-clone/bezier-fit';
import { fitLineTls } from '@/lib/visual-clone/primitive-fit';
import { SAFE_SVG_PATH_RE, UniversalCloneSpecSchema } from '@/types';

type Pt = readonly [number, number];

interface ParsedSegment {
  cmd: string;
  nums: number[];
}

function parseSvgCommands(d: string): ParsedSegment[] {
  const tokens = d.match(/[MLQCAZ][^MLQCAZ]*/gi) ?? [];
  return tokens.map((tok) => {
    const cmd = tok[0] ?? '';
    const nums = (tok.slice(1).match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
    return { cmd: cmd.toUpperCase(), nums };
  });
}

function setPx(rgba: Uint8ClampedArray, w: number, x: number, y: number, r: number, g: number, b: number): void {
  if (x < 0 || y < 0 || x >= w) return;
  const idx = (y * w + x) * 4;
  if (idx + 3 >= rgba.length) return;
  rgba[idx] = Math.max(0, Math.min(255, Math.round(r)));
  rgba[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
  rgba[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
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
    fillRect(rgba, w, h, x0, y, x0 + lineW, y + 4, r, g, b);
  }
}

function drawTexturedCirclePortrait(
  rgba: Uint8ClampedArray, w: number, h: number, cx: number, cy: number, radius: number,
): void {
  const x0 = Math.max(0, Math.floor(cx - radius)), x1 = Math.min(w - 1, Math.ceil(cx + radius));
  const y0 = Math.max(0, Math.floor(cy - radius)), y1 = Math.min(h - 1, Math.ceil(cy + radius));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const nx = (x - cx) / radius, ny = (y - cy) / radius;
      if (nx * nx + ny * ny > 1) continue;
      if (ny < -0.42 && Math.abs(nx) < 0.65) {
        const wave = ((x * 3 + y * 5) % 18) - 9;
        setPx(rgba, w, x, y, 52 + wave, 38 + wave, 32 + wave);
      } else if (ny < 0.36 && Math.abs(nx) < 0.56) {
        const shade = Math.round(222 - Math.abs(nx) * 34 - Math.max(0, ny) * 28 + ((x + y) % 7));
        setPx(rgba, w, x, y, shade, Math.round(shade * 0.76), Math.round(shade * 0.61));
      } else if (ny >= 0.36) {
        const lapel = Math.abs(nx) < 0.16 ? 215 : 34 + ((x * 2 + y) % 14);
        setPx(rgba, w, x, y, lapel, lapel + 6, lapel + 18);
      } else {
        const bg = Math.round(165 + ny * 35 + nx * 15);
        setPx(rgba, w, x, y, bg - 8, bg, bg + 10);
      }
    }
  }
}

describe('Shape regularization and ring erasure', () => {
  it('reduces a noisy straight edge chain (±1.5 jitter) to a single L command with zero C commands', () => {
    const jitterPattern = [1.5, -1.5, 0.9, -0.9, 0.3, -0.3];
    const noisyEdge: Pt[] = [];
    const steps = 30;
    const invSqrt2 = 1 / Math.SQRT2;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const bx = 120 + 300 * t;
      const by = 120 + 300 * t;
      const j = i === 0 || i === steps ? 0 : (jitterPattern[i % jitterPattern.length] ?? 0);
      noisyEdge.push([bx + j * invSqrt2, by - j * invSqrt2]);
    }

    const tls = fitLineTls([...noisyEdge], 1000, 1414);
    expect(tls?.kind).toBe('line');

    const polygon: Pt[] = [
      ...noisyEdge,
      [420, 820],
      [120, 820],
    ];
    const { d } = fitPolygonToSvgPath(polygon, 1000, 1414, 1000, 1414);
    expect(d).toMatch(SAFE_SVG_PATH_RE);
    const cmds = parseSvgCommands(d);
    const cCmds = cmds.filter((c) => c.cmd === 'C' || c.cmd === 'Q');
    const lCmds = cmds.filter((c) => c.cmd === 'L');
    expect(cCmds).toHaveLength(0);
    // 4-sided polygon: single L for the noisy edge + 3 remaining sides (<= 4 L total)
    expect(lCmds.length).toBeLessThanOrEqual(4);
    expect(lCmds[0]?.nums[0]).toBeCloseTo(420, 0);
    expect(lCmds[0]?.nums[1]).toBeCloseTo(420, 0);
  });

  it('fits a noisy circular contour (r = 80) using only C segments within 1.5 units of the true circle', () => {
    const cx = 320, cy = 360, r = 80, count = 64;
    const jitterPattern = [1.2, -1.2, 0.7, -0.7, 0];
    const pts: Pt[] = [];
    for (let i = 0; i < count; i++) {
      const theta = (i * Math.PI * 2) / count;
      const dr = jitterPattern[i % jitterPattern.length] ?? 0;
      pts.push([cx + (r + dr) * Math.cos(theta), cy + (r + dr) * Math.sin(theta)]);
    }

    const { d } = fitPolygonToSvgPath(pts, 1000, 1414, 1000, 1414);
    expect(d).toMatch(SAFE_SVG_PATH_RE);
    const cmds = parseSvgCommands(d);
    expect(cmds.filter((c) => c.cmd === 'L')).toHaveLength(0);
    const cSegs = cmds.filter((c) => c.cmd === 'C');
    expect(cSegs.length).toBeGreaterThanOrEqual(4);

    const start = cmds.find((c) => c.cmd === 'M');
    expect(start?.nums.length).toBeGreaterThanOrEqual(2);
    let curX = start?.nums[0] ?? 0;
    let curY = start?.nums[1] ?? 0;

    for (const seg of cSegs) {
      const [x1, y1, x2, y2, x3, y3] = seg.nums;
      expect(seg.nums).toHaveLength(6);
      for (let step = 0; step <= 20; step++) {
        const t = step / 20;
        const mt = 1 - t;
        const px = mt * mt * mt * curX + 3 * mt * mt * t * (x1 ?? 0) + 3 * mt * t * t * (x2 ?? 0) + t * t * t * (x3 ?? 0);
        const py = mt * mt * mt * curY + 3 * mt * mt * t * (y1 ?? 0) + 3 * mt * t * t * (y2 ?? 0) + t * t * t * (y3 ?? 0);
        const radialErr = Math.abs(Math.hypot(px - cx, py - cy) - r);
        expect(radialErr).toBeLessThanOrEqual(1.5);
      }
      curX = x3 ?? curX;
      curY = y3 ?? curY;
    }
  });

  it('erases Baxter white ring + cyan halo and produces crisp rail/wedge geometry on noisy 560x792 RGBA', () => {
    const w = 560, h = 792;
    const rgba = new Uint8ClampedArray(w * h * 4);
    fillRect(rgba, w, h, 0, 0, w, h, 255, 255, 255);

    // Dark left rail (x < 190) + cyan top-left diagonal wedge with ±10 RGB compression noise & ±1px edge jitter
    for (let y = 0; y < h; y++) {
      const edgeJitter = ((y * 7) % 3) - 1;
      const railEnd = 190 + edgeJitter;
      for (let x = 0; x < railEnd; x++) {
        const rgbNoise = ((x * 13 + y * 7) % 21) - 10;
        const diagJitter = ((x * 5 + y * 3) % 3) - 1;
        if (x + y < 215 + diagJitter) {
          setPx(rgba, w, x, y, 14 + rgbNoise, 178 + rgbNoise, 232 + rgbNoise);
        } else {
          setPx(rgba, w, x, y, 11 + rgbNoise, 52 + rgbNoise, 71 + rgbNoise);
        }
      }
    }

    // Circular portrait at (105, 110), r = 50 with 5px white ring AND 4px cyan halo overlapping diagonal wedge
    const pcx = 105, pcy = 110, pr = 50;
    for (let y = pcy - pr - 10; y <= pcy + pr + 10; y++) {
      for (let x = pcx - pr - 10; x <= pcx + pr + 10; x++) {
        const d = Math.hypot(x - pcx, y - pcy);
        const rgbNoise = ((x * 11 + y * 17) % 15) - 7;
        if (d > pr && d <= pr + 5) {
          setPx(rgba, w, x, y, 250 - Math.abs(rgbNoise), 250 - Math.abs(rgbNoise), 250 - Math.abs(rgbNoise));
        } else if (d > pr + 5 && d <= pr + 9) {
          setPx(rgba, w, x, y, 14 + rgbNoise, 178 + rgbNoise, 232 + rgbNoise);
        }
      }
    }
    drawTexturedCirclePortrait(rgba, w, h, pcx, pcy, pr);

    // Left rail ink + dashed dividers + right main column content
    drawTextLines(rgba, w, h, 28, 162, 238, 4, 18, 232, 240, 246);
    for (const dashY of [355, 530]) {
      for (let x = 28; x < 162; x++) {
        if (Math.floor((x - 28) / 6) % 2 === 0) setPx(rgba, w, x, dashY, 210, 224, 235);
      }
    }
    drawTextLines(rgba, w, h, 28, 162, 390, 5, 18, 232, 240, 246);
    drawTextLines(rgba, w, h, 28, 162, 565, 5, 18, 232, 240, 246);
    fillRect(rgba, w, h, 216, 40, 532, 124, 228, 230, 234);
    fillRect(rgba, w, h, 290, 64, 460, 84, 24, 34, 46);
    drawTextLines(rgba, w, h, 232, 520, 184, 14, 26, 40, 44, 52);

    const analysis = analyzeUniversalCloneFromRgba(rgba, w, h);
    const spec = UniversalCloneSpecSchema.parse(analysis.universalClone);

    expect(spec.photoSlot?.frame).toBe('circle');
    const slot = spec.photoSlot;
    expect(slot).toBeDefined();

    // Expand portrait bbox x1.6 around center and check intersecting shapes
    const scx = (slot?.x ?? 0) + (slot?.w ?? 0) / 2;
    const scy = (slot?.y ?? 0) + (slot?.h ?? 0) / 2;
    const halfW = ((slot?.w ?? 0) * 1.6) / 2;
    const halfH = ((slot?.h ?? 0) * 1.6) / 2;
    const px0 = scx - halfW, py0 = scy - halfH, px1 = scx + halfW, py1 = scy + halfH;

    const intersecting = spec.shapes.filter(
      (s) => s.bounds.x1 >= px0 && s.bounds.x0 <= px1 && s.bounds.y1 >= py0 && s.bounds.y0 <= py1,
    );
    expect(intersecting.length).toBeLessThanOrEqual(2);
    for (const s of intersecting) {
      const cmdCount = parseSvgCommands(s.d).length;
      expect(cmdCount).toBeLessThanOrEqual(14);
    }

    // Rail right edge has a vertical L spanning >= 80% of sheet height (1414 * 0.8 = 1131.2)
    const rail = spec.shapes.find((s) => s.role === 'primary' && s.bounds.x0 === 0 && s.bounds.y1 >= 1300);
    expect(rail).toBeDefined();
    const railSegs = parseSvgCommands(rail?.d ?? '');
    let curX = 0, curY = 0;
    let maxVertSpan = 0;
    for (const seg of railSegs) {
      if (seg.cmd === 'M') {
        curX = seg.nums[0] ?? 0;
        curY = seg.nums[1] ?? 0;
      } else if (seg.cmd === 'L') {
        const nx = seg.nums[0] ?? curX;
        const ny = seg.nums[1] ?? curY;
        if (Math.abs(nx - curX) <= 2) {
          maxVertSpan = Math.max(maxVertSpan, Math.abs(ny - curY));
        }
        curX = nx;
        curY = ny;
      } else if (seg.cmd === 'C') {
        curX = seg.nums[4] ?? curX;
        curY = seg.nums[5] ?? curY;
      }
    }
    expect(maxVertSpan).toBeGreaterThanOrEqual(spec.viewBoxH * 0.8);

    // Top-left cyan wedge has <= 6 commands
    const wedge = spec.shapes.find((s) => s.role === 'accent' && s.bounds.x0 <= 20 && s.bounds.y0 <= 20);
    expect(wedge).toBeDefined();
    expect(parseSvgCommands(wedge?.d ?? '').length).toBeLessThanOrEqual(6);
  });
});
