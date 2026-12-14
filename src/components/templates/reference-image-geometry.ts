export type DocBox = { x0: number; y0: number; x1: number; y1: number };

function longestContiguousSpan(flags: boolean[]): [number, number] {
  let bestStart = 0, bestEnd = 0, curStart = -1;
  for (let i = 0; i <= flags.length; i++) {
    if (i < flags.length && flags[i]) {
      if (curStart < 0) curStart = i;
    } else if (curStart >= 0) {
      if (i - curStart > bestEnd - bestStart) { bestStart = curStart; bestEnd = i; }
      curStart = -1;
    }
  }
  return [bestStart, bestEnd];
}

/** Crops promotional mockup frames (outer gray pad, top pills, footer icons) or symmetric white borders. */
export function cropDocumentBox(data: Uint8ClampedArray, w: number, h: number): DocBox {
  const tr = (w - 1) * 4;
  if (Math.abs(data[0]! - data[tr]!) + Math.abs(data[1]! - data[tr + 1]!) + Math.abs(data[2]! - data[tr + 2]!) > 28) {
    return { x0: 0, y0: 0, x1: w, y1: h };
  }
  const padR = (data[0]! + data[tr]!) / 2, padG = (data[1]! + data[tr + 1]!) / 2, padB = (data[2]! + data[tr + 2]!) / 2;
  const padLum = (0.299 * padR + 0.587 * padG + 0.114 * padB) / 255;
  const colDiffs = new Array<number>(w).fill(0);
  const rowDiffs = new Array<number>(h).fill(0);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (Math.abs(data[i]! - padR) + Math.abs(data[i + 1]! - padG) + Math.abs(data[i + 2]! - padB) > 18) {
        colDiffs[x]!++;
        rowDiffs[y]!++;
      }
    }
  }
  if (padLum < 0.93) {
    // Contiguous dense sheet span excludes narrow top pills & footer icons while keeping bright white top headers
    const [cx0, cx1] = longestContiguousSpan(colDiffs.map((c) => c >= h * 0.36));
    const rowSpanThresh = Math.max(w * 0.30, (cx1 - cx0) * 0.40);
    const [cy0, cy1] = longestContiguousSpan(rowDiffs.map((r) => r >= rowSpanThresh));
    if (cx1 - cx0 >= w * 0.35 && cy1 - cy0 >= h * 0.40) {
      return { x0: cx0, y0: cy0, x1: cx1, y1: cy1 };
    }
  }
  const colThresh = padLum >= 0.93 ? h * 0.02 : h * 0.06;
  const rowThresh = padLum >= 0.93 ? w * 0.02 : w * 0.06;
  let minX = w, maxX = -1, minY = h, maxY = -1;
  for (let x = 0; x < w; x++) if (colDiffs[x]! >= colThresh) { if (x < minX) minX = x; if (x > maxX) maxX = x; }
  for (let y = 0; y < h; y++) if (rowDiffs[y]! >= rowThresh) { if (y < minY) minY = y; if (y > maxY) maxY = y; }
  const x0 = maxX >= 0 && w - 1 - maxX > 2 ? Math.min(minX, w - 1 - maxX) : minX;
  const x1 = minX < w && minX > 2 ? Math.max(maxX + 1, w - minX) : maxX + 1;
  const y0 = padLum >= 0.93 ? (minY < h && minY > h * 0.08 ? minY : 0) : (minY < h ? minY : 0);
  const y1 = padLum >= 0.93 ? (maxY >= 0 && h - 1 - maxY > h * 0.08 ? maxY + 1 : h) : (maxY >= 0 ? maxY + 1 : h);
  return x1 - x0 >= w * 0.35 && y1 - y0 >= h * 0.35 ? { x0, y0, x1, y1 } : { x0: 0, y0: 0, x1: w, y1: h };
}
