export type DocBox = { x0: number; y0: number; x1: number; y1: number };

const toHex = (v: number) =>
  Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0').toUpperCase();

export const rgbToHex = (r: number, g: number, b: number): string =>
  `#${toHex(r)}${toHex(g)}${toHex(b)}`;

export function pixelMetrics(r: number, g: number, b: number) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return {
    lum: (0.299 * r + 0.587 * g + 0.114 * b) / 255,
    sat: max === 0 ? 0 : (max - min) / max,
    chroma: (max - min) / 255,
  };
}

function closeSmallGaps(flags: boolean[], maxGap: number): boolean[] {
  const out = [...flags];
  let lastTrue = -1;
  for (let i = 0; i < out.length; i++) {
    if (out[i]) {
      if (lastTrue >= 0 && i - lastTrue - 1 <= maxGap) {
        for (let j = lastTrue + 1; j < i; j++) out[j] = true;
      }
      lastTrue = i;
    }
  }
  return out;
}

function longestContiguousSpan(flags: boolean[]): [number, number] {
  let bestStart = 0;
  let bestEnd = 0;
  let curStart = -1;
  for (let i = 0; i <= flags.length; i++) {
    if (i < flags.length && flags[i]) {
      if (curStart < 0) curStart = i;
    } else if (curStart >= 0) {
      if (i - curStart > bestEnd - bestStart) {
        bestStart = curStart;
        bestEnd = i;
      }
      curStart = -1;
    }
  }
  return [bestStart, bestEnd];
}

/** Crops promotional mockup frames (outer gray pad, top pills, footer icons) or symmetric white borders. */
export function cropDocumentBox(data: Uint8ClampedArray, w: number, h: number): DocBox {
  const tr = (w - 1) * 4;
  if (
    Math.abs(data[0]! - data[tr]!) +
      Math.abs(data[1]! - data[tr + 1]!) +
      Math.abs(data[2]! - data[tr + 2]!) >
    28
  ) {
    return { x0: 0, y0: 0, x1: w, y1: h };
  }
  const padR = (data[0]! + data[tr]!) / 2;
  const padG = (data[1]! + data[tr + 1]!) / 2;
  const padB = (data[2]! + data[tr + 2]!) / 2;
  const padLum = (0.299 * padR + 0.587 * padG + 0.114 * padB) / 255;
  const colDiffs = new Array<number>(w).fill(0);
  const rowDiffs = new Array<number>(h).fill(0);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (
        Math.abs(data[i]! - padR) + Math.abs(data[i + 1]! - padG) + Math.abs(data[i + 2]! - padB) >
        18
      ) {
        colDiffs[x]!++;
        rowDiffs[y]!++;
      }
    }
  }
  if (padLum < 0.93) {
    const sheetCols = new Array<number>(w).fill(0);
    const sheetRows = new Array<number>(h).fill(0);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4, r = data[i]!, g = data[i + 1]!, b = data[i + 2]!;
        const { lum, sat } = pixelMetrics(r, g, b);
        const diff = Math.abs(r - padR) + Math.abs(g - padG) + Math.abs(b - padB);
        const isSheetBody = diff > 28 && (lum >= 0.94 || sat >= 0.14 || lum <= 0.62);
        if (isSheetBody) { sheetCols[x]!++; sheetRows[y]!++; }
      }
    }
    const colGap = Math.max(4, Math.round(w * 0.025));
    const rowGap = Math.max(4, Math.round(h * 0.02));
    const colFlags = closeSmallGaps(sheetCols.map((c) => c >= h * 0.34), colGap);
    const [cx0, cx1] = longestContiguousSpan(colFlags);
    const rowSpanThresh = Math.max(w * 0.3, (cx1 - cx0) * 0.42);
    const rowFlags = closeSmallGaps(sheetRows.map((r) => r >= rowSpanThresh), rowGap);
    const [cy0, cy1] = longestContiguousSpan(rowFlags);
    if (cx1 - cx0 >= w * 0.35 && cy1 - cy0 >= h * 0.4) {
      const minInset = Math.max(12, Math.round(w * 0.05));
      return {
        x0: Math.min(cx0 + 1, cx1 - minInset),
        y0: Math.min(cy0 + 1, cy1 - minInset),
        x1: Math.max(cx1 - 1, cx0 + minInset),
        y1: Math.max(cy1 - 1, cy0 + minInset),
      };
    }
  }
  const colThresh = padLum >= 0.93 ? h * 0.02 : h * 0.06;
  const rowThresh = padLum >= 0.93 ? w * 0.02 : w * 0.06;
  const edgeMin = Math.max(2, Math.round(w * 0.006));
  let minX = w;
  let maxX = -1;
  let minY = h;
  let maxY = -1;
  for (let x = 0; x < w; x++) {
    if (colDiffs[x]! >= colThresh) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
  }
  for (let y = 0; y < h; y++) {
    if (rowDiffs[y]! >= rowThresh) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  const x0 = maxX >= 0 && w - 1 - maxX > edgeMin ? Math.min(minX, w - 1 - maxX) : minX;
  const x1 = minX < w && minX > edgeMin ? Math.max(maxX + 1, w - minX) : maxX + 1;
  const y0 = padLum >= 0.93 ? (minY < h && minY > h * 0.08 ? minY : 0) : minY < h ? minY : 0;
  const y1 =
    padLum >= 0.93 ? (maxY >= 0 && h - 1 - maxY > h * 0.08 ? maxY + 1 : h) : maxY >= 0 ? maxY + 1 : h;
  return x1 - x0 >= w * 0.35 && y1 - y0 >= h * 0.35
    ? { x0, y0, x1, y1 }
    : { x0: 0, y0: 0, x1: w, y1: h };
}
