import type { TracedVectorShape } from '@/types';
import { fitPolygonToSvgPath } from './bezier-fit';
import type { ShapeRole } from './color-segment';
import { VIEWBOX_H, VIEWBOX_W } from './resample';

type Pt = [number, number];

function denoiseComponent(
  comp: Uint8Array, w: number, h: number,
  minX: number, maxX: number, minY: number, maxY: number,
): void {
  if (maxX - minX + 1 < 6 || maxY - minY + 1 < 6) return;
  const buf = new Uint8Array(comp.length);
  let src: Uint8Array = comp, dst: Uint8Array = buf;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        let sum = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = Math.max(0, Math.min(h - 1, y + dy));
          for (let dx = -1; dx <= 1; dx++) {
            sum += src[ny * w + Math.max(0, Math.min(w - 1, x + dx))]!;
          }
        }
        dst[y * w + x] = sum >= 5 ? 1 : 0;
      }
    }
    const tmp = src; src = dst; dst = tmp;
  }
  if (src !== comp) comp.set(src);
}

function fillSmallHoles(comp: Uint8Array, w: number, h: number): void {
  const n = w * h, seen = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (comp[i] || seen[i]) continue;
    const queue = [i], cells: number[] = [];
    seen[i] = 1;
    let touchesBorder = false;
    while (queue.length > 0) {
      const cur = queue.pop()!, cx = cur % w, cy = Math.floor(cur / w);
      cells.push(cur);
      if (cx === 0 || cx === w - 1 || cy === 0 || cy === h - 1) touchesBorder = true;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
        const nx = cx + dx, ny = cy + dy;
        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          const ni = ny * w + nx;
          if (!comp[ni] && !seen[ni]) { seen[ni] = 1; queue.push(ni); }
        }
      }
    }
    if (!touchesBorder && cells.length < n * 0.15) for (const c of cells) comp[c] = 1;
  }
}

function traceBinaryLoops(comp: Uint8Array, w: number, h: number): Pt[][] {
  const stride = w + 1;
  const out = new Map<number, number[]>();
  const addEdge = (u: number, v: number) => {
    const arr = out.get(u);
    if (arr) arr.push(v); else out.set(u, [v]);
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!comp[y * w + x]) continue;
      if (y === 0 || !comp[(y - 1) * w + x]) addEdge(y * stride + x, y * stride + x + 1);
      if (x === w - 1 || !comp[y * w + x + 1]) addEdge(y * stride + x + 1, (y + 1) * stride + x + 1);
      if (y === h - 1 || !comp[(y + 1) * w + x]) addEdge((y + 1) * stride + x + 1, (y + 1) * stride + x);
      if (x === 0 || !comp[y * w + x - 1]) addEdge((y + 1) * stride + x, y * stride + x);
    }
  }

  const loops: Pt[][] = [];
  for (const [startU, targets] of out.entries()) {
    while (targets.length > 0) {
      const pts: Pt[] = [];
      let cur = startU;
      let next = targets.pop()!;
      let prevDx = (next % stride) - (cur % stride);
      let prevDy = Math.floor(next / stride) - Math.floor(cur / stride);
      pts.push([cur % stride, Math.floor(cur / stride)]);
      cur = next;

      while (cur !== startU && pts.length < 25000) {
        pts.push([cur % stride, Math.floor(cur / stride)]);
        const list = out.get(cur);
        if (!list || list.length === 0) break;
        let pickIdx = 0;
        if (list.length > 1) {
          // Prefer turning left/right cleanly on saddle intersections
          for (let i = 0; i < list.length; i++) {
            const v = list[i]!, dx = (v % stride) - (cur % stride), dy = Math.floor(v / stride) - Math.floor(cur / stride);
            if (dx * prevDy - dy * prevDx < 0) { pickIdx = i; break; }
          }
        }
        next = list.splice(pickIdx, 1)[0]!;
        prevDx = (next % stride) - (cur % stride);
        prevDy = Math.floor(next / stride) - Math.floor(cur / stride);
        cur = next;
      }
      if (pts.length >= 4) loops.push(pts);
    }
  }
  return loops;
}

function loopToSvgPath(rawPts: Pt[], w: number, h: number): { d: string; bounds: TracedVectorShape['bounds'] } {
  return fitPolygonToSvgPath(rawPts, w, h, VIEWBOX_W, VIEWBOX_H);
}

/** Flood-fills each connected mask island and emits clean simplified corner-preserving SVG vector shapes. */
export function traceRoleMaskToShapes(
  mask: Uint8Array, w: number, h: number, role: ShapeRole, extractedHex: string,
): TracedVectorShape[] {
  const n = w * h, visited = new Uint8Array(n);
  const shapes: TracedVectorShape[] = [];

  for (let i = 0; i < n; i++) {
    if (!mask[i] || visited[i]) continue;
    const queue = [i];
    visited[i] = 1;
    const comp = new Uint8Array(n);
    let area = 0, minX = w, maxX = -1, minY = h, maxY = -1;
    while (queue.length > 0) {
      const cur = queue.pop()!;
      comp[cur] = 1;
      area++;
      const cx = cur % w, cy = Math.floor(cur / w);
      if (cx < minX) minX = cx;
      if (cx > maxX) maxX = cx;
      if (cy < minY) minY = cy;
      if (cy > maxY) maxY = cy;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
        const nx = cx + dx, ny = cy + dy;
        if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
          const ni = ny * w + nx;
          if (mask[ni] && !visited[ni]) { visited[ni] = 1; queue.push(ni); }
        }
      }
    }
    const minArea = role === 'accent' || role === 'primary' ? n * 0.00045 : n * 0.0018;
    if (area < minArea) continue;

    denoiseComponent(comp, w, h, minX, maxX, minY, maxY);
    fillSmallHoles(comp, w, h);
    const loops = traceBinaryLoops(comp, w, h);
    if (loops.length === 0) continue;
    const parts: string[] = [];
    let x0 = VIEWBOX_W, y0 = VIEWBOX_H, x1 = 0, y1 = 0;
    for (const lp of loops) {
      const { d, bounds } = loopToSvgPath(lp, w, h);
      if (!d) continue;
      parts.push(d);
      x0 = Math.min(x0, bounds.x0); y0 = Math.min(y0, bounds.y0);
      x1 = Math.max(x1, bounds.x1); y1 = Math.max(y1, bounds.y1);
    }
    const combinedD = parts.join(' ');
    if (combinedD.length < 4 || combinedD.length > 5900) continue;

    const bw = x1 - x0;
    const repeatOnContinuation = y1 >= VIEWBOX_H * 0.85 && bw < VIEWBOX_W * 0.56;
    shapes.push({ d: combinedD, role, extractedHex, repeatOnContinuation, bounds: { x0, y0, x1, y1 } });
  }

  return shapes.slice(0, 20);
}
